import { configureServiceLogger, createServiceLogger } from "@repo/observability";

import { createHealthRoutes } from "./modules/health";
import { openShopStore } from "./modules/shops";
import { createVerdictSigner } from "./modules/verdicts";
import { createLicenseHandler } from "./routes/http";
import { licenseServiceEnv } from "./shared/lib/env.constants";

configureServiceLogger("license");

const log = createServiceLogger("license", "lifecycle");
const signer = createVerdictSigner(licenseServiceEnv.signingPrivateKey);
const store = openShopStore(licenseServiceEnv.databasePath);
const server = Bun.serve({
  fetch: createLicenseHandler({ adminToken: licenseServiceEnv.adminToken, signer, store, }),
  hostname: "0.0.0.0",
  // No body of this service is longer; the limit holds before the whole body is read.
  maxRequestBodySize: 16_384,
  port: licenseServiceEnv.port,
  routes: createHealthRoutes(store),
});

let closing: Promise<void> | undefined;

async function shutdown(signal: string): Promise<void> {
  await server.stop();
  store.close();
  log.info({ event: "app.lifecycle.stopped", signal, }, "The license service stopped");
}

// `on` and not `once`: without a listener a second signal would end the process at once.
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => {
  closing ??= shutdown(signal);
});

log.info({
  event: "app.lifecycle.started",
  port: server.port,
  // Not a secret: every shop gets it as LICENSE_PUBLIC_KEY.
  publicKey: signer.publicKeyBase64,
}, "The license service started");
