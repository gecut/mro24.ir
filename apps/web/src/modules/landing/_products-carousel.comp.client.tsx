"use client";

import type { ReactNode } from "react";

import { BleedCarousel } from "./_bleed-carousel.comp.client";

type ProductsCarouselProps = {
  ariaLabel?: string;
  children: ReactNode;
};

export function ProductsCarousel({ ariaLabel = "اسلایدر محصولات منتخب", children }: ProductsCarouselProps) {
  return (
    <BleedCarousel
      ariaLabel={ariaLabel}
      counterClassName="bg-accent-foreground/10 text-accent-foreground"
      loop={true}
    >
      {children}
    </BleedCarousel>
  );
}
