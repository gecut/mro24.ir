import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, signedOutEvent, type ToastMessage } from "@/shared/lib";
import { listenForSessionChanges } from "@/shared/lib/client";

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
