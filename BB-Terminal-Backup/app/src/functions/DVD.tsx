import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchDividends, type Dividend } from "@/lib/api";
import { fmtPrice, fmtDate } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { exportCsv, exportExcel, type ExportColumn } from "@/lib/export";
import { Download } from "lucide-react";

interface AnnualRow { year: string; total: number; count: number }

const DIV_COLUMNS: ExportColumn<Dividend>[] = [
  { key: "ex_dividend_date", label: "Ex-Dividend Date" },
  { key: "amount",           label: "Amount / Share"   },
];

const ANNUAL_COLUMNS: ExportColumn<AnnualRow>[] = [
  { key: "year",  label: "Year"             },
  { key: "total", label: "Total / Share"    },
  { key: "count", label: "Payment Count"    },
];

export function DVD({ symbol }: { symbol: string }) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["dividends", symbol],
    queryFn: () => fetchDividends(symbol),
  });

  const sorted = useMemo(
    () => [...data].sort((a, b) => (a.ex_dividend_date > b.ex_dividend_date ? -1 : 1)),
    [data]
  );

  const annual = useMemo<AnnualRow[]>(() => {
    const byYear: Record<string, number> = {};
    for (const d of sorted) {
      const y = d.ex_dividend_date.slice(0, 4);
      byYear[y] = (byYear[y] ?? 0) + d.amount;
    }
    return Object.entries(byYear)
      .sort((a, b) => (a[0] > b[0] ? -1 : 1))
      .map(([year, total]) => ({
        year,
        total: +total.toFixed(4),
        count: sorted.filter((d) => d.ex_dividend_date.startsWith(year)).length,
      }));
  }, [sorted]);

  if (isLoading) return <LoadingState label={`Loading dividends for ${symbol}…`} />;
  if (error)     return <ErrorPanel error={error} symbol={symbol} />;
  if (sorted.length === 0) return (
    <DataUnavailable symbol={symbol} message="No dividend history found. This security may not pay dividends." />
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 p-3 text-[12px] h-full">
      {/* All payments */}
      <div className="flex flex-col min-h-0">
        <div className="flex items-center mb-1 gap-2">
          <span className="sub-header">ALL PAYMENTS ({sorted.length})</span>
          <div className="ml-auto flex gap-1">
            <button
              title="Export CSV"
              onClick={() => exportCsv(sorted, DIV_COLUMNS, `DVD_${symbol}_payments`)}
              className="flex items-center gap-1 px-1.5 py-0.5 border border-term-borderSoft text-term-muted text-[10px] uppercase hover:border-term-amber hover:text-term-amber transition-colors">
              <Download size={9} />CSV
            </button>
            <button
              title="Export Excel"
              onClick={() => exportExcel(sorted, DIV_COLUMNS, `DVD_${symbol}_payments`)}
              className="flex items-center gap-1 px-1.5 py-0.5 border border-term-borderSoft text-term-muted text-[10px] uppercase hover:border-term-amber hover:text-term-amber transition-colors">
              <Download size={9} />XLS
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto scroll-thin border border-term-border">
          <table className="w-full grid-data">
            <thead>
              <tr>
                <th>Ex-Date</th>
                <th className="text-right">Amount / Share</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((d, i) => (
                <tr key={d.ex_dividend_date + i}>
                  <td className="num">{fmtDate(d.ex_dividend_date)}</td>
                  <td className="num text-right text-term-amber">{fmtPrice(d.amount, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Annual totals */}
      <div className="flex flex-col min-h-0">
        <div className="flex items-center mb-1 gap-2">
          <span className="sub-header">ANNUAL TOTALS</span>
          <div className="ml-auto flex gap-1">
            <button
              title="Export CSV"
              onClick={() => exportCsv(annual, ANNUAL_COLUMNS, `DVD_${symbol}_annual`)}
              className="flex items-center gap-1 px-1.5 py-0.5 border border-term-borderSoft text-term-muted text-[10px] uppercase hover:border-term-amber hover:text-term-amber transition-colors">
              <Download size={9} />CSV
            </button>
            <button
              title="Export Excel"
              onClick={() => exportExcel(annual, ANNUAL_COLUMNS, `DVD_${symbol}_annual`)}
              className="flex items-center gap-1 px-1.5 py-0.5 border border-term-borderSoft text-term-muted text-[10px] uppercase hover:border-term-amber hover:text-term-amber transition-colors">
              <Download size={9} />XLS
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto scroll-thin border border-term-border">
          <table className="w-full grid-data">
            <thead>
              <tr>
                <th>Year</th>
                <th className="text-right">Total / Share</th>
                <th className="text-right">Payments</th>
              </tr>
            </thead>
            <tbody>
              {annual.map(({ year, total, count }) => (
                <tr key={year}>
                  <td className="num">{year}</td>
                  <td className="num text-right text-term-heading">{fmtPrice(total, 4)}</td>
                  <td className="num text-right text-term-muted">{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
