"use client";

import { Button } from "@heroui/react";

import { type CardPurchaseProduct, useCardPurchase } from "@/modules/carts/features";
import { QuantityStepper, StatusRegion, useOverlay, useReturnedFocus } from "@/shared/ui";

import { CardStockAlert } from "./_card-stock-alert.comp.client";
import { quickViewOverlay } from "./_quick-view-overlay.util";

export type CardPurchaseProps = { product: CardPurchaseProduct };

const actionClass = "min-h-control lg:min-h-control-sm w-full px-2";

/**
 * Buying from the card. The add button turns into the counter in the same place, so the card keeps its height. A product
 * with a choice of models opens the quick view, and a sold-out one takes the request to tell when it is back.
 */
export function CardPurchase({ product }: CardPurchaseProps) {
  const { add, canBuy, change, hasChoice, isPending, notice, quantity } = useCardPurchase(product);
  const { openOverlay } = useOverlay();
  const place = useReturnedFocus<HTMLDivElement>(isPending);

  function action() {
    if (quantity > 0) {
      return (
        <QuantityStepper
          className="w-full"
          label={`تعداد ${product.title} در سبد خرید`}
          onChange={(next) => void change(next)}
          onRemove={() => void change(0)}
          size="sm"
          value={quantity}
        />
      );
    }
    if (canBuy) {
      return (
        <Button aria-label={`افزودن ${product.title} به سبد خرید`} className={actionClass} onPress={() => void add()} variant="primary">
          <span className="type-label truncate">افزودن به سبد خرید</span>
        </Button>
      );
    }
    if (product.inStock || hasChoice || product.soleVariant === null) {
      return (
        <Button
          aria-label={`مشاهده ${product.title}`}
          className={actionClass}
          onPress={() => openOverlay(quickViewOverlay(product))}
          variant={product.inStock ? "primary" : "secondary"}
        >
          <span className="type-label truncate">{product.inStock ? "انتخاب مدل" : "مشاهده محصول"}</span>
        </Button>
      );
    }

    return <CardStockAlert className={actionClass} productTitle={product.title} variantId={product.soleVariant.id} />;
  }

  return (
    // Above the stretched link of the card, which covers everything else.
    <div ref={place} className="relative z-10 mt-auto grid gap-2 pt-2">
      {action()}
      <StatusRegion className="empty:hidden" message={notice} />
    </div>
  );
}
