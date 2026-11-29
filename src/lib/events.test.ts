import { test } from "node:test";
import assert from "node:assert/strict";
import { countByLevel, eventKey, EVENT_FILTERS, filterEvents, FILTER_LABEL } from "./events";
import { buildSampleSnapshot } from "./sample-data";
import type { LogEvent } from "./types";

const EVENTS: readonly LogEvent[] = Object.freeze([
  { time: "2026-11-28T14:05:00Z", agent: "A", level: "info", message: "heartbeat ok" },
  { time: "2026-11-28T14:04:00Z", agent: "B", level: "warn", message: "slow quote feed" },
  { time: "2026-11-28T14:03:00Z", agent: "C", level: "error", message: "reconnect failed" },
  { time: "2026-11-28T14:02:00Z", agent: "A", level: "warn", message: "retrying" },
  { time: "2026-11-28T14:01:00Z", agent: "B", level: "info", message: "started" },
]);

test('"all" returns every event in the same order', () => {
  assert.deepEqual(filterEvents(EVENTS, "all"), [...EVENTS]);
});

test("a level filter returns only matching events, in order", () => {
  assert.deepEqual(
    filterEvents(EVENTS, "warn").map((e) => e.message),
    ["slow quote feed", "retrying"],
  );
  assert.deepEqual(
    filterEvents(EVENTS, "info").map((e) => e.message),
    ["heartbeat ok", "started"],
  );
  assert.deepEqual(
    filterEvents(EVENTS, "error").map((e) => e.message),
    ["reconnect failed"],
  );
});

test("filtering does not mutate the input and returns a new array", () => {
  const before = [...EVENTS];
  const result = filterEvents(EVENTS, "all"); // EVENTS is frozen, so mutation would throw
  assert.notEqual(result, EVENTS);
  assert.deepEqual([...EVENTS], before);
});

test("empty input gives an empty list and zero counts", () => {
  for (const f of EVENT_FILTERS) assert.deepEqual(filterEvents([], f), []);
  assert.deepEqual(countByLevel([]), { all: 0, info: 0, warn: 0, error: 0 });
});

test("a level with no events counts zero and filters to an empty list", () => {
  const infoOnly = EVENTS.filter((e) => e.level === "info");
  assert.equal(countByLevel(infoOnly).error, 0);
  assert.deepEqual(filterEvents(infoOnly, "error"), []);
});

test("counts per level match the sample data and sum to all", () => {
  const { events } = buildSampleSnapshot(new Date("2026-11-28T15:00:00Z"));
  const counts = countByLevel(events);
  assert.equal(counts.all, events.length);
  assert.equal(counts.info + counts.warn + counts.error, counts.all);
  for (const level of ["info", "warn", "error"] as const) {
    assert.equal(counts[level], filterEvents(events, level).length);
  }
});

test("every filter has a text label", () => {
  for (const f of EVENT_FILTERS) assert.ok(FILTER_LABEL[f].length > 0);
});

test("event keys are unique even when time and agent repeat", () => {
  const dup: LogEvent = { time: "2026-11-28T14:00:00Z", agent: "A", level: "info", message: "x" };
  const list = [dup, { ...dup }, { ...dup, message: "y" }];
  const keys = list.map(eventKey);
  assert.equal(new Set(keys).size, list.length);
});
