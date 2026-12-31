"use client";

import { formatNumber } from "@/shared/lib";
import { IntentLink, Money, StatusRegion, useReturnedFocus } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { BuyRow } from "./_buy-row.comp.client";
import { StockAlert } from "./_stock-alert.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";
import { useWish } from "./_wish-button.comp.client";
import { useProductPurchase } from "./product-purchase.feature.client";

export type QuickViewPurchaseProps = {
  /** Before the link to the page is followed. */
  onLeave: () => void;
  /** The product was read again after its stock changed. */
  onStockChange: () => void;
  product: AwaitedProduct;
};

/** The foot of the quick view: the way to the whole page, the price of now, and the button that turns into the counter. */
export function QuickViewPurchase({ onLeave, onStockChange, product }: QuickViewPurchaseProps) {
  const purchase = useProductPurchase(product, { isQuiet: true });
  const { heart, message } = useWish(product.id);
  const place = useReturnedFocus<HTMLDivElement>((purchase?.add.isPending ?? false) || (purchase?.cart.isPending ?? false));
  const unit = purchase?.prices.unit;

  return (
    <div ref={place} className="grid gap-2.5 outline-none" tabIndex={-1}>
      <div className="bg-accent/5 rounded-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <IntentLink
          className="type-label text-accent pointer-fine:hover:text-foreground inline-flex min-h-8 items-center"
          href={`/shop/${product.slug}`}
          idle="frame"
          onClick={onLeave}
        >
          مشاهدهٔ صفحهٔ کامل محصول
        </IntentLink>
        {unit ? (
          <p className="flex items-baseline gap-2">
            {unit.normalUnitPrice === null ? null : (
              <del className="type-caption text-muted tabular-nums">
                <span className="sr-only">قیمت پیش از تخفیف </span>
                {formatNumber(unit.normalUnitPrice)}
              </del>
            )}
            <span className="type-section-title">
              <Money amount={unit.unitPrice} />
            </span>
          </p>
        ) : null}
      </div>

      {purchase && purchase.variants.offered.length > 1 ? (
        <VariantSelector
          haveOnePrice={purchase.variants.haveOnePrice}
          onSelect={purchase.variants.select}
          selected={purchase.variants.selected}
          variants={purchase.variants.offered}
        />
      ) : null}

      {purchase?.offersStockAlert ? (
        <StockAlert key={String(purchase.variants.selected.id)} onInStock={onStockChange} variantId={purchase.variants.selected.id} />
      ) : null}

      <BuyRow heart={heart} purchase={purchase} />

      {/* The counter says that it worked; only what went wrong needs words. */}
      <StatusRegion message={purchase?.notice?.tone === "danger" ? purchase.notice : null} />
      {message}
    </div>
  );
}
