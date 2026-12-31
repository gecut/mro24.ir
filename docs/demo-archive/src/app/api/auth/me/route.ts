import {
  clearSessionCookie,
  getServerSession,
  getSessionCookieToken,
  noStoreJson,
} from '@/lib/server/session'
import type { AuthMeResponse } from '@/types/auth'

export async function GET() {
  const token = await getSessionCookieToken()
  const session = await getServerSession()

  if (!session.valid || !session.user) {
    const response = noStoreJson<AuthMeResponse>({
      authenticated: false,
      user: null,
    })
    if (token) {
      clearSessionCookie(response)
    }
    return response
  }

  return noStoreJson<AuthMeResponse>({
    authenticated: true,
    user: session.user,
  })
}
