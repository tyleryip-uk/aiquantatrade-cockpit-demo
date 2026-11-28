import type { Snapshot } from "./types";

// Demo data for the public deployment.
// Agent letters and roles mirror the real system; every number, position,
// timestamp and event below is illustrative and does not come from a real account.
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
        name: "Premarket Logger",
        role: "Records the pre-market stock universe and news each morning",
        status: "running",
        version: "2.3",
        lastHeartbeat: minutesAgo(now, 2),
      },
      {
        id: "B",
        name: "Stock Execution",
        role: "Stock execution framework that runs validated signal plug-ins",
        status: "running",
        version: "4.7",
        lastHeartbeat: minutesAgo(now, 3),
        note: "Paper trading; signals are separate plug-ins",
      },
      {
        id: "C",
        name: "Options Execution",
        role: "Options execution framework for a defined-risk index strategy",
        status: "running",
        version: "3.6",
        lastHeartbeat: minutesAgo(now, 3),
        note: "Paper trading with broker-side protection",
      },
      {
        id: "D",
        name: "Crypto Paper Trader",
        role: "Bitcoin scenario engine with its own paper ledger",
        status: "running",
        version: "2.0",
        lastHeartbeat: minutesAgo(now, 6),
        note: "Paper only: no exchange orders",
      },
      {
        id: "F",
        name: "Drop Monitor",
        role: "Intraday sharp-drop alerts and event ledger",
        status: "running",
        version: "1.0",
        lastHeartbeat: minutesAgo(now, 4),
      },
      {
        id: "I",
        name: "Index Core DCA",
        role: "Monthly dollar-cost averaging into a broad index ETF",
        status: "running",
        version: "1.2",
        lastHeartbeat: minutesAgo(now, 9),
      },
      {
        id: "M",
        name: "Quarterly Rebalancer",
        role: "Quarterly portfolio rebalance for a forward-tested stock basket",
        status: "shadow",
        version: "1.0",
        lastHeartbeat: minutesAgo(now, 12),
        note: "Dry run until the first quarterly rebalance",
      },
      {
        id: "P",
        name: "Gap Event Ledger",
        role: "Records overnight gap events each evening for future research",
        status: "running",
        version: "2.3",
        lastHeartbeat: minutesAgo(now, 15),
      },
      {
        id: "S",
        name: "Shadow Tracker",
        role: "Forward-tests an options strategy against real quotes without orders",
        status: "shadow",
        version: "1.2",
        lastHeartbeat: minutesAgo(now, 41),
        note: "Heartbeat older than expected",
      },
      {
        id: "Q",
        name: "Agent Q Diagnostics",
        role: "Health checks, Telegram alerts and on-demand diagnostics",
        status: "running",
        version: "2.2",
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
        symbol: "SPY 20261218 P590",
        description: "SPY Dec 18 '26 590 Put (short leg)",
        assetType: "OPT",
        ownerAgent: "C",
        quantity: -2,
        avgCost: 4.1,
        lastPrice: 3.65,
      },
      {
        symbol: "SPY 20261218 P580",
        description: "SPY Dec 18 '26 580 Put (long leg)",
        assetType: "OPT",
        ownerAgent: "C",
        quantity: 2,
        avgCost: 2.6,
        lastPrice: 2.3,
      },
    ],
    events: [
      {
        time: minutesAgo(now, 1),
        agent: "Q",
        level: "info",
        message: "Health check passed for 9 of 10 agents",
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
        message: "Reconciliation: 1 stock position matched; 2 option legs skipped (owned by Agent C)",
      },
      {
        time: minutesAgo(now, 48),
        agent: "C",
        level: "error",
        message: "Broker rejected protective stop re-attach for SPY put spread (status: Inactive); retry scheduled",
      },
      {
        time: minutesAgo(now, 63),
        agent: "F",
        level: "info",
        message: "Sharp-drop alert: MSFT -4.1% intraday; event logged",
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
