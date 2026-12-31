import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import type { AddressPayload } from "./address.schema";
import type { AccountAddress, DeliveryArea } from "./profile.types";

import { useAccountAddressForm } from "./address-form.feature.client";

const saved = {
  addressLine: "خیابان آزادی، کوچه ۱۲",
  city: "تهران",
  fullAddress: "خیابان آزادی، کوچه ۱۲",
  id: 3,
  label: "خانه",
  phone: "+989123456789",
  plaque: "14",
  postalCode: "1234567890",
  province: "تهران",
  receiverName: "علی محمدی",
  recipientFirstName: "علی",
  recipientLastName: "محمدی",
  recipientPhone: "+989123456789",
  unit: null,
} as unknown as AccountAddress;

async function run(address?: AccountAddress, answers: Record<string, unknown> = {}, deliveryArea: DeliveryArea | null = null) {
  const sent: AddressPayload[] = [];
  const page = await runFeature(() => useAccountAddressForm({ address, deliveryArea, onSubmit: (payload) => void sent.push(payload) }), { answers });

  return { page, sent };
}

test("a filled form is sent in the form that the shop stores", async () => {
  const { page, sent } = await run();

  await page.act(({ selectProvince, set }) => {
    set("addressLine", "خیابان آزادی، کوچه ۱۲");
    set("city", " تهران ");
    set("plaque", "۱۴");
    set("postalCode", "۱۲۳۴۵-۶۷۸۹۰");
    set("recipientFirstName", "علی");
    set("recipientLastName", "محمدی");
    set("recipientPhone", "۰۹۱۲۳۴۵۶۷۸۹");
    selectProvince(page.now.provinces.find(({ label }) => label === "تهران")?.id ?? null);
  });
  assert.equal(page.now.values.province, "تهران");
  assert.equal(page.now.provinceId, page.now.provinces.find(({ label }) => label === "تهران")?.id);
  await page.act(({ submit }) => submit());

  assert.deepEqual(sent, [
    {
      addressLine: "خیابان آزادی، کوچه ۱۲",
      city: "تهران",
      fullAddress: "خیابان آزادی، کوچه ۱۲",
      label: null,
      phone: "+989123456789",
      plaque: "۱۴",
      position: null,
      postalCode: "1234567890",
      province: "تهران",
      receiverName: "علی محمدی",
      recipientFirstName: "علی",
      recipientLastName: "محمدی",
      recipientPhone: "+989123456789",
      unit: null,
    },
  ]);
  assert.deepEqual(Object.values(page.now.errors).filter(Boolean), []);
  await page.close();
});

test("an incomplete form is not sent, and a corrected field loses only its own error", async () => {
  const { page, sent } = await run();

  await page.act(({ submit }) => submit());
  assert.deepEqual(sent, []);
  assert.deepEqual(Object.keys(page.now.errors).sort(), [
    "addressLine",
    "city",
    "plaque",
    "postalCode",
    "province",
    "recipientFirstName",
    "recipientLastName",
    "recipientPhone",
  ]);
  assert.equal(page.now.errors.city, "شهر را وارد کنید.");
  await page.act(({ set }) => set("city", "کرج"));

  assert.equal(page.now.errors.city, undefined);
  assert.equal(page.now.errors.plaque, "پلاک را وارد کنید.");
  await page.close();
});

test("an address that is changed starts with its values, and a cleared province is asked for again", async () => {
  const { page, sent } = await run(saved);

  assert.equal(page.now.values.recipientFirstName, "علی");
  assert.equal(page.now.values.label, "خانه");
  await page.act(({ selectProvince }) => selectProvince(null));
  assert.equal(page.now.provinceId, null);
  await page.act(({ submit }) => submit());

  assert.deepEqual(page.now.errors, { province: "استان را از فهرست انتخاب کنید." });
  assert.deepEqual(sent, []);
  await page.close();
});

test("a phone number takes digits only", async () => {
  const { page } = await run();

  await page.act(({ set }) => set("recipientPhone", "0912-345 6789x"));

  assert.equal(page.now.values.recipientPhone, "09123456789");
  await page.close();
});

const located = (addressLine: string) => ({ located: { addressLine, city: "تهران", province: "تهران" } });
const point = { lat: 35.7, lng: 51.4 };

test("a point on the map fills the empty fields, and the next point replaces only what the map wrote", async () => {
  let answer = located("خیابان آزادی");
  const { page } = await run(undefined, { "POST /customers/address-at": () => answer });

  await page.act(({ map }) => map.place(point));
  assert.deepEqual(page.calls[0]?.body, point);
  assert.deepEqual([page.now.values.addressLine, page.now.values.city, page.now.values.province], ["خیابان آزادی", "تهران", "تهران"]);
  await page.act(({ set }) => set("city", "ری"));
  answer = located("خیابان انقلاب");
  await page.act(({ map }) => map.place({ lat: 35.6, lng: 51.4 }));

  assert.deepEqual([page.now.values.addressLine, page.now.values.city], ["خیابان انقلاب", "ری"]);
  await page.close();
});

test("the last point wins, and words typed while the map answers stay", async () => {
  const waiting: ((value: unknown) => void)[] = [];
  const { page } = await run(undefined, { "POST /customers/address-at": () => new Promise((resolve) => void waiting.push(resolve)) });

  await page.act(({ map }) => map.place(point));
  await page.act(({ map }) => map.place({ lat: 35.6, lng: 51.4 }));
  await page.act(({ set }) => set("addressLine", "کوچه من"));
  assert.equal(page.now.map.isLocating, true);
  await page.act(() => waiting[1]?.(located("دوم")));
  await page.act(() => waiting[0]?.(located("اول")));

  assert.deepEqual(page.now.map.position, { lat: 35.6, lng: 51.4 });
  assert.deepEqual([page.now.values.addressLine, page.now.values.city, page.now.map.isLocating], ["کوچه من", "تهران", false]);
  await page.close();
});

test("a map that knows nothing or fails keeps the point and leaves the form to the customer", async () => {
  for (const answer of [{ located: null }, () => refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.")]) {
    const { page, sent } = await run(saved, { "POST /customers/address-at": answer });

    await page.act(({ map }) => map.place(point));
    assert.deepEqual([page.now.map.isLocating, page.now.values.addressLine], [false, saved.addressLine]);
    await page.act(({ submit }) => submit());
    assert.deepEqual(sent.map(({ position }) => position), [point]);
    await page.act(({ map }) => map.clear());
    await page.act(({ submit }) => submit());
    assert.equal(sent[1]?.position, null);
    await page.close();
  }
});

const closedArea = { cities: ["تهران", "اسلام‌شهر"], isClosed: true };

test("a shop that delivers to some cities takes one of them only, also from the map and from an older address", async () => {
  const { page, sent } = await run({ ...saved, city: "یزد" }, { "POST /customers/address-at": located("خیابان آزادی") }, closedArea);

  assert.deepEqual([page.now.cityChoice?.id, page.now.writesCity], [null, false]);
  await page.act(({ submit }) => submit());
  assert.deepEqual(page.now.errors, { city: "شهر را از فهرست انتخاب کنید." });
  assert.equal(sent.length, 0);
  await page.act(({ cityChoice }) => cityChoice?.choose("اسلام‌شهر"));
  assert.equal(page.now.errors.city, undefined);
  await page.act(({ submit }) => submit());
  assert.equal(sent[0]?.city, "اسلام‌شهر");
  await page.act(({ cityChoice }) => cityChoice?.choose(null));
  await page.act(({ map }) => map.place(point));
  assert.equal(page.now.cityChoice?.id, "تهران");
  await page.close();
});

test("a city outside the list is written while a method delivers everywhere", async () => {
  const { page, sent } = await run(saved, {}, { ...closedArea, isClosed: false });

  assert.deepEqual([page.now.cityChoice?.id, page.now.writesCity], ["تهران", false]);
  await page.act(({ cityChoice }) => cityChoice?.choose("other"));
  assert.deepEqual([page.now.cityChoice?.id, page.now.writesCity, page.now.values.city], ["other", true, ""]);
  await page.act(({ set }) => set("city", "یزد"));
  await page.act(({ submit }) => submit());

  assert.equal(sent[0]?.city, "یزد");
  await page.close();
});
