import type { Metadata } from "next";

import { Suspense } from "react";

import { getArticle } from "@/modules/content/server";
import { articleJsonLd, articleMetadata, getSeoSite } from "@/shared/lib/server";
import { JsonLdScript } from "@/shared/ui/server";

import { ArticleSkeleton } from "./_detail.skeleton";
import { ArticlePage } from "./detail.page.server";

type ArticleRouteProps = { params: Promise<{ slug: string }> };

export async function generateArticleDetailRouteMetadata({ params }: ArticleRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  return article ? articleMetadata(article, await getSeoSite()) : {};
}

async function ArticleContent({ params }: ArticleRouteProps) {
  return <ArticlePage slug={(await params).slug} />;
}

export function ArticleDetailRoutePage(props: ArticleRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          input={props.params}
          load={async ({ slug }) => {
            const article = await getArticle(slug);

            return article && articleJsonLd(article, await getSeoSite());
          }}
        />
      </Suspense>
      <Suspense fallback={<ArticleSkeleton />}>
        <ArticleContent {...props} />
      </Suspense>
    </>
  );
}
