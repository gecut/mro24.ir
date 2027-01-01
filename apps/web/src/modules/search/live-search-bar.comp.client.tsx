"use client";

import type { KeyboardEvent } from "react";

import { Input } from "@heroui/react";
import { Magnifier } from "@solar-icons/react-perf/category/search/Linear";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useEffect, useId, useRef, useState } from "react";
import { match } from "ts-pattern";

import { BRAND_NAME, catalogResultsPath } from "@/shared/lib";

import { SearchResults } from "./_results.comp.client";
import { useSearchField } from "./field.feature.client";

export type LiveSearchBarProps = {
  /** The visitor goes to a result: the drawer closes. */
  onNavigate?: () => void;
  placeholder?: string;
  variant?: "drawer" | "header";
};

const maximumResults = 6;

/**
 * The search field of the header and of the drawer, with the found products right under it. The form also searches on its
 * own, before the page is alive.
 */
export function LiveSearchBar({ onNavigate, placeholder = `جستجو در محصولات ${BRAND_NAME}`, variant = "header" }: LiveSearchBarProps) {
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { openProduct, query, results, setQuery, showAll } = useSearchField({ pageSize: maximumResults });
  const shown = isOpen ? results : null;
  const isDrawer = variant === "drawer";

  function closeSearch() {
    setIsOpen(false);
    setActiveIndex(-1);
  }

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && containerRef.current?.contains(event.target)) return;
      setIsOpen(false);
      setActiveIndex(-1);
    };

    document.addEventListener("pointerdown", onPointerDown);

    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function leave() {
    closeSearch();
    setQuery("");
    onNavigate?.();
  }

  function openAll() {
    if (!showAll()) return;
    closeSearch();
    onNavigate?.();
  }

  function clear() {
    setQuery("");
    closeSearch();
    inputRef.current?.focus();
  }

  /** Walks the list in a circle; from the field itself, up starts at the last row. */
  function walk(event: KeyboardEvent, step: -1 | 1) {
    const count = shown?.items.length ?? 0;

    if (shown === null) return;
    event.preventDefault();
    if (count === 0) return;
    setActiveIndex((current) => (step === 1 ? (current + 1) % count : (current <= 0 ? count : current) - 1));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    match(event.key)
      .with("Escape", () => {
        event.preventDefault();
        closeSearch();
        inputRef.current?.blur();
      })
      .with("ArrowDown", () => walk(event, 1))
      .with("ArrowUp", () => walk(event, -1))
      .with("Enter", () => {
        const product = shown?.items[activeIndex];

        event.preventDefault();
        if (!product) return openAll();
        closeSearch();
        openProduct(product.slug);
        onNavigate?.();
      })
      // Every other key types.
      .otherwise(() => {});
  }

  return (
    <div ref={containerRef} className={isDrawer ? "relative min-w-0" : "min-w-0 flex-1 md:relative"}>
      <form action={catalogResultsPath} className="relative w-full" method="get" role="search">
        {query.length > 0 ? (
          <button
            aria-label="پاک کردن جستجو"
            className="absolute top-1/2 end-3 z-10 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-default/60 hover:text-foreground"
            onClick={clear}
            type="button"
          >
            <CloseCircle size={18} />
          </button>
        ) : (
          <Magnifier
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 end-4 -translate-y-1/2 text-muted"
            size={isDrawer ? 18 : 20}
          />
        )}

        <Input
          ref={inputRef}
          aria-activedescendant={shown && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-controls={shown && shown.items.length > 0 ? listId : undefined}
          aria-expanded={shown !== null}
          aria-label="جستجوی زنده محصولات"
          autoComplete="off"
          className={
            isDrawer
              ? "w-full rounded-lg bg-surface py-3 pe-11 ps-4 text-sm text-foreground placeholder:text-field-placeholder"
              : "w-full rounded-lg bg-default/40 py-3.5 pe-11 ps-4 placeholder:text-[15px] md:h-[46px]! md:min-h-[46px]! md:py-3 md:text-sm md:placeholder:text-sm"
          }
          inputMode="search"
          name="q"
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(-1);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          role="combobox"
          type="text"
          value={query}
        />
      </form>

      {shown ? (
        <SearchResults
          activeIndex={activeIndex}
          listId={listId}
          onHighlight={setActiveIndex}
          onLeave={leave}
          onShowAll={openAll}
          results={shown}
        />
      ) : null}
    </div>
  );
}
