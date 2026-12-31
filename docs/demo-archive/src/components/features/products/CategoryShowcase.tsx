"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/types/product";
import { cn } from "@heroui/react";

interface CategoryShowcaseProps {
  categories: Category[];
  variant?: "grid" | "strip";
  activeCategorySlug?: string;
  onSelectCategory?: (slug: string) => void;
  title?: string;
}

/**
 * Displays store categories with cutout product imagery cleanly matching
 * an airy grid on the home page and an interactive horizontal strip on /products.
 */
export function CategoryShowcase({
  categories,
  variant = "grid",
  activeCategorySlug = "all",
  onSelectCategory,
  title = "دسته‌بندی‌ها",
}: CategoryShowcaseProps) {
  const isStrip = variant === "strip";

  const renderCategoryItem = (category: Category) => {
    const isActive =
      activeCategorySlug === category.slug ||
      activeCategorySlug === category.id;

    const content = (
      <div
        className={`flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl py-1 text-center transition-all duration-300 ease-out sm:rounded-2xl ${
          isActive
            ? "scale-[1.03] bg-primary/5"
            : "bg-default/40 hover:bg-default/70"
        } ${
          isStrip
            ? "w-20 shrink-0 sm:w-24 sm:p-2 lg:w-full lg:p-2.5"
            : "w-full sm:p-2.5 md:p-3 lg:p-2.5"
        }`}
      >
        <div
          className={`relative mx-auto flex items-center justify-center ${
            isStrip
              ? "size-16 sm:size-18 lg:size-16 xl:size-18"
              : "size-12 sm:size-20 md:size-22 lg:size-16 xl:size-20"
          }`}
        >
          <Image
            src={category.imageUrl}
            alt={category.name}
            fill
            sizes="(max-width: 640px) 64px, (max-width: 1024px) 96px, 88px"
            className="object-contain object-center"
          />
        </div>
        <span
          className={`line-clamp-2 text-[10px] leading-snug transition-colors sm:text-xs md:text-sm lg:text-xs ${
            isActive ? "font-black text-primary" : "font-bold text-foreground"
          }`}
        >
          {category.name}
        </span>
      </div>
    );

    if (onSelectCategory) {
      return (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelectCategory(isActive ? "all" : category.slug)}
          aria-pressed={isActive}
          className="cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
        >
          {content}
        </button>
      );
    }

    return (
      <Link
        key={category.id}
        href={`/products?category=${category.slug}`}
        className="block focus-visible:outline-none"
      >
        {content}
      </Link>
    );
  };

  return (
    <section
      aria-label={title}
      className={cn(
        "section-animate mx-auto max-w-7xl px-4 sm:px-6",
        isStrip ? "px-0 sm:px-0" : "",
      )}
    >
      {!isStrip ? (
        <h2 className="my-2 text-center text-lg font-black text-foreground sm:mb-4 sm:text-right sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)] md:mb-5">
          {title}
        </h2>
      ) : null}

      {isStrip ? (
        <div className="flex items-start gap-1.5 overflow-x-auto px-4 py-2 scroll-px-4 scrollbar-none sm:gap-2.5 sm:px-6 sm:scroll-px-6 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible lg:px-0 lg:py-0">
          {categories.map(renderCategoryItem)}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-x-1.5 gap-y-3 sm:gap-3 md:gap-4 lg:grid-cols-8 lg:gap-3">
          {categories.map(renderCategoryItem)}
        </div>
      )}
    </section>
  );
}
