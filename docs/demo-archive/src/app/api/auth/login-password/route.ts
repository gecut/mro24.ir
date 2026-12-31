import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson, setSessionCookie } from '@/lib/server/session'
import type { AuthSuccessResponse } from '@/types/auth'

export async function POST(request: NextRequest) {
  let body: { phone?: string; password?: string }
  try {
    body = (await request.json()) as { phone?: string; password?: string }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const issued = await authProvider.loginWithPassword({
      phone: body.phone ?? '',
      password: body.password ?? '',
    })

    const response = noStoreJson<AuthSuccessResponse>({
      authenticated: true,
      user: issued.user,
      isNewUser: false,
    })
    setSessionCookie(response, issued.sessionToken, issued.expiresAt)
    return response
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return noStoreJson({ message: error.message }, { status: error.status })
    }
    return noStoreJson(
      { message: 'خطا در ورود به حساب کاربری.' },
      { status: 500 },
    )
  }
}
