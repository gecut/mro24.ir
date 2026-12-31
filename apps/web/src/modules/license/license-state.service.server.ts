import "server-only";

import { licenseEnv } from "@/shared/lib/server";

import type { LicenseState } from "./license-state.util";

import { resolveLicenseState } from "./license-state.util";
import { DEGRADE_LATENCY_MS } from "./license.constants";

/**
 * The in-memory license state of this process. It is the only place that reads the clock, and only off the render path:
 * the poller and the revalidate door call `recordVerdict`/`advanceLicenseState` with a time, and the layout calls
 * `readLicenseState`, which returns the last resolved state without a dynamic API so a cached render stays static.
 */

const startedAt = Date.now();

let lastValue: number | null = null;
let lastValidAt: number | null = null;
let appliedState: LicenseState = { kind: "normal" };

function config() {
  return {
    degradeLatencyMs: DEGRADE_LATENCY_MS,
    enforce: licenseEnv.enforce,
    graceMs: licenseEnv.graceMs,
    hardGraceMs: licenseEnv.hardGraceMs,
  };
}

function recompute(now: number): LicenseState {
  appliedState = resolveLicenseState({ lastValidAt, lastValue, now, startedAt }, config());

  return appliedState;
}

/** Stores a verified verdict and re-resolves the applied state. `now` comes from the caller, never from the render path. */
export function recordVerdict(value: number, now: number): LicenseState {
  lastValue = value;
  lastValidAt = now;

  return recompute(now);
}

/** Re-resolves the applied state at `now` without a new verdict, so a blocked central server still escalates over time. */
export function advanceLicenseState(now: number): LicenseState {
  return recompute(now);
}

/** The state the storefront should apply right now. Render-safe: it reads no clock and no dynamic API. */
export function readLicenseState(): LicenseState {
  return appliedState;
}
