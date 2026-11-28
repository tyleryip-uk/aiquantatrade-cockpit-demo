import { test } from "node:test";
import assert from "node:assert/strict";
import { isHeartbeatStale, isSnapshot, marketValue, minutesSince, unrealizedPnl } from "./data";
import { buildSampleSnapshot } from "./sample-data";
import type { Position } from "./types";

const NOW = new Date("2026-11-28T15:00:00Z");

test("option positions use the 100-share contract multiplier", () => {
  const option: Position = {
    symbol: "TEST C100",
    description: "test",
    assetType: "OPT",
    ownerAgent: "C",
    quantity: 2,
    avgCost: 1.5,
    lastPrice: 2,
  };
  assert.equal(marketValue(option), 400);
  assert.equal(unrealizedPnl(option), 100);
});

test("stock positions use a multiplier of 1", () => {
  const stock: Position = {
    symbol: "TEST",
    description: "test",
    assetType: "STK",
    ownerAgent: "B",
    quantity: 10,
    avgCost: 100,
    lastPrice: 95,
  };
  assert.equal(marketValue(stock), 950);
  assert.equal(unrealizedPnl(stock), -50);
});

test("heartbeat staleness uses a 30 minute threshold", () => {
  const snapshot = buildSampleSnapshot(NOW);
  const stale = snapshot.agents.filter((a) => isHeartbeatStale(a, NOW)).map((a) => a.id);
  assert.deepEqual(stale, ["S"]);
  assert.equal(minutesSince(new Date(NOW.getTime() - 41 * 60_000).toISOString(), NOW), 41);
});

test("isSnapshot accepts the sample and rejects malformed payloads", () => {
  assert.equal(isSnapshot(buildSampleSnapshot(NOW)), true);
  assert.equal(isSnapshot({ generatedAt: "x" }), false);
  assert.equal(isSnapshot(null), false);
});
