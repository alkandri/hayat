import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHistorical, type Candle } from "@/lib/api";
import { fmtPrice, fmtVolume, fmtDate, fmtPct } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { exportCsv, exportExcel, type ExportColumn } from "@/lib/export";
import { cn } from "@/lib/cn";
import { Download } from "lucide-react";

const RANGES = [
  { label: "1M", days: 30  },
  { label: "3M", days: 90  },
  { label: "6M", days: 180 },
  { label: "1Y", days: 365 },
  { label: "5Y", days: 365 * 5 },
];

// Augmented row: includes computed change %
interface HpRow extends Candle { change_pct?: number }

const HP_COLUMNS: ExportColumn<HpRow>[] = [
  { key: "date",       label: "Date"       },
  { key: "open",       label: "Open"       },
  { key: "high",       label: "High"       },
  { key: "low",        label: "Low"        },
  { key: "close",      label: "Close"      },
  { key: "change_pct", label: "Change %"   },
  { key: "volume",     label: "Volume"     },
];

export function HP({ symbol }: { symbol: string }) {
  const [range, setRange] = useState(RANGES[1]);
  const start = new Date(Date.now() - range.days * 864e5).toISOString().slice(0, 10);

  const { data = [], isLoading, error } = useQuery({
    queryKey: ["historical-table", symbol, range.label],
    queryFn: () => fetchHistorical(symbol, { start_date: start }),
  });

  const sorted: HpRow[] = [...data]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((r, i, arr) => {
      const prev = arr[i + 1];
      return { ...r, change_pct: prev ? +((r.close - prev.close) / prev.close * 100).toFixed(4) : undefined };
    });

  const basename = `HP_${symbol}_${range.label}`;

  if (error) return <ErrorPanel error={error} symbol={symbol} />;

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-4 px-3 h-8 border-b border-term-border bg-term-panel2 text-[11px] uppercase tracking-wider">
        <span className="text-term-amber">RANGE</span>
        {RANGES.map((r) => (
          <button key={r.label} onClick={() => setRange(r)}
            className={cn("px-1 py-0.5 border",
              r.label === range.label
                ? "border-term-amber text-term-amber"
                : "border-transparent text-term-muted hover:text-term-text")}>
            {r.label}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-2">
          <span className="text-term-muted num">{sorted.length} rows</span>
          {/* Export buttons — only shown when data is ready */}
          {sorted.length > 0 && (
            <>
              <button
                title="Export CSV"
                onClick={() => exportCsv(sorted, HP_COLUMNS, basename)}
                className="flex items-center gap-1 px-2 py-0.5 border border-term-borderSoft text-term-muted hover:border-term-amber hover:text-term-amber transition-colors">
                <Download size={10} />CSV
              </button>
              <button
                title="Export Excel"
                onClick={() => exportExcel(sorted, HP_COLUMNS, basename)}
                className="flex items-center gap-1 px-2 py-0.5 border border-term-borderSoft text-term-muted hover:border-term-amber hover:text-term-amber transition-colors">
                <Download size={10} />XLS
              </button>
            </>
          )}
        </span>
      </div>

      <div className="flex-1 overflow-auto scroll-thin">
        {isLoading && <LoadingState label={`Loading price history for ${symbol}…`} />}
        {!isLoading && sorted.length === 0 && (
          <DataUnavailable symbol={symbol} message="No historical price data in this range." />
        )}
        {!isLoading && sorted.length > 0 && (
          <table className="w-full text-[12px] grid-data">
            <thead>
              <tr>
                <th>Date</th>
                <th className="text-right">Open</th>
                <th className="text-right">High</th>
                <th className="text-right">Low</th>
                <th className="text-right">Close</th>
                <th className="text-right">Δ %</th>
                <th className="text-right">Volume</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.date}>
                  <td className="num">{fmtDate(r.date)}</td>
                  <td className="num text-right">{fmtPrice(r.open)}</td>
                  <td className="num text-right up">{fmtPrice(r.high)}</td>
                  <td className="num text-right down">{fmtPrice(r.low)}</td>
                  <td className="num text-right text-term-heading">{fmtPrice(r.close)}</td>
                  <td className={cn("num text-right",
                    r.change_pct != null && (r.change_pct >= 0 ? "up" : "down"))}>
                    {fmtPct(r.change_pct)}
                  </td>
                  <td className="num text-right text-term-muted">{fmtVolume(r.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
