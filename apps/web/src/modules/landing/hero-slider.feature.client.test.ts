import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { keptPage, runFeature } from "@test/run-feature";

import { useLandingHeroSlider } from "./hero-slider.feature.client";

/** Runs with a clock of the test; the page itself keeps the real one. */
async function run(count: number, options: { isStill?: boolean; within?: ReturnType<typeof keptPage>["Kept"] } = {}) {
  const waits = new Map<object, () => void>();
  const page = await runFeature(() => useLandingHeroSlider(count), { within: options.within });
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;

  Object.assign(window, { matchMedia: () => ({ matches: options.isStill ?? false }) });
  mock.method(globalThis, "setTimeout", ((task: () => void, ms?: number) => {
    if ((ms ?? 0) < 1_000) return realSet(task, ms);
    const wait = {};

    waits.set(wait, task);

    return wait;
  }) as typeof setTimeout);
  mock.method(globalThis, "clearTimeout", ((wait: object) => {
    if (!waits.delete(wait)) realClear(wait as never);
  }) as typeof clearTimeout);
  // Start the wait again, now on the clock of the test.
  await page.act(({ hold }) => hold(true));
  await page.act(({ hold }) => hold(false));

  return {
    page,
    pass: () => page.act(() => {
      for (const [wait, task] of waits) {
        waits.delete(wait);
        task();
      }
    }),
    async stop() {
      await page.close();
      mock.restoreAll();
    },
    waits,
  };
}

test("the slides follow each other, wait while somebody is on them, and start again after the last one", async () => {
  const { page, pass, stop, waits } = await run(2);

  await pass();
  assert.equal(page.now.current, 1);
  await page.act(({ hold }) => hold(true));
  assert.equal(waits.size, 0);
  await page.act(({ hold }) => hold(false));
  await pass();
  assert.equal(page.now.current, 0);
  await stop();
});

test("a visitor who chooses a slide keeps it", async () => {
  const { page, stop, waits } = await run(3);

  await page.act(({ previous }) => previous());
  assert.deepEqual([page.now.current, page.now.isPlaying, waits.size], [2, false, 0]);
  await page.act(({ next }) => next());
  assert.equal(page.now.current, 0);
  await page.act(({ goTo }) => goTo(1));
  await page.act(({ togglePlaying }) => togglePlaying());
  assert.deepEqual([page.now.current, waits.size], [1, 1]);
  await stop();
});

test("a swipe to the right brings the next slide, to the left the previous one, and a press changes nothing", async () => {
  const { page, stop } = await run(3);
  const swipe = (from: number, to: number) => page.act(({ endSwipe, startSwipe }) => {
    startSwipe(from);
    endSwipe(to);
  });

  await swipe(100, 130);
  assert.equal(page.now.current, 0);
  await swipe(100, 200);
  assert.deepEqual([page.now.current, page.now.isPlaying], [1, false]);
  await swipe(200, 100);
  assert.equal(page.now.current, 0);
  await stop();
});

test("nothing moves by itself for one slide, with less motion, or on a page that is left", async () => {
  const alone = await run(1);
  assert.deepEqual([alone.page.now.isAlone, alone.waits.size], [true, 0]);
  await alone.stop();

  const still = await run(3, { isStill: true });
  assert.equal(still.waits.size, 0);
  await still.stop();

  const kept = keptPage();
  const left = await run(3, { within: kept.Kept });
  assert.equal(left.waits.size, 1);
  await left.page.act(() => kept.hide());
  assert.equal(left.waits.size, 0);
  await left.stop();
});
