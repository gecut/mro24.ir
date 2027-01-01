import { createServiceLogger } from "@repo/observability";
import * as z from "zod";

import type { ShopStore } from "@/modules/shops";

import { shopStateSchema } from "@/modules/shops";
import { jsonResponse, parseJsonBody } from "@/shared/lib";

import { isAdminRequest } from "./token.access";

const log = createServiceLogger("license", "admin");

/** Why, in words that one can read a year later and show to the shop. */
const reasonSchema = z.string().trim()
  .min(3)
  .max(500);
const createShopSchema = z.strictObject({
  name: z.string().trim()
    .min(1)
    .max(100),
  reason: reasonSchema.default("فروشگاه تازه"),
});
const changeStateSchema = z.strictObject({ reason: reasonSchema, state: shopStateSchema, });

type AdminContext = { adminToken: string; now: () => Date; store: ShopStore };

const notFound = () => jsonResponse({ error: "NOT_FOUND", }, 404);

async function createShop(request: Request, { now, store, }: AdminContext): Promise<Response> {
  const body = await parseJsonBody(request, createShopSchema);

  if (!body.ok) return body.response;
  const shop = store.create(body.data.name, body.data.reason, now());

  if (!shop) return jsonResponse({ error: "NAME_TAKEN", }, 409);
  log.info({ event: "license.shop.created", shop: shop.name, }, "A shop was added");

  return jsonResponse(shop, 201);
}

async function changeState(request: Request, shopId: string, { now, store, }: AdminContext): Promise<Response> {
  const body = await parseJsonBody(request, changeStateSchema);

  if (!body.ok) return body.response;
  const before = store.find(shopId);
  const shop = store.setState(shopId, body.data.state, body.data.reason, now());

  if (!before || !shop) return notFound();
  log.info({
    event: "license.shop.state_changed",
    from: before.state.status,
    reason: body.data.reason,
    shop: shop.name,
    to: shop.state.status,
  }, "The state of a shop was changed");

  return jsonResponse(shop);
}

/** Everything under `/admin`. There is no panel and no delete: a shop that left stays with its history. */
export async function routeAdmin(request: Request, pathname: string, context: AdminContext): Promise<Response> {
  if (!isAdminRequest(request, context.adminToken)) {
    log.warn({ event: "license.admin.refused", method: request.method, }, "A request without the admin token was refused");

    return jsonResponse({ error: "UNAUTHORIZED", }, 401);
  }
  const [, shopId, action] = /^\/admin\/shops(?:\/([^/]+)(?:\/(state))?)?$/u.exec(pathname) ?? [];

  if (pathname === "/admin/shops") {
    if (request.method === "GET") return jsonResponse({ shops: context.store.list(), });
    if (request.method === "POST") return createShop(request, context);
  }
  if (shopId !== undefined && action === "state" && request.method === "POST") return changeState(request, shopId, context);
  if (shopId !== undefined && action === undefined && request.method === "GET") {
    const shop = context.store.find(shopId);

    return shop ? jsonResponse({ ...shop, history: context.store.history(shopId), }) : notFound();
  }

  return notFound();
}
