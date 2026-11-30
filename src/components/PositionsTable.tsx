import { marketValue, unrealizedPnl } from "@/lib/data";
import { formatMoney, formatSignedMoney } from "@/lib/format";
import type { Position } from "@/lib/types";

export function PositionsTable({ positions, currency }: { positions: Position[]; currency: string }) {
  return (
    <section className="panel" aria-labelledby="positions-heading">
      <h2 id="positions-heading">Positions</h2>
      {positions.length === 0 ? (
        <p className="muted">No open positions.</p>
      ) : (
        <div
          className="table-wrap"
          // Focusable so keyboard users can scroll the table sideways on narrow screens.
          tabIndex={0}
          role="region"
          aria-labelledby="positions-heading"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Symbol</th>
                <th scope="col">Type</th>
                <th scope="col">Owner</th>
                <th scope="col" className="num">
                  Qty
                </th>
                <th scope="col" className="num">
                  Market value
                </th>
                <th scope="col" className="num">
                  Unrealised P&amp;L
                </th>
              </tr>
            </thead>
            <tbody>
              {positions.map((p) => {
                const pnl = unrealizedPnl(p);
                return (
                  <tr key={`${p.ownerAgent}-${p.symbol}`}>
                    <td>
                      <div className="symbol">{p.symbol}</div>
                      <div className="muted small">{p.description}</div>
                    </td>
                    <td>
                      <span className="chip">{p.assetType}</span>
                    </td>
                    <td>Agent {p.ownerAgent}</td>
                    <td className="num">{p.quantity}</td>
                    <td className="num">{formatMoney(marketValue(p), currency)}</td>
                    <td className={`num ${pnl >= 0 ? "tone-positive" : "tone-negative"}`}>
                      {formatSignedMoney(pnl, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted small">
        Each position is reconciled only by the agent that owns it, so agents sharing one broker
        account never absorb each other&apos;s positions.
      </p>
    </section>
  );
}
