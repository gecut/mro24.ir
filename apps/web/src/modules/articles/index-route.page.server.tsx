import type { Metadata } from "next";

import { Suspense } from "react";

import { BRAND_NAME } from "@/shared/lib";
import { skipInBuild } from "@/shared/lib/server";

import { ArticleListSkeleton } from "./_list.skeleton";
import { ArticleListPage } from "./list.page.server";

export const articleIndexRouteMetadata: Metadata = {
  alternates: { canonical: "/blogs" },
  description: `راهنماها و مقاله‌های ${BRAND_NAME} برای انتخاب، نگهداری و خرید بهتر.`,
  title: "مقالات و مجله",
};

async function ArticleIndex() {
  await skipInBuild();

  return <ArticleListPage />;
}

/** `/blogs`, stored complete. */
export function ArticleIndexRoutePage() {
  return (
    <Suspense fallback={<ArticleListSkeleton />}>
      <ArticleIndex />
    </Suspense>
  );
}
