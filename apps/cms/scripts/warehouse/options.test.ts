import assert from "node:assert/strict";
import test from "node:test";

import { importRefusal, parseImportOptions } from "./options";

const now = new Date("2026-06-01T12:00:00.000Z");

test("without a flag the command writes nothing", () => {
  assert.deepEqual(parseImportOptions(["--", "/tmp/a.xlsx"], now), {
    exportedAt: null, file: "/tmp/a.xlsx", publish: false, report: null, write: false,
  });
});

test("the stock is only taken over with the time of the file, and that time has an offset and has passed", () => {
  const withTime = (time: string) => parseImportOptions(["/tmp/a.xlsx", "--write", "--sync-stock", "--exported-at", time], now);

  assert.deepEqual(withTime("2026-06-01T15:00:00+03:30").exportedAt, new Date("2026-06-01T11:30:00.000Z"));
  assert.throws(() => withTime("2026-06-01T15:00:00"), /with its offset/u);
  assert.throws(() => withTime("2026-06-01T16:00:00+03:30"), /in the future/u);
  assert.throws(() => parseImportOptions(["/tmp/a.xlsx", "--sync-stock"], now), /go together/u);
  assert.throws(() => parseImportOptions(["/tmp/a.xlsx", "--exported-at", "2026-06-01T11:00:00Z"], now), /go together/u);
});

test("a missing file, a second file, a relative path and an unknown word are refused", () => {
  for (const args of [[], ["/tmp/a.xlsx", "/tmp/b.xlsx"], ["a.xlsx"], ["/tmp/a.xlsx", "--report", "a.md"], ["/tmp/a.xlsx", "--force"]]) {
    assert.throws(() => parseImportOptions(args, now), Error, args.join(" "));
  }
});

test("only a shop on this machine may be published, and a report stays out of the repository", () => {
  const here = { databaseUrl: "postgres://localhost:5432/shop", nodeEnv: "development", repository: "/code/shop", };
  const publish = { publish: true, report: null, };

  assert.equal(importRefusal(publish, here), null);
  assert.match(importRefusal(publish, { ...here, nodeEnv: "production", }) ?? "", /--publish/u);
  assert.match(importRefusal(publish, { ...here, databaseUrl: "postgres://db.example.com/shop", }) ?? "", /--publish/u);
  assert.match(importRefusal({ publish: false, report: "/code/shop/out/a.md", }, here) ?? "", /outside the repository/u);
  assert.equal(importRefusal({ publish: false, report: "/code/shop-reports/a.md", }, here), null);
});
