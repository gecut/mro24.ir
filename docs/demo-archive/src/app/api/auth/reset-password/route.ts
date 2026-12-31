import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson, setSessionCookie } from '@/lib/server/session'
import type { AuthSuccessResponse } from '@/types/auth'

export async function POST(request: NextRequest) {
  let body: { phone?: string; newPassword?: string }
  try {
    body = (await request.json()) as { phone?: string; newPassword?: string }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const issued = await authProvider.resetPassword({
      phone: body.phone ?? '',
      newPassword: body.newPassword ?? '',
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
      { message: 'خطا در ثبت رمز عبور جدید.' },
      { status: 500 },
    )
  }
}
