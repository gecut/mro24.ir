import { rejectReservedSlugs } from "@/shared/lib";

/** After `/blogs/`: the search and the numbered pages of the list. */
export const rejectReservedArticleSlug = rejectReservedSlugs(["results", "page",],);
