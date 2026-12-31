import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { MenuDrawer } from "./_menu-drawer.comp.client";

function open(isMember: boolean) {
  const closed: (boolean | undefined)[] = [];
  const page = runLook(
    <MenuDrawer isMember={isMember} isOpen itemCount={3} onClose={(options) => void closed.push(options?.isNavigating)} pathname="/shop" />,
    { answers: { "POST /auth/sign-out": { success: true } }, cookie: isMember ? "nexload_sid_set=1" : undefined },
  );

  return page.then((run) => ({ ...run, closed }));
}

test("the drawer holds the four links of the shop, the cart with its count and nothing more", async () => {
  const page = await open(false);
  const links = [...document.querySelectorAll('nav[aria-label="منوی موبایل"] a')];

  assert.deepEqual(links.map((link) => link.getAttribute("href")), ["/", "/shop", "/blogs", "/contact"]);
  assert.deepEqual(links.map((link) => link.getAttribute("aria-current")), [null, "page", null, null]);
  assert.match(page.text(), /سبد خرید ?۳/);
  assert.match(page.text(), /ورود \/ ثبت‌نام/);
  assert.doesNotMatch(page.text(), /خروج از حساب/);
  await page.close();
});

test("a member leaves the account from the drawer", async () => {
  const page = await open(true);

  await page.press("خروج از حساب");

  assert.deepEqual(page.calls.map(({ method, path }) => `${method} ${path}`), ["POST /auth/sign-out"]);
  assert.deepEqual(page.closed, [undefined]);
  await page.close();
});
