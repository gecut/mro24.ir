import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson } from '@/lib/server/session'
import type { OtpPurpose } from '@/types/auth'

export async function POST(request: NextRequest) {
  let body: { phone?: string; purpose?: OtpPurpose }
  try {
    body = (await request.json()) as { phone?: string; purpose?: OtpPurpose }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  const purpose: OtpPurpose =
    body.purpose === 'reset-password' ? 'reset-password' : 'login'

  try {
    const result = await authProvider.requestOtp({
      phone: body.phone ?? '',
      purpose,
    })
    return noStoreJson(result)
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return noStoreJson({ message: error.message }, { status: error.status })
    }
    return noStoreJson(
      { message: 'خطا در ارسال کد تایید. لطفاً دوباره تلاش کنید.' },
      { status: 500 },
    )
  }
}
