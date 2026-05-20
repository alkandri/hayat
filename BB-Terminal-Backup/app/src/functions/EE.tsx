import { useQuery } from "@tanstack/react-query";
import { fetchConsensus } from "@/lib/api";
import { fmtPrice, fmtPct } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { cn } from "@/lib/cn";

export function EE({ symbol }: { symbol: string }) {
  const { data: e, isLoading, error } = useQuery({
    queryKey: ["consensus", symbol],
    queryFn: () => fetchConsensus(symbol),
  });

  if (isLoading) return <LoadingState label={`Loading estimates for ${symbol}…`} />;
  if (error)     return <ErrorPanel error={error} symbol={symbol} />;
  if (!e)        return <DataUnavailable symbol={symbol} message="No analyst estimates available." />;

  const upside = e.target_consensus != null && e.current_price != null
    ? ((e.target_consensus - e.current_price) / e.current_price) * 100
    : undefined;

  const rec      = (e.recommendation ?? "").toUpperCase();
  const recColor = /STRONG.BUY|BUY/.test(rec) ? "up" : /SELL|UNDER/.test(rec) ? "down" : "amber";

  return (
    <div className="p-4 grid gap-6 md:grid-cols-2 text-[12px]">
      <div>
        <div className="sub-header">CONSENSUS RECOMMENDATION</div>
        <div className={cn("text-3xl font-bold tracking-widest mt-2",
          recColor === "up" && "up", recColor === "down" && "down", recColor === "amber" && "amber")}>
          {rec || "—"}
        </div>
        <div className="sub-header mt-2">
          RATING SCORE&nbsp;
          <span className="text-term-text num">{e.recommendation_mean?.toFixed(2) ?? "—"}</span>
          &nbsp;/ 5 <span className="text-term-muted">(1 = strong buy)</span>
        </div>
        <div className="sub-header mt-0.5">
          ANALYSTS COVERING&nbsp;
          <span className="text-term-text num">{e.number_of_analysts ?? "—"}</span>
        </div>
      </div>
      <div className="border-l border-term-border pl-6">
        <div className="grid grid-cols-[1fr_auto] gap-y-1.5 gap-x-6">
          <div className="sub-header">CURRENT PRICE</div>
          <div className="num text-right text-term-heading">{fmtPrice(e.current_price)}</div>

          <div className="sub-header text-term-amber">TARGET CONSENSUS</div>
          <div className="num text-right text-term-amber text-[14px] font-semibold">{fmtPrice(e.target_consensus)}</div>

          <div className="sub-header">TARGET MEDIAN</div>
          <div className="num text-right">{fmtPrice(e.target_median)}</div>

          <div className="sub-header up">TARGET HIGH</div>
          <div className="num text-right up">{fmtPrice(e.target_high)}</div>

          <div className="sub-header down">TARGET LOW</div>
          <div className="num text-right down">{fmtPrice(e.target_low)}</div>

          <div className="sub-header">IMPLIED UPSIDE</div>
          <div className={cn("num text-right font-semibold",
            upside != null && (upside >= 0 ? "up" : "down"))}>
            {fmtPct(upside)}
          </div>
        </div>
      </div>
    </div>
  );
}
