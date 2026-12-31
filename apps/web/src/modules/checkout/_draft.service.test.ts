import assert from "node:assert/strict";
import test, { afterEach } from "node:test";

import { type CheckoutDraft, clearCheckoutDraft, readCheckoutDraft, writeCheckoutDraft } from "./_draft.service";

const draft: CheckoutDraft = { appliedCode: "", codeInput: "", note: "زنگ نزنید", recipientName: "", shippingMethodId: "31", step: "payment" };

/** The storage of a tab; `isOff` is a browser that refuses it. */
function withStorage(isOff = false) {
  const stored = new Map<string, string>();
  const guard = () => {
    if (isOff) throw new DOMException("denied", "SecurityError");
  };

  Reflect.set(globalThis, "window", {
    sessionStorage: {
      getItem: (key: string) => (guard(), stored.get(key) ?? null),
      removeItem: (key: string) => (guard(), stored.delete(key)),
      setItem: (key: string, value: string) => (guard(), stored.set(key, value)),
    },
  });

  return stored;
}

afterEach(() => void Reflect.deleteProperty(globalThis, "window"));

test("a member finds the own draft again, and nobody else does", () => {
  withStorage();
  writeCheckoutDraft("3", draft);

  assert.deepEqual(readCheckoutDraft("3"), draft);
  assert.equal(readCheckoutDraft("4"), null);
  clearCheckoutDraft();
  assert.equal(readCheckoutDraft("3"), null);
});

test("a broken draft, and a browser without storage, start an empty checkout", () => {
  const stored = withStorage();

  writeCheckoutDraft("3", draft);
  for (const key of stored.keys()) {
    for (const broken of ["{", '{"memberId":"3"}']) {
      stored.set(key, broken);
      assert.equal(readCheckoutDraft("3"), null);
    }
  }
  withStorage(true);
  writeCheckoutDraft("3", draft);
  assert.equal(readCheckoutDraft("3"), null);
  clearCheckoutDraft();
});
