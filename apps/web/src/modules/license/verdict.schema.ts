import * as z from "zod";

/**
 * The signed decision the vendor's central server returns. `value` is `-1` to suspend the shop, `0` for normal, or a
 * positive number of milliseconds of artificial render latency. The ed25519 signature covers the exact UTF-8 text of
 * this object, so it is parsed from that text and never re-serialized before the check.
 */
export const verdictSchema = z.object({
  expiresAt: z.iso.datetime(),
  issuedAt: z.iso.datetime(),
  nonce: z.string().min(1),
  shopId: z.string().min(1),
  value: z.int().min(-1),
});

export type Verdict = z.infer<typeof verdictSchema>;
