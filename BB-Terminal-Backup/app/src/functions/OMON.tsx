import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchOptions } from "@/lib/api";
import { fmtPrice, fmtVolume } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { cn } from "@/lib/cn";

export function OMON({ symbol }: { symbol: string }) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["options", symbol],
    queryFn:  () => fetchOptions(symbol),
    staleTime: 60_000,
  });

  const expirations = useMemo(
    () => Array.from(new Set(data.map((o) => o.expiration))).sort(),
    [data]
  );
  const [exp, setExp] = useState<string | null>(null);
  const expToShow     = exp ?? expirations[0];
  const underlying    = data[0]?.underlying_price;

  const strikes = useMemo(() => {
    const rows = data.filter((o) => o.expiration === expToShow);
    const m: Record<number, { call?: typeof rows[0]; put?: typeof rows[0] }> = {};
    for (const r of rows) {
      m[r.strike] ??= {};
      if (r.option_type === "call") m[r.strike].call = r;
      else                          m[r.strike].put  = r;
    }
    return Object.entries(m)
      .map(([k, v]) => ({ strike: Number(k), ...v }))
      .sort((a, b) => a.strike - b.strike);
  }, [data, expToShow]);

  if (isLoading) return <LoadingState label={`Loading options chain for ${symbol}…`} />;
  if (error)     return <ErrorPanel error={error} symbol={symbol} />;
  if (data.length === 0) return (
    <DataUnavailable symbol={symbol} message="No options data. Options may not be listed for this security." />
  );

  return (
    <div className="h-full flex flex-col">
      {/* Expiration picker */}
      <div className="flex items-center gap-3 h-8 px-3 border-b border-term-border bg-term-panel2 text-[11px] uppercase tracking-wider overflow-x-auto scroll-thin">
        <span className="text-term-amber shrink-0">EXPIRY</span>
        {expirations.slice(0, 16).map((e) => (
          <button key={e} onClick={() => setExp(e)}
            className={cn("px-2 py-0.5 border num shrink-0",
              e === expToShow
                ? "border-term-amber text-term-amber"
                : "border-transparent text-term-muted hover:text-term-text")}>
            {e}
          </button>
        ))}
        <span className="ml-auto text-term-muted shrink-0">
          UNDERLYING&nbsp;
          <span className="text-term-heading num">{fmtPrice(underlying)}</span>
          &nbsp;·&nbsp;
          <span className="num">{strikes.length}</span> STRIKES
        </span>
      </div>

      {/* Chain table */}
      <div className="flex-1 overflow-auto scroll-thin">
        <table className="w-full text-[11.5px] grid-data">
          <thead>
            <tr>
              <th colSpan={5} className="text-center up">CALLS</th>
              <th className="text-center amber !bg-term-panel !text-term-amber">STRIKE</th>
              <th colSpan={5} className="text-center down">PUTS</th>
            </tr>
            <tr>
              <th className="text-right">OI</th>
              <th className="text-right">Vol</th>
              <th className="text-right">IV %</th>
              <th className="text-right">Bid</th>
              <th className="text-right">Ask</th>
              <th className="text-center amber">$</th>
              <th className="text-right">Bid</th>
              <th className="text-right">Ask</th>
              <th className="text-right">IV %</th>
              <th className="text-right">Vol</th>
              <th className="text-right">OI</th>
            </tr>
          </thead>
          <tbody>
            {strikes.map(({ strike, call, put }) => {
              const itmCall = underlying != null && strike <= underlying;
              const itmPut  = underlying != null && strike >= underlying;
              const itm     = "bg-term-amberSubtle";
              const iv = (v?: number) => v != null ? (v * 100).toFixed(1) + "%" : "—";
              return (
                <tr key={strike}>
                  <td className={cn("num text-right text-term-muted",  itmCall && itm)}>{fmtVolume(call?.open_interest)}</td>
                  <td className={cn("num text-right text-term-muted",  itmCall && itm)}>{fmtVolume(call?.volume)}</td>
                  <td className={cn("num text-right",                  itmCall && itm)}>{iv(call?.implied_volatility)}</td>
                  <td className={cn("num text-right up",               itmCall && itm)}>{fmtPrice(call?.bid)}</td>
                  <td className={cn("num text-right up",               itmCall && itm)}>{fmtPrice(call?.ask)}</td>
                  <td className="text-center amber num font-bold">{fmtPrice(strike)}</td>
                  <td className={cn("num text-right down",             itmPut  && itm)}>{fmtPrice(put?.bid)}</td>
                  <td className={cn("num text-right down",             itmPut  && itm)}>{fmtPrice(put?.ask)}</td>
                  <td className={cn("num text-right",                  itmPut  && itm)}>{iv(put?.implied_volatility)}</td>
                  <td className={cn("num text-right text-term-muted",  itmPut  && itm)}>{fmtVolume(put?.volume)}</td>
                  <td className={cn("num text-right text-term-muted",  itmPut  && itm)}>{fmtVolume(put?.open_interest)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-1 border-t border-term-border sub-header">
        HIGHLIGHTED = IN THE MONEY · IV = IMPLIED VOLATILITY ANNUALIZED
      </div>
    </div>
  );
}
