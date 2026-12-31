import type { Verdict } from "./verdict.schema";

import { verdictSchema } from "./verdict.schema";

/** Why a verdict was rejected. The caller logs it; this helper only decides. */
export type VerdictRejection = "expired" | "malformed" | "nonce" | "schema" | "shop" | "signature";

export type VerdictCheck = { ok: false; reason: VerdictRejection } | { ok: true; verdict: Verdict };

type VerifyOptions = {
  /** What this request sent. An answer with another one was recorded earlier. */
  nonce: string;
  /** Current wall-clock time in ms. Passed in so this helper stays pure and testable. */
  now: number;
  /** The embedded ed25519 public key, base64 of its 32 raw bytes. Not a secret. */
  publicKeyBase64: string;
  /** The shop this deployment is. A verdict for another shop is rejected. */
  shopId: string;
};

async function isSignatureValid(payloadText: string, signatureBase64: string, publicKeyBase64: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(publicKeyBase64, "base64"),
    { name: "Ed25519" },
    false,
    ["verify"],
  );

  return crypto.subtle.verify(
    { name: "Ed25519" },
    key,
    Buffer.from(signatureBase64, "base64"),
    new TextEncoder().encode(payloadText),
  );
}

/**
 * Checks a signed verdict at the trust boundary: the ed25519 signature over the exact payload text, then the schema, the
 * shop, the nonce and the freshness. Pure: it reads no clock and no environment, and it never throws — malformed bytes or a bad key
 * resolve to a rejection. Trust the result only when `ok` is true.
 */
export async function verifyVerdict(payloadText: string, signatureBase64: string, options: VerifyOptions): Promise<VerdictCheck> {
  let signatureValid: boolean;

  try {
    signatureValid = await isSignatureValid(payloadText, signatureBase64, options.publicKeyBase64);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!signatureValid) return { ok: false, reason: "signature" };

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(payloadText);
  } catch {
    return { ok: false, reason: "schema" };
  }

  const parsed = verdictSchema.safeParse(parsedJson);

  if (!parsed.success) return { ok: false, reason: "schema" };
  if (parsed.data.shopId !== options.shopId) return { ok: false, reason: "shop" };
  if (parsed.data.nonce !== options.nonce) return { ok: false, reason: "nonce" };
  if (Date.parse(parsed.data.expiresAt) <= options.now) return { ok: false, reason: "expired" };

  return { ok: true, verdict: parsed.data };
}
