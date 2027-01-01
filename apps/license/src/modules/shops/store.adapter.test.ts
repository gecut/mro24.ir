import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { Database } from "bun:sqlite";

import { openShopStore } from "./store.adapter";

test("the states and the history survive a restart, and the file refuses a rewritten history", () => {
  const folder = mkdtempSync(join(tmpdir(), "license-"));
  const path = join(folder, "data", "license.sqlite");

  try {
    const first = openShopStore(path);
    const shop = first.create("فروشگاه یک", "فروشگاه تازه", new Date());

    assert.ok(shop);
    first.setState(shop.id, { status: "suspended", }, "آزمایش", new Date());
    first.close();

    const second = openShopStore(path);

    assert.equal(second.find(shop.id)?.state.status, "suspended");
    assert.equal(second.history(shop.id).length, 2);
    second.close();

    const raw = new Database(path);

    assert.throws(() => raw.run("DELETE FROM state_changes"), /never changed/u);
    assert.throws(() => raw.run("UPDATE state_changes SET reason = 'x'"), /never changed/u);
    raw.close();
  } finally {
    rmSync(folder, { force: true, recursive: true, });
  }
});
