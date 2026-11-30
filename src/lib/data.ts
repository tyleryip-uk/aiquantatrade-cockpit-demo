import { buildSampleSnapshot } from "./sample-data";
import type {
  AccountSummary,
  Agent,
  AgentStatus,
  AssetType,
  LogEvent,
  Position,
  Severity,
  Snapshot,
} from "./types";

const STALE_HEARTBEAT_MINUTES = 30;

/**
 * Loads the snapshot the cockpit renders.
 * - DATA_SOURCE=demo (default): bundled sample data, safe for a public site.
 * - DATA_SOURCE=live: fetches a read-only snapshot from the private Tradeporter API.
 *   If the live API is unreachable or returns an unexpected shape, the page
 *   falls back to demo data instead of crashing.
 */
export async function getSnapshot(): Promise<Snapshot> {
  const source = process.env.DATA_SOURCE ?? "demo";
  const url = process.env.LIVE_API_URL;

  if (source !== "live" || !url) {
    return buildSampleSnapshot();
  }

  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/snapshot`, {
      cache: "no-store",
      headers: process.env.LIVE_API_TOKEN
        ? { Authorization: `Bearer ${process.env.LIVE_API_TOKEN}` }
        : undefined,
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`Live API returned ${res.status}`);
    const data: unknown = await res.json();
    if (!isSnapshot(data)) throw new Error("Live API returned an unexpected shape");
    return { ...data, source: "live" };
  } catch (err) {
    console.error(
      "[agent-q] live snapshot failed, using demo data:",
      err instanceof Error ? err.message : String(err),
    );
    return buildSampleSnapshot();
  }
}

// ---- Runtime validation of a snapshot from outside this app ---------------

const AGENT_STATUSES: readonly AgentStatus[] = ["running", "standby", "shadow", "paused", "error"];
const ASSET_TYPES: readonly AssetType[] = ["STK", "ETF", "OPT", "CRYPTO"];
const SEVERITIES: readonly Severity[] = ["info", "warn", "error"];

type Fields = Record<string, unknown>;

function isObject(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

/** True for a currency code that Intl can format, so formatMoney cannot throw. */
export function isSupportedCurrency(value: unknown): value is string {
  if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value)) return false;
  try {
    new Intl.NumberFormat("en-US", { style: "currency", currency: value });
    return true;
  } catch {
    return false;
  }
}

function isAccount(v: unknown): v is AccountSummary {
  return (
    isObject(v) &&
    (v.mode === "PAPER" || v.mode === "LIVE") &&
    isSupportedCurrency(v.currency) &&
    isFiniteNumber(v.netLiquidation) &&
    isFiniteNumber(v.cash) &&
    isFiniteNumber(v.dayPnl)
  );
}

function isAgent(v: unknown): v is Agent {
  return (
    isObject(v) &&
    isString(v.id) &&
    v.id !== "" &&
    isString(v.name) &&
    isString(v.role) &&
    AGENT_STATUSES.includes(v.status as AgentStatus) &&
    isString(v.version) &&
    // A bad heartbeat is allowed through: it is shown as unknown and treated as stale.
    isString(v.lastHeartbeat) &&
    (v.note === undefined || isString(v.note))
  );
}

function isPosition(v: unknown): v is Position {
  return (
    isObject(v) &&
    isString(v.symbol) &&
    isString(v.description) &&
    ASSET_TYPES.includes(v.assetType as AssetType) &&
    isString(v.ownerAgent) &&
    isFiniteNumber(v.quantity) &&
    isFiniteNumber(v.avgCost) &&
    isFiniteNumber(v.lastPrice)
  );
}

function isLogEvent(v: unknown): v is LogEvent {
  return (
    isObject(v) &&
    isIsoDate(v.time) &&
    isString(v.agent) &&
    SEVERITIES.includes(v.level as Severity) &&
    isString(v.message)
  );
}

/**
 * Full runtime check of a snapshot, so a bad payload cannot break the page.
 * Every position must be owned by exactly one known agent, and agent ids must be unique.
 */
export function isSnapshot(value: unknown): value is Snapshot {
  if (!isObject(value)) return false;
  const v = value;
  if (!isIsoDate(v.generatedAt) || !isAccount(v.account)) return false;
  if (!Array.isArray(v.agents) || !v.agents.every(isAgent)) return false;
  if (!Array.isArray(v.positions) || !v.positions.every(isPosition)) return false;
  if (!Array.isArray(v.events) || !v.events.every(isLogEvent)) return false;

  const agentIds = new Set(v.agents.map((a) => a.id));
  if (agentIds.size !== v.agents.length) return false;
  return v.positions.every((p) => agentIds.has(p.ownerAgent));
}

// ---- Derived values used by the UI and the rules engine ------------------

/** Whole minutes since `iso`, never negative. NaN if `iso` is not a valid date. */
export function minutesSince(iso: string, now: Date = new Date()): number {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return Number.NaN;
  return Math.max(0, Math.round((now.getTime() - then) / 60_000));
}

/** A missing or invalid heartbeat counts as stale, so it is never silently hidden. */
export function isHeartbeatStale(agent: Agent, now: Date = new Date()): boolean {
  const minutes = minutesSince(agent.lastHeartbeat, now);
  return !Number.isFinite(minutes) || minutes > STALE_HEARTBEAT_MINUTES;
}

/** Options are quoted per share; one contract covers 100 shares. */
export function contractMultiplier(position: Position): number {
  return position.assetType === "OPT" ? 100 : 1;
}

export function marketValue(position: Position): number {
  return position.quantity * position.lastPrice * contractMultiplier(position);
}

export function unrealizedPnl(position: Position): number {
  return (
    position.quantity * (position.lastPrice - position.avgCost) * contractMultiplier(position)
  );
}

export function countActiveAlerts(snapshot: Snapshot): number {
  return snapshot.events.filter((e) => e.level !== "info").length;
}
