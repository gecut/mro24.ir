import { shopIdentity } from "@repo/schema/content/shop-identity";

import type { SeedRuntime } from "../seed-helpers";

import { recordSeedAction, SEED_CONTEXT, upsertMedia } from "../seed-helpers";
import { seedAssetFilename, seedAssetPath } from "../source-data";

const BANNER = "/images/hero-banner-1.webp";
const SLIDES = 3;

/**
 * The banners, the promotional sentences and the contact details of the approved demo. A real shop starts without them:
 * what it promises and how to reach it is for the owner to write. What staff wrote stays.
 */
export async function seedShowcase(runtime: SeedRuntime): Promise<void> {
  const { admin, payload, summary } = runtime;
  const write = { context: SEED_CONTEXT, overrideAccess: true, user: admin, } as const;
  const [home, contact] = await Promise.all([
    payload.findGlobal({ depth: 0, slug: "home-page", }),
    payload.findGlobal({ depth: 0, slug: "contact-info", }),
  ]);

  if (!home.slides?.length && !home.bandText) {
    const alt = `بنر ${shopIdentity.name}`;
    const { id } = await upsertMedia(runtime, { alt, filePath: seedAssetPath(BANNER), filename: seedAssetFilename(BANNER), });

    await payload.updateGlobal({
      ...write,
      data: {
        _status: "published",
        bandText: "ارسالمونم رایگانه! دیگه چی میخوای ؟",
        slides: Array.from({ length: SLIDES, }, () => ({ alt, image: id, })),
      },
      slug: "home-page",
    });
    recordSeedAction(summary, "global:home-page", "updated");
  }
  if (!contact.phone && !contact.promoTitle) {
    await payload.updateGlobal({
      ...write,
      data: {
        address: "تهران، سعادت‌آباد، خیابان نمونه، پلاک ۰",
        email: "support@example.com",
        hours: "همه‌روزه از ۸ صبح تا ۲۲ شب",
        phone: "02100000000",
        promoText: `اقلام لبنی، میوه دست‌چین و خواربار ${shopIdentity.name} را با بسته‌بندی استاندارد و تحویل سریع زیر ۲ ساعت درب منزل تحویل بگیرید.`,
        promoTitle: "خرید تازه روزانه با ۱۰٪ تخفیف ویژه سفارش شما",
      },
      slug: "contact-info",
    });
    recordSeedAction(summary, "global:contact-info", "updated");
  }
}
