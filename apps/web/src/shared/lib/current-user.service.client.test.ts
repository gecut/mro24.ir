import assert from "node:assert/strict";
import test from "node:test";

import { refusal, runFeature } from "@test/run-feature";

import { fetchCurrentUser } from "./current-user.service.client";
import { checkSession } from "./session-check.service.client";
import { signedInEvent } from "./signed-in.util";
import { signedOutEvent } from "./signed-out.util";

const member = "nexload_sid_set=1";

/** A tab whose calls wait: `answer` gives the answer of the next one that waits. What was read lives as long as the tab. */
async function openTab(cookie = member) {
  const waiting: ((answer: unknown) => void)[] = [];
  const page = await runFeature(() => null, { answers: { "GET /auth/me": () => new Promise((resolve) => waiting.push(resolve)) }, cookie });

  const names: string[] = [];
  const read = (reader: string) => page.act(() => fetchCurrentUser().then(
    ({ displayName }) => names.push(`${reader}: ${displayName}`),
    () => names.push(`${reader}: nobody`),
  ));

  return {
    answer: (value: unknown) => page.act(() => waiting.shift()?.(value)),
    names,
    page,
    read,
    tell: (event: string) => page.act(() => window.dispatchEvent(new Event(event))),
  };
}

test("readers at the same time share one call", async () => {
  const { answer, names, page, read } = await openTab();

  await read("header");
  await read("cart");
  assert.equal(page.calls.length, 1);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names, ["header: مریم", "cart: مریم"]);
  await page.close();
});

test("a question about the person that a sign-in interrupts is asked again", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("header");
  await read("cart");
  await tell(signedInEvent);
  assert.equal(page.calls.length, 2);
  // The answer for the person before comes late.
  await answer({ displayName: "رضا", id: 2 });
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names.sort(), ["cart: مریم", "header: مریم"]);
  assert.equal(page.calls.length, 2);
  await page.close();
});

test("an interrupted question does not fall back to the answer that was kept for the person before", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("first");
  await answer({ displayName: "رضا", id: 2 });
  await read("waiting");
  await tell(signedInEvent);
  await answer({ displayName: "رضا", id: 2 });
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names, ["first: رضا", "waiting: مریم"]);
  await page.close();
});

test("a reader after a sign-in does not get the refusal of a call from before it", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("before");
  await tell(signedInEvent);
  await read("after");
  assert.equal(page.calls.length, 2);
  await answer(refusal(401, "UNAUTHORIZED", "وارد شوید."));
  // The end of the first call does not end the sharing of the second one.
  await read("later");
  assert.equal(page.calls.length, 2);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names.sort(), ["after: مریم", "before: مریم", "later: مریم"]);
  await page.close();
});

test("a sign-out leaves nobody, also for a reader whose call is on its way, and asks nothing more", async () => {
  const { answer, names, page, read, tell } = await openTab();

  await read("before");
  document.cookie = "nexload_sid_set=; max-age=0";
  await tell(signedOutEvent);
  await read("after");
  // Nobody waits for the call on its way, and nothing more is asked.
  assert.deepEqual(names.sort(), ["after: nobody", "before: nobody"]);
  assert.equal(page.calls.length, 1);
  await answer({ displayName: "مریم", id: 1 });

  assert.deepEqual(names.sort(), ["after: nobody", "before: nobody"]);
  assert.equal(page.calls.length, 1);
  await page.close();
});

test("a sign-out on the way while the cookie stays ends as a session that is over, after one more call at most", async () => {
  const answers: (() => void)[] = [];
  const page = await runFeature(() => null, {
    answers: { "GET /auth/me": () => new Promise((resolve) => answers.push(() => resolve(refusal(401, "UNAUTHORIZED", "وارد شوید.")))) },
    cookie: member,
  });
  const checks: string[] = [];
  const everyAnswer = () => page.act(async () => {
    for (let turn = 0; turn < 5; turn += 1) {
      answers.shift()?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });

  await page.act(() => checkSession().then((check) => checks.push(check)));
  await page.act(() => window.dispatchEvent(new Event(signedOutEvent)));
  await everyAnswer();

  assert.deepEqual(checks, ["expired"]);
  assert.ok(page.calls.length <= 2, `${page.calls.length} calls`);
  await page.close();
});
