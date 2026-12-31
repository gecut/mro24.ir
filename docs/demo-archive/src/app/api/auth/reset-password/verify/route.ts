import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson } from '@/lib/server/session'
import type { VerifyResetOtpResponse } from '@/types/auth'

export async function POST(request: NextRequest) {
  let body: { phone?: string; code?: string }
  try {
    body = (await request.json()) as { phone?: string; code?: string }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const result = await authProvider.verifyResetOtp({
      phone: body.phone ?? '',
      code: body.code ?? '',
    })
    return noStoreJson<VerifyResetOtpResponse>(result)
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return noStoreJson({ message: error.message }, { status: error.status })
    }
    return noStoreJson(
      { message: 'خطا در بررسی کد بازیابی رمز.' },
      { status: 500 },
    )
  }
}
