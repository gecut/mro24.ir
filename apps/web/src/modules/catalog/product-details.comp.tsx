import type { ReactNode } from "react";

import { cn } from "@heroui/styles";
import Link from "next/link";
import { Fragment } from "react";

import { catalogResultsHref, formatNumber } from "@/shared/lib";
import { CodeText } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

export type ProductDetailsProps = {
  /** Store-wide size and care guidance, one paragraph per entry; empty hides the section. */
  careGuide: readonly string[];
  product: AwaitedProduct;
};

/** Tags shown before the rest fold behind a native disclosure. */
const visibleTagCount = 8;

const linkClassName =
  "text-foreground pointer-fine:hover:text-accent transition-colors duration-fast ease-standard";

type SpecRowProps = { children: ReactNode; label: string };

function SpecRow({ children, label }: SpecRowProps) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-4 sm:grid-cols-[7rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-foreground min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

type TagLinksProps = { tags: AwaitedProduct["tags"] };

function TagLinks({ tags }: TagLinksProps) {
  return tags.map((tag, index) => (
    <Fragment key={String(tag.id)}>
      {index > 0 ? "، " : null}
      <Link className={linkClassName} href={catalogResultsHref({ tag: tag.slug })}>
        {tag.title}
      </Link>
    </Fragment>
  ));
}

/**
 * What there is to look up: the code, the brand, the tags, and the advice of the shop. Every value comes from the product or
 * the store settings.
 */
export function ProductDetails({ careGuide, product }: ProductDetailsProps) {
  const skus = product.variants.map((variant) => variant.sku).filter(Boolean);
  const shownTags = product.tags.slice(0, visibleTagCount);
  const foldedTags = product.tags.slice(visibleTagCount);

  return (
    <div className={cn("mt-6 grid items-start gap-6", careGuide.length > 0 && "lg:grid-cols-2")}>
      <section aria-labelledby="product-specs-title" className="bg-surface-secondary rounded-surface p-5 lg:p-8">
        <h2 className="type-section-title text-foreground" id="product-specs-title">
          مشخصات
        </h2>
          <dl className="type-body mt-4 grid gap-3">
            {product.brand ? (
              <SpecRow label="برند">
                <Link className={linkClassName} href={catalogResultsHref({ brand: product.brand.slug })}>
                  {product.brand.title}
                </Link>
              </SpecRow>
            ) : null}
            {skus.length > 0 ? (
              <SpecRow label="کد">
                <CodeText>{skus.join(" / ")}</CodeText>
              </SpecRow>
            ) : null}
            <SpecRow label="مدل‌ها">
              {product.variants.map((variant) => variant.title).join("، ")}
            </SpecRow>
            {product.categories.length > 0 ? (
              <SpecRow label="دسته">
                {product.categories.map((category, index) => (
                  <Fragment key={String(category.id)}>
                    {index > 0 ? "، " : null}
                    <Link className={linkClassName} href={`/shop/c/${category.slug}`}>
                      {category.title}
                    </Link>
                  </Fragment>
                ))}
              </SpecRow>
            ) : null}
            {product.tags.length > 0 ? (
              <SpecRow label="برچسب‌ها">
                <TagLinks tags={shownTags} />
                {foldedTags.length > 0 ? (
                  <details className="group mt-1">
                    <summary className="text-accent type-caption cursor-pointer list-none font-semibold group-open:hidden">
                      {`و ${formatNumber(foldedTags.length)} برچسب دیگر`}
                    </summary>
                    <TagLinks tags={foldedTags} />
                  </details>
                ) : null}
              </SpecRow>
            ) : null}
          </dl>
        </section>

      {careGuide.length > 0 ? (
        <section aria-labelledby="product-care-title" className="bg-surface-secondary rounded-surface p-5 lg:p-8">
          <h2 className="type-section-title text-foreground" id="product-care-title">
            نگهداری
          </h2>
          <div className="text-muted type-body mt-4 grid max-w-prose gap-3">
            {careGuide.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
