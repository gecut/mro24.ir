import "server-only";

import { licenseEnv } from "@/shared/lib/server";

import { CENTRAL_TIMEOUT_MS } from "./license.constants";

/** The signed answer of the central server: the exact payload text and its base64 ed25519 signature. Both untrusted. */
export type SignedVerdictResponse = { payloadText: string; signatureBase64: string };

/**
 * Asks the central server for a signed verdict. External input: the answer is returned unverified, and the caller must
 * run it through `verifyVerdict` before trusting it. Throws on a network error, a timeout, a non-OK status or a shape
 * that carries no signed payload; the caller handles and logs that.
 */
export async function fetchSignedVerdict(nonce: string): Promise<SignedVerdictResponse> {
  const response = await fetch(licenseEnv.centralUrl, {
    body: JSON.stringify({ nonce, shopId: licenseEnv.shopId }),
    headers: { "content-type": "application/json" },
    method: "POST",
    signal: AbortSignal.timeout(CENTRAL_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`The license server answered ${response.status}`);

  const body = await response.json() as { payload?: unknown; signature?: unknown };

  if (typeof body.payload !== "string" || typeof body.signature !== "string") {
    throw new Error("The license server answer carries no signed payload");
  }

  return { payloadText: body.payload, signatureBase64: body.signature };
}
