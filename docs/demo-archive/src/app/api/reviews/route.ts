import { NextRequest, NextResponse } from 'next/server'
import type { CustomerReview } from '@/data/home'
import { readDb, updateDb } from '@/lib/server/db'

export async function GET() {
  const db = await readDb()
  return NextResponse.json({ reviews: db.testimonials })
}

export async function POST(request: NextRequest) {
  let body: {
    author?: string
    city?: string
    rating?: number
    comment?: string
  }
  try {
    body = (await request.json()) as {
      author?: string
      city?: string
      rating?: number
      comment?: string
    }
  } catch {
    return NextResponse.json(
      { message: 'بدنه درخواست نامعتبر است.' },
      { status: 400 },
    )
  }

  if (!body.author?.trim() || !body.comment?.trim()) {
    return NextResponse.json(
      { message: 'لطفاً نام و متن نظر خود را وارد کنید.' },
      { status: 400 },
    )
  }

  const rating = Math.min(5, Math.max(1, Number(body.rating ?? 5)))

  const result = await updateDb((db) => {
    const created: CustomerReview = {
      id: `rev-user-${Date.now()}`,
      author: body.author!.trim(),
      city: body.city?.trim() || 'مشتری مستر اُ',
      rating,
      date: 'هم‌اکنون',
      comment: body.comment!.trim(),
    }
    db.testimonials.unshift(created)
    return {
      review: created,
      reviews: db.testimonials,
    }
  })

  return NextResponse.json(result, { status: 201 })
}
