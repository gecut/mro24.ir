import { NextRequest, NextResponse } from 'next/server'
import { readDb, updateDb } from '@/lib/server/db'

export async function GET() {
  const db = await readDb()
  return NextResponse.json({ messages: db.contactMessages })
}

export async function POST(request: NextRequest) {
  let body: { name?: string; phone?: string; message?: string }
  try {
    body = (await request.json()) as {
      name?: string
      phone?: string
      message?: string
    }
  } catch {
    return NextResponse.json(
      { message: 'بدنه درخواست نامعتبر است.' },
      { status: 400 },
    )
  }

  if (!body.name?.trim() || !body.message?.trim()) {
    return NextResponse.json(
      { message: 'لطفاً نام و متن پیام خود را وارد کنید.' },
      { status: 400 },
    )
  }

  const created = await updateDb((db) => {
    const entry = {
      id: `msg-${Date.now()}`,
      name: body.name!.trim(),
      phone: body.phone?.trim() ?? '',
      message: body.message!.trim(),
      createdAt: new Date().toISOString(),
    }
    db.contactMessages.unshift(entry)
    return entry
  })

  return NextResponse.json({ message: created }, { status: 201 })
}
