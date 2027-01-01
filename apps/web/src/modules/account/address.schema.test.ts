import assert from "node:assert/strict";
import test from "node:test";

import { addressFormSchema } from "./address.schema";

const home = { addressLine: "بلوار دریا، پلاک ۱۴", city: "تهران، سعادت‌آباد", label: "منزل" };

test("an address keeps its three fields without the spaces around them", () => {
  assert.deepEqual(addressFormSchema.parse({ ...home, city: " تهران، سعادت‌آباد " }), home);
});

test("an address that the shop would refuse is refused with its reason", () => {
  const reason = (change: Partial<typeof home>) => addressFormSchema.safeParse({ ...home, ...change }).error?.issues[0]?.message;

  assert.equal(reason({ addressLine: "دور" }), "نشانی باید دست‌کم ۵ نویسه باشد.");
  assert.equal(reason({ addressLine: "ا".repeat(501) }), "نشانی حداکثر ۵۰۰ نویسه است.");
  assert.equal(reason({ city: "ا".repeat(101) }), "نام شهر و محله حداکثر ۱۰۰ نویسه است.");
  assert.equal(reason({ label: "ا".repeat(101) }), "عنوان آدرس حداکثر ۱۰۰ نویسه است.");
});
