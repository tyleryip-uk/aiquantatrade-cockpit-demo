import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRelative, formatTime, formatTimeWithSeconds } from "./format";

test("formatTimeWithSeconds shows HH:MM:SS in London time with the zone", () => {
  assert.equal(formatTimeWithSeconds("2026-11-28T14:05:09Z"), "14:05:09 GMT");
  // British Summer Time is UTC+1.
  assert.equal(formatTimeWithSeconds("2026-07-01T14:05:09Z"), "15:05:09 BST");
});

test("formatTime shows HH:MM with the zone", () => {
  assert.equal(formatTime("2026-11-28T14:05:09Z"), "14:05 GMT");
  assert.equal(formatTime("2026-07-01T14:05:09Z"), "15:05 BST");
});

test("formatRelative handles recent, older and unknown times", () => {
  assert.equal(formatRelative(0), "just now");
  assert.equal(formatRelative(41), "41 min ago");
  assert.equal(formatRelative(125), "2 h 5 min ago");
  assert.equal(formatRelative(Number.NaN), "unknown");
});
