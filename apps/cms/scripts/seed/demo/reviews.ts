import { shopIdentity } from "@repo/schema/content/shop-identity";

import { reviewHandlers } from "@/modules/reviews";
import { relationId } from "@/shared/lib";

import type { SeedRuntime } from "../seed-helpers";
import type { DemoShop } from "./orders";

import { daysBefore, recordSeedAction, requiredMapValue, requiredSeedValue, SEED_CONTEXT } from "../seed-helpers";
import { calls } from "./operation-calls";
import { demoProducts as p } from "./order-scenarios";
import { playStory } from "./shop-story";

type DemoReview = {
  body: string
  buyer: string
  /** Days before the run, always after the delivery of the buyer's order. */
  day: number
  rating: number
  slug: string
  /** Nothing means that the review still waits for the shop. */
  decision?: "approved" | "rejected"
};

const reviews: readonly DemoReview[] = [
  { body: "کف حوله‌ای‌اش در گرما هم عرق نمی‌کند. برای کل خانواده خریدم و همه راضی‌اند.", buyer: "+989130000001", day: 51.2, decision: "approved", rating: 5, slug: p.socks, },
  { body: "محکم است و زود سر هم می‌شود. روبانش کمی نازک بود ولی قشنگ بسته شد.", buyer: "+989130000001", day: 50.4, decision: "approved", rating: 4, slug: p.giftBox, },
  { body: "رنگش دقیقاً مثل عکس بود و روی دست خوب می‌نشیند.", buyer: "+989350000021", day: 45.3, decision: "approved", rating: 5, slug: p.watch, },
  { body: "به سه شکل بسته می‌شود و جای زیادی در کیف نمی‌گیرد. کاش رنگ روشن‌تر هم داشت.", buyer: "+989350000021", day: 44.8, decision: "approved", rating: 4, slug: p.scarf, },
  { body: "برای تور کوه‌نوردی دوازده تا گرفتیم. جادار است و بندهایش شانه را نمی‌زند.", buyer: "+989150000031", day: 42.6, decision: "approved", rating: 5, slug: p.backpack, },
  { body: "خوش‌دست است و چای را گرم نگه می‌دارد. لعابش هم لک نمی‌گیرد.", buyer: "+989130000007", day: 33.7, decision: "approved", rating: 5, slug: p.mug, },
  { body: "دخترم خیلی دوستش دارد. نوک مدادها زود نمی‌شکند.", buyer: "+989130000007", day: 33.1, decision: "approved", rating: 4, slug: p.pencils, },
  { body: "جادار است ولی دسته‌هایش برای شانه من کمی بلند بود.", buyer: "+989130000008", day: 30.5, decision: "approved", rating: 3, slug: p.tote, },
  { body: "جنس نرمی دارد و بعد از شستن رنگ نداد.", buyer: "+989130000008", day: 30.2, decision: "approved", rating: 5, slug: p.scarf, },
  { body: "زیره یکی از کفش‌ها جدا شد. فروشگاه پولش را برگرداند، ولی انتظار داشتم از اول سالم باشد.", buyer: "+989130000010", day: 16.3, decision: "approved", rating: 2, slug: p.sneakers, },
  { body: "برای آشپزخانه محل کار گرفتیم. سنگین و محکم است و روی هم جا می‌گیرد.", buyer: "+989120000011", day: 19.4, decision: "approved", rating: 4, slug: p.bowl, },
  { body: "برای کلاس بچه‌ها خریدم. کاغذش ضخیم است و جوهر پس نمی‌دهد.", buyer: "+989130000006", day: 13.8, decision: "approved", rating: 5, slug: p.notebook, },
  { body: "لعابش خیلی خوش‌رنگ است. هدیه دادم و پسندید.", buyer: "+989150000031", day: 7.6, decision: "approved", rating: 5, slug: p.vase, },
  { body: "کیفیتش خوب است، فقط بسته‌بندی کمی له شده بود.", buyer: "+989130000007", day: 11.2, decision: "approved", rating: 4, slug: p.watch, },
  { body: "برای خرید ارزان‌تر به صفحه من سر بزنید.", buyer: "+989130000008", day: 3.7, decision: "rejected", rating: 1, slug: p.sneakers, },
  { body: "سه رنگش را گرفتم و هر سه خوش‌رنگ است. فقط کاش اندازه بزرگ‌تر هم بود.", buyer: "+989130000009", day: 1.4, rating: 4, slug: p.mug, },
  { body: "تا می‌شود و در جیب جا می‌گیرد. از نمونه قبلی که داشتم سبک‌تر است.", buyer: "+989130000005", day: 0.8, rating: 5, slug: p.sunglasses, },
  { body: "زیپ‌هایش روان است و باران سبک را رد نکرد.", buyer: "+989130000010", day: 0.3, rating: 5, slug: p.backpack, },
];

/** The words of the approved demo about the shop. All of them stand on the home page. */
const testimonials: readonly { authorName: string; body: string; city: string; day: number; rating: number }[] = [
  { authorName: "نیلوفر احمدی", body: "شیر و ماست کاملاً خنک و با بسته‌بندی زنجیره سرد به دستم رسید. تاریخ تولید همه اقلام مال همان روز بود و ارسال کمتر از یک ساعت طول کشید.", city: "تهران، سعادت‌آباد", day: 2, rating: 5, },
  { authorName: "امیرحسین مرادی", body: `بزرگ‌ترین مزیت ${shopIdentity.name} تک‌فروشنده بودنش است؛ همه خریدهای هایپرمارکتی در یک بسته مرتب و بدون مغایرت قیمت یا کم‌وکاستی تحویل می‌شود.`, city: "تهران، ونک", day: 4, rating: 5, },
  { authorName: "زهرا کریمی", body: "میوه‌های دست‌چین و سبزیجات واقعاً تازه بودند. قیمت آفرهای موقت خیلی به‌صرفه است و رابط کاربری سایت خرید را خیلی سریع کرده.", city: "تهران، شهرک غرب", day: 7, rating: 5, },
  { authorName: "پویا شریفی", body: "زعفران و حبوبات بسته‌بندی بسیار شکیل و تمیزی داشتند. پیگیری لحظه‌ای وضعیت سفارش از داشبورد دقیق و بی‌دردسر است.", city: "کرج، مهرشهر", day: 8, rating: 5, },
  { authorName: "مهدیه کاظمی", body: "پیک طبق بازه انتخابی دقیق سر وقت رسید و با وجود ترافیک، بستنی و لبنیات بدون ذره‌ای آب‌شدگی تحویل داده شد.", city: "تهران، پاسداران", day: 14, rating: 4, },
  { authorName: "سعید جلالی", body: "برای خریدهای هفتگی خانه همیشه از همین فروشگاه سفارش می‌دهم؛ کیفیت یکنواخت و قیمت شفافش خیال آدم را راحت می‌کند.", city: "تهران، جردن", day: 21, rating: 5, },
];

async function isWritten(runtime: SeedRuntime, body: string): Promise<boolean> {
  return (await runtime.payload.count({ collection: "reviews", overrideAccess: true, where: { body: { equals: body, }, }, })).totalDocs > 0;
}

/** The delivered order in which the buyer got the product. */
async function orderOf(runtime: SeedRuntime, customerId: number, productId: number): Promise<number> {
  const { docs } = await runtime.payload.find({
    collection: "order-items",
    depth: 0,
    limit: 1,
    overrideAccess: true,
    sort: "id",
    where: { product: { equals: productId, }, "order.customer": { equals: customerId, }, "order.status": { equals: "delivered", }, },
  });

  return relationId(requiredSeedValue(docs[0], `the order of product ${productId}`).order);
}

/** Buyers write about what they got, and the support reads most of it by the next day. */
async function seedOrderReviews(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const { body, buyer, day, decision, rating, slug } of reviews) {
    if (await isWritten(runtime, body)) continue;
    const customer = requiredMapValue(shop.customersByPhone, buyer);
    const orderId = await orderOf(runtime, customer.id, requiredMapValue(shop.catalog.productsBySlug, slug).id);

    await playStory(runtime, shop, async (story) => {
      const { id: reviewId } = await story.asCustomer(daysBefore(runtime.now, day), customer, (req) => reviewHandlers.submitForOrder({
        ...calls.submitOrderReview,
        input: { body, customerId: customer.id, orderId, rating, },
        req,
      }));

      if (!decision) return;
      await story.asStaff(daysBefore(runtime.now, day - 0.7), shop.support, (req) => reviewHandlers.moderate({
        ...calls.moderateReview,
        input: { reviewId, status: decision, },
        req,
      }));
    });
    recordSeedAction(runtime.summary, "reviews", "created");
  }
}

/** Visitors write on the home page; the support approves each text and puts it there. */
async function seedTestimonials(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const { day, ...input } of testimonials) {
    if (await isWritten(runtime, input.body)) continue;
    await playStory(runtime, shop, async (story) => {
      await story.asApi(daysBefore(runtime.now, day), (req) => reviewHandlers.submitForShop({ ...calls.submitShopReview, input, req, }));
      await story.asStaff(daysBefore(runtime.now, day - 0.4), shop.support, async (req) => {
        const { docs } = await req.payload.find({ collection: "reviews", depth: 0, limit: 1, req, where: { body: { equals: input.body, }, }, });
        const reviewId = requiredSeedValue(docs[0], "the review that was just written").id;

        await reviewHandlers.moderate({ ...calls.moderateReview, input: { reviewId, status: "approved", }, req, });
        await req.payload.update({ collection: "reviews", context: SEED_CONTEXT, data: { showOnHome: true, }, id: reviewId, overrideAccess: false, req, });
      });
    });
    recordSeedAction(runtime.summary, "reviews", "created");
  }
}

export async function seedReviews(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  await seedOrderReviews(runtime, shop);
  await seedTestimonials(runtime, shop);
  shop.clock.moveTo(runtime.now);
}
