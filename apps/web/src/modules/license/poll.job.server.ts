import "server-only";

import { licenseEnv, webLogger } from "@/shared/lib/server";

import { refreshVerdict } from "./refresh-verdict.service.server";

/**
 * Starts the license poll beside the server. It never delays the start or the health check: the first refresh and the
 * interval are fire-and-forget, and the timer is unreferenced so it never holds the process open. With enforcement off it
 * does nothing. `refreshVerdict` handles and logs its own failures, so a tick never throws.
 */
export function startLicensePoll(): void {
  if (!licenseEnv.enforce) return;

  void refreshVerdict();

  const timer = setInterval(() => void refreshVerdict(), licenseEnv.pollIntervalMs);

  timer.unref();
  webLogger("license").info(
    { event: "web.license.poll_started", intervalMs: licenseEnv.pollIntervalMs, outcome: "success" },
    "The license poll started",
  );
}
