import type { Snapshot } from "./types";

// Demo data for the public deployment.
// All figures are illustrative and do not come from a real account.
// Timestamps are generated relative to "now" so the demo always looks current.

function minutesAgo(now: Date, minutes: number): string {
  return new Date(now.getTime() - minutes * 60_000).toISOString();
}

export function buildSampleSnapshot(now: Date = new Date()): Snapshot {
  return {
    generatedAt: now.toISOString(),
    source: "demo",
    account: {
      mode: "PAPER",
      currency: "USD",
      netLiquidation: 103_482.17,
      cash: 61_905.4,
      dayPnl: 412.55,
    },
    agents: [
      {
        id: "A",
        name: "Premarket Scanner",
        role: "Builds the daily stock watchlist before the open",
        status: "running",
        version: "5.2",
        lastHeartbeat: minutesAgo(now, 2),
      },
      {
        id: "B",
        name: "Swing Execution",
        role: "Stock swing-trading execution framework",
        status: "standby",
        version: "4.0",
        lastHeartbeat: minutesAgo(now, 3),
        note: "No signal plugged in: no new entries until a strategy passes research",
      },
      {
        id: "C",
        name: "Options Execution",
        role: "Options execution framework with broker-side stops",
        status: "standby",
        version: "3.0",
        lastHeartbeat: minutesAgo(now, 3),
        note: "Standby: execution checks only",
      },
      {
        id: "D",
        name: "Crypto Monitor",
        role: "Bitcoin trend monitoring",
        status: "shadow",
        version: "1.1",
        lastHeartbeat: minutesAgo(now, 6),
        note: "Shadow mode: logs decisions, places no orders",
      },
      {
        id: "E",
        name: "Options Flow Research",
        role: "Options-specific premarket research and whitelist",
        status: "running",
        version: "2.3",
        lastHeartbeat: minutesAgo(now, 4),
      },
      {
        id: "I",
        name: "Index Core DCA",
        role: "Monthly dollar-cost averaging into a broad index ETF",
        status: "running",
        version: "1.4",
        lastHeartbeat: minutesAgo(now, 9),
      },
      {
        id: "S",
        name: "Shadow Put Spread",
        role: "Forward-tests an index put credit spread without orders",
        status: "shadow",
        version: "1.2",
        lastHeartbeat: minutesAgo(now, 41),
        note: "Heartbeat older than expected",
      },
      {
        id: "Q",
        name: "Agent Q Diagnostics",
        role: "Health checks, alerts and this cockpit",
        status: "running",
        version: "2.1",
        lastHeartbeat: minutesAgo(now, 1),
      },
    ],
    positions: [
      {
        symbol: "SPY",
        description: "SPDR S&P 500 ETF",
        assetType: "ETF",
        ownerAgent: "I",
        quantity: 62,
        avgCost: 598.4,
        lastPrice: 606.85,
      },
      {
        symbol: "MSFT",
        description: "Microsoft Corp",
        assetType: "STK",
        ownerAgent: "B",
        quantity: 15,
        avgCost: 421.1,
        lastPrice: 418.32,
      },
      {
        symbol: "AAPL 20261218 C230",
        description: "AAPL Dec 18 '26 230 Call",
        assetType: "OPT",
        ownerAgent: "C",
        quantity: 2,
        avgCost: 6.35,
        lastPrice: 7.1,
      },
    ],
    events: [
      {
        time: minutesAgo(now, 1),
        agent: "Q",
        level: "info",
        message: "Health check passed for 7 of 8 agents",
      },
      {
        time: minutesAgo(now, 12),
        agent: "S",
        level: "warn",
        message: "Heartbeat late: last update 41 minutes ago (expected every 15)",
      },
      {
        time: minutesAgo(now, 25),
        agent: "B",
        level: "info",
        message: "Reconciliation: 1 stock position matched; 1 option position skipped (owned by Agent C)",
      },
      {
        time: minutesAgo(now, 48),
        agent: "C",
        level: "error",
        message: "Broker rejected stop-loss re-attach for AAPL option (status: Inactive); retry scheduled",
      },
      {
        time: minutesAgo(now, 63),
        agent: "E",
        level: "info",
        message: "Options whitelist published: 9 symbols",
      },
      {
        time: minutesAgo(now, 95),
        agent: "A",
        level: "warn",
        message: "Primary market-data feed timed out; switched to backup provider",
      },
      {
        time: minutesAgo(now, 140),
        agent: "I",
        level: "info",
        message: "Monthly DCA order filled: 11 shares SPY",
      },
    ],
  };
}
