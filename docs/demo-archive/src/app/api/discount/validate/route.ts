import { NextRequest, NextResponse } from 'next/server'

const PROMO_CODES: Record<string, { percent: number; description: string }> = {
  MRO10: {
    percent: 10,
    description: '۱۰٪ تخفیف روی مبلغ سفارش شما محاسبه گردید.',
  },
}

export async function POST(request: NextRequest) {
  let body: { code?: string; subtotal?: number }
  try {
    body = (await request.json()) as { code?: string; subtotal?: number }
  } catch {
    return NextResponse.json(
      { message: 'بدنه درخواست نامعتبر است.' },
      { status: 400 },
    )
  }

  const normalizedCode = (body.code ?? '').trim().toUpperCase()
  const subtotal = Math.max(0, Number(body.subtotal ?? 0))
  const promo = PROMO_CODES[normalizedCode]

  if (!promo) {
    return NextResponse.json(
      {
        valid: false,
        discountAmount: 0,
        message: 'لطفاً کد معتبر وارد کنید (مثلاً MRO10).',
      },
      { status: 400 },
    )
  }

  return NextResponse.json({
    valid: true,
    code: normalizedCode,
    percent: promo.percent,
    discountAmount: Math.round((subtotal * promo.percent) / 100),
    description: promo.description,
  })
}
