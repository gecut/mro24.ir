import { ArticlesCarousel } from "@/modules/articles";
import { CategoryShowcase, ProductShelf } from "@/modules/catalog";
import { ShopReviewForm, Testimonials } from "@/modules/reviews";
import { BRAND_NAME } from "@/shared/lib";
import { CmsRichText, SectionHeading } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { FaqSection } from "./_faq.comp.client";
import { HeroSection } from "./_hero.comp.client";
import { OffersSection } from "./_offers.comp.client";
import { ShelvesSection } from "./_shelves.comp.client";

function BandSection({ text }: { text: string }) {
  return (
    <section aria-label={`داستان فروشگاه ${BRAND_NAME}`} className="section-animate w-full bg-orange-400">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 md:py-6 lg:py-7">
        <h2 className="text-center text-xl font-black leading-snug text-background sm:text-[clamp(1.375rem,1.5vw+0.85rem,1.875rem)]">
          {text}
        </h2>
      </div>
    </section>
  );
}

function BestSellersSection({ products }: { products: LandingData["bestSellers"] }) {
  return (
    <section aria-label="محصولات پرفروش اخیر" className="section-animate mx-auto max-w-7xl space-y-6">
      <div className="px-4 sm:px-6">
        <SectionHeading actionHref="/shop/results?sort=best-selling" actionLabel="همه پرفروش‌ها" title="محصولات پرفروش اخیر" />
      </div>
      <ProductShelf products={products} />
    </section>
  );
}

function ArticlesSection({ articles }: { articles: LandingData["latestArticles"] }) {
  const title = `مجله و مقالات ${BRAND_NAME}`;

  return (
    <section aria-label={title} className="section-animate mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
      <SectionHeading actionHref="/blogs" actionLabel="همه مقالات" title={title} />
      <ArticlesCarousel articles={articles} label={`کروسل ${title}`} />
    </section>
  );
}

/** The whole home page from its data: the site and the preview in the panel draw the same. A section without content is left out. */
export function LandingView({ landing }: { landing: LandingData }) {
  const { bestSellers, categories, faqs, firstShelf, home, latestArticles, offers, testimonials } = landing;

  return (
    <div className="space-y-8 pb-6 md:space-y-12 lg:space-y-16">
      <h1 className="sr-only">هایپرمارکت {BRAND_NAME}</h1>
      <HeroSection slides={home.slides} />
      {categories.length > 0 ? <CategoryShowcase categories={categories} /> : null}
      <OffersSection offers={offers} />
      <ShelvesSection categories={categories} firstShelf={firstShelf} />
      {home.bandText ? <BandSection text={home.bandText} /> : null}
      {bestSellers.length > 0 ? <BestSellersSection products={bestSellers} /> : null}
      {latestArticles.length > 0 ? <ArticlesSection articles={latestArticles} /> : null}
      <div className="space-y-12 md:space-y-14 lg:space-y-16">
        <Testimonials reviews={testimonials} />
        <FaqSection items={faqs.map(({ answer, id, question }) => ({ answer: <CmsRichText data={answer} />, id, question }))} />
        <ShopReviewForm />
      </div>
    </div>
  );
}
