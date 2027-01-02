import assert from "node:assert/strict";
import test from "node:test";

import { keptPage, refusal, runFeature } from "@test/run-feature";
import { createElement, useState } from "react";

import { signedInEvent, signedOutEvent, type ToastMessage } from "@/shared/lib";
import { apiQueries, shopQueryClient } from "@/shared/lib/client";

import type { OrderDetail, OrderSummary } from "./_api.types";

import { useOrderCard } from "./card.feature.client";

const summary: OrderSummary = { availableActions: ["pay", "cancel"], createdAt: "2026-12-01T08:00:00.000Z", finalAmount: 125000, id: 7, isPickup: false, number: "MRO-7", status: "pending-payment" };
const detail = { ...summary, items: [], refunds: [], returns: [], reviews: [] } as unknown as OrderDetail;
const cancelled = { ...detail, availableActions: [], status: "cancelled" };
const conflict = refusal(409, "CONFLICT", "درخواست با وضعیت فعلی سازگار نیست.");

async function run(answers: Record<string, unknown> = {}, { isOpen = false, within }: { isOpen?: boolean; within?: ReturnType<typeof keptPage>["Kept"] } = {}) {
  const told: ToastMessage[] = [];
  const page = await runFeature(() => {
    // The list keeps the order, as on the page.
    const [order, setOrder] = useState(summary);

    return { order, ...useOrderCard({ isOpen, onChanged: setOrder, order, tell: (message) => void told.push(message) }) };
  }, { answers, within });

  return Object.assign(page, { told });
}

/** A card whose opening and closing the test decides, and everything the list hears from it. `cached` is what the cache holds before the card comes. */
async function runOpening(answers: Record<string, unknown>, { cached, isOpen = true, within }: { cached?: OrderDetail; isOpen?: boolean; within?: ReturnType<typeof keptPage>["Kept"] } = {}) {
  const heard: string[] = [];
  let setOpen: (next: boolean) => void = () => {};
  const page = await runFeature(() => {
    const [open, change] = useState(isOpen);

    useState(() => (cached ? shopQueryClient().setQueryData(apiQueries.orders.detail.queryKey({ input: { orderId: 7 } }), cached as never) : null));
    setOpen = change;

    return useOrderCard({ isOpen: open, onChanged: ({ status }) => void heard.push(status), order: summary, tell: () => {} });
  }, { answers, within });
  const toggle = (next: boolean) => page.act(() => setOpen(next));

  return { heard, page, toggle };
}

/** An answer that the test sends when it wants to. */
function held() {
  let send: (value: unknown) => void = () => {};
  const answer = new Promise((resolve) => {
    send = resolve;
  });

  return { answer, send: (value: unknown) => send(value) };
}

const paid = { ...detail, availableActions: [], status: "paid" };

test("an order that is opened again is read again", async () => {
  const second = held();
  let readings = 0;
  const { heard, page, toggle } = await runOpening({ "GET /orders/7": () => (++readings === 1 ? detail : second.answer) });

  await toggle(false);
  await toggle(true);

  assert.deepEqual([page.calls.length, page.now.detail?.status], [2, "pending-payment"]);
  await page.act(() => second.send(paid));

  assert.deepEqual([page.now.detail?.status, heard], ["paid", ["pending-payment", "paid"]]);
  await page.close();
});

test("each answer of the shop is told to the list once, also one that equals the one before", async () => {
  const { heard, page, toggle } = await runOpening({ "GET /orders/7": detail });

  await page.act(({ refresh }) => refresh());
  await toggle(false);
  await toggle(true);

  assert.deepEqual([page.calls.length, heard.length], [3, 3]);
  await page.close();
});

test("an invoice from the cache is shown, but not told to the list", async () => {
  const closed = await runOpening({}, { cached: detail, isOpen: false });

  assert.deepEqual([closed.page.now.detail?.status, closed.heard, closed.page.calls], ["pending-payment", [], []]);
  await closed.page.close();
  const answer = held();
  const { heard, page } = await runOpening({ "GET /orders/7": () => answer.answer }, { cached: detail });

  assert.deepEqual([page.now.detail?.status, heard], ["pending-payment", []]);
  await page.act(() => answer.send(paid));

  assert.deepEqual(heard, ["paid"]);
  await page.close();
});

test("a press waits for the shop when the invoice is only known from the cache", async () => {
  const { page } = await runOpening({ "GET /orders/7": paid }, { cached: detail, isOpen: false });
  let ensured: null | OrderDetail | undefined;

  await page.act(async ({ ensureDetail }) => {
    ensured = await ensureDetail();
  });

  assert.deepEqual([ensured?.status, page.calls.length], ["paid", 1]);
  await page.act(async ({ ensureDetail }) => {
    ensured = await ensureDetail();
  });
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a reading that started before a change is not told after it", async () => {
  const first = held();
  let readings = 0;
  const { heard, page } = await runOpening({ "GET /orders/7": () => (++readings === 1 ? first.answer : paid) });

  await page.act(({ refresh }) => refresh());
  await page.act(() => first.send(detail));

  assert.deepEqual([page.now.detail?.status, heard], ["paid", ["paid"]]);
  await page.close();
});

for (const kept of [false, true]) {
  test(`an order of the person before does not stay in ${kept ? "a card on a page that was left" : "an open card"}`, async () => {
    const { hide, Kept, show } = keptPage();
    const late = held();
    let readings = 0;
    const { heard, page } = await runOpening({ "GET /orders/7": () => (++readings === 1 ? detail : readings === 2 ? late.answer : refusal(404, "NOT_FOUND", "پیدا نشد.")) }, { within: Kept });

    await page.act(({ refresh }) => {
      void refresh();
    });
    if (kept) await page.act(() => hide());
    await page.act(() => void window.dispatchEvent(new Event(signedOutEvent)));
    await page.act(() => void window.dispatchEvent(new Event(signedInEvent)));
    await page.act(() => late.send(paid));
    if (kept) await page.act(() => show());

    assert.deepEqual([page.now.detail, heard], [null, ["pending-payment"]]);
    await page.close();
  });
}

test("a card that comes back while an old reading is on its way does not tell it after a cancellation", async () => {
  const old = held();
  const heard: string[] = [];
  let readings = 0;
  let setShown: (shown: boolean) => void = () => {};
  let card: ReturnType<typeof useOrderCard> | undefined;

  function Card() {
    card = useOrderCard({ isOpen: true, onChanged: ({ status }) => void heard.push(status), order: summary, tell: () => {} });

    return null;
  }
  function List() {
    const [isShown, change] = useState(true);

    setShown = change;

    return isShown ? createElement(Card) : null;
  }
  const page = await runFeature(() => null, { answers: { "GET /orders/7": () => (++readings === 1 ? old.answer : cancelled), "POST /orders/7/cancel": {} }, within: List });

  await page.act(() => setShown(false));
  await page.act(() => setShown(true));
  await page.act(() => card?.cancel.setReason("پشیمان شدم"));
  await page.act(() => card?.cancel.run());
  await page.act(() => old.send(detail));

  assert.deepEqual([card?.detail?.status, heard], ["cancelled", ["cancelled"]]);
  await page.close();
});

test("a press whose reading was overtaken gets the answer of the newer one, never the invoice of the cache", async () => {
  const newer = held();
  let readings = 0;
  const { page } = await runOpening({ "GET /orders/7": () => (++readings === 1 ? held().answer : newer.answer) }, { cached: detail, isOpen: false });
  let ensured: null | OrderDetail | undefined;

  await page.act(({ ensureDetail }) => void ensureDetail().then((next) => {
    ensured = next;
  }));
  await page.act(({ refresh }) => void refresh());
  assert.equal(ensured, undefined);
  await page.act(() => newer.send(paid));

  assert.deepEqual([(ensured as null | OrderDetail | undefined)?.status, page.calls.length], ["paid", 2]);
  await page.close();
});

test("a press that cannot read the order says so, and the next press tries again", async () => {
  let isDown = true;
  const page = await run({ "GET /orders/7": () => (isDown ? refusal(404, "NOT_FOUND", "پیدا نشد.") : detail) });
  let ensured: null | OrderDetail | undefined;
  const press = () => page.act(async ({ ensureDetail }) => {
    ensured = await ensureDetail();
  });

  await press();
  assert.deepEqual([ensured, page.told], [null, [{ description: "پیدا نشد.", title: "سفارش خوانده نشد", tone: "danger" }]]);
  isDown = false;
  await press();

  assert.deepEqual([ensured?.id, page.told.length, page.calls.length], [7, 1, 2]);
  await page.close();
});

test("only a payment on its way counts as paying", async () => {
  const cancelling = await run({ "POST /orders/7/cancel": () => new Promise(() => {}) });

  await cancelling.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await cancelling.act(({ cancel }) => void cancel.run());
  assert.deepEqual([cancelling.now.isPending, cancelling.now.isPaying], [true, false]);
  await cancelling.close();
  const paying = await run({ "POST /payments/attempts": () => new Promise(() => {}) });

  await paying.act(({ pay }) => void pay());

  assert.deepEqual([paying.now.isPending, paying.now.isPaying], [true, true]);
  await paying.close();
});

for (const [clock, later] of [["goes back", -60_000], ["stands", 0]] as const) {
  test(`a press gets the invoice also on a device whose clock ${clock}`, async () => {
    const now = Date.now;
    const start = now();

    try {
      Date.now = () => start;
      let readings = 0;
      // Without an end of its own a press that never takes an answer would ask for ever, and the test would hang.
      const { page } = await runOpening({ "GET /orders/7": () => (++readings > 5 ? refusal(404, "NOT_FOUND", "پیدا نشد.") : paid) }, { cached: detail, isOpen: false });
      let ensured: null | OrderDetail | undefined;

      Date.now = () => start + later;
      await page.act(async ({ ensureDetail }) => {
        ensured = await ensureDetail();
      });

      assert.deepEqual([ensured?.status, page.calls.length], ["paid", 1]);
      await page.close();
    } finally {
      Date.now = now;
    }
  });
}

test("a press gets the answer of a query that was removed and made anew", async () => {
  const { page } = await runOpening({ "GET /orders/7": paid }, { cached: detail, isOpen: false });
  let ensured: null | OrderDetail | undefined;

  await page.act(() => shopQueryClient().removeQueries({ queryKey: apiQueries.orders.detail.queryKey({ input: { orderId: 7 } }) }));
  await page.act(async ({ ensureDetail }) => {
    ensured = await ensureDetail();
  });

  assert.deepEqual([ensured?.status, page.calls.length], ["paid", 1]);
  await page.close();
});

test("a press gives up after its reading was cancelled three times, and says so", async () => {
  const page = await run({ "GET /orders/7": () => held().answer });
  let ensured: null | OrderDetail | undefined;

  await page.act(({ ensureDetail }) => void ensureDetail().then((next) => {
    ensured = next;
  }));
  for (let time = 0; time < 3; time += 1) await page.act(() => shopQueryClient().cancelQueries({ queryKey: apiQueries.orders.detail.queryKey({ input: { orderId: 7 } }) }));

  assert.deepEqual([ensured, page.told.map(({ title }) => title), page.calls.length], [null, ["سفارش خوانده نشد"], 3]);
  await page.close();
});

test("a press does not get the failure of before when a newer reading cancels its own", async () => {
  const [mine, newer] = [held(), held()];
  const answers = [refusal(404, "NOT_FOUND", "پیدا نشد."), mine.answer, newer.answer];
  const page = await run({ "GET /orders/7": () => answers.shift() }, { isOpen: true });
  let ensured: null | OrderDetail | undefined;

  assert.equal(page.now.error, "پیدا نشد.");
  await page.act(({ ensureDetail }) => void ensureDetail().then((next) => {
    ensured = next;
  }));
  await page.act(({ refresh }) => void refresh());
  assert.deepEqual([ensured, page.told], [undefined, []]);
  await page.act(() => newer.send(detail));

  assert.deepEqual([(ensured as null | OrderDetail | undefined)?.id, page.told], [7, []]);
  await page.close();
});

test("a reading that failed beside an invoice from the cache shows why, with no invoice", async () => {
  let isDown = true;
  const { page } = await runOpening({ "GET /orders/7": () => (isDown ? refusal(404, "NOT_FOUND", "پیدا نشد.") : paid) }, { cached: detail });

  assert.deepEqual([page.now.detail, page.now.error], [null, "پیدا نشد."]);
  isDown = false;
  await page.act(({ refresh }) => refresh());

  assert.deepEqual([page.now.detail?.status, page.now.error], ["paid", null]);
  await page.close();
});

test("a card on a page that was left longer than the cache keeps answers still has its invoice", async () => {
  const { hide, Kept, show } = keptPage();
  const drawn: boolean[] = [];
  const page = await runFeature(() => {
    // A short `gcTime` in place of the five minutes of the shop, set before the card reads.
    useState(() => {
      const client = shopQueryClient();

      client.setDefaultOptions({ ...client.getDefaultOptions(), queries: { ...client.getDefaultOptions().queries, gcTime: 5 } });
    });
    const card = useOrderCard({ isOpen: true, onChanged: () => {}, order: summary, tell: () => {} });

    drawn.push(card.detail !== null);

    return card;
  }, { answers: { "GET /orders/7": detail }, within: Kept });

  await page.act(() => hide());
  await new Promise((resolve) => setTimeout(resolve, 30));
  drawn.length = 0;
  await page.act(() => show());

  assert.deepEqual([drawn[0], drawn.includes(false), page.calls.length], [true, false, 2]);
  await page.close();
});

const paths = (page: { calls: Array<{ method: string; path: string }> }) => page.calls.map(({ method, path }) => `${method} ${path}`);

test("a closed card asks for nothing, and an open one reads its invoice once", async () => {
  const closed = await run();

  assert.deepEqual(closed.calls, []);
  await closed.close();
  const page = await run({ "GET /orders/7": detail }, { isOpen: true });

  assert.deepEqual(paths(page), ["GET /orders/7"]);
  assert.equal(page.now.detail?.id, 7);
  await page.close();
});

test("an invoice that could not be read says why, and is read again on request", async () => {
  let isDown = true;
  const page = await run({ "GET /orders/7": () => (isDown ? refusal(404, "NOT_FOUND", "پیدا نشد.") : detail) }, { isOpen: true });

  assert.deepEqual([page.now.error, page.calls.length], ["پیدا نشد.", 1]);
  isDown = false;
  await page.act(({ refresh }) => refresh());

  assert.deepEqual([page.now.error, page.now.detail?.id], [null, 7]);
  await page.close();
});

test("a payment leads to the gateway and stays pending on the way", async () => {
  const page = await run({ "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } });

  await page.act(({ pay }) => {
    void pay();

    return pay();
  });

  assert.deepEqual([page.left, page.calls.length, page.now.isPending], [["https://gateway.test/1"], 1, true]);
  await page.close();
});

test("an order that cannot be paid any more is read again and says so", async () => {
  const page = await run({ "GET /orders/7": { ...detail, availableActions: [], status: "paid" }, "POST /payments/attempts": conflict });

  await page.act(({ pay }) => pay());

  assert.deepEqual([page.now.can.pay, page.now.order.status, page.now.isPending], [false, "paid", false]);
  assert.equal(page.told[0]?.title, "اکنون نمی‌توان این سفارش را پرداخت کرد");
  await page.close();
});

test("a payment that ended at the gateway is started anew for the same order", async () => {
  const ended = new Set<string>();
  const page = await run({
    "POST /payments/attempts": ({ body }: { body: unknown }) => {
      const { idempotencyKey } = body as { idempotencyKey: string };

      if (ended.has(idempotencyKey)) return conflict;
      ended.add(idempotencyKey);

      return ended.size === 1 ? refusal(503, "SERVICE_UNAVAILABLE", "درگاه پاسخ نمی‌دهد.") : { redirectUrl: "https://gateway.test/2" };
    },
  });

  await page.act(({ pay }) => pay());
  assert.equal(page.told[0]?.description, "درگاه پاسخ نمی‌دهد.");
  await page.act(({ pay }) => pay());

  assert.deepEqual(page.left, ["https://gateway.test/2"]);
  await page.close();
});

test("a cancelled order changes in the list, too", async () => {
  const page = await run({ "GET /orders/7": cancelled, "POST /orders/7/cancel": { ...summary, status: "cancelled" } });
  let isDone: boolean | undefined;

  await page.act(({ cancel }) => cancel.setReason("  پشیمان شدم "));
  await page.act(async ({ cancel }) => {
    isDone = await cancel.run();
  });

  assert.equal(isDone, true);
  assert.deepEqual(page.calls[0]?.body, { reason: "پشیمان شدم" });
  assert.deepEqual([page.now.order.status, page.now.can.cancel, page.now.cancel.reason, page.now.isPending], ["cancelled", false, "", false]);
  assert.equal(page.told[0]?.title, "سفارش لغو شد");
  await page.close();
});

test("a refused cancellation keeps the reason and tells why", async () => {
  const page = await run({ "POST /orders/7/cancel": refusal(409, "CONFLICT", "سفارش ارسال شده است.") });

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(({ cancel }) => cancel.run());

  assert.deepEqual(page.told, [{ description: "سفارش ارسال شده است.", title: "لغو سفارش ناموفق بود", tone: "danger" }]);
  assert.deepEqual([page.now.cancel.reason, page.now.isPending], ["پشیمان شدم", false]);
  await page.close();
});

test("a reason that is too short or too long is named and nothing is sent", async () => {
  const page = await run();

  await page.act(({ cancel }) => cancel.run());
  await page.act(({ cancel }) => cancel.setReason("a".repeat(501)));
  await page.act(({ cancel }) => cancel.run());

  assert.deepEqual(page.told.map(({ title }) => title), ["دلیل لغو را بنویسید (حداقل ۳ نویسه).", "دلیل لغو حداکثر ۵۰۰ نویسه است."]);
  assert.deepEqual(page.calls, []);
  await page.close();
});

test("a second press while a cancellation is on its way sends nothing", async () => {
  const page = await run({ "POST /orders/7/cancel": () => new Promise(() => {}) });

  await page.act(({ cancel }) => cancel.setReason("پشیمان شدم"));
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ cancel }) => cancel.run());
  await page.act(({ pay }) => pay());

  assert.deepEqual(paths(page), ["POST /orders/7/cancel"]);
  await page.close();
});

for (const way of ["the same page", "another page of the shop"]) {
  test(`a customer who comes back from the gateway to ${way} can pay again and sees what became of the order`, async () => {
    const { hide, Kept, show } = keptPage();
    const page = await run({ "GET /orders/7": detail, "POST /payments/attempts": { redirectUrl: "https://gateway.test/1" } }, { within: Kept });

    await page.act(({ pay }) => pay());
    assert.equal(page.now.isPending, true);
    await page.act(() => {
      if (way === "the same page") window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
      else hide();
    });
    await page.act(() => show());

    assert.equal(page.now.isPending, false);
    assert.deepEqual(paths(page), ["POST /payments/attempts", "GET /orders/7"]);
    await page.close();
  });
}
