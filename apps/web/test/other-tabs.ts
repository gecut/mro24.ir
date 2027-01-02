import type { TabMessage } from "../src/shared/lib/tabs.service";

// The channel between tabs does not exist in a test, so this file stands in for it. It replaces the module once for the
// whole run: in Bun 1.4, once an `afterAll` has put a module back, a later file cannot replace it again, and which file
// comes later differs between machines. "bun:test" is loaded through a variable so the tsconfig needs no Bun types.
const bunTest = "bun:test";
const { mock } = await import(bunTest) as { mock: { module: (path: string, factory: () => object) => void } };
const path = "../src/shared/lib/tabs.service";
const realTabs = { ...await import("../src/shared/lib/tabs.service") };
const listeners = new Map<TabMessage, Set<() => void>>();
let told: (message: TabMessage) => void = () => {};

mock.module(path, () => ({
  ...realTabs,
  onOtherTab: (message: TabMessage, listener: () => void) => {
    listeners.set(message, (listeners.get(message) ?? new Set()).add(listener));

    return () => void listeners.get(message)?.delete(listener);
  },
  tellOtherTabs: (message: TabMessage) => told(message),
}));

/**
 * Starts the other tabs anew for one case and forgets who listened before. `onTold` hears what this tab tells them; the
 * returned call is one of them telling this tab.
 */
export function openOtherTabs(onTold: (message: TabMessage) => void): (message: TabMessage) => void {
  listeners.clear();
  told = onTold;

  return (message) => {
    for (const listener of listeners.get(message) ?? []) listener();
  };
}
