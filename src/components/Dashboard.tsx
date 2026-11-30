import { AgentGrid } from "./AgentGrid";
import { AskAgentQ } from "./AskAgentQ";
import { AutoRefresh } from "./AutoRefresh";
import { EventTimeline } from "./EventTimeline";
import { PositionsTable } from "./PositionsTable";
import { StatTiles } from "./StatTiles";
import type { Snapshot, SummaryResponse } from "@/lib/types";

/** The whole cockpit page, kept framework-agnostic so it can be previewed and tested outside Next.js. */
export function Dashboard({
  snapshot,
  now,
  initialSummary,
}: {
  snapshot: Snapshot;
  now: Date;
  initialSummary?: SummaryResponse;
}) {
  const isDemo = snapshot.source === "demo";
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            AQ
          </span>
          <div>
            <h1>AIQuantaTrade Cockpit Demo</h1>
            <p className="muted small">
              Read-only monitoring · {isDemo ? "sample data" : "live data"}
            </p>
          </div>
        </div>
        <div className="topbar-meta">
          <span className={`badge ${isDemo ? "mode-demo" : "mode-live"}`}>
            {isDemo ? "Demo data" : "Live"} · {snapshot.account.mode}
          </span>
          <AutoRefresh generatedAt={snapshot.generatedAt} />
        </div>
      </header>

      {isDemo ? (
        <p className="demo-banner">
          Demo on sample data: a React and TypeScript version of my trading system&apos;s monitoring
          cockpit. The real one is a private Python service on my home server and is not connected
          to this site.
        </p>
      ) : null}

      <main className="content">
        <StatTiles snapshot={snapshot} />
        <div className="columns">
          <div className="col-main">
            <AgentGrid agents={snapshot.agents} now={now} />
            <PositionsTable positions={snapshot.positions} currency={snapshot.account.currency} />
          </div>
          <div className="col-side">
            <AskAgentQ initialResponse={initialSummary} />
            <EventTimeline events={snapshot.events} />
          </div>
        </div>
      </main>

      <footer className="footer muted small">
        Built with Next.js, React and TypeScript, developed with Claude Code. No orders can be
        placed from this interface.
      </footer>
    </div>
  );
}
