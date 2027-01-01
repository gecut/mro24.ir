import type { Metadata } from "next";

import { Suspense } from "react";

import { getSeoSite, productJsonLd, productMetadata } from "@/shared/lib/server";
import { JsonLdScript } from "@/shared/ui/server";

import { ProductPage } from "./product.page.server";
import { getProduct } from "./storefront.service.server";

type ProductRouteProps = { params: Promise<{ slug: string }> };

export async function generateProductRouteMetadata({
  params,
}: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;

  const product = await getProduct(slug);

  if (!product) return {};

  return productMetadata(product, await getSeoSite());
}

export function ProductRoutePage(props: ProductRouteProps) {
  return (
    <>
      <Suspense fallback={null}>
        <JsonLdScript
          input={props.params}
          load={async ({ slug }) => {
            const product = await getProduct(slug);

            return product && productJsonLd(product, await getSeoSite());
          }}
        />
      </Suspense>
      <ProductPage {...props} />
    </>
  );
}
