export const OTP_LENGTH = 4
export const DEFAULT_RESEND_SECONDS = 120
export const MIN_PASSWORD_LENGTH = 6
export const IRAN_MOBILE_REGEX = /^09\d{9}$/
export const OTP_INPUT_PATTERN = '^[0-9۰-۹٠-٩]+$'

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const

/**
 * Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII digits (0-9).
 */
export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (char) => String(char.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (char) => String(char.charCodeAt(0) - 0x0660))
}

/**
 * Converts ASCII digits (0-9) to Persian digits (۰-۹) for display.
 */
export function toPersianDigits(value: string): string {
  return value.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)])
}

/**
 * Normalizes an Iranian mobile number (handles +98, 0098, 98, Persian/Arabic digits).
 */
export function normalizeIranPhone(raw: string): string {
  let digits = toEnglishDigits(raw).replace(/\D/g, '')

  if (digits.startsWith('0098') && digits.length >= 14) {
    digits = `0${digits.slice(4)}`
  } else if (digits.startsWith('98') && digits.length >= 12) {
    digits = `0${digits.slice(2)}`
  } else if (digits.length === 10 && digits.startsWith('9')) {
    digits = `0${digits}`
  }

  return digits.slice(0, 11)
}

export function isValidIranPhone(phone: string): boolean {
  return IRAN_MOBILE_REGEX.test(normalizeIranPhone(phone))
}

export function formatIranPhone(digits: string): string {
  const clean = toEnglishDigits(digits).replace(/\D/g, '').slice(0, 11)
  const grouped =
    clean.length <= 4
      ? clean
      : clean.length <= 7
        ? `${clean.slice(0, 4)} ${clean.slice(4)}`
        : `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`
  return toPersianDigits(grouped)
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return toPersianDigits(
    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
  )
}

/**
 * Ensures redirect paths stay strictly internal to prevent open-redirect vulnerabilities.
 */
export function sanitizeRedirectPath(
  path: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!path) return fallback
  const trimmed = path.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback
  }
  if (trimmed === '/auth' || trimmed.startsWith('/auth?')) {
    return fallback
  }
  return trimmed
}
