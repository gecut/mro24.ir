import assert from "node:assert/strict";
import test from "node:test";

import { mapLink } from "./map-link.util";

test("the link of a point carries both numbers in the order that the map reads", () => {
  assert.equal(
    mapLink({ lat: 35.6997, lng: 51.338 }),
    "https://www.google.com/maps/search/?api=1&query=35.6997%2C51.338",
  );
});
