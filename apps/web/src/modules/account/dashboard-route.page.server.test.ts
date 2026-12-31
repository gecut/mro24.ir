import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const source = readFileSync(path.join(import.meta.dirname, "dashboard-route.page.server.tsx"), "utf8");

test("the dashboard checks the session before it reads anything of the member", () => {
  const check = source.indexOf("await requireSession(");

  assert.ok(check > 0);
  assert.ok(check < source.indexOf("await loadDashboard("));
});

test("the dashboard starts anew for each visit and each member, because it keeps server data in the browser", () => {
  assert.match(source, /<FreshVisit memberId=/u);
});
