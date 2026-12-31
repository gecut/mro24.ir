import type { NextRequest } from 'next/server'
import { findUserById, readDb, updateDb } from '@/lib/server/db'
import { noStoreJson, requireApiSession } from '@/lib/server/session'
import type { Address } from '@/types/user'

export async function GET() {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const db = await readDb()
  const user = findUserById(db, auth.user.id)
  const addresses = user?.addresses ?? []
  return noStoreJson({
    addresses,
    selectedAddressId: user?.selectedAddressId || addresses[0]?.id || '',
  })
}

export async function POST(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: Omit<Address, 'id'>
  try {
    body = (await request.json()) as Omit<Address, 'id'>
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  if (!body.city?.trim() || !body.fullAddress?.trim()) {
    return noStoreJson(
      { message: 'شهر و نشانی کامل الزامی است.' },
      { status: 400 },
    )
  }

  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) return null

    const created: Address = {
      ...body,
      id: `addr-${Date.now()}`,
      title: body.title?.trim() || 'آدرس جدید',
      recipientName: body.recipientName?.trim() || user.fullName || 'کاربر مستر اُ',
      phone: body.phone?.trim() || user.phone,
      city: body.city.trim(),
      fullAddress: body.fullAddress.trim(),
    }
    user.addresses.push(created)
    user.selectedAddressId = created.id
    return {
      address: created,
      addresses: user.addresses,
      selectedAddressId: user.selectedAddressId,
    }
  })

  if (!result) {
    return noStoreJson({ message: 'کاربر یافت نشد.' }, { status: 404 })
  }

  return noStoreJson(result, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  let body: { address?: Address; selectedAddressId?: string }
  try {
    body = (await request.json()) as {
      address?: Address
      selectedAddressId?: string
    }
  } catch {
    return noStoreJson({ message: 'بدنه درخواست نامعتبر است.' }, { status: 400 })
  }

  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) {
      return { addresses: [], selectedAddressId: '' }
    }

    if (body.address) {
      user.addresses = user.addresses.map((addr) =>
        addr.id === body.address!.id ? body.address! : addr,
      )
    }
    if (
      typeof body.selectedAddressId === 'string' &&
      user.addresses.some((addr) => addr.id === body.selectedAddressId)
    ) {
      user.selectedAddressId = body.selectedAddressId
    }
    return {
      addresses: user.addresses,
      selectedAddressId: user.selectedAddressId || user.addresses[0]?.id || '',
    }
  })

  return noStoreJson(result)
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiSession()
  if (!auth.ok) return auth.response

  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return noStoreJson({ message: 'شناسه آدرس الزامی است.' }, { status: 400 })
  }

  const result = await updateDb((db) => {
    const user = findUserById(db, auth.user.id)
    if (!user) {
      return { addresses: [], selectedAddressId: '' }
    }

    user.addresses = user.addresses.filter((addr) => addr.id !== id)
    if (user.selectedAddressId === id) {
      user.selectedAddressId = user.addresses[0]?.id ?? ''
    }
    return {
      addresses: user.addresses,
      selectedAddressId: user.selectedAddressId,
    }
  })

  return noStoreJson(result)
}
