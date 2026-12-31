import "server-only";
import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import { match } from "ts-pattern";

import { licenseEnv, logWebWarn, webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidator } from "@nexload-sdk/payload-revalidate";

import type { LicenseState } from "./license-state.util";

import { fetchSignedVerdict } from "./license-client.service.server";
import { advanceLicenseState, readLicenseState, recordVerdict } from "./license-state.service.server";
import { verifyVerdict } from "./verify-verdict.util";

const log = webLogger("license");

function stateKey(state: LicenseState): string {
  return match(state)
    .with({ kind: "delay" }, ({ ms }) => `delay:${ms}`)
    .with({ kind: "normal" }, { kind: "suspend" }, ({ kind }) => kind)
    .exhaustive();
}

async function pullVerdict(startedAt: number): Promise<void> {
  if (!licenseEnv.centralUrl || !licenseEnv.shopId || !licenseEnv.publicKeyBase64) {
    logWebWarn(
      { component: "license", durationMs: 0, event: "web.license.misconfigured" },
      new Error("LICENSE_ENFORCE is on but the central URL, shop id or public key is missing"),
      "The license check is on but not configured; the shop runs on its grace window",
    );

    return;
  }

  const signed = await fetchSignedVerdict(crypto.randomUUID());
  const check = await verifyVerdict(signed.payloadText, signed.signatureBase64, {
    now: Date.now(),
    publicKeyBase64: licenseEnv.publicKeyBase64,
    shopId: licenseEnv.shopId,
  });

  if (!check.ok) {
    logWebWarn(
      { component: "license", durationMs: Math.round(performance.now() - startedAt), event: "web.license.verdict_rejected", reason: check.reason },
      new Error(`The license verdict was rejected: ${check.reason}`),
      "A license verdict was rejected; the shop keeps its grace window",
    );

    return;
  }

  recordVerdict(check.verdict.value, Date.now());
  log.info(
    { durationMs: Math.round(performance.now() - startedAt), event: "web.license.verdict_applied", outcome: "success", value: check.verdict.value },
    "A new license verdict was applied",
  );
}

/**
 * Fetches, verifies and records a verdict, then advances the grace clock and, when the applied state changed, clears the
 * cached storefront pages so they re-render with the new state. Best-effort: it never throws into its callers (the
 * poller and the revalidate door), and with enforcement off it does nothing.
 */
export async function refreshVerdict(): Promise<void> {
  if (!licenseEnv.enforce) return;

  const startedAt = performance.now();
  const before = stateKey(readLicenseState());

  try {
    await pullVerdict(startedAt);
  } catch (error) {
    logWebWarn(
      { component: "license", durationMs: Math.round(performance.now() - startedAt), event: "web.license.refresh_failed" },
      error,
      "The license server could not be reached; the shop keeps its grace window",
    );
  }

  // Always advance, even on a failed fetch, so a blocked central server still escalates over time.
  advanceLicenseState(Date.now());
  const after = stateKey(readLicenseState());

  if (after === before) return;

  try {
    await createRevalidator({ secret: webEnv.revalidationSecret, url: webEnv.ownOrigin }).send({ tags: [CACHE_TAGS.storefront] });
    log.info({ durationMs: 0, event: "web.license.state_changed", from: before, outcome: "success", to: after }, "The license state changed; the storefront pages were cleared");
  } catch (error) {
    logWebWarn(
      { component: "license", durationMs: 0, event: "web.license.revalidate_failed" },
      error,
      "The license state changed but the storefront pages could not be cleared",
    );
  }
}
