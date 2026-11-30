import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isHeartbeatStale,
  isSnapshot,
  isSupportedCurrency,
  marketValue,
  minutesSince,
  unrealizedPnl,
} from "./data";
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

test("isSnapshot rejects bad nested values that would break the page", () => {
  const bad: Array<[string, (s: ReturnType<typeof buildSampleSnapshot>) => void]> = [
    ["unknown agent status", (s) => ((s.agents[0] as { status: string }).status = "sleeping")],
    ["unknown event level", (s) => ((s.events[0] as { level: string }).level = "fatal")],
    ["invalid event time", (s) => (s.events[0]!.time = "yesterday")],
    ["non-numeric quantity", (s) => ((s.positions[0] as { quantity: unknown }).quantity = "62")],
    ["infinite price", (s) => (s.positions[0]!.lastPrice = Number.POSITIVE_INFINITY)],
    ["unknown asset type", (s) => ((s.positions[0] as { assetType: string }).assetType = "BOND")],
    ["invalid currency", (s) => (s.account.currency = "usd")],
    ["unknown account mode", (s) => ((s.account as { mode: string }).mode = "TEST")],
    ["position owned by an unknown agent", (s) => (s.positions[0]!.ownerAgent = "Z")],
    ["duplicate agent ids", (s) => (s.agents[1]!.id = s.agents[0]!.id)],
    ["null agent", (s) => ((s.agents as unknown[])[0] = null)],
    ["invalid generatedAt", (s) => (s.generatedAt = "now")],
  ];
  for (const [label, mutate] of bad) {
    const s = buildSampleSnapshot(NOW);
    mutate(s);
    assert.equal(isSnapshot(s), false, `should reject: ${label}`);
  }
});

test("isSnapshot allows an invalid heartbeat, which is then treated as stale", () => {
  const s = buildSampleSnapshot(NOW);
  s.agents[0]!.lastHeartbeat = "not a date";
  assert.equal(isSnapshot(s), true);
  assert.equal(Number.isNaN(minutesSince("not a date", NOW)), true);
  assert.equal(isHeartbeatStale(s.agents[0]!, NOW), true);
});

test("isSupportedCurrency accepts ISO codes Intl can format", () => {
  assert.equal(isSupportedCurrency("USD"), true);
  assert.equal(isSupportedCurrency("GBP"), true);
  assert.equal(isSupportedCurrency("usd"), false);
  assert.equal(isSupportedCurrency("DOLLARS"), false);
  assert.equal(isSupportedCurrency(undefined), false);
});
