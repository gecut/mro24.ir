import assert from "node:assert/strict";
import test from "node:test";

import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { refusal, runFeature } from "@test/run-feature";
import { act, createElement, Fragment, type ReactNode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import type { TabMessage } from "./tabs.service";

import { shopQueryClient } from "./query-client.service.client";
import { announceSignedIn, signedInEvent } from "./signed-in.util";
import { announceSignedOut } from "./signed-out.util";

type Hooks = typeof import("./wishlist.hook.client");

// The channel between tabs does not exist in a test, so this file stands in for it. "bun:test" is loaded through a
// variable so the tsconfig needs no Bun types.
const bunTest = "bun:test";
const { afterAll, mock } = await import(bunTest) as { afterAll: (run: () => void) => void; mock: { module: (path: string, factory: () => object) => void } };
const realTabs = { ...await import("./tabs.service") };
const otherTabs = new Map<TabMessage, Set<() => void>>();
let tell: () => void = () => {};

mock.module("./tabs.service", () => ({
  ...realTabs,
  onOtherTab: (message: TabMessage, listener: () => void) => {
    otherTabs.set(message, (otherTabs.get(message) ?? new Set()).add(listener));

    return () => void otherTabs.get(message)?.delete(listener);
  },
  tellOtherTabs: (message: TabMessage) => {
    if (message === "wishlist") tell();
  },
}));
afterAll(() => mock.module("./tabs.service", () => realTabs));

const member = "nexload_sid_set=1";
const signedIn = { displayName: null, id: 1, phone: "+989120000000", requiresProfileCompletion: false };
const unauthorized = () => refusal(401, "UNAUTHORIZED", "وارد شوید.");
const products = (ids: Iterable<number>) => [...ids].map((id) => ({ id }));
const held = () => {
  const answers: Array<(value: unknown) => void> = [];

  return { answers, wait: () => new Promise((resolve) => void answers.push(resolve)) };
};
let loads = 0;

type Shop = {
  add?: (id: number) => unknown;
  answers?: Record<string, unknown>;
  cookie?: string;
  list?: () => unknown;
};

/** A tab on a fake shop that keeps the list of a member with product 7 on it, unless a test says otherwise. */
async function open({ add, answers: own, cookie = member, list }: Shop = {}) {
  const log: string[] = [];
  const shop = new Set([7]);
  const wished = new Map<number, boolean>();
  const drawn: number[] = [];
  const listed: { products?: ReadonlySet<number | string> | null } = {};
  let draw: (parts: { hearts: number[]; isListPage: boolean }) => void = () => {};
  // Filled after the browser opens, so the module loads inside it.
  const loaded = {} as { hooks: Hooks };

  function Heart({ id }: { id: number }) {
    wished.set(id, loaded.hooks.useWishlist(id));
    drawn.push(id);

    return null;
  }
  function ListPage() {
    listed.products = loaded.hooks.useWishedProducts();

    return null;
  }
  function Parts({ children }: { children: ReactNode }) {
    const [{ hearts, isListPage }, change] = useState({ hearts: [] as number[], isListPage: false });

    draw = change;

    return createElement(Fragment, null, children, hearts.map((id) => createElement(Heart, { id, key: id })), isListPage ? createElement(ListPage) : null);
  }

  const answers: Record<string, unknown> = {
    "GET /auth/me": () => (document.cookie.includes(member) ? signedIn : unauthorized()),
    "GET /wishlist": () => (log.push("list"), list ? list() : products(shop)),
  };

  for (const id of [1, 2, 7, 8, 9]) {
    answers[`PUT /wishlist/${id}`] = () => (log.push(`add ${id}`), add ? add(id) : { productIds: [...shop.add(id)] });
    answers[`DELETE /wishlist/${id}`] = () => (log.push(`remove ${id}`), shop.delete(id), { productIds: [...shop] });
  }
  Object.assign(answers, own);
  const page = await runFeature(() => null, { answers, cookie, isWhole: true, within: Parts });
  let visibility = "visible";

  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });
  // A module of its own for each tab, as a browser would load it.
  const path = "./wishlist.hook.client";

  otherTabs.clear();
  tell = () => void log.push("tell");
  loaded.hooks = await import(`${path}?${++loads}`) as Hooks;

  return {
    change: async (id: number, next: boolean) => {
      let result: Promise<string> = Promise.resolve("");

      await page.act(() => (result = loaded.hooks.changeWishlist(id, next)).catch(() => undefined));

      return result;
    },
    drawn,
    draw: async (hearts: number[], isListPage = false) => {
      await page.act(() => draw({ hearts, isListPage }));
      // A list is asked in an effect, which React runs as the draw ends: its answer needs one more turn.
      await page.act(() => undefined);
    },
    hide: () => void (visibility = "hidden"),
    hooks: loaded.hooks,
    listed,
    log,
    otherTabTells: () => page.act(() => otherTabs.get("wishlist")?.forEach((listener) => listener())),
    page,
    shop,
    show: () => page.act(() => {
      visibility = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    }),
    wished: (...ids: number[]) => ids.map((id) => wished.get(id)),
  };
}

test("the hearts of a page share one list", async () => {
  const tab = await open();

  await tab.draw([7, 8]);

  assert.deepEqual(tab.wished(7, 8), [true, false]);
  assert.deepEqual(tab.log, ["list"]);
  await tab.page.close();
});

test("a press on a heart whose list has not arrived adds, so a product that was wished before stays", async () => {
  const list = held();
  const tab = await open({ list: list.wait });

  await tab.draw([7]);

  assert.equal(await tab.change(7, !tab.wished(7)[0]), "added");
  assert.deepEqual([...tab.shop], [7]);
  assert.deepEqual(tab.wished(7), [true]);
  await tab.page.close();
});

test("a press shows the whole list that the shop answers, also what another device did", async () => {
  const tab = await open();

  await tab.draw([7, 9]);
  tab.shop.add(9);
  await tab.change(7, false);

  assert.deepEqual(tab.wished(7, 9), [false, true]);
  await tab.page.close();
});

test("a guest asks for the sign-in without a request", async () => {
  const tab = await open({ cookie: "" });

  await tab.draw([7]);

  assert.equal(await tab.change(7, true), "signed-out");
  assert.deepEqual(tab.page.calls, []);
  await tab.page.close();
});

test("a session that ended empties the hearts", async () => {
  const tab = await open({ add: unauthorized });

  await tab.draw([7, 8]);

  assert.equal(await tab.change(8, true), "signed-out");
  assert.deepEqual(tab.wished(7), [false]);
  await tab.page.close();
});

test("two presses at once run one after the other, so an older answer never replaces a newer one", async () => {
  const add = held();
  const tab = await open({ add: add.wait });

  await tab.draw([1, 2]);
  await tab.page.act(() => void tab.hooks.changeWishlist(1, true));
  await tab.page.act(() => void tab.hooks.changeWishlist(2, true));
  assert.deepEqual(tab.log.filter((call) => call !== "list"), ["add 1"]);
  await tab.page.act(() => add.answers[0]?.({ productIds: [1] }));
  await tab.page.act(() => add.answers[1]?.({ productIds: [2, 1] }));

  assert.deepEqual(tab.wished(1, 2), [true, true]);
  await tab.page.close();
});

test("a refused press tells the caller, and the next press still works", async () => {
  let isDown = true;
  const tab = await open({
    add: () => {
      if (isDown) throw new TypeError("fetch failed");

      return { productIds: [7, 8] };
    },
  });

  await assert.rejects(tab.change(8, true), /fetch failed/u);
  isDown = false;

  assert.equal(await tab.change(8, true), "added");
  await tab.page.close();
});

test("a list that was on its way during a press does not take the press back", async () => {
  const list = held();
  const tab = await open({ add: () => ({ productIds: [8, 7] }), list: list.wait });

  await tab.draw([8]);
  await tab.change(8, true);
  await tab.page.act(() => list.answers[0]?.(products([7])));

  assert.deepEqual(tab.wished(8), [true]);
  await tab.page.close();
});

test("a change is told to the other tabs, and a tab that hears of one reads the list when it is looked at", async () => {
  const tab = await open();

  await tab.draw([8]);
  await tab.change(8, true);
  assert.deepEqual(tab.log, ["list", "add 8", "tell"]);

  tab.hide();
  tab.shop.delete(8);
  await tab.otherTabTells();
  await tab.otherTabTells();
  assert.equal(tab.log.length, 3);

  await tab.show();
  await tab.show();

  assert.deepEqual(tab.wished(8), [false]);
  assert.deepEqual(tab.log.slice(3), ["list"]);
  await tab.page.close();
});

test("a list that cannot be read again leaves the hearts as they are", async () => {
  let isDown = false;
  const tab = await open({
    list: () => {
      if (isDown) throw new TypeError("fetch failed");

      return products([7]);
    },
  });

  await tab.draw([7]);
  isDown = true;
  await tab.otherTabTells();

  assert.deepEqual(tab.wished(7), [true]);
  await tab.page.close();
});

test("a sign-in replaces the hearts of the member before", async () => {
  const tab = await open();

  await tab.draw([7, 8]);
  await tab.page.act(() => announceSignedOut());
  assert.deepEqual(tab.wished(7), [false]);
  tab.shop.clear();
  tab.shop.add(8);
  await tab.page.act(() => announceSignedIn());

  assert.deepEqual(tab.wished(7, 8), [false, true]);
  await tab.page.close();
});

test("a sign-in in another tab fills the hearts of a tab in the background once somebody looks at it", async () => {
  const tab = await open({ cookie: "" });

  await tab.draw([7]);
  tab.hide();
  document.cookie = member;
  // As `session-change.hook.client.ts` tells of the other tab.
  await tab.page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  assert.deepEqual(tab.wished(7), [false]);
  await tab.show();

  assert.deepEqual(tab.wished(7), [true]);
  await tab.page.close();
});

test("the list page reads the products of the store, and looks again when it opens", async () => {
  const list = held();
  const tab = await open({ list: list.wait });

  // Read through a call, or TypeScript takes the products for null from here on.
  const shown = () => tab.listed.products;

  await tab.draw([], true);
  assert.equal(shown(), null);
  await tab.page.act(() => list.answers[0]?.(products([7])));
  const known = shown();

  assert.deepEqual([...known ?? []], [7]);
  await tab.draw([7], true);
  assert.equal(shown(), known);
  await tab.draw([7]);
  await tab.draw([7], true);
  await tab.page.act(() => list.answers[1]?.(products([7, 8])));

  assert.deepEqual([...shown() ?? []], [7, 8]);
  await tab.page.close();
});

test("a heart that hydrates late shows no error and then the right state", async () => {
  const errors: unknown[] = [];
  const tab = await open();

  function Heart() {
    return createElement("b", null, tab.hooks.useWishlist(7) ? "wished" : "not wished");
  }
  const heart = (client: QueryClient) => createElement(QueryClientProvider, { client }, createElement(Heart));
  await tab.draw([7]);
  // Drawn as on the server: without a window.
  const browser = window;

  Reflect.deleteProperty(globalThis, "window");
  const drawn = renderToString(heart(new QueryClient()));

  Object.defineProperty(globalThis, "window", { configurable: true, value: browser, writable: true });
  const container = document.body.appendChild(document.createElement("div"));

  container.innerHTML = drawn;
  assert.equal(container.textContent, "not wished");
  let root: ReturnType<typeof hydrateRoot> | undefined;

  await tab.page.act(() => {
    root = hydrateRoot(container, heart(shopQueryClient()), { onRecoverableError: (error) => errors.push(error) });
  });

  assert.deepEqual(errors, []);
  assert.equal(container.textContent, "wished");
  assert.deepEqual(tab.log, ["list"]);
  await act(async () => root?.unmount());
  await tab.page.close();
});

/** Somebody else signs in, in this tab. */
async function signInAsAnother(tab: Awaited<ReturnType<typeof open>>, list: number[]) {
  await tab.page.act(() => announceSignedOut());
  tab.shop.clear();
  for (const id of list) tab.shop.add(id);
  await tab.page.act(() => announceSignedIn());
}

test("a press that still waited when somebody else signed in is not sent, and the one on its way writes nothing", async () => {
  const add = held();
  const tab = await open({ add: add.wait });
  const results: string[] = [];

  await tab.draw([1, 2, 9]);
  await tab.page.act(() => void tab.hooks.changeWishlist(1, true).then((result) => results.push(result)));
  await tab.page.act(() => void tab.hooks.changeWishlist(2, true).then((result) => results.push(result)));
  await signInAsAnother(tab, [9]);
  await tab.page.act(() => add.answers[0]?.({ productIds: [1, 7] }));

  assert.deepEqual(results, ["added", "signed-out"]);
  assert.deepEqual(tab.log.filter((call) => call.startsWith("add")), ["add 1"]);
  assert.deepEqual(tab.wished(1, 2, 9), [false, false, true]);
  await tab.page.close();
});

test("a change of the person before that fails reads no list for the new one", async () => {
  const add = held();
  const tab = await open({ add: add.wait });
  let failed: unknown;

  await tab.draw([8]);
  await tab.page.act(() => void tab.hooks.changeWishlist(8, true).catch((error: unknown) => (failed = error)));
  await signInAsAnother(tab, [9]);
  const calls = tab.log.length;

  await tab.page.act(() => add.answers[0]?.(refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.")));

  assert.ok(failed);
  assert.equal(tab.log.length, calls);
  await tab.page.close();
});

test("a press whose session ended answers «signed-out», and so does one that waited behind it", async () => {
  const add = held();
  const tab = await open({ add: add.wait });
  const results: string[] = [];

  await tab.draw([7]);
  await tab.page.act(() => void tab.hooks.changeWishlist(1, true).then((result) => results.push(result)));
  await tab.page.act(() => void tab.hooks.changeWishlist(2, true).then((result) => results.push(result)));
  await tab.page.act(() => add.answers[0]?.(unauthorized()));

  assert.deepEqual(results, ["signed-out", "signed-out"]);
  assert.deepEqual(tab.log, ["list", "add 1"]);
  await tab.page.close();
});

test("a press without a line fails at once and is not sent later", async () => {
  const tab = await open({
    add: () => {
      throw new TypeError("fetch failed");
    },
  });

  await tab.draw([7]);
  onlineManager.setOnline(false);
  try {
    await assert.rejects(tab.change(8, true), /fetch failed/u);
    await tab.page.act(() => onlineManager.setOnline(true));

    assert.deepEqual(tab.log.filter((call) => call.startsWith("add")), ["add 8"]);
  } finally {
    onlineManager.setOnline(true);
    await tab.page.close();
  }
});

test("news from another tab during the first list reads the list again", async () => {
  const list = held();
  const tab = await open({ list: list.wait });

  await tab.draw([7, 8]);
  await tab.otherTabTells();
  await tab.page.act(() => list.answers[0]?.(products([7])));
  await tab.page.act(() => list.answers[1]?.(products([8])));

  assert.deepEqual(tab.wished(7, 8), [false, true]);
  await tab.page.close();
});

test("a change draws only its own heart", async () => {
  const tab = await open();

  await tab.draw([7, 8]);
  tab.drawn.length = 0;
  await tab.change(8, true);

  assert.deepEqual([...new Set(tab.drawn)], [8]);
  await tab.page.close();
});

test("a stale cookie is asked about once, not again for every new heart", async () => {
  // The cookie says member, the shop says nobody.
  const tab = await open({ answers: { "GET /auth/me": unauthorized } });

  await tab.draw([7]);
  await tab.draw([7, 8]);

  assert.deepEqual(tab.wished(7, 8), [false, false]);
  assert.equal(tab.page.calls.length, 1);
  await tab.page.close();
});

/** A tab whose first list is there at once, while every later one waits in `list.answers`. */
async function openThenSlow(add: ReturnType<typeof held>) {
  const list = held();
  let isSlow = false;
  const tab = await open({ add: add.wait, list: () => (isSlow ? list.wait() : products([7])) });

  return { list, slow: () => void (isSlow = true), tab };
}

test("a list page that opens while a press is on its way does not take the press back", async () => {
  const add = held();
  const { list, slow, tab } = await openThenSlow(add);

  await tab.draw([8]);
  await tab.page.act(() => void tab.hooks.changeWishlist(8, true));
  slow();
  await tab.draw([8], true);
  await tab.page.act(() => add.answers[0]?.({ productIds: [7, 8] }));
  await tab.page.act(() => list.answers[0]?.(products([7])));

  assert.deepEqual(tab.wished(8), [true]);
  await tab.page.close();
});

test("the reading after a failed press does not take back the press that waited behind it", async () => {
  const add = held();
  const { list, slow, tab } = await openThenSlow(add);

  await tab.draw([1, 2]);
  await tab.page.act(() => void tab.hooks.changeWishlist(1, true).catch(() => undefined));
  await tab.page.act(() => void tab.hooks.changeWishlist(2, true));
  slow();
  await tab.page.act(() => add.answers[0]?.(refusal(503, "SERVICE_UNAVAILABLE", "بعداً تلاش کنید.")));
  await tab.page.act(() => add.answers[1]?.({ productIds: [7, 2] }));
  await tab.page.act(() => list.answers[0]?.(products([7])));

  assert.deepEqual(tab.wished(2), [true]);
  await tab.page.close();
});

test("a press that was on its way while the same person signed in again reads the list once more", async () => {
  const add = held();
  const { list, slow, tab } = await openThenSlow(add);

  await tab.draw([8]);
  await tab.page.act(() => void tab.hooks.changeWishlist(8, true));
  slow();
  // Such as a sign-in by the sheet after the session ended: the list is read while the shop does not have the press yet.
  await tab.page.act(() => announceSignedIn());
  await tab.page.act(() => add.answers[0]?.({ productIds: [7, 8] }));
  await tab.page.act(() => list.answers[0]?.(products([7])));
  await tab.page.act(() => list.answers[1]?.(products([7, 8])));

  assert.deepEqual(tab.wished(8), [true]);
  await tab.page.close();
});
