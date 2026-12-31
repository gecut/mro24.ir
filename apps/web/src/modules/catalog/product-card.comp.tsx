import type { CardPurchaseProduct } from "@/modules/carts/features";
import type { PricedCard } from "@/shared/lib/client";

import { CardPrice, CdnImage, type MediaLike } from "@/shared/ui";

import { CardLink } from "./_card-link.comp.client";
import { CardPurchase } from "./_card-purchase.comp.client";
import { CardStatusChip } from "./_card-status-chip.comp.client";

export type ProductCardProduct = CardPurchaseProduct & PricedCard & {
  hoverImage: MediaLike | null;
};

export type ProductCardProps = {
  /** Fetch the photo with high priority: only for cards in the first viewport, where one is the LCP. */
  imagePreload?: boolean;
  product: ProductCardProduct;
  /** The units the visitor plans to buy: the card shows the unit price that quantity reaches. */
  quantity?: number;
  /** `muted` on the white page; `raised`, a white card, on a coloured band. */
  surface?: "muted" | "raised";
  titleAs?: "h2" | "h3";
};

const sizes = "(max-width: 767px) 45vw, (max-width: 1279px) 30vw, 20vw";

/**
 * A product in a grid or a shelf: the photo on a pale green tile, the name in two lines, the price, and the button that
 * buys it without leaving the list. The link of the name stretches over the card and opens the quick view; the button
 * lies above it. The card is rendered on the server, and only the parts that react are client code: the link, the
 * price of this moment and the button.
 *
 * Padding and radii come from the card's own width (`card-fluid`), so it fits a phone shelf and a wide grid.
 */
export function ProductCard({
  imagePreload = false,
  product,
  quantity = 1,
  surface = "muted",
  titleAs: Title = "h2",
}: ProductCardProps) {
  const swaps = product.image !== null && product.hoverImage !== null;
  // Prices only through the clock-aware client parts, so an open page changes them at the end of a sale.
  const pricing = { inStock: product.inStock, priceChange: product.priceChange, prices: product.prices };
  // What the button needs, and not the whole product: it is written into the page once more for the client code.
  const purchase: CardPurchaseProduct = {
    id: product.id,
    image: product.image,
    inStock: product.inStock,
    prices: product.prices,
    slug: product.slug,
    soleVariant: product.soleVariant,
    title: product.title,
  };

  return (
    // The wrapper is the size container, so padding and radii follow the card's width wherever it sits.
    <div className="@container h-full">
      <article
        className={`group ${surface === "raised" ? "bg-surface" : "bg-surface-secondary"} text-foreground card-fluid relative flex h-full flex-col`}
      >
        <div className="relative">
          <div className="bg-accent/5 radius-inner relative aspect-square overflow-hidden sm:aspect-4/3">
            {/* The photos of a sold-out product fade; its label does not. */}
            <div className={product.inStock ? "" : "opacity-50"}>
              <CdnImage
                alt={product.image?.alt ?? product.title}
                className="object-contain p-2.5"
                containerClassName={`absolute inset-0 transition-opacity duration-base ease-standard ${swaps ? "pointer-fine:group-hover:opacity-0" : ""}`}
                fallbackType="product"
                fill
                media={product.image}
                preload={imagePreload}
                sizes={sizes}
                variant="card"
              />
              {swaps ? (
                // Not displayed at all where no pointer can hover, so a phone never downloads the second photo.
                <CdnImage
                  alt=""
                  className="object-contain p-2.5"
                  containerClassName="absolute inset-0 hidden opacity-0 pointer-fine:block transition-opacity duration-base ease-standard pointer-fine:group-hover:opacity-100"
                  fill
                  media={product.hoverImage}
                  showSkeleton={false}
                  sizes={sizes}
                  variant="card"
                />
              ) : null}
            </div>
          </div>
          <CardStatusChip {...pricing} />
        </div>

        <div className="card-fluid-gap flex flex-1 flex-col gap-1">
          <Title className="type-caption min-h-10 leading-5 font-semibold">
            <CardLink
              className="pointer-fine:group-hover:text-accent duration-fast ease-standard after:radius-outer focus-visible:after:outline-accent line-clamp-2 transition-colors after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
              product={{ slug: product.slug, title: product.title }}
            >
              {product.title}
            </CardLink>
          </Title>

          <CardPrice {...pricing} quantity={quantity} />
          <CardPurchase product={purchase} />
        </div>
      </article>
    </div>
  );
}
