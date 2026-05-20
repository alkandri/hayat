import { useQuery } from "@tanstack/react-query";
import { fetchMetrics, fetchQuote } from "@/lib/api";
import { fmtPrice, fmtVolume, fmtPctFromDecimal, fmtPct } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { cn } from "@/lib/cn";

type Group = { title: string; rows: { label: string; val: React.ReactNode; tone?: "up"|"down"|"amber" }[] };

function fmtMultiple(v: number | undefined): string {
  return v != null ? v.toFixed(2) + "x" : "—";
}
function fmtRatio(v: number | undefined): string {
  return v != null ? v.toFixed(2) : "—";
}
function tone(v: number | undefined, goodHigh = true): "up" | "down" | undefined {
  if (v == null) return undefined;
  return (v > 0) === goodHigh ? "up" : "down";
}

export function KEY({ symbol }: { symbol: string }) {
  const metricsQ = useQuery({ queryKey: ["metrics", symbol], queryFn: () => fetchMetrics(symbol) });
  const quoteQ   = useQuery({ queryKey: ["quote",   symbol], queryFn: () => fetchMetrics(symbol) });

  const m = metricsQ.data;

  if (metricsQ.isLoading) return <LoadingState label={`Loading ratios for ${symbol}…`} />;
  if (metricsQ.error)     return <ErrorPanel error={metricsQ.error} symbol={symbol} />;
  if (!m)                 return <DataUnavailable symbol={symbol} message="No metrics available." />;

  const groups: Group[] = [
    {
      title: "Valuation",
      rows: [
        { label: "Market Cap",         val: fmtVolume(m.market_cap) },
        { label: "Enterprise Value",   val: fmtVolume(m.enterprise_value) },
        { label: "P/E (TTM)",          val: m.pe_ratio != null ? (m.pe_ratio < 0 ? <span className="down">{m.pe_ratio.toFixed(2)}x</span> : m.pe_ratio.toFixed(2) + "x") : "—" },
        { label: "P/E Forward",        val: m.forward_pe != null ? m.forward_pe.toFixed(2) + "x" : "—" },
        { label: "PEG Ratio",          val: m.peg_ratio != null ? (
            <span className={m.peg_ratio < 1 ? "up" : m.peg_ratio < 2 ? "" : "down"}>
              {m.peg_ratio.toFixed(2)}
            </span>
          ) : "—" },
        { label: "EV / EBITDA",        val: fmtMultiple(m.enterprise_to_ebitda) },
        { label: "Price / Book",       val: fmtMultiple(m.price_to_book) },
        { label: "Book Value / Share", val: fmtPrice(m.book_value) },
      ],
    },
    {
      title: "Growth (YoY)",
      rows: [
        { label: "Revenue Growth",  val: <Pct v={m.revenue_growth}  dec />, tone: tone(m.revenue_growth) },
        { label: "Earnings Growth", val: <Pct v={m.earnings_growth} dec />, tone: tone(m.earnings_growth) },
      ],
    },
    {
      title: "Profitability",
      rows: [
        { label: "Gross Margin",    val: <Pct v={m.gross_margin}    dec />, tone: tone(m.gross_margin)    },
        { label: "Operating Margin",val: <Pct v={m.operating_margin}dec />, tone: tone(m.operating_margin)},
        { label: "Net Margin",      val: <Pct v={m.profit_margin}   dec />, tone: tone(m.profit_margin)   },
        { label: "Return on Assets",val: <Pct v={m.return_on_assets}dec />, tone: tone(m.return_on_assets)},
        { label: "Return on Equity",val: <Pct v={m.return_on_equity}dec />, tone: tone(m.return_on_equity)},
      ],
    },
    {
      title: "Balance Sheet",
      rows: [
        { label: "Current Ratio", val: m.current_ratio != null ? (
            <span className={m.current_ratio >= 1.5 ? "up" : m.current_ratio >= 1 ? "" : "down"}>
              {m.current_ratio.toFixed(2)}
            </span>
          ) : "—" },
        { label: "Quick Ratio",   val: m.quick_ratio != null ? (
            <span className={m.quick_ratio >= 1 ? "up" : "down"}>
              {m.quick_ratio.toFixed(2)}
            </span>
          ) : "—" },
        { label: "Debt / Equity", val: m.debt_to_equity != null ? (
            <span className={m.debt_to_equity < 0.5 ? "up" : m.debt_to_equity < 1.5 ? "" : "down"}>
              {m.debt_to_equity.toFixed(2)}
            </span>
          ) : "—" },
      ],
    },
    {
      title: "Dividend",
      rows: [
        { label: "Div Yield",    val: <Pct v={m.dividend_yield} dec /> },
        { label: "Payout Ratio", val: m.payout_ratio != null ? (
            <span className={m.payout_ratio < 0.6 ? "up" : m.payout_ratio < 0.9 ? "amber" : "down"}>
              {fmtPctFromDecimal(m.payout_ratio)}
            </span>
          ) : "—" },
      ],
    },
  ];

  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-[12px]">
      {groups.map((g) => (
        <div key={g.title}>
          <div className="text-term-amber text-[10px] tracking-[0.25em] font-bold border-b border-term-border pb-1 mb-2">
            {g.title.toUpperCase()}
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5">
            {g.rows.map((r) => (
              <div key={r.label} className="contents">
                <div className="sub-header py-0.5 normal-case tracking-wide text-term-muted">{r.label}</div>
                <div className={cn(
                  "num text-right py-0.5",
                  r.tone === "up"    && "up",
                  r.tone === "down"  && "down",
                  r.tone === "amber" && "amber",
                  !r.tone            && "text-term-text",
                )}>
                  {r.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="md:col-span-2 lg:col-span-3 border-t border-term-border pt-2 sub-header">
        COLOR GUIDE:&nbsp;
        <span className="up">GREEN = above threshold</span>&nbsp;·&nbsp;
        <span className="down">RED = below threshold</span>&nbsp;·&nbsp;
        <span className="amber">AMBER = borderline</span>&nbsp;·&nbsp;
        SOURCE: YFINANCE VIA OPENBB
      </div>
    </div>
  );
}

function Pct({ v, dec = false }: { v: number | undefined; dec?: boolean }) {
  const pct = dec && v != null ? v * 100 : v;
  if (pct == null) return <span className="text-term-muted">—</span>;
  const cls = pct > 0 ? "up" : pct < 0 ? "down" : "text-term-muted";
  return <span className={cls}>{pct > 0 ? "+" : ""}{pct.toFixed(2)}%</span>;
}
