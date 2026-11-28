import { countActiveAlerts } from "@/lib/data";
import { formatMoney, formatSignedMoney } from "@/lib/format";
import type { Snapshot } from "@/lib/types";

export function StatTiles({ snapshot }: { snapshot: Snapshot }) {
  const { account } = snapshot;
  const alerts = countActiveAlerts(snapshot);
  const running = snapshot.agents.filter((a) => a.status === "running").length;

  const tiles = [
    { label: "Net liquidation", value: formatMoney(account.netLiquidation, account.currency) },
    {
      label: "Day P&L",
      value: formatSignedMoney(account.dayPnl, account.currency),
      tone: account.dayPnl >= 0 ? "positive" : "negative",
    },
    { label: "Agents running", value: `${running} / ${snapshot.agents.length}` },
    { label: "Open alerts", value: String(alerts), tone: alerts > 0 ? "warn" : undefined },
  ];

  return (
    <section className="tiles" aria-label="Account overview">
      {tiles.map((t) => (
        <div key={t.label} className="tile">
          <div className="tile-label">{t.label}</div>
          <div className={`tile-value ${t.tone ? `tone-${t.tone}` : ""}`}>{t.value}</div>
        </div>
      ))}
    </section>
  );
}
