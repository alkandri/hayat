// PortfolioHeatmap.jsx: treemap: box area ∝ weight, color ∝ total P/L %.
// Coloring is driven by unrealizedPct, so manual AVG COST overrides flow through
// instantly: lower your cost and the block turns greener on the next render.
// Bilingual. Hover shows stock name, current price, and total P/L.
import React, { useMemo } from "react";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency, formatPercent } from '../utils/format';
import { makeT, localize } from '../utils/i18n';

function heatColor(pct) {
  // null/undefined/NaN P&L is treated as 0 (flat): never grey.
  const v = Number.isFinite(pct) ? pct : 0;
  const cap = Math.max(-25, Math.min(25, v)) / 25; // clamp magnitude to +/-25% -> [-1, 1]
  if (cap < 0) return `hsl(0, 70%, ${88 + cap * 42}%)`;   // red = loss
  return `hsl(145, 58%, ${88 - cap * 42}%)`;              // green = gain (0 = pale green)
}

function HeatCell(props) {
  const { x, y, width, height } = props;
  if (width <= 0 || height <= 0) return null;
  // recharts may surface our custom fields at top level OR under `payload`.
  const d = (props.payload && typeof props.payload === "object") ? props.payload : props;
  const ticker = d.ticker;
  const live = d.live;
  const pct = Number.isFinite(d.pnlPct) ? d.pnlPct : Number.isFinite(props.pnlPct) ? props.pnlPct : 0;
  
  const showText = width > 50 && height > 30;
  const showPct = live && width > 50 && height > 46;
  
  const dark = Math.abs(pct) > 12;
  const textColor = dark ? "#ffffff" : "#0f172a";
  
  const centerX = x + width / 2;
  const centerY = y + height / 2;

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={4} fill={heatColor(pct)} stroke="#ffffff" strokeWidth={2} />
      {showText && (
        <text x={centerX} y={showPct ? centerY - 2 : centerY + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill={textColor} stroke="none" style={{ pointerEvents: 'none', fontFamily: 'var(--font-sans, sans-serif)' }}>
          {ticker}
        </text>
      )}
      {showPct && (
        <text x={centerX} y={centerY + 14} textAnchor="middle" fontSize={11} fontWeight={600} fill={textColor} stroke="none" style={{ pointerEvents: 'none', fontFamily: 'var(--font-mono, monospace)' }}>
          {formatPercent(pct)}
        </text>
      )}
    </g>
  );
}

export default function PortfolioHeatmap({ holdings, currency, lang = "en" }) {
  const t = makeT(lang);
  const data = useMemo(
    () => holdings.filter((h) => h.marketValueBase > 0).map((h) => ({
      name: h.ticker, ticker: h.ticker, size: h.marketValueBase,
      // Color metric = total P/L %, which reflects manual cost overrides.
      pnlPct: Number.isFinite(h.unrealizedPct) ? h.unrealizedPct : 0,
      pnl: Number.isFinite(h.unrealizedBase) ? h.unrealizedBase : 0,
      stockName: h.name || h.ticker,
      price: h.currentPriceAsset,
      assetCurrency: h.assetCurrency,
      live: !!h.priceAvailable, assetType: h.assetType, broker: h.broker,
    })),
    [holdings]
  );

  const renderTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    const up = d.pnl >= 0;
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow">
        <p className="font-semibold text-slate-900">{d.stockName}</p>
        <p className="text-xs text-slate-400">{d.ticker} · {localize(lang, d.assetType)}</p>
        <p className="mt-1 text-slate-600 tabular-nums">
          {t("currentPrice")}: {d.live && d.price != null ? formatCurrency(d.price, d.assetCurrency) : t("noQuote")}
        </p>
        <p className={`tabular-nums font-medium ${up ? "text-emerald-600" : "text-red-600"}`}>
          {t("totalPnl")}: {formatCurrency(d.pnl, currency)} ({formatPercent(d.pnlPct)})
        </p>
        <p className="mt-1 max-w-[210px] text-xs text-slate-400">{t("tipHeatmap")}</p>
      </div>
    );
  };

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{t("portfolioHeatmap")}</h3>
        <span className="text-xs text-slate-400">{t("heatmapLegend")}</span>
      </div>
      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">{t("noHoldings")}</p>
      ) : (
        <div className="min-w-0 w-full" style={{ width: '100%', height: 320, minWidth: 0 }}>
          <ResponsiveContainer width="100%" height={320} minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 320 }}>
          <Treemap data={data} dataKey="size" nameKey="ticker" stroke="#fff" isAnimationActive={false} content={<HeatCell />}>
            <Tooltip content={renderTooltip} />
          </Treemap>
        </ResponsiveContainer>
</div>
      )}
    </div>
  );
}
