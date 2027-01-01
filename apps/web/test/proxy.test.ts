import assert from "node:assert/strict";
import test from "node:test";

import { NextRequest } from "next/server";

import { proxy } from "@/proxy";

const visit = (headers: Record<string, string>) => proxy(new NextRequest("https://shop.example/profile?tab=orders", { headers }));

test("a guest who opens the dashboard by its address goes to the sign-in", () => {
  const answer = visit({ "sec-fetch-dest": "document" });

  assert.equal(answer.status, 307);
  assert.equal(answer.headers.get("location"), "https://shop.example/auth?return=%2Fprofile%3Ftab%3Dorders");
});

test("a browser that does not say what it loads is led there too", () => {
  assert.equal(visit({}).status, 307);
});

test("the router of the page gets no redirect, because it would keep it after the sign-in", () => {
  assert.equal(visit({ "sec-fetch-dest": "empty" }).headers.get("location"), null);
});

test("a visitor with a session passes", () => {
  assert.equal(visit({ cookie: "nexload_sid=x", "sec-fetch-dest": "document" }).headers.get("location"), null);
});
