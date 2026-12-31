const M = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const { createORPCClient } = await import(`${M}/apps/web/node_modules/@orpc/client/dist/index.mjs`);
const { OpenAPILink } = await import(`${M}/apps/web/node_modules/@orpc/openapi-client/dist/adapters/fetch/index.mjs`);
const { browserApiContract } = await import(`${M}/packages/contracts/src/modules/api/browser.contract.ts`);
// A purchase through the public API of the local stack. Usage: node --env-file=apps/cms/.env.mro buy.mjs [note]
// With the API part `apitest` set BUY_END=paid, cancelled or failed: the stand-in ends the payment that way. BUY_METHOD
// names the code of a shipping method, such as pickup, and BUY_STAFF=1 takes a paid order to its last status.
// BUY_STATE=<file> saves the signed-in browser for shot.cjs.
const CMS = "http://localhost:3001", API = "http://localhost:3002", WEB = "http://localhost:3000";
const log = (...a) => process.stdout.write(`${a.join(" ")}\n`);
const jar = new Map();
const client = createORPCClient(new OpenAPILink(browserApiContract, { url: `${API}/rpc`, fetch: async (request, init) => {
  const headers = new Headers(request.headers); headers.set("origin", WEB); headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  const r = await fetch(new Request(request, { headers }), init);
  for (const c of r.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
  return r;
} }));
const rpc = (path, input = {}) => path.split("/").reduce((node, key) => node[key], client)(input).catch((e) => { throw new Error(`${path}: ${e.code} ${e.message} ${JSON.stringify(e.data ?? null).slice(0, 500)}`); });
const login = await fetch(`${CMS}/api/staff/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "09120000000", password: process.env.CMS_SEED_ADMIN_PASSWORD }) });
const { token } = await login.json(); if (!token) throw new Error(`login ${login.status}`);
const staff = { authorization: `JWT ${token}`, "content-type": "application/json" };
const methods = await (await fetch(`${CMS}/api/payment-methods?limit=5`, { headers: staff })).json();
if (!methods.docs.some(({ type }) => type === "zibal")) {
  const r = await fetch(`${CMS}/api/payment-methods`, { method: "POST", headers: staff, body: JSON.stringify({ title: "درگاه آزمایشی", type: "zibal", mode: "sandbox", credentialsInput: { merchant: "zibal" }, isEnabled: true }) });
  log("payment method", r.status, r.ok ? "" : (await r.text()).slice(0, 300));
}
const phone = process.env.BUY_PHONE ?? `0912555${String(Math.floor(Math.random() * 10_000)).padStart(4, "0")}`;
const { challengeToken } = await rpc("auth/requestOtp", { phone });
const signed = await rpc("auth/verifyOtp", { challengeToken, code: "111111", phone });
if (signed.requiresProfileCompletion) await rpc("customers/completeProfile", { firstName: "آزمون", lastName: "خرید" });
const variants = await (await fetch(`${CMS}/api/product-variants?where[active][equals]=true&where[stockQuantity][greater_than]=3&where[product.status][equals]=published&limit=1&depth=0`, { headers: staff })).json();
await rpc("cart/clear"); await rpc("cart/setItem", { quantity: 2, variantId: variants.docs[0].id });
const isPickup = process.env.BUY_METHOD === "pickup";
const address = isPickup ? null : await rpc("customers/createAddress", { label: "خانه", addressLine: "خیابان آزادی", city: "تهران", province: "تهران", plaque: "۱۰", postalCode: "1234567890", phone, recipientPhone: phone, receiverName: "آزمون خرید", fullAddress: "خیابان آزادی پلاک ۱۰", recipientFirstName: "آزمون", recipientLastName: "خرید", ...(process.env.BUY_POINT ? { position: { lat: 35.6997, lng: 51.338 } } : {}) });
const where = address === null ? {} : { addressId: address.id };
const preview = await rpc("checkout/preview", where);
const rows = await (await fetch(`${CMS}/api/shipping-methods?limit=50&depth=0`, { headers: staff })).json();
const wanted = rows.docs.find(({ code }) => code === (process.env.BUY_METHOD ?? "post"));
const method = preview.availableShippingMethods.find(({ id }) => id === wanted?.id);
if (!method) throw new Error("the checkout does not offer this method");
const chosen = await rpc("checkout/preview", { ...where, shippingMethodId: method.id });
const total = chosen.finalAmount ?? chosen.total;
const order = await rpc("checkout/placeOrder", { ...where, expectedTotal: total, idempotencyKey: crypto.randomUUID(), shippingMethodId: method.id, ...(process.argv[2] ? { note: process.argv[2] } : {}) });
log("order", order.number, order.status, order.finalAmount);
const attempt = await rpc("payments/createAttempt", { idempotencyKey: crypto.randomUUID(), orderId: order.id });
let url = process.env.BUY_END ? `${attempt.redirectUrl.replace("https://gateway.zibal.ir", "http://127.0.0.1:4400")}?end=${process.env.BUY_END}` : attempt.redirectUrl;
for (let i = 0; i < 6 && url && !url.startsWith(WEB); i += 1) {
  const r = await fetch(url, { redirect: "manual" }); log("gateway", r.status, new URL(url).pathname);
  const next = r.headers.get("location"); url = next && new URL(next, url).href;
}
log("back at", url && new URL(url).pathname);
const detail = await rpc("orders/detail", { orderId: order.id }).catch((e) => ({ status: e.message }));
log("order now", detail.status, "paidAt", detail.paidAt, "note", detail.customerNote, "position", JSON.stringify(detail.address?.position), "method", detail.shippingMethod?.title);
if (process.env.BUY_STAFF && detail.status === "paid") {
  for (const status of ["processing", "shipped", "delivered"]) {
    const r = await fetch(`${CMS}/api/commerce/orders/transition`, { method: "POST", headers: staff, body: JSON.stringify({ orderId: order.id, status, ...(status === "shipped" && !isPickup ? { trackingCode: "123456789012345678901234" } : {}) }) });
    log("staff", status, r.status, r.ok ? "" : (await r.text()).slice(0, 300));
  }
  const last = await rpc("orders/detail", { orderId: order.id });
  log("order at the end", last.status, "pickup", last.isPickup, "address", last.address === null ? "none" : last.address.city, "receipt", (await rpc("orders/receipt", { orderId: order.id })).address === null ? "without address" : "with address");
}
if (process.env.BUY_STATE) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(process.env.BUY_STATE, JSON.stringify({ cookies: [...jar].map(([name, value]) => ({ domain: "localhost", expires: -1, httpOnly: false, name, path: "/", sameSite: "Lax", secure: false, value })), origins: [] }), { mode: 0o600 });
}
