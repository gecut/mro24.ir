import type { ReactNode } from "react";

import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { createElement } from "react";

import { useDashboardTabs } from "./dashboard-tabs.feature.client";

const at = (query: string) => ({
  url: `http://localhost:3000/profile?${query}`,
  within: ({ children }: { children: ReactNode }) => createElement(SearchParamsContext.Provider, { value: new URLSearchParams(query) }, children),
});

test("the address says which tab is open and which order", async () => {
  const page = await runFeature(useDashboardTabs, at("tab=orders&order=12"));

  assert.deepEqual([page.now.current, page.now.openOrderId], ["orders", "12"]);
  await page.close();
});

test("another tab stands in the address, without a navigation", async () => {
  const page = await runFeature(useDashboardTabs, at("tab=orders&order=12"));

  await page.act(({ choose }) => choose("addresses"));
  assert.equal(window.location.search, "?tab=addresses");
  await page.act(({ choose }) => choose("overview"));

  assert.deepEqual([window.location.pathname, window.location.search, page.router], ["/profile", "", []]);
  await page.close();
});
