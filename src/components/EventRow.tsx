import { FILTER_LABEL } from "@/lib/events";
import { formatTime } from "@/lib/format";
import type { LogEvent } from "@/lib/types";

/** One row of the event timeline. Presentational only, no hooks. */
export function EventRow({ event }: { event: LogEvent }) {
  return (
    <li className={`event level-${event.level}`}>
      <time className="event-time" dateTime={event.time}>
        {formatTime(event.time)}
      </time>
      <span className={`badge level-badge-${event.level}`}>{FILTER_LABEL[event.level]}</span>
      <span className="event-agent">Agent {event.agent}</span>
      <span className="event-message">{event.message}</span>
    </li>
  );
}
