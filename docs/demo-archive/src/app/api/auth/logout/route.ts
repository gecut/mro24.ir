import { authProvider } from '@/lib/server/auth-provider'
import {
  clearSessionCookie,
  getSessionCookieToken,
  noStoreJson,
} from '@/lib/server/session'
import type { LogoutResponse } from '@/types/auth'

export async function POST() {
  const token = await getSessionCookieToken()
  await authProvider.revokeSessionToken(token)

  const response = noStoreJson<LogoutResponse>({ ok: true })
  clearSessionCookie(response)
  return response
}
