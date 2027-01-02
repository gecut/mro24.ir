import assert from "node:assert/strict";
import test from "node:test";

import { runLook } from "@test/run-look";

import { ListingNavigationProvider, useListingNavigation } from "./_navigation.provider.client";
import { catalogHref, wholeShop } from "./_state.util";

const asked = { ...wholeShop(), page: 2 };

function Press() {
  const { arrive, go } = useListingNavigation();

  return (
    <>
      <button onClick={() => go(asked, true)} type="button">press</button>
      <button onClick={() => arrive(catalogHref(asked), 31)} type="button">arrive</button>
    </>
  );
}

for (const isAbandoned of [false, true]) {
  test(isAbandoned ? "a press that Back abandons is forgotten" : "the results of a press are shown from their top", async () => {
    const look = await runLook(
      <ListingNavigationProvider>
        <section data-focus-key="results"><div data-results-body="" /></section>
        <Press />
      </ListingNavigationProvider>,
    );
    const results = document.querySelector('[data-focus-key="results"]');
    const jumps: unknown[] = [];

    assert.ok(results);
    // The browser of the test has no layout: the results stand above the top of the screen.
    results.getClientRects = () => [{}] as unknown as DOMRectList;
    results.getBoundingClientRect = () => ({ bottom: 100, top: -400 }) as DOMRect;
    window.scrollBy = (options?: number | ScrollToOptions) => void jumps.push(options);
    await look.press("press");
    if (isAbandoned) await look.act(() => void window.dispatchEvent(new window.Event("popstate")));
    await look.press("arrive");

    assert.equal(jumps.length, isAbandoned ? 0 : 1);
    await look.close();
  });
}
