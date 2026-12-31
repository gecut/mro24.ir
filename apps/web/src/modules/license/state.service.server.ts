import "server-only";
import { CACHE_TAGS } from "@repo/contracts/cache-tags";
import { cacheLife, cacheTag } from "next/cache";

import { licenseEnv, setVisitDelay } from "@/shared/lib/server";

import type { LicenseState } from "./state.util";

import { latencyMsFor } from "./apply-latency.util";
import { DEGRADE_LATENCY_MS } from "./license.constants";
import { resolveLicenseState } from "./state.util";

type LicenseMemory = {
  applied: LicenseState;
  lastValidAt: null | number;
  lastValue: null | number;
  /** Whether the stored pages were last cleared for a suspended shop; null until the first time after a start. */
  published: boolean | null;
  /** The refresh that is under way, for callers that arrive meanwhile. */
  refresh: null | Promise<void>;
  startedAt: number;
};

const memoryKey = Symbol.for("web.license.memory");
const shared = globalThis as { [memoryKey]?: LicenseMemory };

/**
 * The license memory of this process. It stands on `globalThis`, because the build puts this module into several bundles
 * (the poller, the revalidate door, the layout), and a variable of the module would be a separate one in each of them.
 */
export function licenseMemory(): LicenseMemory {
  return shared[memoryKey] ??= {
    applied: { kind: "normal" },
    lastValidAt: null,
    lastValue: null,
    published: null,
    refresh: null,
    startedAt: Date.now(),
  };
}

/** Resolves the state at `now`, with a new verified value or without one: a blocked central server still escalates over time. */
export function advanceLicenseState(now: number, value?: number): LicenseState {
  const memory = licenseMemory();

  if (value !== undefined) {
    memory.lastValue = value;
    memory.lastValidAt = now;
  }
  memory.applied = resolveLicenseState({ ...memory, now }, {
    degradeLatencyMs: DEGRADE_LATENCY_MS,
    enforce: licenseEnv.enforce,
    graceMs: licenseEnv.graceMs,
    hardGraceMs: licenseEnv.hardGraceMs,
  });

  setVisitDelay(latencyMsFor(memory.applied));

  return memory.applied;
}

/**
 * Whether the notice stands in place of the shop. A cached read with the tag of the whole storefront: it gives that tag to
 * every page, also to one that reads nothing from the CMS, such as the login, so a new state clears all of them. It
 * never expires before the page around it: a page that expired is rendered while the visitor waits, and that is an error
 * page while the CMS is down.
 */
export async function isShopSuspended(): Promise<boolean> {
  "use cache";

  cacheLife("max");
  cacheTag(CACHE_TAGS.storefront);

  return licenseMemory().applied.kind === "suspend";
}
