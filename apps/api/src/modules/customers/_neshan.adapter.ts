import { writeWarn } from "@repo/observability";
import * as z from "zod";

import { findProvince } from "@nexload-sdk/persian/geo";

import { apiEnv } from "../../shared/lib/env.constants";
import { currentLogger } from "../../shared/lib/logging.service";

const REVERSE_URL = "https://api.neshan.org/v5/reverse";
const REQUEST_TIMEOUT_MS = 4_000;

const text = z.string().trim()
  .nullish()
  .transform((value) => value || null);

const reverseSchema = z.object({
  city: text,
  formatted_address: z.string().trim()
    .min(1),
  state: text,
  status: z.literal("OK"),
});

type LocatedAddress = { addressLine: string; city: null | string; province: null | string };

type LocateDeps = {
  apiKey: string
  fetch: (input: URL, init?: RequestInit) => Promise<Response>
};

/** The street part: the shop shows province and city on their own, so the line does not repeat them at its start. */
function streetPart(formatted: string, names: (null | string)[]): string {
  const parts = formatted.split("،").map((part) => part.trim())
    .filter(Boolean);
  const start = parts.findIndex((part) => !names.includes(part));

  return start === -1 ? formatted : parts.slice(start).join("، ");
}

/**
 * The address of a point on the map, from Neshan. Null when the shop has no key, or Neshan fails, is slow or does not
 * know the point: the customer then writes the address, so a map that does not answer never stops an order.
 */
export async function locateAddress(
  point: { lat: number; lng: number },
  { apiKey, fetch, }: LocateDeps = { apiKey: apiEnv.neshanApiKey, fetch: (input, init) => globalThis.fetch(input, init), },
): Promise<LocatedAddress | null> {
  if (!apiKey) return null;
  const startedAt = performance.now();
  const url = new URL(REVERSE_URL);

  url.search = new URLSearchParams({ lat: String(point.lat), lng: String(point.lng), }).toString();
  // The point is where a customer lives and stands in the address of the request, so no line has the text of an error.
  const refuse = (event: string, fields: Record<string, unknown>, message: string) => {
    writeWarn(
      currentLogger("neshan"),
      { durationMs: Math.round(performance.now() - startedAt), event, outcome: "failure", provider: "neshan", ...fields, },
      message,
    );

    return null;
  };

  try {
    const response = await fetch(url, { headers: { "Api-Key": apiKey, }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), });
    const parsed = reverseSchema.safeParse(response.ok ? await response.json() : undefined);

    if (!parsed.success) {
      return refuse("customers.address.locate_refused", { status: response.status, }, "Map service gave no address");
    }
    const { city, formatted_address: formatted, state, } = parsed.data;
    const province = findProvince(state?.replace(/^استان\s+/u, "") ?? "")?.nameFa ?? null;

    return { addressLine: streetPart(formatted, [state, province, city]), city, province, };
  } catch (error) {
    return refuse(
      "customers.address.locate_failed", { errorName: error instanceof Error ? error.name : "UnknownError", }, "Map service could not be reached",
    );
  }
}
