"use client";

import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useRef } from "react";

import type { AwaitedProduct } from "./awaited.types";

import { OutOfStock } from "./_out-of-stock.comp.client";
import { PurchaseBox } from "./_purchase-box.comp.client";
import { StockAlert } from "./_stock-alert.comp.client";
import { TierRuler } from "./_tier-ruler.comp.client";
import { VariantSelector } from "./_variant-selector.comp.client";
import { useProductPurchase } from "./product-purchase.feature.client";

type ProductPurchasePanelProps = {
  /** Store-wide notes shown in one quiet line under the actions: shipping, returns, payment. */
  notes: readonly string[];
  product: AwaitedProduct;
};

/** Store-wide notes in quiet wrapping text; each note leads with a small check, so a wrap never strands a separator. */
function PurchaseNotes({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null;

  return (
    <ul
      aria-label="شرایط خرید"
      className="text-muted type-caption flex flex-wrap gap-x-4 gap-y-1.5"
    >
      {notes.map((note) => (
        <li key={note} className="inline-flex items-center gap-1.5">
          <CheckCircle aria-hidden="true" className="size-3.5 shrink-0" />
          {note}
        </li>
      ))}
    </ul>
  );
}

export function ProductPurchasePanel({
  notes,
  product,
}: ProductPurchasePanelProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const purchase = useProductPurchase(product, { isQuiet: true });

  if (!purchase)
    return <OutOfStock productId={product.id} />;

  const { offersStockAlert, prices, quantity, readStock, variants } = purchase;

  /** Loads the page again with the purchase block. The focus waits on the section, because the pressed button goes away. */
  function showStock() {
    sectionRef.current?.focus();
    readStock();
  }

  return (
    // The order follows how the price is set: the model, then the count that fixes the unit price, then the price and the button.
    <section ref={sectionRef} aria-label="انتخاب مدل و خرید" className="grid gap-4 outline-none" tabIndex={-1}>
      {variants.offered.length > 1 ? (
        <VariantSelector
          haveOnePrice={variants.haveOnePrice}
          onSelect={variants.select}
          selected={variants.selected}
          variants={variants.offered}
        />
      ) : null}
      <TierRuler
        onQuantityChange={(next) => void quantity.change(next)}
        stops={prices.stops}
      />
      {/* Keyed by the variant: a message about one variant never stays under another. */}
      {offersStockAlert ? (
        <StockAlert key={String(variants.selected.id)} onInStock={showStock} variantId={variants.selected.id} />
      ) : null}
      <PurchaseBox productId={product.id} purchase={purchase} />
      <PurchaseNotes notes={notes} />
    </section>
  );
}
