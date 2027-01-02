"use client";

import { Button } from "@heroui/react";
import { TrashBinTrash } from "@solar-icons/react-perf/category/ui/Linear";
import Link from "next/link";

import { CdnImage, Price, QuantityCounter } from "@/shared/ui";

import type { CartLine as Line } from "./cart.feature.client";

export type CartLineProps = { line: Line };

/** One product of the cart: what it is and costs above, the bin and its count below. */
export function CartLine({ line: { item, remove, setQuantity } }: CartLineProps) {
  const { product, quantity, unitPrice, variant } = item;
  const href = `/shop/${product.slug}`;

  return (
    <div className="flex h-full w-full flex-col justify-between gap-4 rounded-2xl bg-default/60 p-4">
      <div className="flex items-center gap-3.5">
        <Link className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[8px] bg-default/30" href={href}>
          <CdnImage
            alt={product.image?.alt ?? product.title}
            className="object-contain p-1.5"
            fallbackType="product"
            fill
            media={product.image}
            sizes="96px"
            variant="thumbnail"
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <Link
            className="line-clamp-2 block text-sm font-extrabold text-foreground hover:text-primary sm:text-base"
            data-press="text"
            href={href}
          >
            {product.title}
          </Link>
          <p className="text-xs text-muted">{variant.title}</p>
          <p className="text-[11px] font-semibold text-primary">
            قیمت: <Price amount={unitPrice} />
          </p>
        </div>
      </div>

      <div className="flex w-full items-center gap-1.5">
        <Button
          aria-label={`حذف ${product.title} از سبد خرید`}
          className="size-11! min-h-11! min-w-11! aspect-square shrink-0 rounded-[8px]! p-0! sm:size-9! sm:min-h-9! sm:min-w-9!"
          isIconOnly
          onPress={remove}
          variant="danger"
        >
          <TrashBinTrash size={17} />
        </Button>

        <QuantityCounter
          ariaLabel={`تعداد ${product.title}`}
          className="min-w-0 flex-1 rounded-[8px]"
          minValue={0}
          onChange={setQuantity}
          value={quantity}
        />
      </div>
    </div>
  );
}
