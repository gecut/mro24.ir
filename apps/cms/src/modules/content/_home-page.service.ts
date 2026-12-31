import type { PayloadRequest } from "payload";

import { toMedia } from "@/modules/catalog";

/**
 * What staff set on the home page. A visitor gets the published page, and an empty one while none is published; the
 * preview of the panel gets the draft.
 */
export async function readHomePage(req: PayloadRequest, { isPreview }: { isPreview: boolean }) {
  const stored = await req.payload.findGlobal({
    slug: "home-page",
    depth: 1,
    draft: isPreview,
    // The signed token of the preview stands for the staff member who opened it.
    overrideAccess: isPreview,
    req,
  });

  // The access rule also lets staff and services read a page that is not published.
  if (!isPreview && stored._status !== "published") return { bandText: null, slides: [] };

  return {
    bandText: stored.bandText || null,
    // A slide whose picture was deleted is not shown.
    slides: (stored.slides ?? []).flatMap(({ alt, image, link }) => {
      const picture = toMedia(image, req.url);

      return picture ? [{ alt, image: picture, link: link || null }] : [];
    }),
  };
}
