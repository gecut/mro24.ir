import type { NextRequest } from 'next/server'
import { authProvider, AuthServiceError } from '@/lib/server/auth-provider'
import { noStoreJson, requireApiSession } from '@/lib/server/session'
import type { SetPasswordResponse } from '@/types/auth'

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { newPassword?: string; currentPassword?: string }
  try {
    body = (await request.json()) as {
      newPassword?: string
      currentPassword?: string
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const user = await authProvider.setPassword({
      userId: auth.user.id,
      newPassword: body.newPassword ?? '',
      currentPassword: body.currentPassword,
    })

    return noStoreJson<SetPasswordResponse>({ ok: true, user })
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return noStoreJson({ message: error.message }, { status: error.status })
    }
    return noStoreJson(
      { message: 'خطا در ذخیره رمز عبور.' },
      { status: 500 },
    )
  }
}
