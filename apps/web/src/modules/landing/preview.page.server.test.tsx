import assert from "node:assert/strict";
import test from "node:test";

import { QueryClientProvider } from "@tanstack/react-query";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToReadableStream } from "react-dom/server";

import type { LandingPreview } from "@/modules/content/server";

import { shopQueryClient } from "@/shared/lib/client";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

let answer: LandingPreview = { state: "unavailable" };
const tokens: string[] = [];

mock.module("server-only", () => ({}));
// Every real export stays: Bun module mocks are process-wide, so a partial mock would break other test files.
const realContent = await import("@/modules/content/server");

mock.module("@/modules/content/server", () => ({
  ...realContent,
  getLandingPreview: async (token: string) => {
    tokens.push(token);

    return answer;
  },
}));

const { homePreviewMetadata, HomePreviewPage } = await import("./preview.page.server");

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

async function render(searchParams: Record<string, string | string[]>): Promise<string> {
  const stream = await renderToReadableStream(
    <QueryClientProvider client={shopQueryClient()}>
      <AppRouterContext.Provider value={router}>
        <HomePreviewPage searchParams={Promise.resolve(searchParams)} />
      </AppRouterContext.Provider>
    </QueryClientProvider>,
  );
  await stream.allReady;

  return new Response(stream).text();
}

test("a good token shows the draft", async () => {
  tokens.length = 0;
  answer = {
    landing: {
      bestSellers: [],
      categories: [],
      faqs: [],
      firstShelf: null,
      home: { bandText: "ارسال رایگان", slides: [] },
      latestArticles: [],
      offers: [],
      testimonials: [],
    },
    state: "ready",
  };
  const html = await render({ token: "signed" });

  assert.deepEqual(tokens, ["signed"]);
  assert.match(html, /ارسال رایگان/);
});

test("a page without a token never asks the CMS and says what to do", async () => {
  tokens.length = 0;
  const html = await render({});

  assert.deepEqual(tokens, []);
  assert.match(html, /صفحه اصلی را دوباره باز کنید/);
});

for (const state of ["denied", "unavailable"] as const) {
  test(`${state}: a message instead of the home page of the site`, async () => {
    answer = { state };
    const html = await render({ token: "signed" });

    assert.match(html, state === "denied" ? /زمان این پیش‌نمایش تمام شده است/ : /پیش‌نمایش الان آماده نیست/);
    assert.doesNotMatch(html, /ارسال و ثبت نظر/);
  });
}

test("the preview stays out of search engines and tells no other site its address", () => {
  assert.deepEqual(homePreviewMetadata.robots, { follow: false, index: false });
  assert.equal(homePreviewMetadata.referrer, "no-referrer");
});
