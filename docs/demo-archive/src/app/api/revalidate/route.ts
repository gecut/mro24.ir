import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

interface RevalidateRequestBody {
  /** مسیر مستقیم برای بازاعتبارسنجی (مثلاً "/articles" یا "/products") */
  path?: string
  /** نوع مسیر برای الگوهای داینامیک مانند "/articles/[slug]" یا "/products/[slug]" */
  type?: 'page' | 'layout'
  /** میانبر بازاعتبارسنجی رویدادمحور محصولات */
  productSlug?: string
  /** میانبر بازاعتبارسنجی رویدادمحور مقالات */
  articleSlug?: string
  /** بازاعتبارسنجی صفحه خانه برای همگام‌سازی بخش محصولات/مقالات */
  includeHome?: boolean
  /** بازاعتبارسنجی تمام صفحات جزئیات مقالات برای آپدیت «سایر مقالات پیشنهادی» */
  includeRelatedArticles?: boolean
}

function isValidSlug(slug: string): boolean {
  return slug.length > 0 && !slug.includes('/') && !slug.includes('..')
}

function getRequestSecret(request: NextRequest): string | null {
  const headerSecret = request.headers.get('x-revalidate-secret')
  if (headerSecret) {
    return headerSecret
  }

  const authHeader = request.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim()
  }

  return null
}

function isValidPathType(type: unknown): type is 'page' | 'layout' {
  return type === 'page' || type === 'layout'
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATE_SECRET
  if (!expectedSecret) {
    return NextResponse.json(
      { revalidated: false, message: 'REVALIDATE_SECRET تنظیم نشده است.' },
      { status: 500 },
    )
  }

  const providedSecret = getRequestSecret(request)
  if (!providedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json(
      { revalidated: false, message: 'دسترسی غیرمجاز است.' },
      { status: 401 },
    )
  }

  let body: RevalidateRequestBody
  try {
    body = (await request.json()) as RevalidateRequestBody
  } catch {
    return NextResponse.json(
      { revalidated: false, message: 'بدنه درخواست JSON معتبر نیست.' },
      { status: 400 },
    )
  }

  const revalidatedPaths: string[] = []

  if (typeof body.productSlug === 'string' && body.productSlug.trim().length > 0) {
    const slug = body.productSlug.trim()
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { revalidated: false, message: 'مقدار productSlug معتبر نیست.' },
        { status: 400 },
      )
    }

    const productPath = `/products/${slug}`
    revalidatePath(productPath)
    revalidatedPaths.push(productPath)

    revalidatePath('/products')
    revalidatedPaths.push('/products')

    if (body.includeHome !== false) {
      revalidatePath('/')
      revalidatedPaths.push('/')
    }
  } else if (
    typeof body.articleSlug === 'string' &&
    body.articleSlug.trim().length > 0
  ) {
    const slug = body.articleSlug.trim()
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { revalidated: false, message: 'مقدار articleSlug معتبر نیست.' },
        { status: 400 },
      )
    }

    const articlePath = `/articles/${slug}`
    revalidatePath(articlePath)
    revalidatedPaths.push(articlePath)

    revalidatePath('/articles')
    revalidatedPaths.push('/articles')

    if (body.includeHome !== false) {
      revalidatePath('/')
      revalidatedPaths.push('/')
    }

    if (body.includeRelatedArticles) {
      revalidatePath('/articles/[slug]', 'page')
      revalidatedPaths.push('/articles/[slug] (page)')
    }
  } else if (typeof body.path === 'string' && body.path.startsWith('/')) {
    if (body.type !== undefined && !isValidPathType(body.type)) {
      return NextResponse.json(
        { revalidated: false, message: 'مقدار type باید page یا layout باشد.' },
        { status: 400 },
      )
    }

    if (body.type) {
      revalidatePath(body.path, body.type)
      revalidatedPaths.push(`${body.path} (${body.type})`)
    } else {
      revalidatePath(body.path)
      revalidatedPaths.push(body.path)
    }
  } else {
    return NextResponse.json(
      {
        revalidated: false,
        message:
          'ارسال productSlug، articleSlug یا path معتبر (شروع با "/") الزامی است.',
      },
      { status: 400 },
    )
  }

  return NextResponse.json({
    revalidated: true,
    paths: revalidatedPaths,
    timestamp: Date.now(),
  })
}
