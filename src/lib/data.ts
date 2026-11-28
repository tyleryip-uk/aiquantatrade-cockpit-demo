import { buildSampleSnapshot } from "./sample-data";
import type { Agent, Position, Snapshot } from "./types";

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
    console.error("[agent-q] live snapshot failed, using demo data:", err);
    return buildSampleSnapshot();
  }
}

/** Minimal runtime check so a bad payload cannot break the page. */
export function isSnapshot(value: unknown): value is Snapshot {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.generatedAt === "string" &&
    typeof v.account === "object" &&
    v.account !== null &&
    Array.isArray(v.agents) &&
    Array.isArray(v.positions) &&
    Array.isArray(v.events)
  );
}

// ---- Derived values used by the UI and the rules engine ------------------

export function minutesSince(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000));
}

export function isHeartbeatStale(agent: Agent, now: Date = new Date()): boolean {
  return minutesSince(agent.lastHeartbeat, now) > STALE_HEARTBEAT_MINUTES;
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
