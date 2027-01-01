import * as z from "zod";

/** What a shop asks the license service. The nonce is new for each question, so a recorded answer fits no later one. */
export const verdictRequestSchema = z.strictObject({
  nonce: z.string().min(8)
    .max(128),
  shopId: z.string().min(1)
    .max(128),
});

/**
 * The signed decision of the license service. `value` is `-1` to suspend the shop, `0` for normal, or a positive number
 * of milliseconds of artificial render latency. The ed25519 signature covers the exact UTF-8 text of this object, so it
 * is parsed from that text and never re-serialized before the check.
 */
export const verdictSchema = z.object({
  expiresAt: z.iso.datetime(),
  issuedAt: z.iso.datetime(),
  nonce: z.string().min(1),
  shopId: z.string().min(1),
  value: z.int().min(-1),
});

export type Verdict = z.infer<typeof verdictSchema>;

/** The answer of the service: the exact text of the verdict and its ed25519 signature in base64. */
export const signedVerdictSchema = z.object({
  payload: z.string().min(1),
  signature: z.string().min(1),
});

export type SignedVerdict = z.infer<typeof signedVerdictSchema>;
