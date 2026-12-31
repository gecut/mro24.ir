import { refreshVerdict } from "@/modules/license/server";
import { renewChangedPages } from "@/modules/warm-up/server";
import { webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidateHandler } from "@nexload-sdk/payload-revalidate/next";

type RevalidateHandler = ReturnType<typeof createRevalidateHandler>;

let handler: RevalidateHandler | undefined;

// Built on the first request, not at import: the content door is imported by every page, and a bad secret must only break /api/revalidate.
export const contentRevalidateHandler: RevalidateHandler = async (request) => {
  handler ??= createRevalidateHandler({
    logger: webLogger("revalidate"),
    secret: webEnv.revalidationSecret,
  });

  const response = await handler(request);

  if (response.ok) {
    const { revalidated } = await response.clone().json() as { revalidated: { tags: string[] } };

    renewChangedPages(revalidated.tags);
    // Every cache purge is also a chance to refresh the license verdict, off the visitor's render path.
    void refreshVerdict();
  }

  return response;
};
