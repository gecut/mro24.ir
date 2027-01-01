import type { ReactNode } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { SiteChrome } from "@/modules/content/server";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// `server-only` throws outside a Server Component; the footer reads server modules.
mock.module("server-only", () => ({}));

const { fallbackSiteChrome } = await import("@/modules/content/server");
const { FooterView } = await import("./footer.comp.server");

const chrome: SiteChrome = {
  ...fallbackSiteChrome,
  contactInfo: { address: null, email: "help@example.com", hours: null, mobile: "09120000000", phone: "021-00000000", promo: null },
  legalLinks: [{ key: "terms", title: "شرایط استفاده" }],
};
const draw = (view: SiteChrome, pathname = "/") => {
  const page: ReactNode = <FooterView chrome={view} />;

  return renderToStaticMarkup(<PathnameContext.Provider value={pathname}>{page}</PathnameContext.Provider>);
};

test("the footer shows the contact details that staff filled in and leaves the empty ones out", () => {
  const html = draw(chrome);

  assert.match(html, /href="tel:02100000000"[^>]*>۰۲۱-۰۰۰۰۰۰۰۰/);
  assert.match(html, /تلفن همراه/);
  assert.match(html, /ایمیل: (?:<!-- -->)?help@example\.com/);
  assert.doesNotMatch(html, /نشانی:|ساعات پاسخگویی/);
});

test("without contact details, legal pages and badges their parts are gone", () => {
  const html = draw(fallbackSiteChrome);

  assert.doesNotMatch(html, /اطلاعات تماس|href="\/terms"|نشان‌های اعتماد/);
  assert.match(html, /دسترسی سریع/);
  assert.match(html, /خدمات مشتریان/);
});

test("the legal pages stand in the last line only", () => {
  const html = draw(chrome);

  assert.equal(html.split('href="/terms"').length, 2);
  assert.ok(html.indexOf('href="/terms"') > html.indexOf("تمامی حقوق"));
});

test("the cart and the checkout have no footer", () => {
  assert.equal(draw(chrome, "/cart"), "");
  assert.equal(draw(chrome, "/checkout"), "");
});
