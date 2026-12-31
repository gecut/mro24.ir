import assert from "node:assert/strict";
import test from "node:test";

import { runFeature } from "@test/run-feature";
import { createElement } from "react";

import { AccountGateContext, useAccountGate } from "./account-gate.hook.client";

test("a press of a guest reaches the gate with its reason", async () => {
  const page = await runFeature(() => useAccountGate());

  await page.act((open) => open({ goTo: "/profile", reason: "چرا" }));

  assert.deepEqual(page.gates, [{ goTo: "/profile", reason: "چرا" }]);
  await page.close();
});

test("without a gate the sign-in page opens and returns to this page, or to the wanted one", async () => {
  const page = await runFeature(() => useAccountGate(), {
    url: "http://localhost:3000/shop?tag=a",
    within: ({ children }) => createElement(AccountGateContext.Provider, { value: null }, children),
  });

  await page.act((open) => open());
  await page.act((open) => open({ goTo: "/profile" }));

  assert.deepEqual(page.left, ["/auth?return=%2Fshop%3Ftag%3Da", "/auth?return=%2Fprofile"]);
  await page.close();
});
