"use client";

import { Button, InputGroup } from "@heroui/react";
import { Magnifier } from "@solar-icons/react-perf/category/search/Linear";
import { Filter } from "@solar-icons/react-perf/category/ui/Linear";

import { formatNumber } from "@/shared/lib";
import { BottomSheet } from "@/shared/ui";

import { useChosenInView } from "./_chosen-in-view.hook.client";
import { FilterCheck } from "./_filter-check.comp.client";
import { PriceSlider } from "./_price-slider.comp.client";
import { useCatalogFilters } from "./filters.feature.client";
import { useCatalogListing } from "./listing.feature.client";

type FilterRowProps = {
  chosen: null | string;
  items: ReadonlyArray<{ slug: null | string; title: string }>;
  onChoose: (slug: null | string) => void;
  title: string;
  /** The ground of the first item, «all», while it is on. */
  wholeClassName: string;
};

function FilterRow({ chosen, items, onChoose, title, wholeClassName }: FilterRowProps) {
  const row = useChosenInView(chosen);

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-extrabold text-foreground">{title}</p>
      <div ref={row} className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        {items.map(({ slug, title: label }) => (
          <button
            key={slug ?? "all"}
            aria-pressed={slug === chosen}
            className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
              slug !== chosen
                ? "bg-default/60 text-foreground hover:bg-default/30"
                : slug === null
                  ? wholeClassName
                  : "bg-primary text-primary-foreground"
            }`}
            onClick={() => onChoose(slug)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * This button waits for presses elsewhere in the sheet, so it would blink with each fast filter: it fades only when the
 * answer takes long, and comes back at once.
 */
const waitingClassName =
  "data-pending:opacity-60 data-pending:transition-opacity data-pending:delay-150 data-pending:duration-150 data-pending:ease-[cubic-bezier(0.23,1,0.32,1)]";

/** The filters of a phone and a tablet. Every choice is applied at once, and the button at the end says what is left. */
export function FilterSheet() {
  const { areFiltersOpen, pending, setFiltersOpen, total } = useCatalogListing();
  const { change, facets, filters, price, reset, search } = useCatalogFilters();

  return (
    <BottomSheet
      closeAriaLabel="بستن فیلترها"
      footer={(
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button className="rounded-lg px-4 text-xs font-bold" onPress={reset} size="md" variant="danger">
            پاک‌کردن
          </Button>
          <Button className={`rounded-lg text-xs font-bold sm:text-sm ${waitingClassName}`} fullWidth isPending={pending} onPress={() => setFiltersOpen(false)} size="md" variant="primary">
            مشاهده {formatNumber(total)} کالا
          </Button>
        </div>
      )}
      fullHeight
      icon={<Filter size={17} />}
      isOpen={areFiltersOpen}
      onOpenChange={setFiltersOpen}
      size="md"
      title="فیلترهای فروشگاه"
    >
      <div className="space-y-3">
        <InputGroup className="min-h-10! w-full rounded-lg bg-default/60 px-3" variant="secondary">
          <InputGroup.Prefix>
            <Magnifier className="text-muted" size={15} />
          </InputGroup.Prefix>
          <InputGroup.Input
            aria-label="جستجو در محصولات"
            className="w-full px-0 text-xs text-foreground placeholder:text-field-placeholder"
            onChange={(event) => search.change(event.target.value)}
            placeholder="نام کالا یا برند"
            value={search.text}
          />
        </InputGroup>

        <FilterRow
          chosen={filters.category}
          items={[{ slug: null, title: "همه دسته‌بندی‌ها" }, ...facets.categories]}
          onChoose={(category) => change({ category })}
          title="دسته‌بندی"
          wholeClassName="bg-primary text-primary-foreground"
        />

        <PriceSlider className="bg-default/60" price={price} />

        <FilterRow
          chosen={filters.brand}
          items={[{ slug: null, title: "همه" }, ...facets.brands]}
          onChoose={(brand) => change({ brand })}
          title="برند"
          wholeClassName="bg-secondary text-secondary-foreground"
        />

        <div className="grid grid-cols-2 gap-2">
          <FilterCheck className="bg-default/60 py-2" contentClassName="" isSelected={filters.inStock} onChange={(inStock) => change({ inStock })}>
            فقط موجود
          </FilterCheck>
          <FilterCheck className="bg-default/60 py-2" contentClassName="" isSelected={filters.onSale} onChange={(onSale) => change({ onSale })}>
            فقط تخفیف‌دار
          </FilterCheck>
        </div>
      </div>
    </BottomSheet>
  );
}
