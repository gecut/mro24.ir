import {
  clearSessionCookie,
  getServerSession,
  getSessionCookieToken,
  noStoreJson,
} from '@/lib/server/session'
import type { SessionVerifyResponse } from '@/types/auth'

/**
 * Explicit server-side session verification endpoint (used before entering Checkout payment).
 * Checks HttpOnly session token against data/data.json without exposing token details.
 */
export async function GET() {
  const token = await getSessionCookieToken()
  const session = await getServerSession()

  if (!session.valid || !session.user) {
    const response = noStoreJson<SessionVerifyResponse>({
      valid: false,
      user: null,
      reason: session.reason ?? 'missing',
    })
    if (token) {
      clearSessionCookie(response)
    }
    return response
  }

  return noStoreJson<SessionVerifyResponse>({
    valid: true,
    user: session.user,
  })
}
