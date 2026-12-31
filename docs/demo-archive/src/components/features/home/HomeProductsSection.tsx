"use client";

import { useMemo, useState } from "react";
import { Chip } from "@heroui/react";
import { StoreShelfCarousel } from "@/components/features/products/StoreShelfCarousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { hasProductCategory } from "@/lib/product";
import type { Category, Product } from "@/types/product";

interface HomeProductsSectionProps {
  categories: Category[];
  products: Product[];
}

export function HomeProductsSection({
  categories,
  products,
}: HomeProductsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    () => categories[0]?.id ?? "",
  );

  const categoryShelves = useMemo(() => {
    const activeId = selectedCategory || categories[0]?.id;
    const targetCategories = categories.filter(
      (category) => category.id === activeId,
    );

    return targetCategories
      .map((category) => ({
        category,
        items: products.filter((item) => hasProductCategory(item, category.id)),
      }))
      .filter((shelf) => shelf.items.length > 0);
  }, [categories, products, selectedCategory]);

  return (
    <section
      aria-label="قفسه محصولات فروشگاه"
      className="section-animate mx-auto max-w-7xl space-y-6"
    >
      <div className="px-4 sm:px-6">
        <SectionHeading
          title="قفسه محصولات فروشگاه"
          subtitle="انتخاب سریع از دسته‌بندی‌های متنوع روزانه"
          actionHref="/products"
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto px-4 pb-1 scroll-px-4 scrollbar-none sm:px-6 sm:scroll-px-6">
        {categories.map((category) => {
          const isActive =
            (selectedCategory || categories[0]?.id) === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              className="shrink-0 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none"
            >
              <Chip
                size="lg"
                variant={isActive ? "primary" : "soft"}
                color={isActive ? "accent" : "default"}
                className={`rounded-lg! px-4 py-2 text-xs font-bold transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-default/60 text-foreground hover:bg-primary/15"
                }`}
              >
                {category.name}
              </Chip>
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {categoryShelves.map((shelf) => (
          <StoreShelfCarousel
            key={shelf.category.id}
            category={shelf.category}
            products={shelf.items}
          />
        ))}
      </div>
    </section>
  );
}
