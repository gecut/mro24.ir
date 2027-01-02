import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { announceSessionRenewed, signedInEvent, signedOutEvent } from "@/shared/lib";
import { fetchCurrentUser } from "@/shared/lib/client";

import { useSiteChromeAccount } from "./account.feature.client";

const member = "nexload_sid_set=1";

test("the header knows a member, and a guest without a call", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": { displayName: "مریم", id: 1 } }, cookie: member });

  // The cache tells the part on a timer, one turn after the answer.
  await page.act(() => undefined);
  assert.equal(page.now.isMember, true);
  await page.close();
  const guest = await runFeature(useSiteChromeAccount);

  assert.equal(guest.now.isMember, false);
  assert.deepEqual(guest.calls, []);
  await guest.close();
});

test("the header follows a sign-in and a sign-out while the page stays open", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": { displayName: "مریم", id: 1 } } });

  await page.act(() => {
    document.cookie = member;
    window.dispatchEvent(new Event(signedInEvent));
  });
  assert.equal(page.now.isMember, true);
  assert.deepEqual(page.calls.map(({ method, path }) => `${method} ${path}`), ["GET /auth/me"]);

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  assert.equal(page.now.isMember, false);
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("the header stays a member while a renewed session is asked about", async () => {
  let calls = 0;
  const page = await runFeature(useSiteChromeAccount, {
    answers: { "GET /auth/me": () => (++calls === 1 ? { displayName: "مریم", id: 1 } : new Promise(() => {})) },
    cookie: member,
  });

  await page.act(() => undefined);
  await page.act(() => announceSessionRenewed());

  assert.deepEqual([page.now.isMember, page.calls.length], [true, 2]);
  await page.close();
});

test("an ended session looks like a guest", async () => {
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": refusal(401, "UNAUTHORIZED", "وارد شوید.") }, cookie: member });

  assert.equal(page.now.isMember, false);
  await page.close();
});

/** Calls that wait until the test answers them, the oldest first. */
function waitingAnswers() {
  const waiting: ((answer: unknown) => void)[] = [];

  return { answers: { "GET /auth/me": () => new Promise((resolve) => waiting.push(resolve)) }, answer: (value: unknown) => waiting.shift()?.(value) };
}

test("an answer that comes after the sign-out does not make the visitor a member again", async () => {
  const { answer, answers } = waitingAnswers();
  const page = await runFeature(useSiteChromeAccount, { answers, cookie: member });

  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await page.act(() => answer({ displayName: "مریم", id: 1 }));

  assert.equal(page.now.isMember, false);
  await page.close();
});

test("a header that is gone changes nothing with a late answer", async () => {
  const { answer, answers } = waitingAnswers();
  const page = await runFeature(useSiteChromeAccount, { answers, cookie: member });

  await page.close();
  answer({ displayName: "مریم", id: 1 });
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(page.now.isMember, false);
});

test("a refusal from before a sign-in does not sign out who signed in meanwhile", async () => {
  const waiting: ((answer: unknown) => void)[] = [];
  const page = await runFeature(useSiteChromeAccount, { answers: { "GET /auth/me": () => new Promise((resolve) => waiting.push(resolve)) }, cookie: member });

  await page.act(() => window.dispatchEvent(new Event(signedInEvent)));
  assert.equal(page.calls.length, 2);
  await page.act(() => waiting[1]?.({ displayName: "مریم", id: 1 }));
  assert.equal(page.now.isMember, true);
  await page.act(() => waiting[0]?.(refusal(401, "UNAUTHORIZED", "وارد شوید.")));

  assert.equal(page.now.isMember, true);
  await page.close();
});

test("the header and a reader of the person at the same time share one call", async () => {
  const { answer, answers } = waitingAnswers();
  const page = await runFeature(useSiteChromeAccount, { answers, cookie: member });

  await page.act(() => fetchCurrentUser());
  assert.equal(page.calls.length, 1);
  await page.act(() => answer({ displayName: "مریم", id: 1 }));

  assert.equal(page.now.isMember, true);
  await page.close();
});
