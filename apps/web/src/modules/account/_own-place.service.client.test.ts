import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { findOwnPlace } from "./_own-place.service.client";

type Answer = { code: number } | { latitude: number; longitude: number };
type Setting = { allows?: boolean; answers?: Answer[]; isSecure?: boolean; permission?: PermissionState };

const before = ["document", "navigator", "window"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);

afterEach(() => {
  for (const [name, descriptor] of before) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});

/** A browser that gives these answers, one for each question, and keeps how it was asked. */
function browser({ allows = true, answers = [], isSecure = true, permission = "prompt" }: Setting): PositionOptions[] {
  const asked: PositionOptions[] = [];
  const globals = {
    document: { featurePolicy: { allowsFeature: () => allows } },
    navigator: {
      geolocation: {
        getCurrentPosition: (found: (place: unknown) => void, failed: (error: unknown) => void, options: PositionOptions) => {
          const answer = answers[asked.push(options) - 1];

          if (answer && "latitude" in answer) found({ coords: answer });
          else failed(answer);
        },
      },
      permissions: { query: () => Promise.resolve({ state: permission }) },
    },
    window: { isSecureContext: isSecure },
  };

  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, value });

  return asked;
}

test("a device without a satellite signal is found by the network", async () => {
  const asked = browser({ answers: [{ code: 3 }, { latitude: 35.7, longitude: 51.4 }] });

  assert.deepEqual(await findOwnPlace(), { position: { lat: 35.7, lng: 51.4 } });
  assert.deepEqual(asked.map(({ enableHighAccuracy }) => enableHighAccuracy), [true, false]);
});

test("a place that nothing finds is not called a refusal", async () => {
  browser({ answers: [{ code: 2 }, { code: 2 }] });
  assert.deepEqual(await findOwnPlace(), { reason: "unknown" });
});

test("a refusal is not asked again, and tells the blocked site from the device that is off", async () => {
  const asked = browser({ answers: [{ code: 1 }], permission: "denied" });

  assert.deepEqual(await findOwnPlace(), { reason: "refused" });
  assert.equal(asked.length, 1);
  browser({ answers: [{ code: 1 }], permission: "granted" });
  assert.deepEqual(await findOwnPlace(), { reason: "off" });
});

test("a page without HTTPS and a site whose header shuts the place off ask nobody", async () => {
  const insecure = browser({ isSecure: false });

  assert.deepEqual(await findOwnPlace(), { reason: "insecure" });
  const closed = browser({ allows: false });

  assert.deepEqual(await findOwnPlace(), { reason: "closed" });
  assert.equal(insecure.length + closed.length, 0);
});
