import assert from "node:assert/strict";
import test from "node:test";

import type { ReturnOptions } from "./_api.types";

import { returnRefusalText } from "./_return-draft.util";
import { openReturn } from "./_return-opening.service";

const open: ReturnOptions = {
  acceptedReasons: ["defect"],
  conditionText: "",
  deadline: "2027-01-02T20:29:59.999Z",
  items: [],
  refusal: null,
};
const ended: ReturnOptions = { ...open, refusal: "window-ended" };
const stopped: ReturnOptions = { ...open, refusal: "disabled" };

test("a window that ended while the page was open answers with its reason", async () => {
  assert.deepEqual(await openReturn(async () => ended), {
    kind: "refused",
    message: returnRefusalText(ended),
  });
});

test("a shop that stopped returns answers too, although the page has no text for it", async () => {
  const opening = await openReturn(async () => stopped);

  assert.equal(returnRefusalText(stopped), null);
  assert.ok(opening.kind === "refused" && opening.message);
});

test("options that cannot be read open nothing", async () => {
  assert.deepEqual(await openReturn(async () => null), {
    kind: "unread",
  });
});
