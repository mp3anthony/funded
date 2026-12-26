// Runtime tests for the pop-up Tab trap (#569).
import { test } from "node:test";
import assert from "node:assert/strict";
import { trapTarget } from "./dialogFocus.ts";

test("focus on no item goes to the first, or the last with Shift", () => {
  assert.equal(trapTarget(3, -1, false), 0);
  assert.equal(trapTarget(3, -1, true), 2);
});

test("Tab wraps at both ends", () => {
  assert.equal(trapTarget(3, 0, true), 2);
  assert.equal(trapTarget(3, 2, false), 0);
  assert.equal(trapTarget(1, 0, false), 0);
  assert.equal(trapTarget(1, 0, true), 0);
});

test("elsewhere the browser moves focus", () => {
  assert.equal(trapTarget(3, 0, false), null);
  assert.equal(trapTarget(3, 1, false), null);
  assert.equal(trapTarget(3, 1, true), null);
  assert.equal(trapTarget(3, 2, true), null);
});

test("nothing to focus", () => {
  assert.equal(trapTarget(0, -1, false), null);
  assert.equal(trapTarget(0, -1, true), null);
});
