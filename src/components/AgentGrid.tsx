import { isHeartbeatStale, minutesSince } from "@/lib/data";
import { formatRelative } from "@/lib/format";
import type { Agent } from "@/lib/types";

const STATUS_LABEL: Record<Agent["status"], string> = {
  running: "Running",
  standby: "Standby",
  shadow: "Shadow",
  paused: "Paused",
  error: "Error",
};

export function AgentGrid({ agents, now }: { agents: Agent[]; now: Date }) {
  return (
    <section className="panel" aria-labelledby="agents-heading">
      <h2 id="agents-heading">Agents</h2>
      <ul className="agent-grid">
        {agents.map((agent) => {
          const stale = isHeartbeatStale(agent, now);
          return (
            <li key={agent.id} className={`agent-card ${stale ? "is-stale" : ""}`}>
              <div className="agent-head">
                <span className="agent-id" aria-hidden="true">
                  {agent.id}
                </span>
                <div className="agent-title">
                  <div className="agent-name">{agent.name}</div>
                  <div className="agent-version">v{agent.version}</div>
                </div>
                <span className={`badge status-${agent.status}`}>{STATUS_LABEL[agent.status]}</span>
              </div>
              <p className="agent-role">{agent.role}</p>
              {agent.note ? <p className="agent-note">{agent.note}</p> : null}
              <div className={`agent-heartbeat ${stale ? "tone-warn" : ""}`}>
                Heartbeat {formatRelative(minutesSince(agent.lastHeartbeat, now))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
