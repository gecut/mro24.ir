"use client";

import { useState } from "react";
import { match } from "ts-pattern";

import { CdnImage, CmsRichText, DrawerSheet, LinkButton, StatusMessage, SubmitButton } from "@/shared/ui";

import type { QuickViewTarget } from "./_quick-view-overlay.util";
import type { AwaitedProduct } from "./awaited.types";

import { ProductFacts } from "./_product-facts.comp";
import { QuickViewPurchase } from "./_quick-view-purchase.comp.client";
import { type QuickView, useQuickView } from "./quick-view.feature.client";

export type QuickViewSheetProps = {
  isOpen: boolean;
  onClose: (options?: { isNavigating?: boolean }) => void;
  product: QuickViewTarget;
};

/** The same boxes as the product, so nothing moves when it comes. */
function Loading() {
  return (
    <div aria-busy="true" aria-label="در حال دریافت محصول" className="grid gap-3 motion-safe:animate-pulse" role="status">
      <div className="bg-accent/5 rounded-card h-52 sm:h-60" />
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-accent/5 rounded-card h-15" />
        <div className="bg-accent/5 rounded-card h-15" />
        <div className="bg-accent/5 rounded-card col-span-2 h-15" />
      </div>
    </div>
  );
}

function Product({ product }: { product: AwaitedProduct }) {
  return (
    <div className="grid gap-3 text-center">
      <div className="bg-accent/5 rounded-card relative h-52 overflow-hidden sm:h-60">
        <CdnImage
          alt={product.image?.alt ?? product.title}
          className="object-contain p-4"
          fallbackType="product"
          fill
          media={product.image}
          sizes="(max-width: 640px) 100vw, 560px"
          variant="card"
        />
      </div>
      <ProductFacts className="bg-accent/5" product={product} />
      {product.description ? (
        <div className="bg-accent/5 rounded-card type-caption text-muted line-clamp-4 px-4 py-3">
          <CmsRichText data={product.description} />
        </div>
      ) : null}
    </div>
  );
}

/** A product over the list: what it is, what it costs now, and buying it without leaving the page. */
export function QuickViewSheet({ isOpen, onClose, product }: QuickViewSheetProps) {
  const { retry, view } = useQuickView(isOpen ? product.slug : null);
  const [last, setLast] = useState<QuickView>(view);

  // While the sheet leaves the screen it still shows its product.
  if (isOpen && last !== view && !(last.kind === "loading" && view.kind === "loading")) setLast(view);
  const shown = isOpen ? view : last;

  return (
    <DrawerSheet
      footer={shown.kind === "ready" ? (
        <QuickViewPurchase
          key={String(shown.product.id)}
          onLeave={() => onClose({ isNavigating: true })}
          onStockChange={retry}
          product={shown.product}
        />
      ) : undefined}
      footerTone="plain"
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      open={isOpen}
      title={shown.kind === "ready" ? shown.product.title : product.title}
    >
      {match(shown)
        .with({ kind: "loading" }, () => <Loading />)
        .with({ kind: "ready" }, ({ product: ready }) => <Product product={ready} />)
        .with({ kind: "gone" }, () => (
          <div className="grid gap-3">
            <StatusMessage tone="warning">این محصول دیگر در فروشگاه نیست.</StatusMessage>
            <LinkButton href="/shop" onClick={() => onClose({ isNavigating: true })} variant="secondary">
              مشاهده سایر محصولات
            </LinkButton>
          </div>
        ))
        .with({ kind: "failed" }, () => (
          <div className="grid gap-3">
            <StatusMessage tone="danger">محصول دریافت نشد. اتصال اینترنت را بررسی کنید.</StatusMessage>
            <SubmitButton isPending={false} onPress={retry} pendingLabel="در حال دریافت…" type="button">
              تلاش دوباره
            </SubmitButton>
          </div>
        ))
        .exhaustive()}
    </DrawerSheet>
  );
}
