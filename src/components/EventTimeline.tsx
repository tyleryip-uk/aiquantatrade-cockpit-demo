import { formatTime } from "@/lib/format";
import type { LogEvent } from "@/lib/types";

const LEVEL_LABEL: Record<LogEvent["level"], string> = {
  info: "Info",
  warn: "Warning",
  error: "Error",
};

export function EventTimeline({ events }: { events: LogEvent[] }) {
  const sorted = [...events].sort((a, b) => b.time.localeCompare(a.time));
  return (
    <section className="panel" aria-labelledby="events-heading">
      <h2 id="events-heading">Recent events</h2>
      <ol className="timeline">
        {sorted.map((e) => (
          <li key={`${e.time}-${e.agent}`} className={`event level-${e.level}`}>
            <time className="event-time" dateTime={e.time}>
              {formatTime(e.time)}
            </time>
            <span className={`badge level-badge-${e.level}`}>{LEVEL_LABEL[e.level]}</span>
            <span className="event-agent">Agent {e.agent}</span>
            <span className="event-message">{e.message}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
