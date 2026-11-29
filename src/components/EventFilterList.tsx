"use client";

import { useState } from "react";
import { EventRow } from "./EventRow";
import { EVENT_FILTERS, eventKey, filterEvents, FILTER_LABEL, type EventFilter } from "@/lib/events";
import type { LogEvent } from "@/lib/types";

/** Severity filter buttons plus the filtered list. The only stateful part of the events panel. */
export function EventFilterList({
  events,
  counts,
}: {
  events: LogEvent[];
  counts: Record<EventFilter, number>;
}) {
  const [active, setActive] = useState<EventFilter>("all");
  const visible = filterEvents(events, active);

  return (
    <>
      <div role="group" aria-label="Filter events by level" className="event-filters">
        {EVENT_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className="filter-button"
            aria-pressed={active === f}
            onClick={() => setActive(f)}
          >
            {FILTER_LABEL[f]} <span className="filter-count">{counts[f]}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {visible.length} of {events.length} events
      </p>

      {visible.length === 0 ? (
        <p className="muted small">No {FILTER_LABEL[active].toLowerCase()} events.</p>
      ) : (
        <ol className="timeline">
          {visible.map((e, i) => (
            <EventRow key={eventKey(e, i)} event={e} />
          ))}
        </ol>
      )}
    </>
  );
}
