import { useEffect, useRef, useState } from "react";
import {
  createChart, ColorType,
  type IChartApi, type ISeriesApi, type UTCTimestamp,
} from "lightweight-charts";
import { useQuery } from "@tanstack/react-query";
import { fetchHistorical } from "@/lib/api";
import { ErrorPanel } from "@/components/shared";
import { cn } from "@/lib/cn";

const RANGES = [
  { label: "1M", days: 30,       interval: "1d" },
  { label: "3M", days: 90,       interval: "1d" },
  { label: "6M", days: 180,      interval: "1d" },
  { label: "1Y", days: 365,      interval: "1d" },
  { label: "3Y", days: 365 * 3,  interval: "1W" },
  { label: "5Y", days: 365 * 5,  interval: "1W" },
];

export function GP({ symbol }: { symbol: string }) {
  const [range, setRange] = useState(RANGES[3]);
  const start = new Date(Date.now() - range.days * 864e5).toISOString().slice(0, 10);

  const { data, isLoading, error } = useQuery({
    queryKey: ["historical", symbol, range.label],
    queryFn:  () => fetchHistorical(symbol, { interval: range.interval, start_date: start }),
    staleTime: 60_000,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef     = useRef<IChartApi | null>(null);
  const candleRef    = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volRef       = useRef<ISeriesApi<"Histogram"> | null>(null);

  // Create chart once
  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background:  { type: ColorType.Solid, color: "transparent" },
        textColor:   "#8a8a8a",
        fontFamily:  "JetBrains Mono, monospace",
        fontSize:    11,
      },
      rightPriceScale: { borderColor: "#2a2a2a" },
      timeScale:       { borderColor: "#2a2a2a", timeVisible: false },
      grid: {
        vertLines: { color: "rgba(42,42,42,0.5)" },
        horzLines: { color: "rgba(42,42,42,0.5)" },
      },
      crosshair: {
        vertLine: { color: "#ff8c00", width: 1, style: 3, labelBackgroundColor: "#ff8c00" },
        horzLine: { color: "#ff8c00", width: 1, style: 3, labelBackgroundColor: "#ff8c00" },
      },
      autoSize: true,
    });

    const candle = chart.addCandlestickSeries({
      upColor: "#22ee22", downColor: "#ff3b3b",
      wickUpColor: "#22ee22", wickDownColor: "#ff3b3b",
      borderVisible: false,
    });
    const vol = chart.addHistogramSeries({
      color: "rgba(255,140,0,0.3)",
      priceFormat: { type: "volume" },
      priceScaleId: "",
    });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    candle.priceScale().applyOptions({ scaleMargins: { top: 0.05, bottom: 0.22 } });

    chartRef.current  = chart;
    candleRef.current = candle;
    volRef.current    = vol;

    return () => { chart.remove(); chartRef.current = null; };
  }, []);

  // Feed data
  useEffect(() => {
    if (!data?.length || !candleRef.current || !volRef.current) return;
    const candles = data.map((c) => ({
      time:  Math.floor(new Date(c.date).getTime() / 1000) as UTCTimestamp,
      open: c.open, high: c.high, low: c.low, close: c.close,
    }));
    const vols = data.map((c) => ({
      time:  Math.floor(new Date(c.date).getTime() / 1000) as UTCTimestamp,
      value: c.volume,
      color: c.close >= c.open ? "rgba(34,238,34,0.35)" : "rgba(255,59,59,0.35)",
    }));
    candleRef.current.setData(candles);
    volRef.current.setData(vols);
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  if (error) return <ErrorPanel error={error} symbol={symbol} />;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 h-8 border-b border-term-border bg-term-panel2">
        <div className="flex items-center gap-4 text-[11px] uppercase tracking-wider">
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
        </div>
        <span className="sub-header">{range.interval === "1W" ? "WEEKLY" : "DAILY"} CANDLES</span>
      </div>

      {/* Chart container */}
      <div className="relative flex-1">
        <div ref={containerRef} className="absolute inset-0" />
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center text-term-muted text-[11px] uppercase tracking-widest">
            LOADING…
          </div>
        )}
        {!isLoading && (!data || data.length === 0) && (
          <div className="absolute inset-0 flex items-center justify-center text-term-muted text-[11px] uppercase tracking-widest">
            NO CHART DATA
          </div>
        )}
      </div>
    </div>
  );
}
