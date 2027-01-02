import assert from "node:assert/strict";
import test from "node:test";

import { useQuery } from "@tanstack/react-query";
import { runFeature } from "@test/run-feature";

import type { TabMessage } from "./tabs.service";

import { apiQueries } from "./api-queries.adapter.client";
import { rememberPerson } from "./query-client.service.client";
import { listenForSessionChanges, type SessionChange, useSessionChange } from "./session-change.hook.client";
import { announceSessionRenewed } from "./signed-in.util";

// The channel between tabs does not exist in a test, so this file stands in for it. "bun:test" is loaded through a
// variable so the tsconfig needs no Bun types.
const bunTest = "bun:test";
const { afterAll, mock } = await import(bunTest) as { afterAll: (run: () => void) => void; mock: { module: (path: string, factory: () => object) => void } };
const realTabs = { ...await import("./tabs.service") };
const otherTabs = new Map<TabMessage, () => void>();
const told: TabMessage[] = [];

mock.module("./tabs.service", () => ({
  ...realTabs,
  onOtherTab: (message: TabMessage, listener: () => void) => {
    otherTabs.set(message, listener);

    return () => void otherTabs.delete(message);
  },
  tellOtherTabs: (message: TabMessage) => void told.push(message),
}));
afterAll(() => mock.module("./tabs.service", () => realTabs));

/** A page with one answer about the member; the second reading of it waits until the test answers. */
async function open() {
  const heard: SessionChange[] = [];
  let calls = 0;
  let send: (value: string) => void = () => {};
  const page = await runFeature(() => {
    useSessionChange((change) => void heard.push(change));

    return useQuery({
      queryFn: () => (++calls === 1 ? Promise.resolve("before") : new Promise<string>((resolve) => (send = resolve))),
      queryKey: apiQueries.orders.list.queryKey({ input: {} }),
    }).data as unknown;
  });

  listenForSessionChanges();

  return { calls: () => calls, heard, page, send: (value: string) => send(value) };
}

for (const tab of ["this tab", "another tab"]) {
  test(`a session renewed in ${tab} keeps the answers, asks again once and is the same person`, async () => {
    const { calls, heard, page, send } = await open();

    await page.act(() => undefined);
    const isSamePerson = rememberPerson();

    told.length = 0;
    await page.act(() => (tab === "this tab" ? announceSessionRenewed() : otherTabs.get("session-renewed")?.()));

    assert.deepEqual([page.now, calls(), isSamePerson(), heard], ["before", 2, true, ["signed-in"]]);
    // The tab that hears it does not answer back.
    assert.deepEqual(told, tab === "this tab" ? ["session-renewed"] : []);
    await page.act(() => send("after"));
    assert.equal(page.now, "after");
    await page.close();
  });
}
