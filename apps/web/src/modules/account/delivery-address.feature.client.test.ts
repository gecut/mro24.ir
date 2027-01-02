import assert from "node:assert/strict";
import test from "node:test";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { keptPage, refusal, runFeature } from "@test/run-feature";
import { act, createElement, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { signedInEvent, signedOutEvent, type ToastMessage } from "@/shared/lib";
import { listenForSessionChanges, shopQueryClient } from "@/shared/lib/client";

import type { AccountAddress } from "./profile.types";

import { useDeliveryAddress } from "./delivery-address.feature.client";

const home: AccountAddress = { addressLine: "بلوار دریا", city: "تهران", id: 1, isDefault: true, label: "خانه", position: null };
const office: AccountAddress = { ...home, city: "ری", id: 2, isDefault: false, label: "محل کار" };
const member = "nexload_sid_set=1";

async function run({ answers = {}, cookie = member, initial }: { answers?: Record<string, unknown>; cookie?: string; initial?: AccountAddress[] } = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => useDeliveryAddress({ initial, tell: (message) => void told.push(message) }), {
    answers: { "GET /customers/addresses": [home, office], ...answers },
    cookie,
  });

  return Object.assign(page, { told });
}

const ids = (list: AccountAddress[] | null) => list?.map(({ id }) => id);

test("a member sees the default address and chooses another one", async () => {
  const page = await run({ answers: { "POST /customers/addresses/2/default": { addressId: 2 } } });

  assert.equal(page.now.current?.id, 1);
  await page.act(({ choose }) => choose(office, "آدرس تحویل انتخاب شد"));

  assert.equal(page.now.current.id, 2);
  assert.deepEqual(page.told, [{ description: "محل کار — ری", title: "آدرس تحویل انتخاب شد", tone: "success" }]);
  await page.act(({ choose }) => choose(office, "آدرس تحویل انتخاب شد"));
  assert.equal(page.calls.length, 2);
  await page.close();
});

test("a refused choice or removal brings the list of before back and says why", async () => {
  const page = await run({
    answers: { "DELETE /customers/addresses/2": refusal(409, "CONFLICT", "حذف نشد."), "POST /customers/addresses/2/default": refusal(404, "NOT_FOUND", "پیدا نشد.") },
    initial: [home, office],
  });

  await page.act(({ choose }) => choose(office, "تغییر کرد"));
  assert.equal(page.now.current?.id, 1);
  await page.act(({ remove }) => remove(2));

  assert.deepEqual(ids(page.now.addresses), [1, 2]);
  assert.deepEqual(page.told.map(({ tone }) => tone), ["danger", "danger"]);
  await page.close();
});

test("addresses of the server need no call, and the next one stands in for a removed default", async () => {
  const page = await run({ answers: { "DELETE /customers/addresses/1": { removed: true } }, initial: [home, office] });

  assert.deepEqual(page.calls, []);
  await page.act(({ remove }) => remove(1));

  assert.deepEqual([ids(page.now.addresses), page.now.current?.id], [[2], 2]);
  assert.equal(page.told[0]?.title, "آدرس حذف شد");
  await page.close();
});

test("a saved address joins the list or takes its place there", async () => {
  const page = await run({ initial: [home] });

  await page.act(({ take }) => take({ ...office, isDefault: true }));
  assert.deepEqual([ids(page.now.addresses), page.now.current?.id], [[1, 2], 2]);
  assert.equal(page.now.addresses?.filter(({ isDefault }) => isDefault).length, 1);
  await page.act(({ take }) => take({ ...home, city: "کرج", isDefault: false }));

  assert.deepEqual(page.now.addresses.map(({ city }) => city), ["کرج", "ری"]);
  await page.close();
});

test("an opened list is read again, because another tab may have changed it", async () => {
  let answer = [home];
  let shown = 0;
  const page = await run({ answers: { "GET /customers/addresses": () => answer } });

  answer = [home, office];
  await page.act(({ open }) => open(() => { shown += 1; }));

  assert.deepEqual([shown, page.now.isMember, page.now.addresses?.length], [1, true, 2]);
  await page.close();
});

test("a guest costs no call and sees the list as a guest until the sign-in", async () => {
  let shown = 0;
  const page = await run({ cookie: "" });

  listenForSessionChanges();
  await page.act(({ open }) => open(() => { shown += 1; }));
  assert.deepEqual([shown, page.now.isMember, page.calls], [1, false, []]);
  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));

  assert.deepEqual([page.now.isMember, page.now.current?.id], [true, 1]);
  await page.close();
});

test("the addresses go when the session ends, also when their answer comes after it", async () => {
  let answer = (_value: unknown) => {};
  const page = await run({ answers: { "GET /customers/addresses": () => new Promise((resolve) => { answer = resolve; }) } });

  listenForSessionChanges();
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => answer([home]));

  assert.equal(page.now.addresses, null);
  await page.close();
});

const garden: AccountAddress = { ...home, city: "کرج", id: 3, isDefault: false, label: "باغ" };
const three = [home, office, garden];
const refused = () => refusal(409, "CONFLICT", "نشد.");
/** Answers that wait until the test gives them, in the order of the calls. */
const held = () => {
  const answers: Array<(value: unknown) => void> = [];

  return { answers, wait: () => new Promise((resolve) => void answers.push(resolve)) };
};
const choose = (address: AccountAddress) => (feature: ReturnType<typeof useDeliveryAddress>) => feature.choose(address, "انتخاب شد");

/** Two choices in a row, answered in the order that they were sent. */
async function chooseTwice(first: unknown, second: unknown, reading: () => unknown = () => refusal(503, "SERVICE_UNAVAILABLE", "بعداً.")) {
  const one = held();
  const two = held();
  const page = await run({
    answers: { "GET /customers/addresses": reading, "POST /customers/addresses/2/default": one.wait, "POST /customers/addresses/3/default": two.wait },
    initial: three,
  });

  await page.act(choose(office));
  await page.act(choose(garden));
  assert.equal(page.now.current?.id, 3);
  await page.act(() => one.answers[0]?.(first));
  await page.act(() => two.answers[0]?.(second));

  return page;
}

test("two refused changes in a row bring back the last list the shop knew", async () => {
  const page = await chooseTwice(refused(), refused());

  assert.equal(page.now.current?.id, 1);
  assert.deepEqual(page.told.map(({ tone }) => tone), ["danger", "danger"]);
  await page.close();
});

test("two refused changes bring it back also while the reading hangs", async () => {
  const page = await chooseTwice(refused(), refused(), () => new Promise(() => {}));

  assert.equal(page.now.current?.id, 1);
  await page.close();
});

test("a refused change before a confirmed one leaves the confirmed one", async () => {
  const page = await chooseTwice(refused(), { addressId: 3 });

  assert.deepEqual([page.now.current?.id, page.told.map(({ tone }) => tone)], [3, ["danger", "success"]]);
  await page.close();
});

test("a confirmed change before a refused one leaves the confirmed one", async () => {
  const page = await chooseTwice({ addressId: 2 }, refused());

  assert.deepEqual([page.now.current?.id, page.told.map(({ tone }) => tone)], [2, ["success", "danger"]]);
  await page.close();
});

test("a reading that started before a change does not replace it", async () => {
  const list = held();
  let isHeld = false;
  const page = await run({ answers: { "GET /customers/addresses": () => (isHeld ? list.wait() : three), "POST /customers/addresses/2/default": { addressId: 2 } } });

  isHeld = true;
  await page.act(({ open }) => open(() => {}));
  await page.act(choose(office));
  await page.act(() => list.answers[0]?.(three));

  assert.equal(page.now.current?.id, 2);
  await page.close();
});

test("a list that was read while a change was on its way does not take the confirmed change back", async () => {
  const change = held();
  const page = await run({ answers: { "GET /customers/addresses": three, "POST /customers/addresses/2/default": change.wait } });

  await page.act(choose(office));
  await page.act(({ open }) => open(() => {}));
  await page.act(() => change.answers[0]?.({ addressId: 2 }));

  assert.equal(page.now.current?.id, 2);
  await page.close();
});

test("a change of the person before writes nothing, and the one that waited is not sent", async () => {
  const change = held();
  const theirs: AccountAddress = { ...home, city: "قم", id: 9 };
  let shop = three;
  const page = await run({ answers: { "GET /customers/addresses": () => shop, "POST /customers/addresses/2/default": change.wait } });

  listenForSessionChanges();
  await page.act(choose(office));
  await page.act(choose(garden));
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  shop = [theirs];
  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  // Still waiting, and no longer anything to this person.
  assert.equal(page.now.addresses?.[0]?.isDefault, true);
  await page.act(() => change.answers[0]?.(refused()));

  assert.deepEqual(page.told, []);
  assert.deepEqual(ids(page.now.addresses), [9]);
  assert.deepEqual(page.calls.filter(({ method }) => method === "POST").map(({ path }) => path), ["/customers/addresses/2/default"]);
  await page.close();
});

test("a kept dashboard does not write the list of the person before for the next one", async () => {
  const { hide, Kept, show } = keptPage();
  const theirs: AccountAddress = { ...home, city: "قم", id: 9 };
  const page = await runFeature(() => useDeliveryAddress({ initial: three, tell: () => {} }), {
    answers: { "GET /customers/addresses": [theirs] },
    cookie: member,
    within: Kept,
  });

  listenForSessionChanges();
  await page.act(() => hide());
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  await page.act(() => show());

  assert.deepEqual(ids(page.now.addresses), [9]);
  await page.close();
});

test("a page that comes back asks for no list again, and a failed reading leaves the list as it is", async () => {
  const { hide, Kept, show } = keptPage();
  let isDown = false;
  const page = await runFeature(() => useDeliveryAddress({ tell: () => {} }), {
    answers: { "GET /customers/addresses": () => (isDown ? refusal(503, "SERVICE_UNAVAILABLE", "بعداً.") : three) },
    cookie: member,
    within: Kept,
  });

  await page.act(() => hide());
  await page.act(() => show());
  assert.equal(page.calls.length, 1);
  isDown = true;
  await page.act(({ open }) => open(() => {}));

  assert.deepEqual([ids(page.now.addresses), page.calls.length], [[1, 2, 3], 2]);
  await page.close();
});

test("the list that the server read for the dashboard wins over the one on its way for the header", async () => {
  const list = held();
  const page = await runFeature(() => ({ header: useDeliveryAddress({ tell: () => {} }), panel: useDeliveryAddress({ initial: three, tell: () => {} }) }), {
    answers: { "GET /customers/addresses": list.wait },
    cookie: member,
  });

  await page.act(() => list.answers[0]?.([home]));

  assert.deepEqual([ids(page.now.header.addresses), ids(page.now.panel.addresses)], [[1, 2, 3], [1, 2, 3]]);
  await page.close();
});

test("a part that hydrates late draws what the server drew, then the list", async () => {
  const errors: unknown[] = [];
  function City() {
    return createElement("b", null, useDeliveryAddress({ tell: () => {} }).current?.city ?? "none");
  }
  const page = (client: QueryClient) => createElement(QueryClientProvider, { client }, createElement(City));
  // Drawn as on the server: without a window.
  const drawn = renderToString(page(new QueryClient()));
  const browser = await runFeature(() => useDeliveryAddress({ tell: () => {} }), { answers: { "GET /customers/addresses": three }, cookie: member, isWhole: true });
  const container = document.body.appendChild(document.createElement("div"));

  container.innerHTML = drawn;
  let root: ReturnType<typeof hydrateRoot> | undefined;

  await browser.act(() => {
    root = hydrateRoot(container, page(shopQueryClient()), { onRecoverableError: (error) => errors.push(error) });
  });

  assert.deepEqual([errors, container.textContent], [[], "تهران"]);
  await act(async () => root?.unmount());
  await browser.close();
});

test("a confirmed change of the person before tells nothing to the next one", async () => {
  const change = held();
  const page = await run({ answers: { "GET /customers/addresses": three, "POST /customers/addresses/2/default": change.wait } });

  listenForSessionChanges();
  await page.act(choose(office));
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  await page.act(() => change.answers[0]?.({ addressId: 2 }));

  assert.deepEqual(page.told, []);
  await page.close();
});

test("a kept dashboard does not write its old list over a newer choice, and a new list of the server is written", async () => {
  const { hide, Kept, show } = keptPage();
  const page = await runFeature(() => {
    const [initial, receive] = useState(three);

    return { ...useDeliveryAddress({ initial, tell: () => {} }), receive };
  }, {
    answers: { "POST /customers/addresses/2/default": { addressId: 2 } },
    cookie: member,
    within: Kept,
  });

  await page.act(choose(office));
  await page.act(() => hide());
  await page.act(() => show());
  assert.equal(page.now.current?.id, 2);
  await page.act(({ receive }) => receive([home]));

  assert.deepEqual(ids(page.now.addresses), [1]);
  await page.close();
});
