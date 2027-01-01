import "server-only";
import { isDeepStrictEqual } from "node:util";

import { CACHE_TAGS } from "@repo/contracts/cache-tags";

import { licenseEnv, logWebWarn, webEnv, webLogger } from "@/shared/lib/server";
import { createRevalidator } from "@nexload-sdk/payload-revalidate";

import { latencyMsFor } from "./apply-latency.util";
import { fetchSignedVerdict } from "./central-client.service.server";
import { advanceLicenseState, licenseMemory } from "./state.service.server";
import { verifyVerdict } from "./verify-verdict.util";

const log = webLogger("license");

const since = (startedAt: number) => Math.round(performance.now() - startedAt);

/** The value of a verified verdict, or undefined when there is none. Logs why. */
async function pullValue(): Promise<number | undefined> {
  const startedAt = performance.now();

  try {
    const nonce = crypto.randomUUID();
    const signed = await fetchSignedVerdict(nonce);
    const check = await verifyVerdict(signed.payload, signed.signature, {
      nonce,
      now: Date.now(),
      publicKeyBase64: licenseEnv.publicKeyBase64,
      shopId: licenseEnv.shopId,
    });

    if (check.ok) return check.verdict.value;
    logWebWarn(
      { component: "license", durationMs: since(startedAt), event: "web.license.verdict_rejected", outcome: "failure", reason: check.reason },
      new Error(`The license verdict was rejected: ${check.reason}`),
      "A license verdict was rejected; the shop keeps its grace window",
    );
  } catch (error) {
    logWebWarn(
      { component: "license", durationMs: since(startedAt), event: "web.license.refresh_failed", outcome: "failure" },
      error,
      "The license server could not be reached; the shop keeps its grace window",
    );
  }

  return undefined;
}

/**
 * Clears the stored pages when the shop is suspended or opens again. A delay clears none: it stands in no stored page. The first time after a start it always
 * does: the pages on the disk may come from before a restart. A failed message is sent again by the next refresh.
 */
async function publishState(): Promise<void> {
  const memory = licenseMemory();
  const isSuspended = memory.applied.kind === "suspend";

  if (memory.published === isSuspended) return;
  const startedAt = performance.now();

  try {
    await createRevalidator({ secret: webEnv.revalidationSecret, url: webEnv.ownOrigin }).send({ tags: [CACHE_TAGS.storefront] });
    memory.published = isSuspended;
    log.info(
      { durationMs: since(startedAt), event: "web.license.state_published", outcome: "success", state: memory.applied.kind },
      "The storefront pages were cleared for the license state",
    );
  } catch (error) {
    logWebWarn(
      { component: "license", durationMs: since(startedAt), event: "web.license.publish_failed", outcome: "failure" },
      error,
      "The storefront pages could not be cleared for the license state; the next refresh tries again",
    );
  }
}

async function refresh(): Promise<void> {
  const value = await pullValue();

  const before = licenseMemory().applied;
  const after = advanceLicenseState(Date.now(), value);

  if (!isDeepStrictEqual(before, after)) {
    log.info({
      delayMs: latencyMsFor(after),
      event: "web.license.state_changed",
      from: before.kind,
      // False: the shop got no valid answer for too long, and nobody decided this state.
      isConfirmed: value !== undefined,
      to: after.kind,
    }, "The license state of the shop changed");
  }
  await publishState();
}

/**
 * Asks for a verdict, applies it and clears the pages when the state changed. It never throws into its callers (the poller
 * and the revalidate door). Calls that arrive during a refresh share it: an import sends many messages, and the message of
 * `publishState` itself comes back through that door.
 */
export function refreshVerdict(): Promise<void> {
  if (!licenseEnv.enforce) return Promise.resolve();
  const memory = licenseMemory();

  return memory.refresh ??= refresh().finally(() => {
    memory.refresh = null;
  });
}
