import type { NextRequest } from 'next/server'
import { isValidIranPhone, normalizeIranPhone } from '@/lib/phone'
import { toSafeAuthUser } from '@/lib/server/auth-provider'
import { findUserById, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'
import type { UserProfile } from '@/types/user'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  if (!user) {
    return noStoreJson({ message: 'کاربر یافت نشد.' }, { status: 404 })
  }

  const profile: UserProfile = {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
  }

  return noStoreJson({ profile })
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: Partial<UserProfile>
  try {
    body = (await request.json()) as Partial<UserProfile>
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  try {
    const updated = await updateDb((db) => {
      const user = findUserById(db, auth.user.id)
      if (!user) return null

      if (typeof body.fullName === 'string') {
        user.fullName = body.fullName.trim()
      }

      if (typeof body.phone === 'string' && body.phone.trim()) {
        const normalizedPhone = normalizeIranPhone(body.phone)
        if (!isValidIranPhone(normalizedPhone)) {
          throw new Error('INVALID_PHONE')
        }
        const duplicate = db.users.some(
          (other) => other.id !== user.id && other.phone === normalizedPhone,
        )
        if (duplicate) {
          throw new Error('DUPLICATE_PHONE')
        }
        user.phone = normalizedPhone
      }

      if (typeof body.email === 'string') {
        user.email = body.email.trim()
      }

      const profile: UserProfile = {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
      }

      return {
        profile,
        user: toSafeAuthUser(user),
      }
    })

    if (!updated) {
      return noStoreJson({ message: 'کاربر یافت نشد.' }, { status: 404 })
    }

    return noStoreJson(updated)
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_PHONE') {
      return noStoreJson(
        { message: 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.' },
        { status: 400 },
      )
    }
    if (error instanceof Error && error.message === 'DUPLICATE_PHONE') {
      return noStoreJson(
        { message: 'این شماره موبایل قبلاً برای حساب دیگری ثبت شده است.' },
        { status: 409 },
      )
    }
    return noStoreJson({ message: 'خطا در ذخیره پروفایل.' }, { status: 500 })
  }
}
