/**
 * A stand-in for the gateway of Zibal, for a machine that cannot reach the real one. `stack.sh up apitest` loads it into
 * the API of the local stack; nothing else uses it, and no build contains it.
 *
 * It answers request, verify and inquiry of the gateway inside the process, and it serves the page of the gateway on
 * port 4400: /start/<trackId>?end=paid|cancelled|failed goes back to the shop with that end.
 */
const HOST = "https://gateway.zibal.ir";
const statusOf = { cancelled: 3, failed: 5, paid: 2 };
const sessions = new Map();
const realFetch = globalThis.fetch;
let last = 900_000 + (Date.now() % 100_000) * 10;

function answer(path, input) {
  if (path === "/v1/request") {
    last += 1;
    sessions.set(last, { amount: input.amount, callbackUrl: input.callbackUrl, orderId: input.orderId, status: -1 });

    return { message: "success", result: 100, trackId: last };
  }
  const session = sessions.get(Number(input.trackId));

  if (!session) return { message: "not found", result: 203 };
  const facts = { amount: session.amount, orderId: session.orderId, refNumber: Number(input.trackId), status: session.status };

  if (path === "/v1/inquiry") return { ...facts, message: "success", result: 100 };
  if (session.status === 1) return { message: "already verified", result: 201 };
  if (session.status !== 2) return { message: "not paid", result: 202 };
  session.status = 1;

  return { ...facts, cardNumber: "621986******1234", message: "success", result: 100, status: 1 };
}

globalThis.fetch = Object.assign(async (target, init) => {
  const request = new Request(target, init);

  if (!request.url.startsWith(HOST)) return realFetch(target, init);

  return Response.json(answer(new URL(request.url).pathname, await request.json()));
}, realFetch);

Bun.serve({
  fetch(request) {
    const url = new URL(request.url);
    const trackId = Number(url.pathname.split("/").at(-1));
    const session = sessions.get(trackId);
    const end = url.searchParams.get("end");

    if (!session) return new Response("no such payment", { status: 404 });
    if (!(end in statusOf)) {
      const links = Object.keys(statusOf).map((name) => `<p><a href="?end=${name}">${name}</a></p>`).join("");

      return new Response(`<!doctype html><title>Test gateway</title>${links}`, { headers: { "content-type": "text/html" } });
    }
    session.status = statusOf[end];
    const back = new URL(session.callbackUrl);

    for (const [key, value] of Object.entries({ orderId: session.orderId, status: session.status, success: end === "paid" ? 1 : 0, trackId })) back.searchParams.set(key, String(value));

    return Response.redirect(back.href, 302);
  },
  hostname: "127.0.0.1",
  port: 4400,
}).unref(); // The API stops on its own signal; this server must not keep the process alive.
