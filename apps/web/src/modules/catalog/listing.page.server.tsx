import { notFound } from "next/navigation";

import { rememberListing } from "@/shared/lib/server";

import type { CatalogState } from "./_state.util";
import type { AwaitedCatalogFacets } from "./awaited.types";

import { EmptyResults } from "./_empty-results.comp.client";
import { ListingPagination } from "./_listing-pagination.comp.client";
import { ListingResults } from "./_listing-results.comp.client";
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

/** While a press is on its way the products fade a little, and only when it takes long. They come back at once. */
const waitingClassName =
  "group-aria-busy/results:opacity-60 group-aria-busy/results:transition-opacity group-aria-busy/results:delay-150 group-aria-busy/results:duration-150 group-aria-busy/results:ease-[cubic-bezier(0.23,1,0.32,1)]";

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
      <ListingResults>
        <ResultsArrival href={catalogHref(applied)} total={catalog.totalItems} />
        <ListingToolbar totalItems={catalog.totalItems} />
        <div className={waitingClassName} data-results-body="">
          {catalog.items.length > 0 ? (
            // A grid of its own for each address, so the sideways row of a phone starts at its first card.
            <div key={catalogHref(applied)} className="grid snap-x snap-mandatory grid-flow-col grid-rows-2 gap-3 overflow-x-auto pb-1 scrollbar-none auto-cols-[calc((100%-1.5rem)/2.2)] sm:auto-cols-[calc((100%-2rem)/2.8)] [&>*]:snap-start md:grid-flow-row md:grid-rows-none md:auto-cols-auto md:grid-cols-3 md:gap-4 md:overflow-visible xl:grid-cols-4">
              {catalog.items.map((product, index) => (
                <ProductCard key={String(product.id)} imagePreload={index < cardsInView} product={product} />
              ))}
            </div>
          ) : <EmptyResults />}
        </div>
      </ListingResults>
      <ListingPagination currentPage={catalog.page} totalPages={catalog.totalPages} />
    </CatalogProvider>
  );
}
