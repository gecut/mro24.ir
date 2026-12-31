import { match, P } from "ts-pattern";

/** What the storefront should do right now. `delay` adds artificial server-render latency. */
export type LicenseState = { kind: "delay"; ms: number } | { kind: "normal" } | { kind: "suspend" };

export type LicenseConfig = {
  /** The latency applied once a shop is past its grace window but not yet suspended. */
  degradeLatencyMs: number;
  /** Off turns the whole layer into a no-op. */
  enforce: boolean;
  /** How long the last known state holds after the last valid verdict (or boot). */
  graceMs: number;
  /** Past this, the shop is suspended. */
  hardGraceMs: number;
};

export type LicenseTiming = {
  /** When the last valid verdict arrived, or null if none ever did. */
  lastValidAt: number | null;
  /** The value of the last valid verdict, or null if none ever did. */
  lastValue: number | null;
  now: number;
  /** When the process started: the grace clock for a shop that never reached the central server. */
  startedAt: number;
};

function stateFromValue(value: number): LicenseState {
  return match(value)
    .with(-1, (): LicenseState => ({ kind: "suspend" }))
    .with(0, (): LicenseState => ({ kind: "normal" }))
    // The schema guarantees value >= -1, so anything else is a positive latency.
    .otherwise((ms): LicenseState => ({ kind: "delay", ms }));
}

function escalate(base: LicenseState, degradeLatencyMs: number): LicenseState {
  return match(base)
    .with({ kind: "suspend" }, (state) => state)
    .with({ kind: "normal" }, (): LicenseState => ({ kind: "delay", ms: degradeLatencyMs }))
    .with({ kind: "delay" }, ({ ms }): LicenseState => ({ kind: "delay", ms: Math.max(ms, degradeLatencyMs) }))
    .exhaustive();
}

/**
 * The grace and fail machine. Pure: it reads no clock and no environment, so the poller can resolve it off the render
 * path and the layout can read the stored result without a dynamic API. Within the grace window the last known state
 * holds; past it the shop degrades to a latency; past the hard window it is suspended. A shop that never reached the
 * central server runs its grace clock from boot, so a fresh deploy is not killed at once but does not stay open forever.
 */
export function resolveLicenseState(timing: LicenseTiming, config: LicenseConfig): LicenseState {
  if (!config.enforce) return { kind: "normal" };

  const { base, elapsed } = match(timing)
    .with({ lastValidAt: P.number, lastValue: P.number }, (fresh) => ({
      base: stateFromValue(fresh.lastValue),
      elapsed: timing.now - fresh.lastValidAt,
    }))
    // No valid verdict yet: stay optimistic, but run the grace clock from the start time.
    .otherwise(() => ({ base: { kind: "normal" } as LicenseState, elapsed: timing.now - timing.startedAt }));

  if (elapsed <= config.graceMs) return base;
  if (elapsed <= config.hardGraceMs) return escalate(base, config.degradeLatencyMs);

  return { kind: "suspend" };
}
