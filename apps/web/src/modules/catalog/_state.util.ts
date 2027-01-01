import type { inferParserType } from "nuqs/server";

import {
  createLoader,
  createParser,
  createSerializer,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { match } from "ts-pattern";

import { catalogResultsPath, safeDecodeSlug } from "@/shared/lib";

const nonnegativeInteger = createParser({
  parse(value) {
    if (!/^\d+$/.test(value)) return null;
    const number = Number(value);

    return Number.isSafeInteger(number) ? number : null;
  },
  serialize: String,
});

/** A filter that is on or absent: `inStock=1`. Any other value reads as off. */
const flag = createParser<boolean>({
  parse: (value) => (value === "1" ? true : null),
  serialize: () => "1",
}).withDefault(false);

export const catalogParsers = {
  q: parseAsString.withDefault(""),
  category: parseAsString,
  min: nonnegativeInteger,
  max: nonnegativeInteger,
  brand: parseAsString,
  inStock: flag,
  onSale: flag,
  sort: parseAsStringLiteral([
    "newest",
    "popular",
    "best-selling",
    "price-asc",
    "price-desc",
  ]).withDefault("newest"),
  page: nonnegativeInteger.withDefault(1),
};

export type CatalogState = inferParserType<typeof catalogParsers>;
export type CatalogFilterValues = Pick<
  CatalogState,
  "brand" | "category" | "inStock" | "max" | "min" | "onSale"
>;
export type CatalogAction =
  | { type: "filters"; patch: Partial<CatalogFilterValues> }
  | { type: "search"; query: string }
  | { type: "sort"; sort: CatalogState["sort"] }
  | { type: "page"; page: number }
  | { type: "reset" };

const loadCatalog = createLoader(catalogParsers);
export const serializeCatalogState = createSerializer(catalogParsers);

// The catalog listing contract rejects a longer query, which would send /shop to its error page.
const MAX_QUERY_LENGTH = 200;

/** Clamps the search to the contract's limit; a trailing lone high surrogate the cut leaves behind is dropped. */
function clampQuery(q: string): string {
  return q
    .trim()
    .slice(0, MAX_QUERY_LENGTH)
    .replace(/[\uD800-\uDBFF]$/u, "");
}

export function normalizeCatalogState(state: CatalogState): CatalogState {
  const inverted =
    state.min !== null && state.max !== null && state.min > state.max;

  return {
    ...state,
    q: clampQuery(state.q),
    category: state.category || null,
    min: inverted ? null : state.min,
    max: inverted ? null : state.max,
    brand: state.brand || null,
    page: Math.max(1, state.page),
  };
}

export function readCatalogState(input: URLSearchParams): CatalogState {
  return normalizeCatalogState(loadCatalog(input));
}

/** Other results start at their first page. The sort or the filter that is already on gives the same ones, and the page stays. */
function narrowed(current: CatalogState, patch: Partial<CatalogState>): CatalogState {
  const next = { ...current, ...patch };
  const isSame = serializeCatalogState(normalizeCatalogState(next)) === serializeCatalogState(normalizeCatalogState(current));

  return isSame ? current : { ...next, page: 1 };
}

/** The state after one press. A press that changes the results starts at their first page; any other keeps the page. */
export function nextCatalogState(current: CatalogState, action: CatalogAction): CatalogState {
  const next = match(action)
    .with({ type: "filters" }, ({ patch }) => narrowed(current, patch))
    .with({ type: "search" }, ({ query }) => narrowed(current, { q: query }))
    .with({ type: "sort" }, ({ sort }) => narrowed(current, { sort }))
    .with({ type: "page" }, ({ page }) => ({ ...current, page: Number.isSafeInteger(page) ? page : 1 }))
    // The order is no filter, so clearing the filters keeps it.
    .with({ type: "reset" }, () => ({ ...wholeShop(), sort: current.sort }))
    .exhaustive();

  return normalizeCatalogState(next);
}

/** The listing that nobody narrowed yet: the whole shop, or one category of it. */
export function wholeShop(place: Partial<Pick<CatalogState, "category" | "page">> = {}): CatalogState {
  return { ...readCatalogState(new URLSearchParams()), ...place };
}

/**
 * The address of a state. The whole shop and a category have addresses of their own, page by page, and their pages are
 * stored complete. Every other view is a result of `/shop/results`, rendered for each request.
 */
export function catalogHref(state: CatalogState): string {
  const { category, page } = state;

  if (serializeCatalogState({ ...state, category: null, page: 1 }) !== "") {
    return `${catalogResultsPath}${serializeCatalogState(state)}`;
  }
  const place = category ? `/shop/c/${encodeURIComponent(category)}` : "/shop";

  return page > 1 ? `${place}/page/${page}` : place;
}

/** The other way round: the state of an address. A path outside the listing reads as the whole shop. */
export function readCatalogAddress(pathname: string, search: URLSearchParams): CatalogState {
  if (pathname === catalogResultsPath) return readCatalogState(search);
  const [, category, page] = /^\/shop(?:\/c\/([^/]+))?(?:\/page\/(\d+))?$/u.exec(pathname) ?? [];

  return wholeShop({ category: category ? safeDecodeSlug(category) : null, page: page ? Number(page) : 1 });
}
