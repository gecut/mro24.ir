const M = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const { createORPCClient } = await import(`${M}/apps/web/node_modules/@orpc/client/dist/index.mjs`);
const { OpenAPILink } = await import(`${M}/apps/web/node_modules/@orpc/openapi-client/dist/adapters/fetch/index.mjs`);
const { browserApiContract } = await import(`${M}/packages/contracts/src/modules/api/browser.contract.ts`);
// member.mjs <state.json> <rows.txt>: a signed-in customer of the local shop with two addresses, an order, a cart and a
// wishlist, saved as a browser state for shot.cjs (STATE=…). A row is "variant:product", at least 21 of them, from SQL.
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
const phone = process.env.BUY_PHONE ?? `0912555${String(Math.floor(Math.random() * 10_000)).padStart(4, "0")}`;
const { challengeToken } = await rpc("auth/requestOtp", { phone });
const signed = await rpc("auth/verifyOtp", { challengeToken, code: "111111", phone });
if (signed.requiresProfileCompletion) await rpc("customers/completeProfile", { firstName: "آزمون", lastName: "خرید" });
const { readFileSync, writeFileSync } = await import("node:fs");
const rows = readFileSync(process.argv[3], "utf8").trim().split("\n").map((l) => l.split(":").map(Number)), ids = rows.map(([v]) => v), products = rows.map(([, p]) => p);
const base = { city: "تهران", province: "تهران", plaque: "۱۰", postalCode: "1234567890", phone, recipientPhone: phone, receiverName: "آزمون خرید", recipientFirstName: "آزمون", recipientLastName: "خرید" };
const address = await rpc("customers/createAddress", { ...base, label: "خانه", addressLine: "خیابان آزادی، نرسیده به میدان انقلاب، کوچه نمونه، ساختمان شماره ۱۲", fullAddress: "خیابان آزادی" });
await rpc("customers/createAddress", { ...base, label: "محل کار", addressLine: "خیابان ولیعصر، پلاک ۲۰", fullAddress: "خیابان ولیعصر" });
await rpc("cart/clear");
for (const i of [3, 7]) await rpc("cart/setItem", { quantity: 2, variantId: ids[i] });
const preview = await rpc("checkout/preview", { addressId: address.id });
const m = preview.availableShippingMethods[0];
const chosen = await rpc("checkout/preview", { addressId: address.id, shippingMethodId: m.id });
const order = await rpc("checkout/placeOrder", { addressId: address.id, expectedTotal: chosen.finalAmount, idempotencyKey: crypto.randomUUID(), shippingMethodId: m.id, note: "پیش از رسیدن تماس بگیرید" });
for (const i of [1, 5, 9, 14]) await rpc("cart/setItem", { quantity: 1 + (i % 3), variantId: ids[i] });
for (const i of [2, 6, 11, 20]) await rpc("wishlist/add", { productId: products[i] }).catch((e) => log(e.message.slice(0, 160)));
writeFileSync(process.argv[2], JSON.stringify({ cookies: [...jar].map(([name, value]) => ({ name, value, domain: "localhost", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" })), origins: [] }));
log("order", order.id, order.number, "cookies", [...jar.keys()].join(" "));
