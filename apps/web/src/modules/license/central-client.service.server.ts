import "server-only";
import * as z from "zod";

import { licenseEnv } from "@/shared/lib/server";

import { CENTRAL_TIMEOUT_MS } from "./license.constants";

/** The answer of the central server: the exact text of the payload and its ed25519 signature in base64. */
const signedVerdictSchema = z.object({ payload: z.string().min(1), signature: z.string().min(1) });

export type SignedVerdict = z.infer<typeof signedVerdictSchema>;

/**
 * Asks the central server for a signed verdict. External input: the answer is returned unverified, and the caller must
 * run it through `verifyVerdict` before trusting it. Throws on a network error, a timeout, a non-OK status or a shape
 * that carries no signed payload; the caller handles and logs that.
 */
export async function fetchSignedVerdict(nonce: string): Promise<SignedVerdict> {
  const response = await fetch(licenseEnv.centralUrl, {
    body: JSON.stringify({ nonce, shopId: licenseEnv.shopId }),
    headers: { "content-type": "application/json" },
    method: "POST",
    signal: AbortSignal.timeout(CENTRAL_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`The license server answered ${response.status}`);

  return signedVerdictSchema.parse(await response.json());
}
