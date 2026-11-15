// @ts-nocheck
"use client";

/**
 * Feature 8: Enhanced Profit Chart
 * - Toggle: Profit Projection / Discounted Value
 * - Reference line at current stock price
 * - Multi-scenario tooltip
 * - Entry animation
 * - Gradient fills (10% opacity)
 */

import React, { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { formatCurrency } from "../lib/formatter";

interface ChartColors {
  worst: string;
  normal: string;
  best: string;
  grid: string;
  text: string;
}

const FALLBACK: ChartColors = {
  worst: "#f43f5e",
  normal: "#ffb870",
  best: "#55d6a3",
  grid: "#49454f",
  text: "#cac4d0",
};

function resolveColors(): ChartColors {
  if (typeof window === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) =>
    cs.getPropertyValue(name).trim() || fb;
  return {
    worst: v("--accent-red", FALLBACK.worst),
    normal: v("--accent-make", FALLBACK.normal),
    best: v("--accent-green", FALLBACK.best),
    grid: v("--md-sys-color-outline-variant", FALLBACK.grid),
    text: v("--md-sys-color-on-surface-variant", FALLBACK.text),
  };
}

type ChartMode = "projection" | "discounted";

const MultiTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{
    dataKey: string;
    name: string;
    value: number;
    stroke: string;
  }>;
  label?: number;
  yearLabel: string;
  currency: string;
  isPrivacy?: boolean;
}> = ({ active, payload, label, yearLabel, currency, isPrivacy }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="glass-panel p-3"
      style={{ fontSize: "0.85rem", minWidth: "160px" }}
    >
      <div
        className="font-bold mb-2"
        style={{ color: "var(--text-secondary)" }}
      >
        {yearLabel}{" "}
        <span className="fin" dir="ltr">
          {label}
        </span>
      </div>
      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          style={{ color: entry.stroke, marginBottom: "0.25rem" }}
        >
          {entry.name}:{" "}
          <span className="fin" dir="ltr">
            {formatCurrency(entry.value, currency, isPrivacy)}
          </span>
        </div>
      ))}
    </div>
  );
};

export const ProfitChart: React.FC = () => {
  const t = useT();
  const theme = useStockStore((s: any) => s.theme);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const currency = selectedStock?.currency || "USD";
  const { scenarios } = useValuation();
  const [colors, setColors] = useState<ChartColors>(FALLBACK);
  const [mode, setMode] = useState<ChartMode>("projection");
  const [animated, setAnimated] = useState(false);

  // Re-resolve CSS variables whenever the theme changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColors(resolveColors());
  }, [theme]);

  // Entry animation: trigger once on mount
  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  // BUG 1 FIX: build exactly 10 data points (Year 1–10) from the projection results.
  // No zero-padding or index-0 placeholder: data[0] maps directly to Year 1 profit.
  const data = scenarios.normal.projections.map((p, i) => ({
    year: p.year, // 1 … 10
    worst:
      mode === "projection"
        ? scenarios.worst.projections[i].profit
        : scenarios.worst.projections[i].discountedProfit,
    normal:
      mode === "projection"
        ? scenarios.normal.projections[i].profit
        : scenarios.normal.projections[i].discountedProfit,
    best:
      mode === "projection"
        ? scenarios.best.projections[i].profit
        : scenarios.best.projections[i].discountedProfit,
  }));

  const currentPrice = selectedStock?.price ?? null;
  const allValues = data.flatMap((d) => [d.worst, d.normal, d.best]);
  // BUG A FIX: in discounted mode, exclude currentPrice from maxVal so the
  // reference line cannot force the Y-axis to scale beyond the data range.
  // In projection mode, include it so the reference line stays on-chart.
  const maxVal =
    mode === "projection"
      ? Math.max(...allValues, currentPrice ?? 0)
      : Math.max(...allValues);
  const minVal = Math.min(...allValues.filter((v) => isFinite(v) && v > 0));
  const yBottom = Math.max(0, minVal - (maxVal - minVal) * 0.1);
  const yDomain: [number, number] = [yBottom, maxVal * 1.05];

  const toggleStyle = (active: boolean): React.CSSProperties => ({
    padding: "0.3rem 0.75rem",
    border: "1px solid var(--border)",
    background: active ? "var(--accent-make)" : "transparent",
    color: active
      ? "var(--md-sys-color-on-secondary)"
      : "var(--text-secondary)",
    borderRadius: "var(--md-sys-shape-corner-full)",
    cursor: "pointer",
    fontSize: "0.8rem",
    fontFamily: "inherit",
    transition: "var(--transition-smooth)",
  });

  return (
    <div>
      {/* Toggle */}
      <div className="flex gap-2 mb-3" dir="ltr">
        <button
          style={toggleStyle(mode === "projection")}
          onClick={() => setMode("projection")}
        >
          {t("chart.projection")}
        </button>
        <button
          style={toggleStyle(mode === "discounted")}
          onClick={() => setMode("discounted")}
        >
          {t("chart.discounted")}
        </button>
      </div>

      <div
        dir="ltr"
        className={isPrivacy ? "privacy-blur" : undefined}
        style={{ width: "100%", height: 320, position: "relative" }}
      >
        {/* BUG A FIX: in discounted mode show price as corner label (reference line
            would push Y-axis to stock price scale, compressing discounted values) */}
        {mode === "discounted" && currentPrice && (
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 32,
              zIndex: 10,
              fontSize: "0.72rem",
              color: colors.worst,
              background:
                "color-mix(in srgb, var(--bg-surface) 85%, transparent)",
              padding: "2px 6px",
              borderRadius: 4,
              border: `1px solid ${colors.worst}`,
              fontVariantNumeric: "tabular-nums",
              pointerEvents: "none",
            }}
          >
            {t("chart.currentPrice").replace(
              "{price}",
              formatCurrency(currentPrice, currency, isPrivacy),
            )}
          </div>
        )}
        <div
          className="min-w-0 w-full"
          style={{ width: "100%", height: 320, minWidth: 0 }}
        >
          <ResponsiveContainer
            width="100%"
            height={320}
            minWidth={1}
            minHeight={1}
            initialDimension={{ width: 320, height: 320 }}
          >
            <AreaChart
              data={data}
              margin={{ top: 10, right: 24, bottom: 0, left: 0 }}
            >
              {/* BUG 3 FIX: gradient fill below each scenario line at 10% opacity */}
              <defs>
                <linearGradient id="gradWorst" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="gradNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ffb870" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#ffb870" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="gradBest" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#55d6a3" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#55d6a3" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke={colors.grid}
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="year"
                tick={{ fill: colors.text, fontSize: 11 }}
                stroke={colors.grid}
                angle={-15}
                textAnchor="end"
                height={50}
              />
              <YAxis
                tick={{ fill: colors.text, fontSize: 12 }}
                stroke={colors.grid}
                domain={yDomain}
                tickFormatter={(v) =>
                  formatCurrency(v, currency, isPrivacy).replace(/\s/g, "")
                }
              />
              <Tooltip
                content={
                  <MultiTooltip
                    yearLabel={t("year")}
                    currency={currency}
                    isPrivacy={isPrivacy}
                  />
                }
              />
              <Legend wrapperStyle={{ fontSize: "0.85rem" }} />

              {/* Reference line at current price: projection mode only.
                In discounted mode this line is hidden (see corner label above)
                because stock price and discounted profits are not comparable scales. */}
              {mode === "projection" && currentPrice && (
                <ReferenceLine
                  y={currentPrice}
                  stroke={colors.worst}
                  strokeDasharray="6 3"
                  strokeWidth={1.5}
                  label={{
                    value: `${t("chart.currentPrice").replace("{price}", formatCurrency(currentPrice, currency, isPrivacy))}`,
                    position: "right",
                    fill: colors.worst,
                    fontSize: 10,
                  }}
                />
              )}

              <Area
                type="monotone"
                dataKey="worst"
                name={t("worstCase")}
                stroke={colors.worst}
                fill="url(#gradWorst)"
                strokeWidth={2}
                dot={{ r: 3, fill: colors.worst, strokeWidth: 0 }}
                isAnimationActive={animated}
                animationDuration={800}
                animationEasing="ease-out"
              />
              <Area
                type="monotone"
                dataKey="normal"
                name={t("normalCase")}
                stroke={colors.normal}
                fill="url(#gradNormal)"
                strokeWidth={2}
                dot={{ r: 3, fill: colors.normal, strokeWidth: 0 }}
                isAnimationActive={animated}
                animationDuration={800}
                animationEasing="ease-out"
              />
              <Area
                type="monotone"
                dataKey="best"
                name={t("bestCase")}
                stroke={colors.best}
                fill="url(#gradBest)"
                strokeWidth={2}
                dot={{ r: 3, fill: colors.best, strokeWidth: 0 }}
                isAnimationActive={animated}
                animationDuration={800}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
