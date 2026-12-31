import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";
import { Breadcrumb, CmsRichText, SectionHeading } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { ProductDetails } from "./_product-details.comp.client";
import { ProductView } from "./_product-view.comp.client";
import { ProductPageSkeleton } from "./_product.skeleton";
import { ProductCard } from "./product-card.comp.client";
import { getCatalog, getProduct } from "./storefront.service.server";

type ProductPageProps = { params: Promise<{ slug: string }> };

const relatedCount = 4;

/** Four other products that can be bought now: of the first category, then of the whole shop. */
async function relatedProducts({ categories: [category], id }: AwaitedProduct) {
  const places = [...(category ? [{ category: category.slug }] : []), {}];
  // One more than wanted of the category, and enough of the shop to skip those again.
  const lists = await Promise.all(places.map((place) => getCatalog({ ...place, inStock: true, page: 1, pageSize: 2 * relatedCount + 1 })));
  const others = new Map(lists.flatMap(({ items }) => items).filter((item) => item.id !== id).map((item) => [item.id, item]));

  return [...others.values()].slice(0, relatedCount);
}

// The whole page is stored, so no read here is caught: when one fails, the render fails, and Next.js keeps the last good
// page. A caught failure would store a page without its reviews or its related products over the good one.
async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();
  const { description, ...sold } = product;
  const [related, reviews] = await Promise.all([relatedProducts(product), loadProductReviews(product.id)]);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 pb-8 sm:px-6">
      <ProductView key={`view-${product.id}`} productId={product.id} />
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { href: "/shop", label: "محصولات" }, { label: product.title }]} />
      <ProductDetails
        key={`details-${product.id}`}
        description={description ? <CmsRichText data={description} /> : null}
        product={sold}
      />
      <ProductReviews reviews={reviews} />

      {related.length > 0 ? (
        <section className="space-y-5">
          <SectionHeading title="محصولات مشابه و پیشنهادی" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {related.map((item) => <ProductCard key={String(item.id)} product={item} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
