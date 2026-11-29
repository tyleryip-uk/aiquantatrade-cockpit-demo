import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTime, formatTimeWithSeconds } from "./format";

test("formatTimeWithSeconds shows HH:MM:SS in London time", () => {
  assert.equal(formatTimeWithSeconds("2026-11-28T14:05:09Z"), "14:05:09");
  // British Summer Time is UTC+1.
  assert.equal(formatTimeWithSeconds("2026-07-01T14:05:09Z"), "15:05:09");
});

test("formatTime still shows HH:MM", () => {
  assert.equal(formatTime("2026-11-28T14:05:09Z"), "14:05");
});
