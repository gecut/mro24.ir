import { shopIdentity } from "@repo/schema/content/shop-identity";

import type { SeedCatalog } from "./catalog";
import type { SeedClock } from "./seed-clock";
import type { SeedRuntime } from "./seed-helpers";
import type { SourceBlogPost } from "./source-data";

import { richTextFromBlogBlocks, richTextFromParagraphs } from "./rich-text";
import { daysBefore, requiredMapValue, requiredSeedValue, upsert } from "./seed-helpers";

/** The articles went out one by one: the newest two days before the run, and one every nine days before that. */
const NEWEST_ARTICLE_DAYS = 2;
const ARTICLE_INTERVAL_DAYS = 9;

const articleCategorySlugs: Record<string, string> = {
  "ایده و چیدمان": "ideas",
  "راهنمای خرید": "buying-guides",
  "نگهداری": "care",
};

/** The questions of the approved demo. */
const faqItems = [
  [
    `حداقل زمان ارسال سفارش‌های ${shopIdentity.name} چقدر است؟`,
    "در حالت ارسال فوری هایپرمارکتی، سفارش شما بین ۱ تا ۲ ساعت و در ارسال عادی در بازه انتخابی همان روز تحویل داده می‌شود.",
  ],
  [
    "آیا اقلام یخچالی و لبنیات در زنجیره سرد ارسال می‌شوند؟",
    "بله، تمامی اقلام یخچالی، لبنیات و محصولات پروتئینی در باکس‌های عایق حرارتی همراه با پک خنک‌کننده ارسال می‌شوند.",
  ],
  [
    `چرا ${shopIdentity.name} فروشگاه تک‌فروشنده است؟`,
    "در مدل تک‌فروشنده تمامی کالاها مستقیماً توسط یک انبار واحد تأمین، قیمت‌گذاری و ارسال می‌شوند تا کیفیت، موجودی و زمان تحویل یکپارچه و مطمئن باشد.",
  ],
  [
    "اگر در مرحله تسویه‌حساب کالایی را فراموش کردم چه کار کنم؟",
    "در صفحه تسویه‌حساب بخشی برای پیشنهاد کالاهای مشابه و پرکاربرد قرار داده شده است تا پیش از پرداخت بتوانید سریعاً به سفارش خود اضافه کنید.",
  ],
] as const;

/** Articles and the questions. What the staff take off the site stays off it on a later run. */
export async function seedContent(
  runtime: SeedRuntime,
  clock: SeedClock,
  posts: SourceBlogPost[],
  mediaByPath: SeedCatalog["mediaByPath"],
): Promise<void> {
  await seedArticles(runtime, clock, posts, mediaByPath);

  for (const [sortOrder, [question, answer]] of faqItems.entries()) {
    await upsert(
      runtime,
      "faqs",
      { question: { equals: question, }, },
      { answer: richTextFromParagraphs([answer]), question, sortOrder, },
      { published: true, },
    );
  }
}

async function seedArticles(
  runtime: SeedRuntime,
  clock: SeedClock,
  posts: SourceBlogPost[],
  mediaByPath: SeedCatalog["mediaByPath"],
): Promise<void> {
  const categories = new Map<string, number>();

  for (const title of new Set(posts.map((post) => post.category))) {
    const category = await upsert(
      runtime,
      "article-categories",
      { title: { equals: title, }, },
      {
        description: `مقاله‌ها و راهنماهای ${shopIdentity.name} در موضوع ${title}.`,
        slug: requiredSeedValue(articleCategorySlugs[title], `the slug of the article category ${title}`),
        slugLock: false,
        title,
      },
      { active: true, },
    );
    categories.set(title, category.id);
  }

  for (const [index, post] of posts.entries()) {
    // The collection stamps the publication with the time of the save.
    clock.moveTo(daysBefore(runtime.now, NEWEST_ARTICLE_DAYS + index * ARTICLE_INTERVAL_DAYS));
    await upsert(
      runtime,
      "articles",
      { slug: { equals: post.slug, }, },
      {
        category: requiredMapValue(categories, post.category),
        content: richTextFromBlogBlocks(post.blocks),
        excerpt: post.excerpt,
        featuredImage: requiredMapValue(mediaByPath, post.cover.src).id,
        hashtags: [post.category.replaceAll(" ", "_")],
        seoDescription: post.excerpt.slice(0, 170).trimEnd(),
        seoTitle: post.title.slice(0, 70).trimEnd(),
        slug: post.slug,
        slugLock: false,
        title: post.title,
      },
      { _status: "published", author: runtime.admin?.id ?? null, featured: index === 0, },
    );
  }
  clock.moveTo(runtime.now);
}
