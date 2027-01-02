import assert from "node:assert/strict";
import test from "node:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { runFeature } from "@test/run-feature";
import { act, createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { shopQueryClient } from "./query-client.service.client";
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

test("a caller can still turn the query off", async () => {
  let asked = 0;
  const page = await runFeature(() => useVisitorQuery({ enabled: false, queryFn: async () => (asked += 1, [31]), queryKey: key }), { cookie: member });

  await page.act(() => undefined);
  assert.equal(asked, 0);
  await page.close();
});
