import type { getCatalog, getCatalogFacets, getProduct } from "./storefront.service.server";

export type AwaitedCatalog = Awaited<ReturnType<typeof getCatalog>>;
export type AwaitedProduct = NonNullable<Awaited<ReturnType<typeof getProduct>>>;
export type AwaitedCatalogFacets = Awaited<ReturnType<typeof getCatalogFacets>>;
export type ListedProduct = AwaitedCatalog["items"][number];
/** What buying a product needs. Its page gives the description on its own, already drawn. */
export type SoldProduct = Omit<AwaitedProduct, "description">;
