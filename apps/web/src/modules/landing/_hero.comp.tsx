import { cn } from "@heroui/styles";
import { match } from "ts-pattern";

import type { LandingData } from "./_data.types";

import { HeroContent } from "./_hero-content.comp";
import { HeroCutouts } from "./_hero-cutouts.comp";

export type HeroSectionProps = { variant: HeroVariant };

type HeroVariant = LandingData["home"]["heroVariant"];

type HeroGeometry = { copy: string; panel: string };

function heroGeometry(variant: HeroVariant): HeroGeometry {
  return match(variant)
    .with("full", () => ({ copy: "pt-10 pb-56 lg:py-16", panel: "landing-hero-min-height" }))
    .with("compact", () => ({ copy: "pt-8 pb-36 lg:py-16", panel: "" }))
    .exhaustive();
}

/**
 * The hero of a shop without slides: the words on a rounded green panel, with a cutout floating in on each side. Below lg
 * the bottom padding keeps a band free where the cutouts float, so they never cover the headline; from lg they stand
 * beside it. `compact` has no height of its own: the words set it.
 */
export function HeroSection({ variant }: HeroSectionProps) {
  const geometry = heroGeometry(variant);

  return (
    <section className="site-container pt-header-clear" data-landing-hero="">
      <div className={cn("bg-accent text-accent-foreground focus-on-accent rounded-surface relative isolate flex flex-col overflow-hidden", geometry.panel)}>
        <HeroCutouts variant={variant} />
        <div className={cn("relative z-10 flex flex-1 flex-col justify-center px-5", geometry.copy)}>
          <HeroContent variant={variant} />
        </div>
      </div>
    </section>
  );
}
