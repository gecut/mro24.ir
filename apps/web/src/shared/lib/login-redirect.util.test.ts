import assert from "node:assert/strict";
import test from "node:test";

import { loginRedirect } from "./login-redirect.util";

test("the login page returns to the page and the query it was asked for", () => {
  assert.equal(loginRedirect("/checkout"), "/auth?return=%2Fcheckout");
  assert.equal(loginRedirect("/profile?tab=orders&order=2"), "/auth?return=%2Fprofile%3Ftab%3Dorders%26order%3D2");
});

test("a foreign return path becomes the home page", () => {
  assert.equal(loginRedirect("https://evil.example"), "/auth?return=%2F");
});
