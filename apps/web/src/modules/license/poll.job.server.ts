import "server-only";

import { licenseEnv, logWebWarn, webLogger } from "@/shared/lib/server";

import { refreshVerdict } from "./refresh-verdict.service.server";

/**
 * Starts the license poll beside the server. It never delays the start or the health check: the first refresh and the
 * interval are fire-and-forget, and the timer is unreferenced so it never holds the process open. With enforcement off it
 * does nothing. `refreshVerdict` handles and logs its own failures, so a tick never throws.
 */
export function startLicensePoll(): void {
  if (!licenseEnv.enforce) return;
  if (!licenseEnv.centralUrl || !licenseEnv.shopId || !licenseEnv.publicKeyBase64) {
    logWebWarn(
      { component: "license", durationMs: 0, event: "web.license.config_rejected", outcome: "failure" },
      new Error("LICENSE_ENFORCE is on but the central URL, shop id or public key is missing"),
      "The license check is on but not configured; the shop runs on its grace window",
    );
  }

  void refreshVerdict();

  const timer = setInterval(() => void refreshVerdict(), licenseEnv.pollIntervalMs);

  timer.unref();
  webLogger("license").info(
    { event: "web.license.poll_started", intervalMs: licenseEnv.pollIntervalMs, outcome: "success" },
    "The license poll started",
  );
}
