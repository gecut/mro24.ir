import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson, setSessionCookie } from '@/lib/server/session'
import type { AuthSuccessResponse } from '@/types/auth'

export async function POST(request: NextRequest) {
  let body: { phone?: string; code?: string }
  try {
    body = (await request.json()) as { phone?: string; code?: string }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const issued = await authProvider.verifyOtp({
      phone: body.phone ?? '',
      code: body.code ?? '',
    })

    const response = noStoreJson<AuthSuccessResponse>({
      authenticated: true,
      user: issued.user,
      isNewUser: issued.isNewUser,
    })
    setSessionCookie(response, issued.sessionToken, issued.expiresAt)
    return response
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return noStoreJson({ message: error.message }, { status: error.status })
    }
    return noStoreJson(
      { message: 'خطا در بررسی کد تایید. لطفاً دوباره تلاش کنید.' },
      { status: 500 },
    )
  }
}
