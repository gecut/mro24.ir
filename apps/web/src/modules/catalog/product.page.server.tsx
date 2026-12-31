import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getSiteChrome } from "@/modules/content/server";
import { ProductReviews } from "@/modules/reviews";
import { loadProductReviews } from "@/modules/reviews/server";
import { Breadcrumbs, CmsRichText } from "@/shared/ui";

import { ProductBadge } from "./_product-badge.comp.client";
import { ProductChips } from "./_product-chips.comp";
import { ProductFacts } from "./_product-facts.comp";
import { ProductView } from "./_product-view.comp.client";
import { ProductPageSkeleton } from "./_product.skeleton";
import { RelatedProducts } from "./_related-products.comp";
import { ProductDetails } from "./product-details.comp";
import { ProductGallery } from "./product-gallery.comp.client";
import { ProductPurchasePanel } from "./product-purchase-panel.comp.client";
import { getCatalog, getProduct } from "./storefront.service.server";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

/** Up to four other products of the category. */
async function relatedProducts(categorySlug: string, productId: number | string) {
  const { items } = await getCatalog({ category: categorySlug, page: 1, pageSize: 5 });

  return items.filter((item) => item.id !== productId).slice(0, 4);
}

// The whole page is stored, so no read here is caught: when one fails, the render fails, and Next.js keeps the last good
// page. A caught failure would store a page without its reviews or its related products over the good one.
async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();
  const category = product.categories[0];
  const [related, reviews, chrome] = await Promise.all([
    category ? relatedProducts(category.slug, product.id) : [],
    loadProductReviews(product.id, 1),
    getSiteChrome(),
  ]);

  return (
    <article className="pt-header-clear pb-section">
      <ProductView key={String(product.id)} productId={product.id} />
      <div className="site-container">
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: "خانه", href: "/" },
            { label: "فروشگاه", href: "/shop" },
            ...(category
              ? [{ label: category.title, href: `/shop/c/${category.slug}` }]
              : []),
            { label: product.title },
          ]}
        />

        <div className="bg-surface-secondary rounded-surface grid items-start gap-5 p-4 lg:grid-cols-12 lg:gap-8 lg:p-5" data-page-frame="">
          <div className="min-w-0 lg:col-span-5">
            <ProductGallery
              key={String(product.id)}
              badge={<ProductBadge product={product} />}
              gallery={product.gallery}
              title={product.title}
            />
          </div>

          <div className="grid min-w-0 gap-4 lg:col-span-7">
            <header className="grid gap-3">
              <ProductChips product={product} />
              <h1 className="type-section-title lg:type-page-title text-foreground text-balance wrap-anywhere">
                {product.title}
              </h1>
            </header>
            {product.description ? (
              <section aria-labelledby="product-description-title" className="bg-surface rounded-card p-4">
                <h2 className="type-label" id="product-description-title">توضیحات محصول</h2>
                <div className="rich-text type-body text-muted mt-1.5 max-w-prose overflow-x-auto wrap-anywhere *:first:mt-0">
                  <CmsRichText data={product.description} />
                </div>
              </section>
            ) : null}
            <div className="bg-surface rounded-card p-3">
              <ProductFacts className="bg-surface-secondary" product={product} />
            </div>
            {/* tone-on-soft lifts the chips and the tier track to white on the grey panel. */}
            <div className="tone-on-soft">
              <ProductPurchasePanel
                key={String(product.id)}
                notes={chrome.productPage.purchaseNotes}
                product={product}
              />
            </div>
          </div>
        </div>

        <ProductDetails
          careGuide={chrome.productPage.careGuide}
          product={product}
        />

        <div className="bg-surface-secondary rounded-surface mt-6 p-5 lg:p-8">
          <ProductReviews
            key={String(product.id)}
            initial={reviews}
            productId={product.id}
          />
        </div>

        <RelatedProducts category={category} products={related} />
      </div>
    </article>
  );
}

export function ProductPage(props: ProductPageProps) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
