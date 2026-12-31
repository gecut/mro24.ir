import {
  DEFAULT_RESEND_SECONDS,
  isValidIranPhone,
  MIN_PASSWORD_LENGTH,
  normalizeIranPhone,
  OTP_LENGTH,
  toEnglishDigits,
} from '@/lib/phone'
import type {
  AuthSuccessResponse,
  AuthUser,
  OtpPurpose,
  RequestOtpResponse,
} from '@/types/auth'
import { DemoApiError } from './error'
import { readDemoDb, updateDemoDb, type DemoDatabase, type DemoUser } from './store'

/** Shown to the visitor in the "code sent" toast; there is no SMS in the demo. */
export const DEMO_OTP_CODE = '1234'
export const DEMO_USER_PASSWORD = '123456'

const OTP_TTL_MS = 2 * 60 * 1000
const RESET_VERIFIED_WINDOW_MS = 10 * 60 * 1000
const MAX_OTP_ATTEMPTS = 5

interface OtpChallenge {
  expiresAt: number
  resendAt: number
  attempts: number
}

// These live only for the current page load: nothing a visitor types is stored,
// and a reload clears a resend cooldown.
const customPasswords = new Map<string, string>()
const otpChallenges = new Map<string, OtpChallenge>()
const resetVerifiedAt = new Map<string, number>()

export function toAuthUser(user: DemoUser): AuthUser {
  return {
    id: user.id,
    phone: user.phone,
    fullName: user.fullName,
    email: user.email,
    hasPassword: user.password !== 'none',
    isProfileComplete: Boolean(user.fullName.trim()),
    createdAt: user.createdAt,
  }
}

export function getSessionUser(db: DemoDatabase = readDemoDb()): DemoUser | null {
  return db.users.find((user) => user.id === db.sessionUserId) ?? null
}

export function requireSessionUser(db: DemoDatabase): DemoUser {
  const user = getSessionUser(db)
  if (!user) {
    throw new DemoApiError(
      'برای انجام این عملیات باید وارد حساب کاربری خود شوید.',
      401,
      'UNAUTHORIZED',
    )
  }
  return user
}

function requirePhone(rawPhone = ''): string {
  const phone = normalizeIranPhone(rawPhone)
  if (!isValidIranPhone(phone)) {
    throw new DemoApiError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.', 400)
  }
  return phone
}

function requireNewPassword(rawPassword = ''): string {
  const password = rawPassword.trim()
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DemoApiError(
      `رمز عبور باید حداقل ${MIN_PASSWORD_LENGTH} کاراکتر باشد.`,
      400,
    )
  }
  return password
}

/** Accepts the code once; every rejection has its own message in the UI. */
function consumeOtp(phone: string, purpose: OtpPurpose, rawCode = ''): void {
  const code = toEnglishDigits(rawCode).replace(/\D/g, '')
  if (code.length !== OTP_LENGTH) {
    throw new DemoApiError('لطفاً کد تایید ۴ رقمی را کامل وارد کنید.', 400)
  }

  const key = `${purpose}:${phone}`
  const challenge = otpChallenges.get(key)
  if (!challenge) {
    throw new DemoApiError(
      'کد تایید منقضی شده یا نامعتبر است. لطفاً مجدداً درخواست دهید.',
      400,
    )
  }
  if (challenge.expiresAt <= Date.now()) {
    otpChallenges.delete(key)
    throw new DemoApiError(
      'مهلت استفاده از کد تایید به پایان رسیده است. لطفاً کد جدید دریافت کنید.',
      400,
    )
  }
  if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
    otpChallenges.delete(key)
    throw new DemoApiError(
      'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
      429,
    )
  }
  if (code !== DEMO_OTP_CODE) {
    challenge.attempts += 1
    throw new DemoApiError('کد تایید واردشده صحیح نیست.', 400)
  }
  otpChallenges.delete(key)
}

function matchesPassword(user: DemoUser, password: string): boolean {
  if (user.password === 'seed') return password === DEMO_USER_PASSWORD
  // A custom password is forgotten on reload; from then on any input is accepted.
  const known = customPasswords.get(user.id)
  return known === undefined || known === password
}

function signIn(
  db: DemoDatabase,
  user: DemoUser,
  isNewUser = false,
): AuthSuccessResponse {
  db.sessionUserId = user.id
  return { authenticated: true, user: toAuthUser(user), isNewUser }
}

export function requestOtp(body: {
  phone?: string
  purpose?: OtpPurpose
}): RequestOtpResponse {
  const phone = requirePhone(body.phone)
  const purpose: OtpPurpose =
    body.purpose === 'reset-password' ? 'reset-password' : 'login'
  const user = readDemoDb().users.find((entry) => entry.phone === phone)

  if (purpose === 'reset-password' && !user) {
    throw new DemoApiError('حساب کاربری با این شماره موبایل یافت نشد.', 404)
  }

  const key = `${purpose}:${phone}`
  const now = Date.now()
  const remainingMs = (otpChallenges.get(key)?.resendAt ?? 0) - now
  if (remainingMs > 0) {
    throw new DemoApiError(
      `لطفاً ${Math.ceil(remainingMs / 1000)} ثانیه دیگر برای ارسال مجدد کد صبر کنید.`,
      429,
    )
  }
  otpChallenges.set(key, {
    expiresAt: now + OTP_TTL_MS,
    resendAt: now + DEFAULT_RESEND_SECONDS * 1000,
    attempts: 0,
  })

  return {
    ok: true,
    phone,
    purpose,
    expiresInSeconds: OTP_TTL_MS / 1000,
    resendAfterSeconds: DEFAULT_RESEND_SECONDS,
    hasPassword: Boolean(user && user.password !== 'none'),
    isRegistered: Boolean(user),
    mockOtpHint: DEMO_OTP_CODE,
  }
}

export function verifyOtp(body: { phone?: string; code?: string }) {
  const phone = requirePhone(body.phone)
  consumeOtp(phone, 'login', body.code)

  return updateDemoDb((db) => {
    const existing = db.users.find((entry) => entry.phone === phone)
    if (existing) return signIn(db, existing)

    const created: DemoUser = {
      id: `user-${Date.now()}`,
      phone,
      fullName: '',
      email: '',
      password: 'none',
      createdAt: new Date().toISOString(),
      addresses: [],
      selectedAddressId: '',
      cart: [],
      wishlistIds: [],
      stockAlertIds: [],
      orders: [],
    }
    db.users.push(created)
    return signIn(db, created, true)
  })
}

export function loginWithPassword(body: { phone?: string; password?: string }) {
  const phone = requirePhone(body.phone)
  const password = body.password ?? ''
  if (!password.trim()) {
    throw new DemoApiError('لطفاً رمز عبور را وارد کنید.', 400)
  }

  return updateDemoDb((db) => {
    const user = db.users.find((entry) => entry.phone === phone)
    if (!user) {
      throw new DemoApiError(
        'حساب کاربری با این شماره یافت نشد. لطفاً از طریق کد یکبارمصرف وارد شوید.',
        401,
      )
    }
    if (user.password === 'none') {
      throw new DemoApiError(
        'برای این حساب هنوز رمز عبور تنظیم نشده است. از طریق کد یکبارمصرف وارد شوید.',
        400,
      )
    }
    if (!matchesPassword(user, password)) {
      throw new DemoApiError('شماره موبایل یا رمز عبور اشتباه است.', 401)
    }
    return signIn(db, user)
  })
}

export function verifyResetOtp(body: { phone?: string; code?: string }) {
  const phone = requirePhone(body.phone)
  consumeOtp(phone, 'reset-password', body.code)
  resetVerifiedAt.set(phone, Date.now())
  return { verified: true, phone }
}

export function resetPassword(body: { phone?: string; newPassword?: string }) {
  const phone = requirePhone(body.phone)
  const password = requireNewPassword(body.newPassword)
  const verifiedAt = resetVerifiedAt.get(phone) ?? 0
  if (verifiedAt + RESET_VERIFIED_WINDOW_MS <= Date.now()) {
    throw new DemoApiError(
      'تأیید کد یکبارمصرف برای بازیابی رمز انجام نشده یا منقضی شده است.',
      400,
    )
  }

  return updateDemoDb((db) => {
    const user = db.users.find((entry) => entry.phone === phone)
    if (!user) throw new DemoApiError('حساب کاربری یافت نشد.', 404)
    user.password = 'custom'
    customPasswords.set(user.id, password)
    resetVerifiedAt.delete(phone)
    return signIn(db, user)
  })
}

export function setPassword(body: {
  newPassword?: string
  currentPassword?: string
}) {
  return updateDemoDb((db) => {
    const user = requireSessionUser(db)
    const password = requireNewPassword(body.newPassword)
    if (
      user.password !== 'none' &&
      body.currentPassword !== undefined &&
      !matchesPassword(user, body.currentPassword)
    ) {
      throw new DemoApiError('رمز عبور فعلی صحیح نیست.', 400)
    }
    user.password = 'custom'
    customPasswords.set(user.id, password)
    return { ok: true, user: toAuthUser(user) }
  })
}

export function logout() {
  updateDemoDb((db) => {
    db.sessionUserId = null
  })
  return { ok: true }
}
