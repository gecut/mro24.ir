import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import {
  authProvider,
  type ValidatedSessionResult,
} from '@/lib/server/auth-provider'
import type { AuthUser } from '@/types/auth'

export const SESSION_COOKIE_NAME = 'mro_session'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
} as const

export function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  return NextResponse.json(body, {
    ...init,
    headers: {
      ...NO_STORE_HEADERS,
      ...(init?.headers ?? {}),
    },
  })
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: string,
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  })
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}

export async function getSessionCookieToken(): Promise<string | undefined> {
  const cookieStore = await cookies()
  return cookieStore.get(SESSION_COOKIE_NAME)?.value
}

/**
 * Validates the current HttpOnly session cookie on the server against data/data.json.
 * Safe to call in both Server Components and Route Handlers.
 */
export async function getServerSession(): Promise<ValidatedSessionResult> {
  const token = await getSessionCookieToken()
  return authProvider.validateSessionToken(token)
}

export type RequireApiSessionResult =
  | { ok: true; user: AuthUser; sessionId: string }
  | { ok: false; response: NextResponse }

/**
 * Guards protected API Route Handlers with server-side session token validation.
 * Automatically clears stale/expired cookies on 401 responses.
 */
export async function requireApiSession(): Promise<RequireApiSessionResult> {
  const token = await getSessionCookieToken()
  const result = await authProvider.validateSessionToken(token)

  if (!result.valid || !result.user || !result.sessionId) {
    const message =
      result.reason === 'expired'
        ? 'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.'
        : 'برای انجام این عملیات باید وارد حساب کاربری خود شوید.'

    const response = noStoreJson(
      {
        message,
        code: result.reason === 'expired' ? 'SESSION_EXPIRED' : 'UNAUTHORIZED',
      },
      { status: 401 },
    )

    if (token) {
      clearSessionCookie(response)
    }

    return { ok: false, response }
  }

  return {
    ok: true,
    user: result.user,
    sessionId: result.sessionId,
  }
}
