import type { ReactNode } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";

import type { AccountUser } from "./profile.types";

import { Dashboard, type DashboardProps } from "./dashboard.comp.client";

const user: AccountUser = { displayName: "مریم رضایی", email: null, firstName: "مریم", hasPassword: false, id: 1, lastName: "رضایی", phone: "+989120000000", requiresProfileCompletion: false };
const order = (id: number, status: "paid" | "pending-payment"): DashboardProps["orders"][number] => ({ availableActions: [], createdAt: "2026-12-02T08:00:00.000Z", finalAmount: 125000, id, isPickup: false, number: `MRO-${id}`, status });
const props: DashboardProps = {
  addresses: [{ addressLine: "خیابان آزادی", city: "تهران", id: 1, isDefault: true, label: "خانه", position: null }],
  mapKey: null,
  orders: [order(8, "pending-payment"), order(7, "paid")],
  user,
  wishlist: [],
};
const at = (query: string, look: ReactNode) => <SearchParamsContext.Provider value={new URLSearchParams(query)}>{look}</SearchParamsContext.Provider>;
const selectedTab = () => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.trim();

test("the overview counts every order and shows the confirmed ones and the addresses", async () => {
  const page = await runLook(at("", <Dashboard {...props} />));

  assert.equal(selectedTab(), "شماتیک کلی");
  for (const text of ["۲ سفارش", "۱ آدرس", "MRO-7", "خانه — تهران"]) assert.ok(page.text().includes(text), text);
  assert.ok(!page.text().includes("MRO-8"));
  assert.equal(page.calls.length, 0);
  await page.close();
});

test("a link to an order opens its tab and its card, and reads only that invoice", async () => {
  const page = await runLook(at("tab=orders&order=7", <Dashboard {...props} />), {
    answers: {
      "GET /orders/7": { ...order(7, "paid"), address: null, discountAmount: 0, items: [], refunds: [], returns: [], reviews: [], shippingAmount: 0, shippingMethod: { title: "پیک" } },
    },
  });

  assert.equal(selectedTab(), "سفارشات انجام شده");
  assert.deepEqual(page.calls.map(({ path }) => path), ["/orders/7"]);
  assert.match(page.text(), /هنوز نظری برای این سفارش ثبت نشده است/);
  await page.close();
});

test("the other tabs open from the address, too", async () => {
  for (const [tab, text] of [["wishlist", "فهرست علاقه‌مندی‌های شما خالی است."], ["addresses", "افزودن آدرس جدید"], ["profile", "تعیین رمز عبور (اختیاری)"]] as const) {
    const page = await runLook(at(`tab=${tab}`, <Dashboard {...props} />));

    assert.ok(page.text().includes(text), tab);
    await page.close();
  }
});

test("a new number asks for its code in a sheet", async () => {
  const page = await runLook(at("tab=profile", <Dashboard {...props} />), { answers: { "POST /auth/identity/code": { expiresAt: "2026-12-30T08:02:00.000Z" } } });

  await page.type("input[name=profile-phone]", "۰۹۱۲۱۱۱۱۱۱۱");
  await page.press("ذخیره تغییرات پروفایل");
  assert.match(page.text(), /ابتدا یک کد به شماره فعلی شما می‌فرستیم/);
  await page.press("ارسال کد تایید");

  assert.match(page.text(), /به شماره فعلی ۰۹۱۲۰۰۰۰۰۰۰ فرستادیم/);
  await page.close();
});
