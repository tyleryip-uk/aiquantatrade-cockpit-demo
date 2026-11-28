import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSampleSnapshot } from "./sample-data";
import {
  buildUserPrompt,
  containsTradingAdvice,
  parseHealthSummary,
  summariseWithRules,
} from "./summary";
import type { HealthSummary, Snapshot } from "./types";

const NOW = new Date("2026-11-28T15:00:00Z");

function healthySnapshot(): Snapshot {
  const s = buildSampleSnapshot(NOW);
  return {
    ...s,
    events: s.events.filter((e) => e.level === "info"),
    agents: s.agents.map((a) => ({ ...a, lastHeartbeat: NOW.toISOString() })),
  };
}

test("rules engine reports healthy when there are no warnings, errors or stale agents", () => {
  const summary = summariseWithRules(healthySnapshot(), NOW);
  assert.equal(summary.overallStatus, "healthy");
  assert.equal(summary.issues.length, 0);
  assert.equal(summary.nextActions.length, 1);
});

test("rules engine flags errors as critical and sorts high severity first", () => {
  const summary = summariseWithRules(buildSampleSnapshot(NOW), NOW);
  assert.equal(summary.overallStatus, "critical");
  assert.equal(summary.issues[0]?.severity, "high");
  assert.equal(summary.issues[0]?.agentId, "C");
});

test("rules engine does not report the same stale heartbeat twice", () => {
  const summary = summariseWithRules(buildSampleSnapshot(NOW), NOW);
  const heartbeatIssuesForS = summary.issues.filter(
    (i) => i.agentId === "S" && /heartbeat/i.test(i.title),
  );
  assert.equal(heartbeatIssuesForS.length, 1);
});

test("rules engine detects a stale heartbeat even without a log warning", () => {
  const s = healthySnapshot();
  s.agents[0] = { ...s.agents[0]!, lastHeartbeat: new Date(NOW.getTime() - 90 * 60_000).toISOString() };
  const summary = summariseWithRules(s, NOW);
  assert.equal(summary.overallStatus, "degraded");
  assert.match(summary.issues[0]!.title, /No heartbeat for 90 minutes/);
});

test("parseHealthSummary accepts a valid structured summary", () => {
  const parsed = parseHealthSummary({
    overallStatus: "degraded",
    headline: "One agent needs attention.",
    issues: [{ severity: "medium", agentId: "S", title: "Late heartbeat", recommendation: "Restart" }],
    nextActions: ["Restart Agent S", 42],
  });
  assert.equal(parsed.issues.length, 1);
  assert.deepEqual(parsed.nextActions, ["Restart Agent S"]);
});

test("parseHealthSummary rejects invalid status and malformed issues", () => {
  assert.throws(() =>
    parseHealthSummary({ overallStatus: "fine", headline: "x", issues: [], nextActions: [] }),
  );
  assert.throws(() =>
    parseHealthSummary({
      overallStatus: "healthy",
      headline: "x",
      issues: [{ severity: "urgent", agentId: "A", title: "t", recommendation: "r" }],
      nextActions: [],
    }),
  );
  assert.throws(() => parseHealthSummary(null));
});

test("prompt wraps the snapshot as data and includes the operator question", () => {
  const prompt = buildUserPrompt(buildSampleSnapshot(NOW), "  Is anything unprotected?  ");
  assert.match(prompt, /^Operator question: Is anything unprotected\?/);
  assert.match(prompt, /<snapshot>[\s\S]*<\/snapshot>$/);
});

function summaryWith(text: string): HealthSummary {
  return {
    overallStatus: "degraded",
    headline: "One issue needs attention.",
    issues: [{ severity: "medium", agentId: "C", title: "Issue", recommendation: text }],
    nextActions: [],
  };
}

test("advice guard blocks trading and parameter advice", () => {
  const blocked = [
    "Sell 2 contracts of the short put to reduce risk.",
    "Buy more SPY while it is cheap.",
    "Tighten the stop-loss to 5%.",
    "Increase position size on Agent B.",
    "Close the position before the open.",
    "Roll the spread to next month.",
    "Take profit on MSFT today.",
  ];
  for (const text of blocked) {
    assert.equal(containsTradingAdvice(summaryWith(text)), true, `should block: ${text}`);
  }
});

test("advice guard allows operational checks", () => {
  const allowed = [
    "Check the agent's latest log and confirm the position is protected.",
    "Confirm the protective order is active at the broker.",
    "Restart the scheduled job for Agent S and watch the next heartbeat.",
    "Check the backup market-data provider is still responding.",
  ];
  for (const text of allowed) {
    assert.equal(containsTradingAdvice(summaryWith(text)), false, `should allow: ${text}`);
  }
});

test("the rules engine's own output never trips the advice guard", () => {
  assert.equal(containsTradingAdvice(summariseWithRules(buildSampleSnapshot(NOW), NOW)), false);
});
