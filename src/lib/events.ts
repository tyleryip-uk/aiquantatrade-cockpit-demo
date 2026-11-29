// Pure helpers for the "Recent events" panel: severity filtering and counts.
import type { LogEvent, Severity } from "./types";

export type EventFilter = "all" | Severity;

/** Display order of the filter buttons. */
export const EVENT_FILTERS: readonly EventFilter[] = ["all", "info", "warn", "error"];

/** Text labels shared by the filter buttons and the event badges. */
export const FILTER_LABEL: Record<EventFilter, string> = {
  all: "All",
  info: "Info",
  warn: "Warning",
  error: "Error",
};

/** Returns the events matching `filter`, preserving input order. Never mutates the input. */
export function filterEvents(events: readonly LogEvent[], filter: EventFilter): LogEvent[] {
  if (filter === "all") return [...events];
  return events.filter((e) => e.level === filter);
}

/** Counts events per level; always returns every key, including zeros. */
export function countByLevel(events: readonly LogEvent[]): Record<EventFilter, number> {
  const counts: Record<EventFilter, number> = { all: 0, info: 0, warn: 0, error: 0 };
  for (const e of events) {
    counts.all += 1;
    counts[e.level] += 1;
  }
  return counts;
}

/** A React key that is unique within a list, even when time and agent repeat. */
export function eventKey(event: LogEvent, index: number): string {
  return `${index}-${event.time}-${event.agent}`;
}
