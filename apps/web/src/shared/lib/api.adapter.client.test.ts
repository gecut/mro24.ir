import assert from "node:assert/strict";
import test from "node:test";

import { captureLogs } from "@repo/observability/testing";
import { runFeature } from "@test/run-feature";

import { browserApi } from "./api.adapter.client";

test("an aborted request writes no log line, and a lost connection still does", async () => {
  // Loaded before the test, as after a first failure.
  await import("./logging.service.client");
  const page = await runFeature(() => null, {
    answers: { "GET /catalog/suggestions": () => Promise.reject(new TypeError("Failed to fetch")) },
  });
  const logs = captureLogs("web");
  const abort = new AbortController();

  try {
    // The browser refuses the request itself once its signal is aborted.
    const plainFetch = globalThis.fetch;

    globalThis.fetch = (async (request: Request) => {
      request.signal.throwIfAborted();

      return plainFetch(request);
    }) as typeof globalThis.fetch;
    abort.abort();
    // The logger of the browser arrives with the first failure: `act` gives it its turn.
    await page.act(() => assert.rejects(browserApi.catalog.suggestions({ q: "a" } as never, { signal: abort.signal })));
    assert.deepEqual(logs.lines, []);

    await page.act(() => assert.rejects(browserApi.catalog.suggestions({ q: "b" } as never)));
    assert.equal(logs.lines.length, 1);
    assert.match(String(logs.lines[0]), /catalog\.suggestions/);
  } finally {
    logs.restore();
    await page.close();
  }
});
