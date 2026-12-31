import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { signedInEvent, signedOutEvent } from "@/shared/lib";
import { listenForSessionChanges } from "@/shared/lib/client";

import { useDeliveryAddress } from "./delivery-address.feature.client";

const home = { city: "تهران", id: 1, isDefault: true, label: "خانه" };
const office = { city: "ری", id: 2, isDefault: false, label: "محل کار" };
const member = "nexload_sid_set=1";
const run = (answers: Record<string, unknown> = {}, cookie = member) => runFeature(() => useDeliveryAddress(), {
  answers: { "GET /customers/addresses": [home, office], ...answers },
  cookie,
});

test("a member sees the default address and chooses another one, which becomes the default of the account", async () => {
  const page = await run({ "POST /customers/addresses/2/default": { addressId: 2 } });

  const before = page.now.current;

  await page.act(({ choose }) => choose(2));
  assert.equal(before?.id, 1);

  assert.deepEqual([page.now.current?.id, page.now.pendingId, page.now.notice], [2, null, null]);
  await page.close();
});

test("a refused choice keeps the address of before and says why", async () => {
  const page = await run({ "POST /customers/addresses/2/default": refusal(404, "NOT_FOUND", "مورد درخواستی پیدا نشد.") });

  await page.act(({ choose }) => choose(2));
  assert.deepEqual([page.now.current?.id, page.now.notice?.tone], [1, "danger"]);
  await page.close();
});

test("an opened list is read again, because another page may have changed it", async () => {
  let answer = [home];
  let shown = 0;
  const page = await run({ "GET /customers/addresses": () => answer });

  answer = [home, office];
  await page.act(({ open }) => open(() => { shown += 1; }));
  assert.deepEqual([shown, page.now.addresses?.length], [1, 2]);
  await page.close();
});

test("a guest costs no call, signs in first and then sees the list", async () => {
  let shown = 0;
  const page = await run({}, "");

  listenForSessionChanges();
  assert.deepEqual([page.calls, page.now.addresses], [[], null]);
  await page.act(({ open }) => open(() => { shown += 1; }));
  assert.deepEqual([shown, page.gates.map(({ reason }) => reason)], [0, ["address"]]);
  await page.act(() => {
    window.dispatchEvent(new Event(signedInEvent));
    page.gates[0]?.onSignedIn();
  });

  assert.deepEqual([shown, page.now.current?.id], [1, 1]);
  await page.close();
});

test("the addresses go when the session ends, also when their answer comes after it", async () => {
  let answer = (_value: unknown) => {};
  const page = await run({ "GET /customers/addresses": () => new Promise((resolve) => { answer = resolve; }) });

  listenForSessionChanges();
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => answer([home]));
  assert.equal(page.now.addresses, null);
  await page.close();
});
