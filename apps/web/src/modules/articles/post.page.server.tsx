import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductCard } from "@/modules/catalog";
import { getCatalog } from "@/modules/catalog/server";
import { getArticle } from "@/modules/content/server";
import { formatDate } from "@/shared/lib";
import {
  Breadcrumbs,
  CdnImage,
  CmsRichText,
  SectionHeader,
} from "@/shared/ui";

import { BlogPostSkeleton } from "./_post.skeleton";
import { blogHref } from "./_search-params.util";

type BlogPostProps = { params: Promise<{ slug: string }> };

async function BlogPostContent({ params }: BlogPostProps) {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) notFound();
  // Not caught, as on the product page: a stored article must not lose its products to one failed read.
  const { items: products } = await getCatalog({ page: 1, pageSize: 4 });

  return (
    <article className="bg-background pb-section pt-header-clear">
      <div className="site-container">
        <Breadcrumbs
          items={[
            { label: "خانه", href: "/" },
            { label: "مجله", href: "/blogs" },
            ...(article.category.slug
              ? [
                  {
                    label: article.category.title,
                    href: blogHref({ category: article.category.slug, page: 1 }),
                  },
                ]
              : []),
            { label: article.title },
          ]}
        />
        <div className="bg-surface-secondary rounded-surface mt-6 grid gap-6 p-4 sm:p-6 lg:p-block" data-page-frame="">
          <header className="grid gap-4">
            <p className="type-label flex flex-wrap items-center gap-2">
              <span className="bg-accent text-accent-foreground rounded-soft-sm px-3 py-1.5">
                {article.category.title}
              </span>
              {article.publishedAt ? (
                <time className="bg-surface text-muted rounded-soft-sm px-3 py-1.5" dateTime={article.publishedAt}>
                  {formatDate(article.publishedAt)}
                </time>
              ) : null}
            </p>
            <h1 className="type-page-title text-balance wrap-anywhere">{article.title}</h1>
            {article.author ? (
              <p className="type-caption flex items-center gap-2 font-semibold">
                <span aria-hidden="true" className="bg-surface text-accent rounded-soft-sm grid size-8 place-items-center">
                  <UserRounded className="size-4" />
                </span>
                <span className="sr-only">نویسنده:</span>
                {article.author.displayName}
              </p>
            ) : null}
          </header>
          <div className="rounded-card bg-surface-tertiary relative aspect-video max-h-96 w-full overflow-hidden">
            <CdnImage
              alt={article.featuredImage?.alt ?? article.title}
              className="object-cover"
              fallbackType="article"
              fill
              media={article.featuredImage}
              preload
              sizes="(max-width: 1279px) 100vw, 1216px"
              variant="large"
            />
          </div>
          {article.excerpt ? (
            <p className="type-body bg-surface rounded-card p-4 font-semibold text-pretty">{article.excerpt}</p>
          ) : null}
          <div className="rich-text type-body w-full max-w-176">
            <CmsRichText data={article.content} />
          </div>
        </div>

        {products.length > 0 ? (
          <section className="mt-section">
            <SectionHeader
              actions={
                <Link
                  className="text-accent inline-flex min-h-11 items-center font-semibold"
                  href="/shop"
                >
                  همه محصولات
                </Link>
              }
              className="mb-5"
              title="محصولات تازه"
            />
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {products.map((product) => (
                <li key={String(product.id)}>
                  <ProductCard product={product} titleAs="h3" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}

export function BlogPostPage(props: BlogPostProps) {
  return (
    <Suspense fallback={<BlogPostSkeleton />}>
      <BlogPostContent {...props} />
    </Suspense>
  );
}
