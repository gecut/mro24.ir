"use client";

import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";

import { formatNumber } from "@/shared/lib";
import { IntentLink, Money, QuantityStepper, StatusRegion, SubmitButton, useReturnedFocus } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { StockAlert } from "./_stock-alert.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";
import { useWish, WishButton } from "./_wish-button.comp.client";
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
  const isSoldOut = purchase === null || purchase.isSoldOut;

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

      <div className="flex items-stretch gap-2">
        {isSoldOut ? null : purchase.cart.quantity > 0 ? (
          <QuantityStepper
            className="flex-1"
            isPending={purchase.cart.isPending}
            label="تعداد در سبد خرید"
            max={purchase.quantity.max}
            onChange={(next) => void purchase.quantity.change(next)}
            onRemove={() => void purchase.cart.remove()}
            value={purchase.quantity.value}
          />
        ) : (
          <SubmitButton
            className="min-h-control flex-1"
            isPending={purchase.add.isPending}
            onPress={() => void purchase.add.run()}
            pendingLabel="در حال افزودن…"
            type="button"
          >
            <Shop aria-hidden="true" className="size-5 shrink-0" />
            <span>افزودن به سبد خرید</span>
          </SubmitButton>
        )}
        <WishButton hasLabel={isSoldOut} heart={heart} />
      </div>

      {/* The counter says that it worked; only what went wrong needs words. */}
      <StatusRegion message={purchase?.notice?.tone === "danger" ? purchase.notice : null} />
      {message}
    </div>
  );
}
