import { match } from "ts-pattern";

import type { LicenseState } from "./license-state.util";

/** The artificial render latency, in ms, to apply for a state. Suspend renders its own notice, so it waits for nothing. */
export function latencyMsFor(state: LicenseState): number {
  return match(state)
    .with({ kind: "delay" }, ({ ms }) => ms)
    .with({ kind: "normal" }, { kind: "suspend" }, () => 0)
    .exhaustive();
}
