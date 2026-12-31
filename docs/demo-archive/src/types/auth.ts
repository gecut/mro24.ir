export type OtpPurpose = 'login' | 'reset-password'

/**
 * Client-safe authenticated user representation.
 * Never includes session tokens, secrets, or password hashes.
 */
export interface AuthUser {
  id: string
  phone: string
  fullName: string
  email?: string
  hasPassword: boolean
  isProfileComplete: boolean
  createdAt: string
}

export interface AuthMeResponse {
  authenticated: boolean
  user: AuthUser | null
}

export interface SessionVerifyResponse {
  valid: boolean
  user: AuthUser | null
  reason?: 'missing' | 'invalid' | 'expired'
}

export interface RequestOtpPayload {
  phone: string
  purpose?: OtpPurpose
}

export interface RequestOtpResponse {
  ok: true
  phone: string
  purpose: OtpPurpose
  expiresInSeconds: number
  resendAfterSeconds: number
  hasPassword: boolean
  isRegistered: boolean
  /**
   * Mock SMS preview code for local/demo testing only.
   * Never a session token and omitted when connected to a real SMS gateway.
   */
  mockOtpHint?: string
}

export interface VerifyOtpPayload {
  phone: string
  code: string
}

export interface AuthSuccessResponse {
  authenticated: true
  user: AuthUser
  isNewUser: boolean
}

export interface PasswordLoginPayload {
  phone: string
  password: string
}

export interface VerifyResetOtpPayload {
  phone: string
  code: string
}

export interface VerifyResetOtpResponse {
  verified: true
  phone: string
}

export interface ResetPasswordPayload {
  phone: string
  newPassword: string
}

export interface SetPasswordPayload {
  newPassword: string
  currentPassword?: string
}

export interface SetPasswordResponse {
  ok: true
  user: AuthUser
}

export interface LogoutResponse {
  ok: true
}

export interface AuthModalOptions {
  reason?: string
  redirectTo?: string
  initialPhone?: string
  onAuthenticated?: (result: { user: AuthUser; isNewUser: boolean }) => void
}
