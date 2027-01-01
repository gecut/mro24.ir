import { verdictRequestSchema } from "@repo/contracts/license";
import { createServiceLogger } from "@repo/observability";

import type { ShopStore } from "@/modules/shops";

import { verdictValueOf } from "@/modules/shops";
import { jsonResponse, parseJsonBody } from "@/shared/lib";

import type { VerdictSigner } from "./signer.service";

const log = createServiceLogger("license", "verdicts");

/** The nonce makes each answer fit one question only. The time is the second guard; an hour forgives a wrong clock. */
const LIFETIME_MS = 60 * 60_000;

/** `POST /verdict`: the signed state of one shop. An unknown shop gets no verdict, so its own grace time decides. */
export async function answerVerdict(
  request: Request,
  { now, signer, store, }: { now: () => Date; signer: VerdictSigner; store: ShopStore }
): Promise<Response> {
  const body = await parseJsonBody(request, verdictRequestSchema);

  if (!body.ok) return body.response;
  const { nonce, shopId, } = body.data;
  const shop = store.find(shopId);

  if (!shop) {
    log.warn({ event: "license.verdict.refused", reason: "unknown-shop", }, "An unknown shop asked for its state");

    return jsonResponse({ error: "UNKNOWN_SHOP", }, 404);
  }
  const issuedAt = now();
  const signed = signer.sign({
    expiresAt: new Date(issuedAt.getTime() + LIFETIME_MS).toISOString(),
    issuedAt: issuedAt.toISOString(),
    nonce,
    shopId,
    value: verdictValueOf(shop.state),
  });

  store.touch(shopId, issuedAt);
  log.info({ event: "license.verdict.answered", shop: shop.name, status: shop.state.status, }, "A shop got its state");

  return jsonResponse(signed);
}
