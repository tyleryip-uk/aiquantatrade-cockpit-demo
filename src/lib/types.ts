// Shared domain types for the AIQuantaTrade Cockpit Demo.
// Everything the UI shows comes from a single read-only Snapshot.

export type AgentStatus = "running" | "standby" | "shadow" | "paused" | "error";

export interface Agent {
  id: string; // single letter, e.g. "A"
  name: string;
  role: string;
  status: AgentStatus;
  version: string;
  lastHeartbeat: string; // ISO timestamp
  note?: string;
}

export type AssetType = "STK" | "ETF" | "OPT" | "CRYPTO";

export interface Position {
  symbol: string;
  description: string;
  assetType: AssetType;
  ownerAgent: string; // agent id that opened and reconciles this position
  quantity: number;
  avgCost: number;
  lastPrice: number;
}

export type Severity = "info" | "warn" | "error";

export interface LogEvent {
  time: string; // ISO timestamp
  agent: string;
  level: Severity;
  message: string;
}

export interface AccountSummary {
  mode: "PAPER" | "LIVE";
  currency: string;
  netLiquidation: number;
  cash: number;
  dayPnl: number;
}

export interface Snapshot {
  generatedAt: string;
  source: "demo" | "live";
  account: AccountSummary;
  agents: Agent[];
  positions: Position[];
  events: LogEvent[];
}

// ---- Structured health summary returned by "Ask Agent Q" -----------------

export type OverallStatus = "healthy" | "degraded" | "critical";
export type IssueSeverity = "low" | "medium" | "high";

export interface HealthIssue {
  severity: IssueSeverity;
  agentId: string;
  title: string;
  recommendation: string;
}

export interface HealthSummary {
  overallStatus: OverallStatus;
  headline: string;
  issues: HealthIssue[];
  nextActions: string[];
}

export interface SummaryResponse {
  source: "claude" | "rules" | "rules-fallback";
  generatedAt: string;
  summary: HealthSummary;
  note?: string;
}
