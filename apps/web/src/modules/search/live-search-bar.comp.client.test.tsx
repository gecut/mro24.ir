import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";
import { act } from "react";

import { LiveSearchBar } from "./live-search-bar.comp.client";

const prices = { basePrice: null, discountPercent: null, maximumPrice: 42_000, minimumPrice: 42_000, quantityPrices: [] };
const product = (id: number, title: string, change = {}) => ({
  brand: { slug: "mihan", title: "میهن" }, id, image: null, inStock: true, priceChange: null, prices, slug: `p-${id}`, title, ...change,
});
const listing = (totalItems: number, ...items: unknown[]) => ({ "GET /catalog/products": { items, page: 1, pageSize: 6, totalItems, totalPages: 1 } });
type KeyProps = { onKeyDown: (event: { key: string; nativeEvent: { isComposing: boolean }; preventDefault: () => void }) => void };

const field = 'input[role="combobox"]';

/** Each test has a text of its own: the answers of the shop are kept for all fields. */
async function search(text: string, answers: Record<string, unknown>, onNavigate?: () => void) {
  const page = await runLook(<LiveSearchBar onNavigate={onNavigate} />, { answers });

  await page.type(field, text);
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 250)));
  // Called as `runLook` types: React sees no key events in the browser of the test.
  const key = (name: string) => page.act(() => {
    const input = document.querySelector(field);
    const props = Object.entries(input ?? {}).find(([prop]) => prop.startsWith("__reactProps$"))?.[1] as KeyProps | undefined;

    props?.onKeyDown({ key: name, nativeEvent: { isComposing: false }, preventDefault: () => {} });
  });

  return { ...page, key };
}

test("the found products stand under the field with their brand, price and stock", async () => {
  const page = await search("شیر", listing(8, product(1, "شیر کم‌چرب", { prices: { ...prices, basePrice: 50_000, discountPercent: 16 } }), product(2, "شیر کاکائو", { inStock: false })));
  const text = page.text();

  assert.match(text, /۸ نتیجه برای «شیر»/);
  assert.match(text, /مشاهده همه نتایج \(۸ کالا\)/);
  assert.match(text, /شیر کم‌چرب(?:مستر اُ)?میهن ?۴۲.۰۰۰(?:تومان)?۵۰.۰۰۰/);
  assert.match(text, /شیر کاکائو ?میهن ?ناموجود/);
  assert.equal(document.querySelectorAll('[role="option"]').length, 2);
  await page.close();
});

test("the arrows walk the list in a circle and Enter opens the product", async () => {
  let left = 0;
  const page = await search("شیرک", listing(2, product(1, "شیر"), product(2, "شیر کاکائو")), () => {
    left += 1;
  });
  const selected = () => [...document.querySelectorAll('[role="option"]')].findIndex((row) => row.getAttribute("aria-selected") === "true");

  assert.equal(selected(), -1);
  await page.key("ArrowUp");
  assert.equal(selected(), 1);
  await page.key("ArrowDown");
  assert.equal(selected(), 0);
  await page.key("Enter");

  assert.deepEqual(page.router, ["push /shop/p-1"]);
  assert.equal(left, 1);
  assert.equal(document.querySelector('[role="listbox"]'), null);
  await page.close();
});

test("Enter without a chosen row opens all results, and Escape closes the list", async () => {
  const page = await search("لواش", listing(1, product(1, "شیر")));

  await page.key("Escape");
  assert.equal(document.querySelector('[role="listbox"]'), null);
  await page.key("Enter");

  assert.deepEqual(page.router, ["push /shop/results?q=%D9%84%D9%88%D8%A7%D8%B4"]);
  await page.close();
});

test("a text that finds nothing says so and offers the whole shop; the cross empties the field", async () => {
  const page = await search("فیل", listing(0));

  assert.match(page.text(), /محصولی با عبارت «فیل» پیدا نشد/);
  assert.match(page.text(), /مشاهده همه محصولات/);
  await page.press("پاک کردن جستجو");
  assert.doesNotMatch(page.text(), /پیدا نشد/);
  assert.equal(document.querySelector<HTMLInputElement>(field)?.value, "");
  await page.close();
});
