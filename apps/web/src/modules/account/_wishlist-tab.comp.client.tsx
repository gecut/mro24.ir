"use client";

import Link from "next/link";

import { ProductCard } from "@/modules/catalog";

import type { WishlistProduct } from "./profile.types";

export function WishlistTab({ products }: { products: WishlistProduct[] }) {
  if (products.length === 0) {
    return (
      <div className="space-y-3 rounded-2xl bg-default/60 p-8 text-right text-sm text-muted">
        <p>فهرست علاقه‌مندی‌های شما خالی است.</p>
        <Link className="inline-block rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover" href="/shop">
          مشاهده محصولات فروشگاه
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} showWishlistToggle />
      ))}
    </div>
  );
}
