import { createServiceLogger, resolveTraceId, TRACE_HEADER, writeError } from "@repo/observability";

import type { ShopStore } from "@/modules/shops";
import type { VerdictSigner } from "@/modules/verdicts";

import { routeAdmin } from "@/modules/admin";
import { answerVerdict } from "@/modules/verdicts";
import { jsonResponse } from "@/shared/lib";

const log = createServiceLogger("license", "http");

/** The whole HTTP surface besides the health probes: one public question and the admin routes. */
export function createLicenseHandler(
  context: { adminToken: string; now?: () => Date; signer: VerdictSigner; store: ShopStore }
): (request: Request) => Promise<Response> {
  const { now = () => new Date(), } = context;

  return async (request) => {
    const startedAt = performance.now();
    const { pathname, } = new URL(request.url);

    try {
      if (pathname === "/verdict" && request.method === "POST") return await answerVerdict(request, { ...context, now, });
      if (pathname === "/admin" || pathname.startsWith("/admin/")) return await routeAdmin(request, pathname, { ...context, now, });

      return jsonResponse({ error: "NOT_FOUND", }, 404);
    } catch (error) {
      writeError(log, {
        component: "http",
        durationMs: Math.round(performance.now() - startedAt),
        event: "license.request",
        method: request.method,
        service: "license",
        traceId: resolveTraceId(request.headers.get(TRACE_HEADER)),
      }, error, "A request failed");

      return jsonResponse({ error: "INTERNAL_ERROR", }, 500);
    }
  };
}
