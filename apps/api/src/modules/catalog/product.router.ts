import { cms, publicProcedures } from "@/shared/lib";

export const catalogRouter = {
  detail: publicProcedures.catalog.detail.handler(({ input, }) => cms.operations.catalog.getProductPage(input)),
  listing: publicProcedures.catalog.listing.handler(({ input, }) => cms.operations.catalog.listStorefrontProducts(input)),
  suggestions: publicProcedures.catalog.suggestions.handler(({ input, }) => cms.operations.catalog.listSuggestions(input)),
};
