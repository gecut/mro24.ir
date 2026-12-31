import type { Metadata } from "next";

import { navigation } from "next/cache";
import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { getLandingData } from "@/modules/content/server";
import { forwardedCookieHeader } from "@/shared/lib";
import { logWebError, logWebWarn, realVisit, serverApi, webTraceId } from "@/shared/lib/server";
import { Breadcrumb, SectionHeading } from "@/shared/ui";

import type { CartData } from "./_state.types";
import type { SuggestedProduct } from "./suggestions.feature.client";

import { CartPageSkeleton } from "./_page.skeleton";
import { CartPage } from "./cart.page.client";
import { CartSeed } from "./seed.comp.client";

/** More than the grid shows, because a product of the cart leaves the list. */
const popularProducts = 12;
const emptyCart: CartData = { id: "", items: [], subtotal: 0 };

export const cartRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "سبد خرید",
};

/** The visitor's cart, or `null` when the API call failed; the failure is logged here because it degrades to an error state. */
async function loadSeedCart(traceId: string): Promise<CartData | null> {
  const startedAt = performance.now();

  try {
    return await (await serverApi()).cart.get({});
  } catch (error) {
    unstable_rethrow(error);
    logWebError(
      {
        component: "cart",
        durationMs: performance.now() - startedAt,
        event: "web.cart.seed_failed",
        traceId,
      },
      error,
      "Cart seed failed; the cart shows an error state",
    );

    return null;
  }
}

/**
 * Brings the cart along with the cart page, so a direct visit does not wait for the browser to ask. Every other page
 * leaves the cart to the browser (`CartProvider`). Without a session or guest cookie it seeds an empty cart: a
 * cookieless server call would mint a guest id whose `Set-Cookie` never reaches the browser.
 */
async function ServerCart() {
  // Only a visit reads the cart: many links lead here, and none of their prefetches may ask the API.
  await navigation();
  await realVisit();
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);

  if (forwardedCookieHeader(cookieStore.getAll()) === null) return <CartSeed cart={emptyCart} />;

  return <CartSeed cart={await loadSeedCart(webTraceId(requestHeaders))} />;
}

/** What sells best, then the newest of the first shelf. Without an answer the part stays empty and the cart is shown all the same. */
async function loadPopularProducts(): Promise<SuggestedProduct[]> {
  const startedAt = performance.now();

  try {
    const { bestSellers, firstShelf } = await getLandingData();
    const byId = new Map([...bestSellers, ...(firstShelf?.products ?? [])].map((product) => [product.id, product]));

    return [...byId.values()].slice(0, popularProducts);
  } catch (error) {
    unstable_rethrow(error);
    logWebWarn(
      { component: "cart", durationMs: performance.now() - startedAt, event: "web.cart.popular_failed" },
      error,
      "Popular products unavailable; the cart is shown without them",
    );

    return [];
  }
}

// Cookie presence only, no `auth.me`: the cart must render while the CMS is down, and the press to go on checks the session.
async function CartWithCookies() {
  await navigation();
  const [cookieStore, popular] = await Promise.all([cookies(), loadPopularProducts()]);

  return <CartPage isEmpty={forwardedCookieHeader(cookieStore.getAll()) === null} popular={popular} />;
}

export function CartRoutePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10" data-page-frame="">
      <Suspense fallback={null}>
        <ServerCart />
      </Suspense>
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: "سبد خرید" }]} />
      <SectionHeading as="h1" title="سبد خرید" />
      <Suspense fallback={<CartPageSkeleton />}>
        <CartWithCookies />
      </Suspense>
    </div>
  );
}
