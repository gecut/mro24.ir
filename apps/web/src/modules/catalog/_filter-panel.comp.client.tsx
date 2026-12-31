"use client";

import { Button, Chip, InputGroup, Label, TextField } from "@heroui/react";
import { Magnifier } from "@solar-icons/react-perf/category/search/Linear";

import { lastSpanClass } from "./_column-span.util";
import { FilterCheck } from "./_filter-check.comp.client";
import { PriceSlider } from "./_price-slider.comp.client";
import { useCatalogFilters } from "./filters.feature.client";

/** The filters beside the products of a wide screen. */
export function FilterPanel() {
  const { change, facets, filters, price, reset, search } = useCatalogFilters();
  const categories = [{ slug: null, title: "همه دسته‌بندی‌ها" }, ...facets.categories];
  const brands = [{ slug: null, title: "همه" }, ...facets.brands];

  return (
    <aside className="hidden h-fit rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-3 lg:block lg:self-start">
      <div className="space-y-6">
        <TextField className="w-full space-y-2" name="catalog-search">
          <Label className="text-xs font-extrabold text-foreground">جستجو در محصولات</Label>
          <InputGroup className="w-full rounded-lg bg-background px-4" variant="secondary">
            <InputGroup.Prefix>
              <Magnifier className="text-muted" size={16} />
            </InputGroup.Prefix>
            <InputGroup.Input
              className="w-full px-0 text-sm text-foreground placeholder:text-field-placeholder"
              onChange={(event) => search.change(event.target.value)}
              placeholder="نام کالا یا برند"
              value={search.text}
            />
          </InputGroup>
        </TextField>

        <div className="space-y-2.5">
          <p className="text-xs font-extrabold text-foreground">دسته‌بندی</p>
          <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:flex-wrap">
            {categories.map((category, index) => {
              const isActive = filters.category === category.slug;

              return (
                <button
                  key={category.slug ?? "all"}
                  aria-pressed={isActive}
                  className={`w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none lg:w-auto ${lastSpanClass(index, categories.length)}`}
                  onClick={() => change({ category: category.slug })}
                  type="button"
                >
                  <Chip
                    className={`min-h-11 w-full justify-center rounded-lg! px-3 py-2.5 text-xs font-bold transition-colors lg:min-h-0 lg:w-auto lg:px-3.5 lg:py-2 ${
                      isActive ? "bg-primary text-primary-foreground" : "bg-background text-foreground hover:bg-primary/15"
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
        </div>

        <PriceSlider className="bg-background" price={price} />

        <div className="space-y-2">
          <p className="text-xs font-extrabold text-foreground">برند</p>
          <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:flex-wrap lg:gap-1.5">
            {brands.map((brand, index) => {
              const isActive = filters.brand === brand.slug;
              const activeClass = brand.slug === null ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground";

              return (
                <button
                  key={brand.slug ?? "all"}
                  aria-pressed={isActive}
                  className={`min-h-11 w-full cursor-pointer rounded-lg px-3.5 py-2.5 text-center text-xs font-bold lg:min-h-10 lg:w-auto lg:py-2 ${lastSpanClass(index, brands.length)} ${
                    isActive ? activeClass : "bg-background text-foreground"
                  }`}
                  onClick={() => change({ brand: brand.slug })}
                  type="button"
                >
                  {brand.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <FilterCheck
            className="bg-background py-2.5 sm:px-3.5"
            contentClassName="sm:gap-2.5 sm:text-xs"
            isSelected={filters.inStock}
            onChange={(inStock) => change({ inStock })}
          >
            فقط کالاهای موجود
          </FilterCheck>
          <FilterCheck
            className="bg-background py-2.5 sm:px-3.5"
            contentClassName="sm:gap-2.5 sm:text-xs"
            isSelected={filters.onSale}
            onChange={(onSale) => change({ onSale })}
          >
            فقط کالاهای تخفیف‌دار
          </FilterCheck>
        </div>

        <Button className="w-full rounded-lg py-2.5 text-xs font-bold" onPress={reset} size="sm" variant="danger">
          پاک‌کردن فیلترها
        </Button>
      </div>
    </aside>
  );
}
