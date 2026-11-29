import { EventFilterList } from "./EventFilterList";
import { countByLevel } from "@/lib/events";
import type { LogEvent } from "@/lib/types";

export function EventTimeline({ events }: { events: LogEvent[] }) {
  const sorted = [...events].sort((a, b) => b.time.localeCompare(a.time));
  return (
    <section className="panel" aria-labelledby="events-heading">
      <h2 id="events-heading">Recent events</h2>
      <EventFilterList events={sorted} counts={countByLevel(sorted)} />
    </section>
  );
}
