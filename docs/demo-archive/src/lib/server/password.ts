import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64

export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(plainPassword, salt, KEY_LENGTH).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(
  plainPassword: string,
  storedHash: string | undefined,
): boolean {
  if (!storedHash) return false
  const parts = storedHash.split(':')
  if (parts.length !== 2) return false

  const [salt, originalHex] = parts
  if (!salt || !originalHex) return false

  try {
    const original = Buffer.from(originalHex, 'hex')
    const derived = scryptSync(plainPassword, salt, original.length)
    return (
      original.length === derived.length && timingSafeEqual(original, derived)
    )
  } catch {
    return false
  }
}
