import type { ShopStore } from "@/modules/shops";

import { createHealthManager, defineHealthCheck } from "@nexload-sdk/healthcheck";
import { bunRuntimeAdapter, createHealthRoute } from "@nexload-sdk/healthcheck-bun";

/** Liveness says that the process answers, readiness also that the file with the shops can be read. */
export function createHealthRoutes(store: Pick<ShopStore, "isReady">) {
  const manager = createHealthManager({
    checks: [
      defineHealthCheck({
        name: "database",
        run: (context) => context.result({ status: store.isReady() ? "ok" : "unhealthy", }),
        scopes: ["readiness"],
      })
    ],
    runtime: bunRuntimeAdapter(),
    service: { name: "license", },
  });

  return {
    "/health/liveness": createHealthRoute(manager, { format: "summary", scope: "liveness", }),
    "/health/readiness": createHealthRoute(manager, { format: "summary", scope: "readiness", }),
  };
}
