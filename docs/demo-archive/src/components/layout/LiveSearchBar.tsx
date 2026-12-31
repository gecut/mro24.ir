"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@heroui/react";
import {
  AltArrowLeftIcon,
  CloseCircleIcon,
  MagnifierIcon,
} from "@solar-icons/react/linear";
import { Price } from "@/components/ui/Price";
import { useLiveSearchQuery } from "@/hooks/queries/useCatalogQueries";
import { formatNumber } from "@/lib/format";
import {
  getDefaultVariant,
  getPrimaryCategory,
  getPrimaryMedia,
  hasVariantDiscount,
  isVariantAvailable,
  searchProducts,
} from "@/lib/product";
import type { Product } from "@/types/product";

interface LiveSearchBarProps {
  products: Product[];
  placeholder?: string;
  variant?: "header" | "drawer";
  onNavigate?: () => void;
}

const MAX_DROPDOWN_RESULTS = 6;

export function LiveSearchBar({
  products,
  placeholder = "جستجو در محصولات مستر اُ",
  variant = "header",
  onNavigate,
}: LiveSearchBarProps) {
  const router = useRouter();
  const resultsListId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmedQuery = query.trim();
  const { data: remoteResults } = useLiveSearchQuery(
    trimmedQuery,
    MAX_DROPDOWN_RESULTS,
  );

  const matchedProducts = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchProducts(products, trimmedQuery);
  }, [products, trimmedQuery]);

  const visibleResults = useMemo(
    () =>
      remoteResults ?? matchedProducts.slice(0, MAX_DROPDOWN_RESULTS),
    [matchedProducts, remoteResults],
  );

  const showDropdown = isOpen && trimmedQuery.length > 0;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const closeSearch = () => {
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleSelectProduct = () => {
    closeSearch();
    setQuery("");
    onNavigate?.();
  };

  const handleViewAllResults = () => {
    if (!trimmedQuery) return;
    const targetUrl = `/products?q=${encodeURIComponent(trimmedQuery)}`;
    closeSearch();
    onNavigate?.();
    router.push(targetUrl);
  };

  const handleClear = () => {
    setQuery("");
    setActiveIndex(-1);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearch();
      inputRef.current?.blur();
      return;
    }

    if (!showDropdown) {
      if (event.key === "Enter" && trimmedQuery) {
        event.preventDefault();
        handleViewAllResults();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (visibleResults.length === 0) return;
      setActiveIndex((prev) =>
        prev < visibleResults.length - 1 ? prev + 1 : 0,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (visibleResults.length === 0) return;
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : visibleResults.length - 1,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const highlighted =
        activeIndex >= 0 ? visibleResults[activeIndex] : undefined;
      if (highlighted) {
        handleSelectProduct();
        router.push(`/products/${highlighted.slug}`);
      } else {
        handleViewAllResults();
      }
    }
  };

  const isDrawer = variant === "drawer";

  return (
    <div
      ref={containerRef}
      className={isDrawer ? "relative min-w-0" : "min-w-0 flex-1 md:relative"}
    >
      <div className="relative w-full">
        {query.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label="پاک کردن جستجو"
            className="absolute top-1/2 end-3 z-10 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-default/60 hover:text-foreground"
          >
            <CloseCircleIcon size={18} />
          </button>
        ) : (
          <MagnifierIcon
            size={isDrawer ? 18 : 20}
            className="pointer-events-none absolute top-1/2 end-4 -translate-y-1/2 text-muted"
          />
        )}

        <Input
          ref={inputRef}
          role="combobox"
          aria-label="جستجوی زنده محصولات"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          aria-controls={resultsListId}
          placeholder={placeholder}
          type="text"
          inputMode="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (trimmedQuery.length > 0) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          className={
            isDrawer
              ? "w-full rounded-lg bg-surface py-3 pe-11 ps-4 text-sm text-foreground placeholder:text-field-placeholder"
              : "w-full rounded-lg bg-default/40 py-3.5 pe-11 ps-4 placeholder:text-[15px] md:h-[46px]! md:min-h-[46px]! md:py-3 md:text-sm md:placeholder:text-sm"
          }
        />
      </div>

      {showDropdown ? (
        <div
          id={resultsListId}
          role="listbox"
          aria-label="نتایج جستجوی محصولات"
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-background p-2 shadow-xl shadow-black/10 ring-1 ring-black/8"
        >
          {visibleResults.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-1 text-[11px] font-bold text-muted">
                <span>
                  {formatNumber(matchedProducts.length)} نتیجه برای «
                  {trimmedQuery}»
                </span>
                {matchedProducts.length > visibleResults.length ? (
                  <button
                    type="button"
                    onClick={handleViewAllResults}
                    className="inline-flex cursor-pointer items-center gap-1 text-primary transition-colors hover:text-foreground"
                  >
                    <span>مشاهده همه</span>
                    <AltArrowLeftIcon size={13} />
                  </button>
                ) : null}
              </div>

              <ul className="max-h-[min(60dvh,22rem)] space-y-1 overflow-y-auto scrollbar-none">
                {visibleResults.map((product, index) => {
                  const defaultVariant = getDefaultVariant(product);
                  const primaryCategory = getPrimaryCategory(product);
                  const primaryMedia = getPrimaryMedia(product);
                  const available = isVariantAvailable(defaultVariant);
                  const hasDiscount =
                    hasVariantDiscount(defaultVariant) && available;
                  const isHighlighted = index === activeIndex;

                  return (
                    <li
                      key={product.id}
                      role="option"
                      aria-selected={isHighlighted}
                    >
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={handleSelectProduct}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`flex items-center justify-between gap-3 rounded-[16px] p-2 transition-colors ${
                          isHighlighted
                            ? "bg-default/70"
                            : "hover:bg-default/50"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div className="relative size-12 shrink-0 overflow-hidden rounded-[8px] bg-default/40">
                            <Image
                              src={primaryMedia.url}
                              alt={primaryMedia.alt}
                              fill
                              sizes="48px"
                              className="object-contain p-1"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="truncate text-xs font-extrabold text-foreground sm:text-[13px]">
                              {product.title}
                            </p>
                            <p className="truncate text-[11px] text-muted">
                              {primaryCategory?.name ?? "هایپرمارکت"} •{" "}
                              {product.brand.name}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-0.5 text-left">
                          {available ? (
                            <>
                              <Price
                                amount={defaultVariant.pricing.salePrice}
                                className="text-xs font-black text-foreground"
                              />
                              {hasDiscount ? (
                                <span className="text-[10px] font-bold text-muted line-through tabular-nums">
                                  {formatNumber(
                                    defaultVariant.pricing.basePrice,
                                  )}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              ناموجود
                            </span>
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-2 pt-1.5">
                <button
                  type="button"
                  onClick={handleViewAllResults}
                  className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-default/50 px-3 py-2 text-xs font-extrabold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <span>
                    مشاهده همه نتایج ({formatNumber(matchedProducts.length)}{" "}
                    کالا)
                  </span>
                  <AltArrowLeftIcon size={14} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
              <p className="text-xs font-extrabold text-foreground sm:text-sm">
                محصولی با عبارت «{trimmedQuery}» پیدا نشد
              </p>
              <p className="text-[11px] text-muted">
                نام کالا، برند یا دسته‌بندی دیگری را امتحان کنید.
              </p>
              <Link
                href="/products"
                onClick={handleSelectProduct}
                className="mt-1 inline-flex items-center gap-1 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <span>مشاهده همه محصولات</span>
                <AltArrowLeftIcon size={13} />
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
