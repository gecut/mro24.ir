"use client";

import { Button, Chip } from "@heroui/react";
import Link from "next/link";
import { match } from "ts-pattern";

import { ProductCardSkeleton, ProductShelf } from "@/modules/catalog";
import { formatNumber } from "@/shared/lib";
import { SectionHeading } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { useLandingShelves } from "./shelves.feature.client";

type Shelves = ReturnType<typeof useLandingShelves>;
type CategoryShelfProps = {
  category: NonNullable<Shelves["category"]>;
  onRetry: () => void;
  shelf: NonNullable<Shelves["shelf"]>;
};

function LoadingShelf() {
  return (
    <div
      aria-label="در حال بارگذاری محصولات"
      className="grid grid-flow-col grid-rows-2 gap-3 overflow-hidden px-4 auto-cols-[calc((100%-1.5rem)/2.5)] sm:auto-cols-[calc((100%-2rem)/2.8)] sm:px-6 md:auto-cols-[calc((100%-3rem)/3.2)] md:gap-4 lg:auto-cols-[calc((100%-4rem)/5)]"
      role="status"
    >
      {Array.from({ length: 10 }, (_, index) => <ProductCardSkeleton key={index} />)}
    </div>
  );
}

function CategoryShelf({ category, onRetry, shelf }: CategoryShelfProps) {
  // A category without products has no shelf.
  if (shelf.kind === "ready" && shelf.products.length === 0) return null;

  return (
    <div className="scroll-mt-24 space-y-3" id={`shelf-${category.slug}`}>
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-black text-foreground sm:text-xl">{category.title}</h3>
          {shelf.kind === "ready" ? (
            <span className="rounded-full bg-default/60 px-2.5 py-0.5 text-[10px] font-bold text-muted sm:text-xs">
              {formatNumber(shelf.total)} کالا
            </span>
          ) : null}
        </div>

        <Link
          className="inline-flex min-h-9 items-center justify-center rounded-lg bg-default/60 px-3 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground sm:px-4 sm:text-xs"
          href={`/shop/c/${category.slug}`}
        >
          مشاهده همه
        </Link>
      </div>

      {match(shelf)
        .with({ kind: "ready" }, ({ products }) => <ProductShelf products={products} />)
        .with({ kind: "loading" }, () => <LoadingShelf />)
        .with({ kind: "failed" }, () => (
          <div className="mx-4 space-y-3 rounded-2xl bg-default/60 p-10 text-right sm:mx-6" role="alert">
            <p className="text-sm font-extrabold text-foreground">محصولات این دسته بارگذاری نشد.</p>
            <Button className="rounded-lg px-5 py-2 text-xs font-bold" onPress={onRetry} size="sm" variant="primary">
              تلاش دوباره
            </Button>
          </div>
        ))
        .exhaustive()}
    </div>
  );
}

type ShelvesSectionProps = Pick<LandingData, "categories" | "firstShelf">;

/** The products of one category at a time; a press on another category changes them in place. */
export function ShelvesSection({ categories, firstShelf }: ShelvesSectionProps) {
  const { category: chosen, select, shelf } = useLandingShelves({ categories, firstShelf });

  if (chosen === null || shelf === null) return null;

  return (
    <section aria-label="قفسه محصولات فروشگاه" className="section-animate mx-auto max-w-7xl space-y-6">
      <div className="px-4 sm:px-6">
        <SectionHeading title="قفسه محصولات فروشگاه" />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto px-4 pb-1 scroll-px-4 scrollbar-none sm:px-6 sm:scroll-px-6">
        {categories.map((category) => {
          const isActive = category.slug === chosen.slug;

          return (
            <button
              key={String(category.id)}
              aria-pressed={isActive}
              className="shrink-0 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
              onClick={() => void select(category.slug)}
              type="button"
            >
              <Chip
                className={`rounded-lg! px-4 py-2 text-xs font-bold transition-colors ${
                  isActive ? "bg-primary text-primary-foreground" : "bg-default/60 text-foreground hover:bg-primary/15"
                }`}
                color={isActive ? "accent" : "default"}
                size="lg"
                variant={isActive ? "primary" : "soft"}
              >
                {category.title}
              </Chip>
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        <CategoryShelf key={chosen.slug} category={chosen} onRetry={() => void select(chosen.slug)} shelf={shelf} />
      </div>
    </section>
  );
}
