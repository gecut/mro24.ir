import assert from "node:assert/strict";
import test from "node:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { refusal, runFeature } from "@test/run-feature";
import { act, createElement, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { apiQueries } from "./api-queries.adapter.client";
import { shopQueryClient } from "./query-client.service.client";
import { announceSignedIn } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";
import { useVisitorQuery } from "./visitor-query.hook.client";

const member = "nexload_sid_set=1";
const key = [["wishlist", "list"], { type: "query" }];

test("a part that hydrates late draws what the server drew, then the data", async () => {
  const seen: unknown[] = [];
  const errors: unknown[] = [];
  let asked = 0;

  function Heart() {
    const { data } = useVisitorQuery({ queryFn: async () => (asked += 1, [31]), queryKey: key, staleTime: Infinity });

    seen.push(data);

    return createElement("b", null, data ? "wished" : "not wished");
  }
  const page = (of: QueryClient) => createElement(QueryClientProvider, { client: of }, createElement(Heart));
  // Drawn as on the server: without a window.
  const drawn = renderToString(page(new QueryClient()));
  const browser = await runFeature(() => null, { cookie: member, isWhole: true });
  const client = shopQueryClient();
  const container = document.body.appendChild(document.createElement("div"));

  client.setQueryData(key, [31]);
  container.innerHTML = drawn;
  seen.length = 0;
  let root: ReturnType<typeof hydrateRoot> | undefined;

  await browser.act(() => {
    root = hydrateRoot(container, page(client), { onRecoverableError: (error) => errors.push(error) });
  });

  assert.deepEqual(errors, []);
  assert.equal(seen[0], undefined);
  assert.equal(container.textContent, "wished");
  assert.equal(asked, 0);
  await act(async () => root?.unmount());
  await browser.close();
});

test("a known guest causes no call", async () => {
  let asked = 0;
  const page = await runFeature(() => useVisitorQuery({ queryFn: async () => (asked += 1, [31]), queryKey: key }));

  assert.equal(asked, 0);
  assert.equal(page.now.data, undefined);
  assert.equal(page.now.isError, false);
  await page.close();
});

/** A member whose query has its answer. */
async function openMember() {
  let asked = 0;
  const page = await runFeature(() => useVisitorQuery({ queryFn: async () => (asked += 1, [31]), queryKey: key }), { cookie: member });

  // The query starts in an effect, which React runs as the first render ends: its answer needs one more turn.
  await page.act(() => undefined);
  assert.deepEqual(page.now.data, [31]);

  return { asked: () => asked, page };
}

test("after a sign-out nothing is shown or asked", async () => {
  const { asked, page } = await openMember();

  document.cookie = "nexload_sid_set=; max-age=0";
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));

  assert.equal(page.now.data, undefined);
  assert.equal(asked(), 1);
  await page.close();
});

test("a session that ends while the cookie still says member drops the data and asks nothing", async () => {
  const { asked, page } = await openMember();

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));

  assert.equal(page.now.data, undefined);
  assert.equal(page.now.isError, false);
  assert.equal(asked(), 1);
  assert.equal(shopQueryClient().getQueryData(key), undefined);
  await page.close();
});

test("a stale cookie costs one call that answers 401, not one after another", async () => {
  let answered = 0;
  const page = await runFeature(() => useVisitorQuery(apiQueries.wishlist.list.queryOptions({ input: {} })), {
    // The shop stops answering after a few calls, so that a loop ends as a count and not as a test that hangs.
    answers: { "GET /wishlist": () => (++answered > 5 ? new Promise(() => undefined) : refusal(401, "UNAUTHORIZED", "وارد شوید.")) },
    cookie: member,
  });

  await page.act(() => undefined);

  assert.equal(page.calls.length, 1);
  assert.equal(page.now.isError, false);
  assert.equal(page.now.data, undefined);
  await page.close();
});

/** A member whose query has its answer and was then turned off by its caller, while it stays mounted. */
async function openTurnedOff() {
  const page = await runFeature(() => {
    const [enabled, setEnabled] = useState(true);

    return { ...useVisitorQuery({ enabled, queryFn: async () => [31], queryKey: key }), setEnabled };
  }, { cookie: member });

  await page.act(() => undefined);
  await page.act(({ setEnabled }) => setEnabled(false));
  assert.deepEqual(page.now.data, [31]);

  return page;
}

test("a query that its caller turned off shows nothing of the person before after a sign-in", async () => {
  const page = await openTurnedOff();

  await page.act(() => announceSignedIn());

  assert.equal(page.now.data, undefined);
  await page.close();
});

test("a query that its caller turned off shows nothing after a sign-out with a stale cookie", async () => {
  const page = await openTurnedOff();

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));

  assert.equal(page.now.data, undefined);
  await page.close();
});

test("a guest who signs in is asked, once", async () => {
  let asked = 0;
  const page = await runFeature(() => useVisitorQuery({ queryFn: async () => (asked += 1, [31]), queryKey: key }));

  await page.act(() => undefined);
  assert.equal(asked, 0);
  document.cookie = member;
  await page.act(() => announceSignedIn());
  await page.act(() => undefined);

  assert.deepEqual(page.now.data, [31]);
  assert.equal(asked, 1);
  await page.close();
});

test("a caller can still turn the query off", async () => {
  let asked = 0;
  const page = await runFeature(() => useVisitorQuery({ enabled: false, queryFn: async () => (asked += 1, [31]), queryKey: key }), { cookie: member });

  await page.act(() => undefined);
  assert.equal(asked, 0);
  await page.close();
});
