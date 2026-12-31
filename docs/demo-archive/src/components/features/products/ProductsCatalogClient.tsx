"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Button,
  Checkbox,
  Chip,
  InputGroup,
  Label,
  Pagination,
  Slider,
  TextField,
} from "@heroui/react";
import { MagnifierIcon, FilterIcon } from "@solar-icons/react/linear";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Price } from "@/components/ui/Price";
import { CategoryShowcase } from "@/components/features/products/CategoryShowcase";
import { ProductCard } from "@/components/features/products/ProductCard";
import { formatNumber } from "@/lib/format";
import { getTwoColumnLastSpanClass } from "@/lib/grid";
import {
  getDefaultVariant,
  hasProductCategory,
  hasVariantDiscount,
  isVariantAvailable,
  searchProducts,
} from "@/lib/product";
import type {
  BrandRef,
  Category,
  Product,
  ProductSortOption,
} from "@/types/product";

interface ProductsCatalogClientProps {
  categories: Category[];
  brands: BrandRef[];
  products: Product[];
  initialCategorySlug?: string;
  initialBrand?: string;
  initialDiscountOnly?: boolean;
}

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "popular", label: "محبوب‌ترین" },
  { value: "bestseller", label: "پرفروش‌ترین" },
  { value: "price-asc", label: "ارزان‌ترین" },
  { value: "price-desc", label: "گران‌ترین" },
];

const PRICE_STEP = 10_000;
const PAGE_SIZE = 8;

interface UrlFilterParams {
  category: string | null;
  brand: string | null;
  discount: string | null;
  q: string | null;
}

/**
 * همگام‌سازی پارامترهای کوئری URL در کلاینت تا صفحه /products بتواند کاملاً ISR بماند.
 */
function ProductsUrlFilterSync({
  onSync,
}: {
  onSync: (params: UrlFilterParams) => void;
}) {
  const searchParams = useSearchParams();
  const category = searchParams.get("category");
  const brand = searchParams.get("brand");
  const discount = searchParams.get("discount");
  const q = searchParams.get("q");

  useEffect(() => {
    if (!category && !brand && !discount && !q) return;
    onSync({ category, brand, discount, q });
  }, [category, brand, discount, q, onSync]);

  return null;
}

export function ProductsCatalogClient({
  categories,
  brands,
  products,
  initialCategorySlug = "all",
  initialBrand = "all",
  initialDiscountOnly = false,
}: ProductsCatalogClientProps) {
  const maxProductPrice = useMemo(() => {
    const highest = products.reduce(
      (max, product) =>
        Math.max(max, getDefaultVariant(product).pricing.salePrice),
      0,
    );
    return Math.max(100_000, Math.ceil(highest / 50_000) * 50_000);
  }, [products]);

  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);
  const [priceRange, setPriceRange] = useState<[number, number]>(() => [
    0,
    maxProductPrice,
  ]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [discountOnly, setDiscountOnly] = useState(initialDiscountOnly);
  const [sortBy, setSortBy] = useState<ProductSortOption>("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleUrlFilterSync = useCallback(
    ({ category, brand, discount, q }: UrlFilterParams) => {
      if (category) setSelectedCategory(category);
      if (brand) setSelectedBrand(brand);
      if (discount === "true") setDiscountOnly(true);
      if (q) setSearchQuery(q);
      setCurrentPage(1);
    },
    [],
  );

  const categoryFilterItems = useMemo(
    () => [
      { id: "all", slug: "all", name: "همه دسته‌بندی‌ها" },
      ...categories.map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
      })),
    ],
    [categories],
  );

  const brandFilterItems = useMemo(
    () => [
      { id: "all", slug: "all", name: "همه", isAll: true },
      ...brands.map((brand) => ({ ...brand, isAll: false })),
    ],
    [brands],
  );

  const resetFilters = () => {
    setSelectedCategory("all");
    setSelectedBrand("all");
    setPriceRange([0, maxProductPrice]);
    setInStockOnly(false);
    setDiscountOnly(false);
    setSearchQuery("");
    setCurrentPage(1);
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== "all") {
      const cat = categories.find(
        (c) => c.slug === selectedCategory || c.id === selectedCategory,
      );
      if (cat) {
        list = list.filter((p) => hasProductCategory(p, cat.id));
      }
    }

    if (selectedBrand !== "all") {
      list = list.filter(
        (p) =>
          p.brand.slug === selectedBrand ||
          p.brand.id === selectedBrand ||
          p.brand.name === selectedBrand,
      );
    }

    if (priceRange[0] > 0 || priceRange[1] < maxProductPrice) {
      list = list.filter((p) => {
        const salePrice = getDefaultVariant(p).pricing.salePrice;
        return salePrice >= priceRange[0] && salePrice <= priceRange[1];
      });
    }

    if (inStockOnly) {
      list = list.filter((p) => isVariantAvailable(getDefaultVariant(p)));
    }

    if (discountOnly) {
      list = list.filter((p) => hasVariantDiscount(getDefaultVariant(p)));
    }

    if (searchQuery.trim().length > 0) {
      list = searchProducts(list, searchQuery);
    }

    if (sortBy === "price-asc") {
      list.sort(
        (a, b) =>
          getDefaultVariant(a).pricing.salePrice -
          getDefaultVariant(b).pricing.salePrice,
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) =>
          getDefaultVariant(b).pricing.salePrice -
          getDefaultVariant(a).pricing.salePrice,
      );
    } else if (sortBy === "popular") {
      list.sort(
        (a, b) =>
          b.stats.ratingAverage * b.stats.ratingCount -
          a.stats.ratingAverage * a.stats.ratingCount,
      );
    } else if (sortBy === "bestseller") {
      list.sort((a, b) => b.stats.soldCountRecent - a.stats.soldCountRecent);
    }

    return list;
  }, [
    products,
    categories,
    selectedCategory,
    selectedBrand,
    priceRange,
    maxProductPrice,
    inStockOnly,
    discountOnly,
    searchQuery,
    sortBy,
  ]);

  const handlePriceRangeChange = (nextValue: number | number[]) => {
    if (Array.isArray(nextValue) && nextValue.length === 2) {
      setPriceRange([nextValue[0], nextValue[1]]);
      setCurrentPage(1);
    }
  };

  const renderPriceSlider = (surfaceClass: string) => (
    <div className={`space-y-3 rounded-lg p-3 ${surfaceClass}`}>
      <Slider
        minValue={0}
        maxValue={maxProductPrice}
        step={PRICE_STEP}
        value={priceRange}
        onChange={handlePriceRangeChange}
        className="w-full gap-2.5"
      >
        <Label className="text-xs font-extrabold text-foreground">
          بازه قیمت
        </Label>
        <Slider.Output className="text-[11px] font-bold text-primary tabular-nums">
          {() => (
            <span>
              {formatNumber(priceRange[0])} تا {formatNumber(priceRange[1])}
            </span>
          )}
        </Slider.Output>
        <Slider.Track className="bg-surface-secondary">
          {({ state }) => (
            <>
              <Slider.Fill />
              {state.values.map((_, index) => (
                <Slider.Thumb
                  key={index}
                  index={index}
                  aria-label={index === 0 ? "حداقل قیمت" : "حداکثر قیمت"}
                />
              ))}
            </>
          )}
        </Slider.Track>
      </Slider>

      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-muted">
        <span className="inline-flex items-center gap-1">
          از <Price amount={priceRange[0]} className="text-foreground" />
        </span>
        <span className="inline-flex items-center gap-1">
          تا <Price amount={priceRange[1]} className="text-foreground" />
        </span>
      </div>
    </div>
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const filterPanelContent = (
    <div className="space-y-6">
      <TextField name="catalog-search" className="w-full space-y-2">
        <Label className="text-xs font-extrabold text-foreground">
          جستجو در محصولات
        </Label>
        <InputGroup
          variant="secondary"
          className="w-full rounded-lg bg-background px-4"
        >
          <InputGroup.Prefix>
            <MagnifierIcon size={16} className="text-muted" />
          </InputGroup.Prefix>
          <InputGroup.Input
            placeholder="نام کالا یا برند"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-0 text-sm text-foreground placeholder:text-field-placeholder"
          />
        </InputGroup>
      </TextField>

      <div className="space-y-2.5">
        <p className="text-xs font-extrabold text-foreground">دسته‌بندی</p>
        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:flex-wrap">
          {categoryFilterItems.map((cat, index) => {
            const isActive =
              cat.slug === "all"
                ? selectedCategory === "all"
                : selectedCategory === cat.slug || selectedCategory === cat.id;
            const spanClass = getTwoColumnLastSpanClass(
              index,
              categoryFilterItems.length,
            );
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setCurrentPage(1);
                }}
                className={`w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none lg:w-auto ${spanClass}`}
              >
                <Chip
                  size="lg"
                  variant={isActive ? "primary" : "soft"}
                  color={isActive ? "accent" : "default"}
                  className={`min-h-11 w-full justify-center rounded-lg! px-3 py-2.5 text-xs font-bold transition-colors lg:min-h-0 lg:w-auto lg:px-3.5 lg:py-2 ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-background text-foreground hover:bg-primary/15"
                  }`}
                >
                  {cat.name}
                </Chip>
              </button>
            );
          })}
        </div>
      </div>

      {renderPriceSlider("bg-background")}

      <div className="space-y-2">
        <p className="text-xs font-extrabold text-foreground">برند</p>
        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-row lg:flex-wrap lg:gap-1.5">
          {brandFilterItems.map((brand, index) => {
            const isSelected = brand.isAll
              ? selectedBrand === "all"
              : selectedBrand === brand.slug ||
                selectedBrand === brand.id ||
                selectedBrand === brand.name;
            const activeClass = brand.isAll
              ? "bg-secondary text-secondary-foreground"
              : "bg-primary text-primary-foreground";

            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  setSelectedBrand(brand.slug);
                  setCurrentPage(1);
                }}
                className={`min-h-11 w-full rounded-lg px-3.5 py-2.5 text-center text-xs font-bold lg:min-h-10 lg:w-auto lg:py-2 ${getTwoColumnLastSpanClass(
                  index,
                  brandFilterItems.length,
                )} ${
                  isSelected ? activeClass : "bg-background text-foreground"
                }`}
              >
                {brand.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        <div className="rounded-lg bg-background px-2.5 py-2.5 sm:px-3.5">
          <Checkbox
            isSelected={inStockOnly}
            onChange={(checked) => {
              setInStockOnly(checked);
              setCurrentPage(1);
            }}
          >
            <Checkbox.Content className="flex items-center gap-2 text-[11px] font-bold text-foreground sm:gap-2.5 sm:text-xs">
              <Checkbox.Control className="rounded-md bg-default/30 data-[selected=true]:bg-primary">
                <Checkbox.Indicator />
              </Checkbox.Control>
              فقط کالاهای موجود
            </Checkbox.Content>
          </Checkbox>
        </div>

        <div className="rounded-lg bg-background px-2.5 py-2.5 sm:px-3.5">
          <Checkbox
            isSelected={discountOnly}
            onChange={(checked) => {
              setDiscountOnly(checked);
              setCurrentPage(1);
            }}
          >
            <Checkbox.Content className="flex items-center gap-2 text-[11px] font-bold text-foreground sm:gap-2.5 sm:text-xs">
              <Checkbox.Control className="rounded-md bg-default/30 data-[selected=true]:bg-primary">
                <Checkbox.Indicator />
              </Checkbox.Control>
              فقط کالاهای تخفیف‌دار
            </Checkbox.Content>
          </Checkbox>
        </div>
      </div>

      <Button
        size="sm"
        variant="danger"
        onPress={resetFilters}
        className="w-full rounded-lg py-2.5 text-xs font-bold"
      >
        پاک‌کردن فیلترها
      </Button>
    </div>
  );

  const mobileFilterContent = (
    <div className="space-y-3">
      <InputGroup
        variant="secondary"
        className="min-h-10! w-full rounded-lg bg-default/60 px-3"
      >
        <InputGroup.Prefix>
          <MagnifierIcon size={15} className="text-muted" />
        </InputGroup.Prefix>
        <InputGroup.Input
          aria-label="جستجو در محصولات"
          placeholder="نام کالا یا برند"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full px-0 text-xs text-foreground placeholder:text-field-placeholder"
        />
      </InputGroup>

      <div className="space-y-1.5">
        <p className="text-[11px] font-extrabold text-foreground">دسته‌بندی</p>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {categoryFilterItems.map((cat) => {
            const isActive =
              cat.slug === "all"
                ? selectedCategory === "all"
                : selectedCategory === cat.slug || selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setCurrentPage(1);
                }}
                className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-default/60 text-foreground hover:bg-default/30"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {renderPriceSlider("bg-default/60")}

      <div className="space-y-1.5">
        <p className="text-[11px] font-extrabold text-foreground">برند</p>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {brandFilterItems.map((brand) => {
            const isSelected = brand.isAll
              ? selectedBrand === "all"
              : selectedBrand === brand.slug ||
                selectedBrand === brand.id ||
                selectedBrand === brand.name;
            const activeClass = brand.isAll
              ? "bg-secondary text-secondary-foreground"
              : "bg-primary text-primary-foreground";

            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => {
                  setSelectedBrand(brand.slug);
                  setCurrentPage(1);
                }}
                className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  isSelected
                    ? activeClass
                    : "bg-default/60 text-foreground hover:bg-default/30"
                }`}
              >
                {brand.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-default/60 px-2.5 py-2">
          <Checkbox
            isSelected={inStockOnly}
            onChange={(checked) => {
              setInStockOnly(checked);
              setCurrentPage(1);
            }}
          >
            <Checkbox.Content className="flex items-center gap-2 text-[11px] font-bold text-foreground">
              <Checkbox.Control className="rounded-md bg-default/30 data-[selected=true]:bg-primary">
                <Checkbox.Indicator />
              </Checkbox.Control>
              فقط موجود
            </Checkbox.Content>
          </Checkbox>
        </div>

        <div className="rounded-lg bg-default/60 px-2.5 py-2">
          <Checkbox
            isSelected={discountOnly}
            onChange={(checked) => {
              setDiscountOnly(checked);
              setCurrentPage(1);
            }}
          >
            <Checkbox.Content className="flex items-center gap-2 text-[11px] font-bold text-foreground">
              <Checkbox.Control className="rounded-md bg-default/30 data-[selected=true]:bg-primary">
                <Checkbox.Indicator />
              </Checkbox.Control>
              فقط تخفیف‌دار
            </Checkbox.Content>
          </Checkbox>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <ProductsUrlFilterSync onSync={handleUrlFilterSync} />
      </Suspense>

      <CategoryShowcase
        categories={categories}
        variant="strip"
        activeCategorySlug={selectedCategory}
        onSelectCategory={(slug) => {
          setSelectedCategory(slug);
          setCurrentPage(1);
        }}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="hidden h-fit rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-3 lg:block lg:self-start">
          {filterPanelContent}
        </aside>

        <div className="space-y-5 lg:col-span-9">
          <div className="flex flex-col gap-3 rounded-2xl bg-default/60 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                size="sm"
                variant="primary"
                onPress={() => setMobileFiltersOpen(true)}
                className="w-full rounded-lg px-4 py-2.5 text-xs font-bold sm:w-auto lg:hidden"
              >
                فیلترها
              </Button>

              <span className="hidden text-xs font-bold text-muted sm:inline">
                مرتب‌سازی:
              </span>
              {SORT_OPTIONS.map((option, index) => (
                <Button
                  key={option.value}
                  size="sm"
                  variant={sortBy === option.value ? "danger" : "tertiary"}
                  onPress={() => {
                    setSortBy(option.value);
                    setCurrentPage(1);
                  }}
                  className={`w-full rounded-lg px-3.5 py-2 text-xs font-bold sm:w-auto sm:py-1.5 ${getTwoColumnLastSpanClass(
                    index + 1,
                    1 + SORT_OPTIONS.length,
                  )} ${
                    sortBy === option.value
                      ? ""
                      : "bg-background text-foreground"
                  }`}
                >
                  {option.label}
                </Button>
              ))}
            </div>

            <span className="text-xs font-extrabold text-primary">
              {formatNumber(filteredProducts.length)} کالا
            </span>
          </div>

          {paginatedProducts.length > 0 ? (
            <div className="grid snap-x snap-mandatory grid-flow-col grid-rows-2 gap-3 overflow-x-auto pb-1 scrollbar-none auto-cols-[calc((100%-1.5rem)/2.2)] sm:auto-cols-[calc((100%-2rem)/2.8)] [&>*]:snap-start md:grid-flow-row md:grid-rows-none md:auto-cols-auto md:grid-cols-3 md:gap-4 md:overflow-visible xl:grid-cols-4">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl bg-default/60 p-10 text-right">
              <p className="text-sm font-extrabold text-foreground">
                محصولی با این فیلترها یافت نشد.
              </p>
              <Button
                size="sm"
                variant="primary"
                onPress={resetFilters}
                className="rounded-lg px-5 py-2 text-xs font-bold"
              >
                نمایش همه کالاها
              </Button>
            </div>
          )}
        </div>

        {/* باتم‌شیت فیلترها در موبایل */}
        <BottomSheet
          isOpen={mobileFiltersOpen}
          onOpenChange={setMobileFiltersOpen}
          title="فیلترهای فروشگاه"
          icon={<FilterIcon size={17} />}
          size="md"
          fullHeight
          closeAriaLabel="بستن فیلترها"
          footer={
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <Button
                size="md"
                variant="danger"
                onPress={resetFilters}
                className="rounded-lg px-4 text-xs font-bold"
              >
                پاک‌کردن
              </Button>
              <Button
                fullWidth
                size="md"
                variant="primary"
                onPress={() => setMobileFiltersOpen(false)}
                className="rounded-lg text-xs font-bold sm:text-sm"
              >
                مشاهده {formatNumber(filteredProducts.length)} کالا
              </Button>
            </div>
          }
        >
          {mobileFilterContent}
        </BottomSheet>
      </div>

      {totalPages > 1 ? (
        <div className="flex w-full justify-center pt-2">
          <Pagination className="w-auto justify-center">
            <Pagination.Content className="flex items-center justify-center gap-2 self-center">
              <Pagination.Item>
                <Pagination.Previous
                  onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground"
                >
                  قبلی
                </Pagination.Previous>
              </Pagination.Item>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => (
                  <Pagination.Item key={page}>
                    <Pagination.Link
                      isActive={safePage === page}
                      onPress={() => setCurrentPage(page)}
                      className={`h-11 w-11 rounded-lg text-xs font-bold ${
                        safePage === page
                          ? "bg-primary! text-primary-foreground! hover:bg-primary!"
                          : "bg-default/60 text-foreground"
                      }`}
                    >
                      {formatNumber(page)}
                    </Pagination.Link>
                  </Pagination.Item>
                ),
              )}
              <Pagination.Item>
                <Pagination.Next
                  onPress={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground"
                >
                  بعدی
                </Pagination.Next>
              </Pagination.Item>
            </Pagination.Content>
          </Pagination>
        </div>
      ) : null}
    </div>
  );
}
