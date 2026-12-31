import { notFound } from "next/navigation";

import { rememberListing } from "@/shared/lib/server";

import type { CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

import { EmptyResults } from "./_empty-results.comp.client";
import { ListingPagination } from "./_listing-pagination.comp.client";
import { CatalogProvider, ResultsArrival } from "./_listing.provider.client";
import { catalogHref } from "./_state.util";
import { ListingToolbar } from "./_toolbar.comp.client";
import { ProductCard } from "./product-card.comp.client";
import { getCatalogFacets, getListing, getStoredListing } from "./storefront.service.server";

type ListingPageProps = {
  applied: CatalogState;
  /** A view of `/shop/results`. A page number past the end then shows the last page; an address of its own is a missing page. */
  isResults?: boolean;
};

/** The cards of the first row, of a phone and of a wide screen. */
const cardsInView = 4;

async function readResults(applied: CatalogState, facets: AwaitedCatalogFacets) {
  const results = await getListing(applied, facets);

  return applied.page > results.totalPages && results.totalPages > 0
    ? getListing({ ...applied, page: results.totalPages }, facets)
    : results;
}

export async function ListingPage({ applied, isResults = false }: ListingPageProps) {
  const facets = await getCatalogFacets();

  if (applied.category && !facets.categories.some(({ slug }) => slug === applied.category)) notFound();
  const catalog = isResults ? await readResults(applied, facets) : await getStoredListing(applied);

  if (!catalog) notFound();
  if (!isResults) rememberListing(catalogHref(applied), catalog.items);

  return (
    <CatalogProvider applied={applied} facets={facets}>
      <section aria-label="نتایج محصولات" className="min-w-0 space-y-5 outline-none lg:col-span-9" data-focus-key="results" tabIndex={-1}>
        <ResultsArrival href={catalogHref(applied)} total={catalog.totalItems} />
        <ListingToolbar totalItems={catalog.totalItems} />
        {catalog.items.length > 0 ? (
          <div className="grid snap-x snap-mandatory grid-flow-col grid-rows-2 gap-3 overflow-x-auto pb-1 scrollbar-none auto-cols-[calc((100%-1.5rem)/2.2)] sm:auto-cols-[calc((100%-2rem)/2.8)] [&>*]:snap-start md:grid-flow-row md:grid-rows-none md:auto-cols-auto md:grid-cols-3 md:gap-4 md:overflow-visible xl:grid-cols-4">
            {catalog.items.map((product, index) => (
              <ProductCard key={String(product.id)} imagePreload={index < cardsInView} product={product} />
            ))}
          </div>
        ) : <EmptyResults />}
      </section>
      <ListingPagination currentPage={catalog.page} totalPages={catalog.totalPages} />
    </CatalogProvider>
  );
}
