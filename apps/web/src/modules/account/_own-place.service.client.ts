import { match } from "ts-pattern";

import type { AddressPosition } from "./address.schema";

/**
 * Why the browser gave no place:
 * `insecure` the page came without HTTPS, `closed` a header or a frame shuts the place off for the whole site,
 * `refused` the visitor or an earlier answer blocks this site, `off` the device gives the browser no place,
 * `unknown` the place may be asked for, but nothing found it.
 */
export type NoPlaceReason = "closed" | "insecure" | "off" | "refused" | "unknown" | "unsupported";

export type OwnPlace = { position: AddressPosition } | { reason: NoPlaceReason };

type PolicyDocument = { featurePolicy?: { allowsFeature: (name: string) => boolean } };

const refusedCode = 1;

const ask = (options: PositionOptions) => new Promise<AddressPosition | GeolocationPositionError>((resolve) => {
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }), resolve, options);
});

/** After a refusal: a site that is not blocked itself was refused by the device. */
async function refusalReason(): Promise<NoPlaceReason> {
  // Safari before 16 cannot tell; there it counts as blocked.
  if (!("permissions" in navigator)) return "refused";
  const state = await navigator.permissions.query({ name: "geolocation" }).then((answer) => answer.state, () => "denied" as const);

  return match(state).with("denied", () => "refused" as const).with("granted", "prompt", () => "off" as const).exhaustive();
}

/** Asks where the visitor is: by satellite first and, where that finds nothing, by the network. */
export async function findOwnPlace(): Promise<OwnPlace> {
  if (!window.isSecureContext) return { reason: "insecure" };
  if (!("geolocation" in navigator)) return { reason: "unsupported" };
  // Only Chromium tells this; elsewhere it counts as a refusal.
  if ((document as PolicyDocument).featurePolicy?.allowsFeature("geolocation") === false) return { reason: "closed" };

  for (const options of [{ enableHighAccuracy: true, timeout: 8_000 }, { enableHighAccuracy: false, maximumAge: 300_000, timeout: 10_000 }]) {
    const answer = await ask(options);

    if ("lat" in answer) return { position: answer };
    if (answer.code === refusedCode) return { reason: await refusalReason() };
  }

  return { reason: "unknown" };
}
