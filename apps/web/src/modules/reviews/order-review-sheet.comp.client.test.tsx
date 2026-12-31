import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { useState } from "react";

import { OrderReviewSheet } from "./order-review-sheet.comp.client";

test("the sheet names its order, takes stars and words, sends them and closes", async () => {
  const saved: string[] = [];

  function Orders() {
    const [isOpen, setOpen] = useState(true);

    return <OrderReviewSheet isOpen={isOpen} onOpenChange={setOpen} onSaved={() => void saved.push("41")} order={{ id: 41, number: "MR-41" }} />;
  }

  const look = await runLook(<Orders />, {
    answers: { "POST /orders/41/reviews": { body: "تازه بود", createdAt: "2026-12-31T08:00:00.000Z", id: 9, rating: 3, status: "pending" } },
  });

  assert.match(look.text(), /ثبت نظر برای سفارش MR-41/);
  await look.press("۳ ستاره");
  await look.type("textarea", "تازه بود");
  await look.press("ثبت نظر");

  assert.deepEqual(look.calls, [{ body: { body: "تازه بود", rating: 3 }, method: "POST", path: "/orders/41/reviews" }]);
  assert.deepEqual(saved, ["41"]);
  await look.close();
});
