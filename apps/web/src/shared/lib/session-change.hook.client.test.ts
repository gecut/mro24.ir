import assert from "node:assert/strict";
import test from "node:test";

import { useQuery } from "@tanstack/react-query";
import { openOtherTabs } from "@test/other-tabs";
import { runFeature } from "@test/run-feature";

import type { TabMessage } from "./tabs.service";

import { apiQueries } from "./api-queries.adapter.client";
import { rememberPerson } from "./query-client.service.client";
import { listenForSessionChanges, type SessionChange, useSessionChange } from "./session-change.hook.client";
import { announceSessionRenewed } from "./signed-in.util";

const told: TabMessage[] = [];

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

  const otherTabTells = openOtherTabs((message) => void told.push(message));

  listenForSessionChanges();

  return { calls: () => calls, heard, otherTabTells, page, send: (value: string) => send(value) };
}

for (const tab of ["this tab", "another tab"]) {
  test(`a session renewed in ${tab} keeps the answers, asks again once and is the same person`, async () => {
    const { calls, heard, otherTabTells, page, send } = await open();

    await page.act(() => undefined);
    const isSamePerson = rememberPerson();

    told.length = 0;
    await page.act(() => (tab === "this tab" ? announceSessionRenewed() : otherTabTells("session-renewed")));

    assert.deepEqual([page.now, calls(), isSamePerson(), heard], ["before", 2, true, ["signed-in"]]);
    // The tab that hears it does not answer back.
    assert.deepEqual(told, tab === "this tab" ? ["session-renewed"] : []);
    await page.act(() => send("after"));
    assert.equal(page.now, "after");
    await page.close();
  });
}
