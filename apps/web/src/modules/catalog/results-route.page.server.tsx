import type { Metadata } from "next";

import { isShopSuspended } from "@/modules/license/server";

import { readCatalogState } from "./_state.util";
import { ListingPage } from "./listing.page.server";
import { listingMetadata } from "./metadata.service.server";

type SearchParams = Record<string, string | string[] | undefined>;

type ResultsRouteProps = { searchParams: Promise<SearchParams> };

function toUrlSearchParams(params: SearchParams): URLSearchParams {
  return new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => [value ?? []].flat().map((item) => [key, item])),
  );
}

export async function generateResultsRouteMetadata({ searchParams }: ResultsRouteProps): Promise<Metadata> {
  // A suspended page reads nothing of the visit, and Next.js refuses to store one whose metadata alone does.
  if (await isShopSuspended()) return { robots: { follow: true, index: false } };

  return { ...await listingMetadata(readCatalogState(toUrlSearchParams(await searchParams))), robots: { follow: true, index: false } };
}

/** `/shop/results`: every filtered, sorted or searched view. The only listing that reads the query, so the only one per request. */
export async function ResultsRoutePage({ searchParams }: ResultsRouteProps) {
  return <ListingPage applied={readCatalogState(toUrlSearchParams(await searchParams))} isResults />;
}
