import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/features/products/ProductCard";
import { ProductDetailClient } from "@/components/features/products/ProductDetailClient";
import {
  getProductBySlug,
  getProductReviews,
  getProducts,
  getRelatedProducts,
} from "@/services/catalog.service";
import { SkeletonDelay } from "@/components/ui/SkeletonDelay";
import { ProductDetailSkeleton } from "@/components/ui/skeletons/ProductDetailSkeleton";

// خروجی استاتیک: همه محصولات در زمان build ساخته می‌شوند
export const dynamicParams = false;

export function generateStaticParams() {
  return getProducts().map((product) => ({
    slug: product.slug,
  }));
}

interface ProductDetailsPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const reviews = getProductReviews(product.id);
  const relatedProducts = getRelatedProducts(product.id, 4);

  return (
    <SkeletonDelay skeleton={<ProductDetailSkeleton />}>
      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-8 sm:px-6">
        <Breadcrumb
          items={[
            { label: "خانه", href: "/" },
            { label: "محصولات", href: "/products" },
            { label: product.title },
          ]}
        />

        <ProductDetailClient product={product} />

        <section className="space-y-4 rounded-3xl bg-default/60 p-6">
          <SectionHeading
            title="نظرات مشتریان"
            subtitle="دیدگاه خریداران درباره کیفیت و تازگی این محصول"
          />
          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="space-y-2 rounded-lg bg-background p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-foreground">
                      {review.author}
                    </span>
                    <span className="text-muted">{review.date}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {review.comment}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">
              هنوز دیدگاهی برای این محصول ثبت نشده است.
            </p>
          )}
        </section>

        {relatedProducts.length > 0 ? (
          <section className="space-y-5">
            <SectionHeading title="محصولات مشابه و پیشنهادی" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </SkeletonDelay>
  );
}
