import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchGainers, fetchLosers, fetchMostActive } from "@/lib/api";
import { fmtPrice, fmtPct, fmtVolume } from "@/lib/format";
import { useWorkspace } from "@/store/workspaceStore";
import { LoadingState, ErrorPanel } from "@/components/shared";
import { cn } from "@/lib/cn";

type Kind = "gainers" | "losers" | "active";
const TABS: { id: Kind; label: string }[] = [
  { id: "gainers", label: "Top Gainers" },
  { id: "losers",  label: "Top Losers"  },
  { id: "active",  label: "Most Active" },
];

export function MOV() {
  const [tab, setTab] = useState<Kind>("gainers");
  const openTab       = useWorkspace((s) => s.openTab);

  const { data = [], isLoading, error } = useQuery({
    queryKey: ["movers", tab],
    queryFn: () =>
      tab === "gainers" ? fetchGainers()
      : tab === "losers" ? fetchLosers()
      : fetchMostActive(),
    refetchInterval: 60_000,
  });

  return (
    <div className="h-full flex flex-col">
      {/* Tabs */}
      <div className="flex items-center gap-3 h-8 px-3 border-b border-term-border bg-term-panel2 text-[11px] uppercase tracking-wider">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn("px-2 py-0.5 border",
              tab === t.id
                ? "border-term-amber text-term-amber"
                : "border-transparent text-term-muted hover:text-term-text")}>
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-term-muted">
          <span className="num">{data.length}</span> rows · YFINANCE · 60s refresh
        </span>
      </div>

      <div className="flex-1 overflow-auto scroll-thin">
        {isLoading && <LoadingState label="Loading market movers…" />}
        {error     && <ErrorPanel error={error} />}
        {!isLoading && !error && data.length > 0 && (
          <table className="w-full text-[12px] grid-data">
            <thead>
              <tr>
                <th>#</th>
                <th>Symbol</th>
                <th>Name</th>
                <th className="text-right">Price</th>
                <th className="text-right">Change</th>
                <th className="text-right">Chg %</th>
                <th className="text-right">Volume</th>
                <th className="text-right">Mkt Cap</th>
                <th className="text-right">P/E Fwd</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 100).map((m, i) => {
                // OpenBB returns percent_change as decimal (0.05 = 5%)
                const dir = m.percent_change >= 0 ? "up" : "down";
                return (
                  <tr
                    key={m.symbol}
                    className="cursor-pointer"
                    onClick={() => openTab("INTEL", m.symbol)}
                    title={`Open INTEL for ${m.symbol}`}
                  >
                    <td className="text-term-muted num">{i + 1}</td>
                    <td className="num text-term-amber font-semibold">{m.symbol}</td>
                    <td className="truncate max-w-[240px] text-term-heading">{m.name}</td>
                    <td className="num text-right">{fmtPrice(m.price)}</td>
                    <td className={cn("num text-right", dir === "up" ? "up" : "down")}>
                      {(m.change >= 0 ? "+" : "") + fmtPrice(Math.abs(m.change))}
                    </td>
                    <td className={cn("num text-right", dir === "up" ? "up" : "down")}>
                      {fmtPct(m.percent_change * 100)}
                    </td>
                    <td className="num text-right text-term-muted">{fmtVolume(m.volume)}</td>
                    <td className="num text-right text-term-muted">{fmtVolume(m.market_cap)}</td>
                    <td className="num text-right text-term-muted">{m.pe_forward?.toFixed(1) ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <div className="px-3 py-1 border-t border-term-border sub-header">
        CLICK A ROW → OPEN INTEL
      </div>
    </div>
  );
}
