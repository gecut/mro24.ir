import assert from "node:assert/strict";
import test from "node:test";

import { onlineManager, useMutation, useQuery } from "@tanstack/react-query";
import { runFeature } from "@test/run-feature";

import { apiQueries } from "./api-queries.adapter.client";
import { rememberPerson, shopQueryClient } from "./query-client.service.client";
import { announceSignedIn } from "./signed-in.util";
import { announceSignedOut } from "./signed-out.util";

test("each browser window has a client of its own, and the server keeps none", async () => {
  assert.equal(typeof window, "undefined");
  assert.notEqual(shopQueryClient(), shopQueryClient());

  const first = await runFeature(() => null);
  const firstClient = shopQueryClient();

  assert.equal(shopQueryClient(), firstClient);
  const second = await runFeature(() => null);

  assert.notEqual(shopQueryClient(), firstClient);
  await second.close();
  assert.equal(shopQueryClient(), firstClient);
  await first.close();
});

test("a render on the server starts no timer that keeps its client in memory", () => {
  const client = shopQueryClient();

  assert.equal(typeof window, "undefined");
  assert.equal(client.getQueryCache().build(client, { queryKey: ["x"] }).gcTime, Infinity);
  client.clear();
});

test("a sign-out drops what belongs to a person, also an answer on its way, and keeps the catalog", async () => {
  let answer: (value: unknown) => void = () => undefined;
  const listing = apiQueries.catalog.listing.queryKey({ input: { page: 1 } });
  const addresses = apiQueries.customers.listAddresses.queryKey({ input: {} });
  const orders = apiQueries.orders.list.queryKey({ input: {} });
  let calls = 0;
  const page = await runFeature(() => useQuery({
    queryFn: () => {
      calls += 1;

      return calls === 1 ? new Promise((resolve) => (answer = resolve)) : new Promise(() => undefined);
    },
    queryKey: orders,
  }));
  const client = shopQueryClient();

  client.setQueryData(listing, { docs: [] } as never);
  client.setQueryData(addresses, [{ id: 1 }] as never);
  await page.act(() => announceSignedOut());
  await page.act(() => answer([{ id: 7 }]));

  assert.equal(page.now.data, undefined);
  assert.equal(client.getQueryData(orders), undefined);
  assert.equal(client.getQueryCache().find({ exact: true, queryKey: addresses }), undefined);
  assert.deepEqual(client.getQueryData(listing), { docs: [] });
  await page.close();
});

test("a sign-in asks an active query about the person once more, and no public one", async () => {
  const asked = { orders: 0, public: 0 };
  const page = await runFeature(() => {
    useQuery({ queryFn: async () => (asked.orders += 1), queryKey: apiQueries.orders.list.queryKey({ input: {} }) });
    useQuery({ queryFn: async () => (asked.public += 1), queryKey: apiQueries.catalog.listing.queryKey({ input: { page: 1 } }) });
  });

  await page.act(() => undefined);
  assert.deepEqual(asked, { orders: 1, public: 1 });
  await page.act(() => announceSignedIn());

  assert.deepEqual(asked, { orders: 2, public: 1 });
  await page.close();
});

test("a change without a line fails at once and is not sent later", async () => {
  let sent = 0;
  const page = await runFeature(() => useMutation({
    mutationFn: async () => {
      sent += 1;
      throw new TypeError("Failed to fetch");
    },
  }));

  onlineManager.setOnline(false);
  try {
    await page.act(({ mutate }) => mutate());

    assert.equal(sent, 1);
    assert.equal(page.now.isError, true);
    assert.equal(page.now.isPaused, false);
    await page.act(() => onlineManager.setOnline(true));
    assert.equal(sent, 1);
  } finally {
    onlineManager.setOnline(true);
    await page.close();
  }
});

test("a change knows when the person it started for is gone", async () => {
  const page = await runFeature(() => null);
  const beforeSignOut = rememberPerson();

  assert.equal(beforeSignOut(), true);
  announceSignedOut();
  assert.equal(beforeSignOut(), false);
  const beforeSignIn = rememberPerson();

  assert.equal(beforeSignIn(), true);
  announceSignedIn();
  assert.equal(beforeSignIn(), false);
  assert.equal(rememberPerson()(), true);
  await page.close();
});
