import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { useState } from "react";

import type { OrderSummary } from "./_api.types";

import { useOrdersPanel } from "./panel.feature.client";

const order = (id: number, status: OrderSummary["status"]): OrderSummary => ({ availableActions: [], createdAt: "2026-12-02T08:00:00.000Z", finalAmount: 90000, id, isPickup: false, number: `MRO-${id}`, status });
const orders = [order(3, "pending-payment"), order(2, "processing"), order(1, "delivered")];
const run = (link: null | string = null, initial = orders) => runFeature(() => {
  const [openOrderId, follow] = useState(link);

  return { follow, ...useOrdersPanel({ initial, openOrderId }) };
});
type Page = Awaited<ReturnType<typeof run>>;
const open = (page: Page) => orders.map(({ id }) => id).filter((id) => page.now.isOpen(id));
const shown = (page: Page) => page.now.shown.map(({ id }) => id);

test("the first card is open, and a press opens another beside it", async () => {
  const page = await run();

  assert.deepEqual([open(page), page.now.linkedId], [[3], null]);
  await page.act(({ setOpen }) => setOpen(1, true));
  assert.deepEqual(open(page), [3, 1]);
  await page.act(({ setOpen }) => setOpen(3, false));

  assert.deepEqual(open(page), [1]);
  await page.close();
});

test("a link opens the card of its own order", async () => {
  const page = await run("2");

  assert.deepEqual([open(page), page.now.linkedId], [[2], 2]);
  await page.close();
});

test("a link that is followed on the open page opens its card and shows it, whatever the filter hid", async () => {
  const page = await run();

  await page.act(({ filter }) => filter.choose("delivered"));
  await page.act(({ follow }) => follow("2"));

  assert.deepEqual([open(page), shown(page), page.now.linkedId], [[3, 2], [3, 2, 1], 2]);
  await page.close();
});

test("a link to an order that the member does not have opens the page as always", async () => {
  const page = await run("99");

  assert.deepEqual([open(page), page.now.linkedId], [[3], null]);
  await page.close();
});

test("the filter leaves the orders of its status, and an order that changed moves with it", async () => {
  const page = await run();

  await page.act(({ filter }) => filter.choose("confirmed"));
  assert.deepEqual(shown(page), [2, 1]);
  await page.act(({ filter }) => filter.choose("pending-payment"));
  assert.deepEqual(shown(page), [3]);
  await page.act(({ onChanged }) => onChanged({ ...order(3, "cancelled") }));

  assert.deepEqual([shown(page), page.now.all[0]?.status], [[], "cancelled"]);
  await page.close();
});

test("a member without orders sees none", async () => {
  const page = await run(null, []);

  assert.deepEqual([shown(page), page.now.linkedId], [[], null]);
  await page.close();
});
