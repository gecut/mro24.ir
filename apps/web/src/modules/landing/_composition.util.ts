import { match, P } from "ts-pattern";

import type { LandingData } from "./_data.types";

export type HomeSection = LandingData["home"]["sections"][number];

/** Two logos do not make a moving row. */
const minimumBrandCount = 3;

/** Whether the section has enough to show. The sections of our own texts and pictures always have. */
function hasContent({ key }: HomeSection, landing: LandingData): boolean {
  return match(key)
    .with("brands", () => landing.brands.length >= minimumBrandCount)
    .with("categories", () => landing.categories.length > 0)
    .with("offers", () => landing.offers.length > 0)
    .with("bestSellers", () => landing.bestSellers.length > 0)
    .with("products", () => landing.featuredProducts.length > 0)
    .with("articles", () => landing.latestArticles.length > 0)
    .with("faq", () => landing.faqs.length > 0)
    .with(P.union("about", "banner"), () => true)
    .exhaustive();
}

/** What the home page draws, in the order of staff: a section without content leaves the page. */
export function composeHome(landing: LandingData): HomeSection[] {
  return landing.home.sections.filter((section) => hasContent(section, landing));
}
