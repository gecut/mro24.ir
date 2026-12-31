import { match } from "ts-pattern";

import { type ContactChannel, primarySupportChannel } from "@/modules/contact-channels";

import type { LandingData } from "./_data.types";

import { AboutSection } from "./_about.comp";
import { LatestArticlesSection } from "./_articles.comp";
import { BannerSection } from "./_banner.comp";
import { BestSellersSection } from "./_best-sellers.comp";
import { BrandsSection } from "./_brands.comp";
import { CategoriesSection } from "./_categories.comp";
import { composeHome, type HomeSection } from "./_composition.util";
import { FaqSection } from "./_faq.comp";
import { HeroSlider } from "./_hero-slider.comp.client";
import { HeroSection } from "./_hero.comp";
import { OffersSection } from "./_offers.comp.client";
import { FeaturedProductsSection } from "./_products.comp";

type LandingViewProps = { contactChannels: ContactChannel[]; landing: LandingData };

type HomeSectionViewProps = LandingViewProps & { section: HomeSection };

/** One section with its data. The id of each section is its key. */
function HomeSectionView({ contactChannels, landing, section }: HomeSectionViewProps) {
  return match(section)
    .with({ key: "about", variant: "story" }, () => <AboutSection />)
    .with({ key: "brands", variant: "marquee" }, () => <BrandsSection brands={landing.brands} />)
    .with({ key: "categories" }, ({ variant }) => (
      <CategoriesSection categories={landing.categories} variant={variant} />
    ))
    .with({ key: "products" }, ({ variant }) => (
      <FeaturedProductsSection
        categories={landing.categories}
        products={landing.featuredProducts}
        variant={variant}
      />
    ))
    .with({ key: "offers", variant: "carousel" }, () => <OffersSection offers={landing.offers} />)
    .with({ key: "bestSellers" }, ({ variant }) => (
      <BestSellersSection products={landing.bestSellers} variant={variant} />
    ))
    .with({ key: "banner" }, ({ variant }) => (
      <BannerSection image={landing.home.bannerImage} variant={variant} />
    ))
    .with({ key: "articles" }, ({ variant }) => (
      <LatestArticlesSection articles={landing.latestArticles} variant={variant} />
    ))
    .with({ key: "faq", variant: "hub" }, () => (
      <FaqSection
        faqs={landing.faqs}
        supportChannel={primarySupportChannel(contactChannels)}
      />
    ))
    .exhaustive();
}

/** The whole home page from its data: the site and the preview in the panel draw the same. */
export function LandingView({ contactChannels, landing }: LandingViewProps) {
  return (
    // The space at the end keeps a green band clear of the black footer.
    <div className="pb-section flex flex-col">
      {landing.home.slides.length > 0 ? <HeroSlider slides={landing.home.slides} /> : <HeroSection variant={landing.home.heroVariant} />}
      {composeHome(landing).map((section) => (
        <HomeSectionView key={section.key} contactChannels={contactChannels} landing={landing} section={section} />
      ))}
    </div>
  );
}
