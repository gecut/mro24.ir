import { randomBytes, randomInt } from 'node:crypto'
import {
  DEFAULT_RESEND_SECONDS,
  isValidIranPhone,
  MIN_PASSWORD_LENGTH,
  normalizeIranPhone,
  OTP_LENGTH,
} from '@/lib/phone'
import { readDb, updateDb } from '@/lib/server/db'
import { hashPassword, verifyPassword } from '@/lib/server/password'
import type {
  StoredOtpChallenge,
  StoredSession,
  StoredUserRecord,
} from '@/lib/server/seed-data'
import type { AuthUser, OtpPurpose, RequestOtpResponse } from '@/types/auth'

const OTP_TTL_MS = 2 * 60 * 1000
const RESEND_COOLDOWN_MS = DEFAULT_RESEND_SECONDS * 1000
const RESET_VERIFIED_WINDOW_MS = 10 * 60 * 1000
const MAX_OTP_ATTEMPTS = 5
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export class AuthServiceError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'AuthServiceError'
    this.status = status
  }
}

export interface ServerSessionIssue {
  user: AuthUser
  isNewUser: boolean
  sessionToken: string
  expiresAt: string
}

export interface ValidatedSessionResult {
  valid: boolean
  user: AuthUser | null
  sessionId?: string
  reason?: 'missing' | 'invalid' | 'expired'
}

/**
 * Provider contract so Mock JSON authentication can later be replaced by a real
 * auth backend (JWT, OAuth, Prisma/Postgres, external IdP) without touching UI or hooks.
 */
export interface AuthProvider {
  requestOtp(params: {
    phone: string
    purpose: OtpPurpose
  }): Promise<RequestOtpResponse>
  verifyOtp(params: {
    phone: string
    code: string
  }): Promise<ServerSessionIssue>
  loginWithPassword(params: {
    phone: string
    password: string
  }): Promise<ServerSessionIssue>
  verifyResetOtp(params: {
    phone: string
    code: string
  }): Promise<{ verified: true; phone: string }>
  resetPassword(params: {
    phone: string
    newPassword: string
  }): Promise<ServerSessionIssue>
  setPassword(params: {
    userId: string
    newPassword: string
    currentPassword?: string
  }): Promise<AuthUser>
  validateSessionToken(
    token: string | undefined,
  ): Promise<ValidatedSessionResult>
  revokeSessionToken(token: string | undefined): Promise<void>
}

export function toSafeAuthUser(record: StoredUserRecord): AuthUser {
  return {
    id: record.id,
    phone: record.phone,
    fullName: record.fullName,
    email: record.email,
    hasPassword: Boolean(record.passwordHash),
    isProfileComplete: Boolean(record.fullName.trim()),
    createdAt: record.createdAt,
  }
}

function generateOtpCode(): string {
  const min = 10 ** (OTP_LENGTH - 1)
  const max = 10 ** OTP_LENGTH - 1
  return String(randomInt(min, max + 1))
}

function createSessionRecord(userId: string): StoredSession {
  const now = Date.now()
  return {
    id: `sess-${now}-${randomBytes(4).toString('hex')}`,
    userId,
    token: randomBytes(32).toString('hex'),
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    revoked: false,
  }
}

function validatePhoneOrThrow(rawPhone: string): string {
  const normalized = normalizeIranPhone(rawPhone)
  if (!isValidIranPhone(normalized)) {
    throw new AuthServiceError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.', 400)
  }
  return normalized
}

function validatePasswordOrThrow(password: string): string {
  const trimmed = password.trim()
  if (trimmed.length < MIN_PASSWORD_LENGTH) {
    throw new AuthServiceError(
      `رمز عبور باید حداقل ${MIN_PASSWORD_LENGTH} کاراکتر باشد.`,
      400,
    )
  }
  return trimmed
}

function pruneExpiredAuthRecords(db: {
  sessions: StoredSession[]
  otpChallenges: StoredOtpChallenge[]
}) {
  const now = Date.now()
  db.otpChallenges = db.otpChallenges.filter((challenge) => {
    const expiry = challenge.verifiedAt
      ? new Date(challenge.verifiedAt).getTime() + RESET_VERIFIED_WINDOW_MS
      : new Date(challenge.expiresAt).getTime()
    return expiry > now
  })
}

export const mockJsonAuthProvider: AuthProvider = {
  async requestOtp({ phone: rawPhone, purpose }) {
    const phone = validatePhoneOrThrow(rawPhone)

    return updateDb((db) => {
      pruneExpiredAuthRecords(db)

      const existingUser = db.users.find((u) => u.phone === phone)

      if (purpose === 'reset-password' && !existingUser) {
        throw new AuthServiceError(
          'حساب کاربری با این شماره موبایل یافت نشد.',
          404,
        )
      }

      const now = Date.now()
      const existingChallenge = db.otpChallenges.find(
        (c) => c.phone === phone && c.purpose === purpose,
      )

      if (existingChallenge) {
        const resendAt = new Date(existingChallenge.resendAvailableAt).getTime()
        if (resendAt > now) {
          const remaining = Math.ceil((resendAt - now) / 1000)
          throw new AuthServiceError(
            `لطفاً ${remaining} ثانیه دیگر برای ارسال مجدد کد صبر کنید.`,
            429,
          )
        }
      }

      const code = generateOtpCode()
      const challenge: StoredOtpChallenge = {
        phone,
        purpose,
        code,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + OTP_TTL_MS).toISOString(),
        resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS).toISOString(),
        attempts: 0,
      }

      db.otpChallenges = db.otpChallenges.filter(
        (c) => !(c.phone === phone && c.purpose === purpose),
      )
      db.otpChallenges.push(challenge)

      return {
        ok: true,
        phone,
        purpose,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
        resendAfterSeconds: DEFAULT_RESEND_SECONDS,
        hasPassword: Boolean(existingUser?.passwordHash),
        isRegistered: Boolean(existingUser),
        mockOtpHint: code,
      }
    })
  },

  async verifyOtp({ phone: rawPhone, code: rawCode }) {
    const phone = validatePhoneOrThrow(rawPhone)
    const code = rawCode.replace(/\D/g, '')

    if (code.length !== OTP_LENGTH) {
      throw new AuthServiceError('لطفاً کد تایید ۴ رقمی را کامل وارد کنید.', 400)
    }

    return updateDb((db) => {
      const now = Date.now()
      const challengeIndex = db.otpChallenges.findIndex(
        (c) => c.phone === phone && c.purpose === 'login',
      )

      if (challengeIndex === -1) {
        throw new AuthServiceError(
          'کد تایید منقضی شده یا نامعتبر است. لطفاً مجدداً درخواست دهید.',
          400,
        )
      }

      const challenge = db.otpChallenges[challengeIndex]
      if (new Date(challenge.expiresAt).getTime() <= now) {
        db.otpChallenges.splice(challengeIndex, 1)
        throw new AuthServiceError(
          'مهلت استفاده از کد تایید به پایان رسیده است. لطفاً کد جدید دریافت کنید.',
          400,
        )
      }

      if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
        db.otpChallenges.splice(challengeIndex, 1)
        throw new AuthServiceError(
          'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
          429,
        )
      }

      if (challenge.code !== code) {
        challenge.attempts += 1
        throw new AuthServiceError('کد تایید واردشده صحیح نیست.', 400)
      }

      // OTP verified — consume challenge
      db.otpChallenges.splice(challengeIndex, 1)

      let user = db.users.find((u) => u.phone === phone)
      let isNewUser = false

      if (!user) {
        isNewUser = true
        user = {
          id: `user-${now}-${randomBytes(3).toString('hex')}`,
          phone,
          fullName: '',
          email: '',
          createdAt: new Date(now).toISOString(),
          addresses: [],
          selectedAddressId: '',
          cart: [],
          wishlistIds: [],
          stockAlertIds: [],
          orders: [],
        }
        db.users.push(user)
      }

      const session = createSessionRecord(user.id)
      db.sessions.push(session)

      return {
        user: toSafeAuthUser(user),
        isNewUser,
        sessionToken: session.token,
        expiresAt: session.expiresAt,
      }
    })
  },

  async loginWithPassword({ phone: rawPhone, password }) {
    const phone = validatePhoneOrThrow(rawPhone)
    if (!password?.trim()) {
      throw new AuthServiceError('لطفاً رمز عبور را وارد کنید.', 400)
    }

    return updateDb((db) => {
      const user = db.users.find((u) => u.phone === phone)
      if (!user) {
        throw new AuthServiceError(
          'حساب کاربری با این شماره یافت نشد. لطفاً از طریق کد یکبارمصرف وارد شوید.',
          401,
        )
      }

      if (!user.passwordHash) {
        throw new AuthServiceError(
          'برای این حساب هنوز رمز عبور تنظیم نشده است. از طریق کد یکبارمصرف وارد شوید.',
          400,
        )
      }

      if (!verifyPassword(password, user.passwordHash)) {
        throw new AuthServiceError('شماره موبایل یا رمز عبور اشتباه است.', 401)
      }

      const session = createSessionRecord(user.id)
      db.sessions.push(session)

      return {
        user: toSafeAuthUser(user),
        isNewUser: false,
        sessionToken: session.token,
        expiresAt: session.expiresAt,
      }
    })
  },

  async verifyResetOtp({ phone: rawPhone, code: rawCode }) {
    const phone = validatePhoneOrThrow(rawPhone)
    const code = rawCode.replace(/\D/g, '')

    if (code.length !== OTP_LENGTH) {
      throw new AuthServiceError('لطفاً کد تایید ۴ رقمی را کامل وارد کنید.', 400)
    }

    return updateDb((db) => {
      const now = Date.now()
      const challengeIndex = db.otpChallenges.findIndex(
        (c) => c.phone === phone && c.purpose === 'reset-password',
      )

      if (challengeIndex === -1) {
        throw new AuthServiceError(
          'کد بازیابی منقضی شده است. لطفاً دوباره درخواست دهید.',
          400,
        )
      }

      const challenge = db.otpChallenges[challengeIndex]
      if (new Date(challenge.expiresAt).getTime() <= now) {
        db.otpChallenges.splice(challengeIndex, 1)
        throw new AuthServiceError(
          'مهلت کد بازیابی به پایان رسیده است. لطفاً کد جدید دریافت کنید.',
          400,
        )
      }

      if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
        db.otpChallenges.splice(challengeIndex, 1)
        throw new AuthServiceError(
          'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً مجدداً کد دریافت کنید.',
          429,
        )
      }

      if (challenge.code !== code) {
        challenge.attempts += 1
        throw new AuthServiceError('کد تایید واردشده صحیح نیست.', 400)
      }

      challenge.verifiedAt = new Date(now).toISOString()

      return {
        verified: true,
        phone,
      }
    })
  },

  async resetPassword({ phone: rawPhone, newPassword }) {
    const phone = validatePhoneOrThrow(rawPhone)
    const validPassword = validatePasswordOrThrow(newPassword)

    return updateDb((db) => {
      const now = Date.now()
      const challengeIndex = db.otpChallenges.findIndex(
        (c) =>
          c.phone === phone &&
          c.purpose === 'reset-password' &&
          Boolean(c.verifiedAt),
      )

      if (challengeIndex === -1) {
        throw new AuthServiceError(
          'تأیید کد یکبارمصرف برای بازیابی رمز انجام نشده یا منقضی شده است.',
          400,
        )
      }

      const challenge = db.otpChallenges[challengeIndex]
      const verifiedAtMs = new Date(challenge.verifiedAt!).getTime()
      if (verifiedAtMs + RESET_VERIFIED_WINDOW_MS <= now) {
        db.otpChallenges.splice(challengeIndex, 1)
        throw new AuthServiceError(
          'مهلت تغییر رمز عبور به پایان رسید. لطفاً مجدداً کد تایید دریافت کنید.',
          400,
        )
      }

      const user = db.users.find((u) => u.phone === phone)
      if (!user) {
        throw new AuthServiceError('حساب کاربری یافت نشد.', 404)
      }

      user.passwordHash = hashPassword(validPassword)
      db.otpChallenges.splice(challengeIndex, 1)

      // Revoke previous sessions on password reset for security
      for (const existingSession of db.sessions) {
        if (existingSession.userId === user.id) {
          existingSession.revoked = true
        }
      }

      const session = createSessionRecord(user.id)
      db.sessions.push(session)

      return {
        user: toSafeAuthUser(user),
        isNewUser: false,
        sessionToken: session.token,
        expiresAt: session.expiresAt,
      }
    })
  },

  async setPassword({ userId, newPassword, currentPassword }) {
    const validPassword = validatePasswordOrThrow(newPassword)

    return updateDb((db) => {
      const user = db.users.find((u) => u.id === userId)
      if (!user) {
        throw new AuthServiceError('کاربر یافت نشد.', 404)
      }

      if (user.passwordHash && currentPassword !== undefined) {
        if (!verifyPassword(currentPassword, user.passwordHash)) {
          throw new AuthServiceError('رمز عبور فعلی صحیح نیست.', 400)
        }
      }

      user.passwordHash = hashPassword(validPassword)
      return toSafeAuthUser(user)
    })
  },

  async validateSessionToken(token) {
    if (!token || !token.trim()) {
      return { valid: false, user: null, reason: 'missing' }
    }

    const db = await readDb()
    const session = db.sessions.find((entry) => entry.token === token)
    if (!session || session.revoked) {
      return { valid: false, user: null, reason: 'invalid' }
    }

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      return { valid: false, user: null, reason: 'expired' }
    }

    const user = db.users.find((entry) => entry.id === session.userId)
    if (!user) {
      return { valid: false, user: null, reason: 'invalid' }
    }

    return {
      valid: true,
      user: toSafeAuthUser(user),
      sessionId: session.id,
    }
  },

  async revokeSessionToken(token) {
    if (!token || !token.trim()) return

    await updateDb((db) => {
      const session = db.sessions.find((entry) => entry.token === token)
      if (session) {
        session.revoked = true
      }
    })
  },
}

export const authProvider: AuthProvider = mockJsonAuthProvider
