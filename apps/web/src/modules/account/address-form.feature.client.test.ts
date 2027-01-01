import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { ToastMessage } from "@/shared/lib";

import type { AccountAddress } from "./profile.types";

import { useAddressForm } from "./address-form.feature.client";

const home: AccountAddress = { addressLine: "بلوار دریا، پلاک ۱۴", city: "تهران، سعادت‌آباد", id: 3, isDefault: true, label: "منزل", position: { lat: 35.77, lng: 51.37 } };
const located = { addressLine: "تهران، ونک، ملاصدرا", city: "تهران، ونک", province: "تهران" };
const missing = "لطفاً عنوان، شهر و نشانی کامل را وارد کنید.";

async function run({ address = null, answers = {}, hasMap = false, needsLabel = true }: { address?: AccountAddress | null; answers?: Record<string, unknown>; hasMap?: boolean; needsLabel?: boolean } = {}) {
  const saved: AccountAddress[] = [];
  const told: ToastMessage[] = [];
  const page = await runFeature(
    () => useAddressForm({ address, hasMap, missing, needsLabel, onSaved: (next) => void saved.push(next), tell: (message) => void told.push(message) }),
    { answers: { "POST /customers/address-at": { located }, ...answers } },
  );

  return Object.assign(page, { saved, told });
}

async function write(page: Awaited<ReturnType<typeof run>>, { addressLine = "بلوار دریا، پلاک ۱۴", city = "تهران", label = "منزل" } = {}) {
  await page.act(({ change }) => change("addressLine", addressLine));
  await page.act(({ change }) => change("city", city));
  await page.act(({ change }) => change("label", label));
}

const paths = (page: { calls: Array<{ method: string; path: string }> }) => page.calls.map(({ method, path }) => `${method} ${path}`);

test("a new address is saved without a point and becomes the default one", async () => {
  const page = await run({
    answers: { "POST /customers/addresses": { ...home, id: 9, isDefault: false }, "POST /customers/addresses/9/default": { addressId: 9 } },
  });

  await write(page);
  await page.act(({ save }) => save());

  assert.deepEqual(paths(page), ["POST /customers/addresses", "POST /customers/addresses/9/default"]);
  assert.deepEqual(page.calls[0]?.body, { addressLine: "بلوار دریا، پلاک ۱۴", city: "تهران", label: "منزل", position: null });
  assert.deepEqual(page.saved.map(({ id, isDefault }) => [id, isDefault]), [[9, true]]);
  assert.equal(page.told[0]?.title, "آدرس جدید ثبت و انتخاب شد");
  await page.close();
});

test("an address that is stored but not chosen says only what is true", async () => {
  const page = await run({
    answers: { "POST /customers/addresses": { ...home, id: 9, isDefault: false }, "POST /customers/addresses/9/default": refusal(404, "NOT_FOUND", "پیدا نشد.") },
  });

  await write(page);
  await page.act(({ save }) => save());

  assert.equal(page.saved[0]?.isDefault, false);
  assert.equal(page.told[0]?.title, "آدرس جدید ثبت شد");
  await page.close();
});

test("an empty field is asked for and nothing is sent", async () => {
  const page = await run();

  await write(page, { label: " " });
  await page.act(({ save }) => save());

  assert.deepEqual(page.told, [{ title: missing, tone: "warning" }]);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("where the title may be missing, a new address gets a general one", async () => {
  const page = await run({ answers: { "POST /customers/addresses": home }, needsLabel: false });

  await write(page, { label: "" });
  await page.act(({ save }) => save());

  assert.equal((page.calls[0]?.body as { label: string }).label, "آدرس جدید");
  await page.close();
});

test("a new address starts with the place that the map shows, which is no point yet", async () => {
  const page = await run({ answers: { "POST /customers/addresses": home }, hasMap: true });

  assert.deepEqual([page.now.values.city, page.now.values.addressLine], [located.city, located.addressLine]);
  assert.equal(page.now.located, located.addressLine);
  await page.act(({ change }) => change("label", "منزل"));
  await page.act(({ save }) => save());

  assert.equal((page.calls.at(-1)?.body as { position: unknown }).position, null);
  await page.close();
});

test("a chosen point writes the address and is saved, but typed words stay", async () => {
  const page = await run({ address: home, answers: { "PATCH /customers/addresses/3": home }, hasMap: true });
  const point = { lat: 35.75, lng: 51.41 };

  assert.equal(page.calls.length, 0);
  await page.act(({ change }) => change("addressLine", "پلاک ۲۰، زنگ سوم"));
  await page.act(({ place }) => place(point, true));
  assert.deepEqual([page.now.values.city, page.now.values.addressLine], [located.city, "پلاک ۲۰، زنگ سوم"]);
  assert.equal(page.told.at(-1)?.title, "موقعیت روی نقشه ثبت شد");
  await page.act(({ save }) => save());

  assert.deepEqual(page.calls.at(-1)?.body, { addressLine: "پلاک ۲۰، زنگ سوم", city: located.city, label: "منزل", position: point });
  assert.equal(page.told.at(-1)?.title, "آدرس با موفقیت ویرایش شد");
  await page.close();
});

test("without the map, other words take the point of before away", async () => {
  const page = await run({ address: home, answers: { "PATCH /customers/addresses/3": home } });

  await page.act(({ change }) => change("label", "خانه"));
  await page.act(({ save }) => save());
  assert.deepEqual((page.calls[0]?.body as { position: unknown }).position, home.position);
  await page.act(({ change }) => change("addressLine", "خیابان دیگر، پلاک ۲"));
  await page.act(({ save }) => save());

  assert.equal((page.calls[1]?.body as { position: unknown }).position, null);
  await page.close();
});

test("a place that the map service does not know leaves the fields to the customer", async () => {
  const page = await run({ answers: { "POST /customers/address-at": { located: null } }, hasMap: true });

  assert.equal(page.told[0]?.title, "دریافت آدرس از نقشه ناموفق بود");
  assert.deepEqual([page.now.values.addressLine, page.now.isLocating], ["", false]);
  await page.close();
});

test("a refused address keeps the form and tells the reason", async () => {
  const page = await run({ answers: { "POST /customers/addresses": refusal(400, "BAD_REQUEST", "نشانی پذیرفته نشد.") } });

  await write(page);
  await page.act(({ save }) => save());

  assert.deepEqual(page.told, [{ description: "نشانی پذیرفته نشد.", title: "ثبت آدرس ناموفق بود", tone: "danger" }]);
  assert.deepEqual([page.saved, page.now.isSaving, page.now.values.label], [[], false, "منزل"]);
  await page.close();
});
