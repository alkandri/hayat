import { useQuery } from "@tanstack/react-query";
import { fetchIncome } from "@/lib/api";
import { fmtVolume, fmtPrice, fmtDate } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { cn } from "@/lib/cn";
import type { IncomeRow } from "@/lib/api";

interface RowDef {
  label: string;
  key: keyof IncomeRow;
  /** format as money volume (B/M) */
  money?: boolean;
  /** format as per-share price */
  per?: boolean;
  /** amber highlight */
  highlight?: boolean;
  /** separator row above */
  sep?: boolean;
}

const ROWS: RowDef[] = [
  { label: "Total Revenue",    key: "total_revenue",                          money: true, highlight: true },
  { label: "Cost of Revenue",  key: "cost_of_revenue",                        money: true },
  { label: "Gross Profit",     key: "gross_profit",                           money: true, highlight: true, sep: true },
  { label: "R&D Expense",      key: "research_and_development_expense",       money: true },
  { label: "SG&A Expense",     key: "selling_general_and_admin_expense",      money: true },
  { label: "Operating Income", key: "operating_income",                       money: true, highlight: true, sep: true },
  { label: "Pre-Tax Income",   key: "total_pre_tax_income",                   money: true },
  { label: "Net Income",       key: "net_income",                             money: true, highlight: true, sep: true },
  { label: "EPS Basic",        key: "basic_earnings_per_share",               per: true },
  { label: "EPS Diluted",      key: "diluted_earnings_per_share",             per: true },
];

/** YoY growth between two values — returns null if either is missing or zero */
function yoy(curr: number | undefined, prev: number | undefined): number | null {
  if (curr == null || prev == null || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

function fmtYoY(pct: number | null): React.ReactNode {
  if (pct == null) return <span className="text-term-muted">—</span>;
  const cls = pct >= 0 ? "up" : "down";
  return <span className={cls}>{pct >= 0 ? "+" : ""}{pct.toFixed(1)}%</span>;
}

export function FA({ symbol }: { symbol: string }) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["income", symbol],
    queryFn: () => fetchIncome(symbol),
  });

  if (isLoading) return <LoadingState label={`Loading financials for ${symbol}…`} />;
  if (error)     return <ErrorPanel error={error} symbol={symbol} />;
  if (data.length === 0) return <DataUnavailable symbol={symbol} message="No income statement data." />;

  // Newest year first
  const sorted = [...data].sort((a, b) => (a.period_ending > b.period_ending ? -1 : 1));

  return (
    <div className="p-3 text-[12px]">
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full grid-data whitespace-nowrap">
          <thead>
            <tr>
              <th className="text-left min-w-[180px]">Line Item (USD)</th>
              {sorted.map((r) => (
                <th key={r.period_ending} className="text-right num">{fmtDate(r.period_ending)}</th>
              ))}
              {/* YoY column — compares newest to previous */}
              {sorted.length >= 2 && (
                <th className="text-right text-term-muted">YoY</th>
              )}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const vals = sorted.map((r) => r[row.key] as number | undefined);
              const newestYoY = sorted.length >= 2 ? yoy(vals[0], vals[1]) : null;

              return (
                <tr key={row.key} className={cn(row.sep && "border-t border-term-border")}>
                  <td className={cn(row.highlight && "text-term-amber font-semibold")}>
                    {row.label}
                  </td>
                  {vals.map((v, i) => (
                    <td
                      key={sorted[i].period_ending}
                      className={cn(
                        "text-right num",
                        row.highlight && "text-term-amber font-semibold",
                        !row.highlight && "text-term-text",
                      )}
                    >
                      {v == null ? "—" : row.per ? fmtPrice(v, 2) : fmtVolume(v)}
                    </td>
                  ))}
                  {sorted.length >= 2 && (
                    <td className="text-right num">{fmtYoY(row.highlight ? newestYoY : null)}</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="sub-header mt-3 flex items-center gap-4">
        <span>SOURCE: YFINANCE VIA OPENBB · ANNUAL PERIODS</span>
        <span>·</span>
        <span>{sorted.length} YEARS · NEWEST FIRST</span>
        <span>·</span>
        <span>YoY = LATEST VS PRIOR YEAR</span>
      </div>
    </div>
  );
}
