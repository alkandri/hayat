// @ts-nocheck
"use client";

/**
 * Feature 5: Multi-Stock Comparison
 * Shows 2–3 stocks side by side using the SAME assumptions for all.
 * Uses a self-contained inline search (local DB only) per slot.
 * Supports up to 3 stocks: first 2 slots always visible, 3rd appears via "Add Stock".
 */

import React, { useMemo, useRef, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { calculateValuation, NO_OVERRIDES } from "../lib/calculator";
import { formatCurrency, formatPercent } from "../lib/formatter";
import { searchStocks, type Stock } from "../lib/stocks";
import { hydrateStockMarketData } from "../lib/marketData";
import { GlassPanel } from "./ui/GlassPanel";
import { FinValue } from "./ui/FinValue";

// Chart colors: accent-make gold, gains green, protect-section blue
const STROKE_COLORS = ["#ffb870", "#55d6a3", "#aec6ff"];

// ── Compact inline search for comparison slots ────────────────────────────────
const SlotSearch: React.FC<{
  index: number;
  stock: Stock | null;
  color: string;
}> = ({ index, stock, color }) => {
  const t = useT();
  const setCompareStock = useStockStore((s: any) => s.setCompareStock);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchStocks(query).slice(0, 8), [query]);
  const showDrop = open && query.trim().length >= 1 && results.length > 0;

  const select = (s: Stock) => {
    setCompareStock(index, s);
    setQuery("");
    setOpen(false);
    void hydrateStockMarketData(s.ticker).then((patch) => {
      if (patch) {
        useStockStore.getState().updateCompareStock(index, s.ticker, {
          ...patch,
          ...(s.name && patch.name ? { name: s.name } : {}),
        });
      }
    });
  };

  const clear = () => {
    setCompareStock(index, null);
    setQuery("");
  };

  return (
    <div style={{ flex: 1, minWidth: "180px" }}>
      {/* Color stripe */}
      <div
        style={{
          height: 4,
          background: color,
          borderRadius: 100,
          marginBlockEnd: 8,
        }}
      />

      {stock ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.5rem 0.75rem",
            background: "var(--bg-hover)",
            borderRadius: "var(--md-sys-shape-corner-medium)",
            border: `1px solid ${color}`,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color, fontSize: "0.9rem" }}>
              {stock.ticker}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              {stock.name}
            </div>
          </div>
          <button
            type="button"
            onClick={clear}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              fontSize: "1rem",
            }}
            aria-label={`Remove ${stock.ticker}`}
          >
            ✕
          </button>
        </div>
      ) : (
        <div ref={ref} style={{ position: "relative" }}>
          <input
            type="text"
            className="input-field"
            placeholder={t("searchPlaceholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            style={{ paddingInlineStart: "0.75rem" }}
          />
          {showDrop && (
            <GlassPanel
              style={{
                position: "absolute",
                top: "100%",
                insetInlineStart: 0,
                width: "100%",
                zIndex: 200 + index,
                marginBlockStart: 4,
                padding: "0.5rem",
                maxHeight: "240px",
                overflowY: "auto",
              }}
            >
              {results.map((s: any) => (
                <button
                  key={s.ticker}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => select(s)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "start",
                    padding: "0.5rem 0.75rem",
                    background: "none",
                    border: "none",
                    borderRadius: "var(--md-sys-shape-corner-medium)",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: "0.9rem",
                    color: "var(--text-primary)",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.background =
                      "var(--bg-hover)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLButtonElement).style.background =
                      "none")
                  }
                >
                  <span style={{ fontWeight: 600, color }}>{s.ticker}</span>{" "}
                  {s.name}
                </button>
              ))}
            </GlassPanel>
          )}
        </div>
      )}
    </div>
  );
};

// ── Main comparison view ──────────────────────────────────────────────────────
export const ComparisonView: React.FC = () => {
  const t = useT();
  const assumptions = useStockStore((s: any) => s.assumptions);
  const compareStocks = useStockStore((s: any) => s.compareStocks);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const setCompareMode = useStockStore((s: any) => s.setCompareMode);
  const setCompareStock = useStockStore((s: any) => s.setCompareStock);

  // Whether to show the 3rd slot (appears after user adds it)
  const [showThirdSlot, setShowThirdSlot] = useState(!!compareStocks[2]);

  // Count non-null selected stocks (first 2 slots always visible)
  const filledCount = compareStocks.filter(Boolean).length;
  // "Add Stock" appears when 3rd slot not yet shown AND at least 1 stock is selected
  const showAddBtn = !showThirdSlot && filledCount >= 1;

  const results = useMemo(
    () =>
      compareStocks.map((stock) => {
        if (!stock) return null;
        const eps = Math.max(stock.eps, 0.01);
        return calculateValuation(eps, assumptions, stock.price, NO_OVERRIDES);
      }),
    [compareStocks, assumptions],
  );

  const chartData = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const entry: Record<string, number> = { year: i + 1 };
        compareStocks.forEach((stock, si) => {
          if (stock && results[si]) {
            entry[`stock${si}`] = Number(
              results[si]!.scenarios.normal.projections[i].profit.toFixed(2),
            );
          }
        });
        return entry;
      }),
    [compareStocks, results],
  );

  const hasAny = compareStocks.some(Boolean);

  const handleAddStock = () => {
    setShowThirdSlot(true);
  };

  const handleRemoveThirdSlot = () => {
    setCompareStock(2, null);
    setShowThirdSlot(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <h2 style={{ fontSize: "1.25rem" }}>{t("compare.title")}</h2>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: "auto" }}
          onClick={() => setCompareMode(false)}
        >
          ← {t("compare.back")}
        </button>
      </div>

      {/* Search slots */}
      <GlassPanel className="p-5">
        <div
          style={{
            display: "flex",
            gap: "1.5rem",
            flexWrap: "wrap",
            alignItems: "flex-start",
          }}
        >
          {/* Slot 0 and 1 are always visible */}
          {[0, 1].map((i) => (
            <SlotSearch
              key={i}
              index={i}
              stock={compareStocks[i] ?? null}
              color={STROKE_COLORS[i]}
            />
          ))}

          {/* Slot 2: appears after "Add Stock" */}
          {showThirdSlot && (
            <div style={{ flex: 1, minWidth: "180px", position: "relative" }}>
              <SlotSearch
                index={2}
                stock={compareStocks[2] ?? null}
                color={STROKE_COLORS[2]}
              />
              {/* Remove 3rd slot entirely (even if empty) */}
              {!compareStocks[2] && (
                <button
                  type="button"
                  onClick={handleRemoveThirdSlot}
                  style={{
                    position: "absolute",
                    top: 0,
                    insetInlineEnd: 0,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-muted)",
                    fontSize: "0.8rem",
                    padding: "0.25rem",
                  }}
                  aria-label="Remove third slot"
                >
                  ✕
                </button>
              )}
            </div>
          )}

          {/* "Add Stock" button: max 3 slots total */}
          {showAddBtn && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flex: "0 0 auto",
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "auto", borderStyle: "dashed" }}
                onClick={handleAddStock}
              >
                + {t("compare.add")}
              </button>
            </div>
          )}
        </div>

        <p
          style={{
            fontSize: "0.75rem",
            color: "var(--text-muted)",
            marginBlockStart: "0.75rem",
          }}
        >
          {t("compare.sharedAssumptions")}
        </p>
      </GlassPanel>

      {/* Comparison table */}
      {hasAny && (
        <>
          <GlassPanel className="p-5">
            <div className="overflow-x-auto">
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "0.9rem",
                  minWidth: "520px",
                }}
              >
                <thead>
                  <tr>
                    {[
                      "",
                      t("currentPrice"),
                      t("estimatedValue"),
                      t("upsideDownside"),
                      `Y10 ${t("normalCase")}`,
                    ].map((h, i) => (
                      <th
                        key={i}
                        style={{
                          padding: "0.6rem 0.8rem",
                          textAlign: i === 0 ? "start" : "center",
                          color: "var(--accent-make)",
                          background:
                            "color-mix(in srgb, var(--accent-make) 10%, transparent)",
                          fontWeight: 700,
                          fontSize: "0.85rem",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareStocks.map((stock, si) => {
                    if (!stock) return null;
                    const res = results[si];
                    return (
                      <tr key={si}>
                        <td
                          style={{
                            padding: "0.6rem 0.8rem",
                            fontWeight: 600,
                            color: STROKE_COLORS[si],
                          }}
                        >
                          {stock.ticker}
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "var(--text-muted)",
                              fontWeight: 400,
                            }}
                          >
                            {stock.name}
                          </div>
                        </td>
                        <td
                          className="fin text-center"
                          dir="ltr"
                          style={{ padding: "0.6rem 0.8rem" }}
                        >
                          <FinValue
                            value={formatCurrency(stock.price, stock.currency)}
                            privacy
                          />
                        </td>
                        <td
                          className="fin text-center"
                          dir="ltr"
                          style={{
                            padding: "0.6rem 0.8rem",
                            color: "var(--accent-make)",
                          }}
                        >
                          <FinValue
                            value={
                              res
                                ? formatCurrency(
                                    res.weightedPrice,
                                    stock.currency,
                                  )
                                : "-"
                            }
                            privacy
                          />
                        </td>
                        <td
                          className="fin text-center"
                          dir="ltr"
                          style={{
                            padding: "0.6rem 0.8rem",
                            color:
                              res && res.isGain
                                ? "var(--accent-green)"
                                : "var(--accent-red)",
                          }}
                        >
                          <FinValue
                            value={res ? formatPercent(res.upside) : "-"}
                            privacy
                          />
                        </td>
                        <td
                          className="fin text-center"
                          dir="ltr"
                          style={{ padding: "0.6rem 0.8rem" }}
                        >
                          <FinValue
                            value={
                              res
                                ? formatCurrency(
                                    res.scenarios.normal.projections[9].profit,
                                    stock.currency,
                                  )
                                : "-"
                            }
                            privacy
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </GlassPanel>

          {/* Overlaid profit chart: shows all 3 stocks when present */}
          <GlassPanel className="p-5">
            <h3
              style={{
                marginBlockEnd: "1rem",
                fontSize: "1rem",
                fontWeight: 600,
              }}
            >
              {t("chart.projection")}: {t("normalCase")}
            </h3>
            <div
              dir="ltr"
              className={isPrivacy ? "privacy-blur" : undefined}
              style={{ width: "100%", height: 280 }}
            >
              <div
                className="min-w-0 w-full"
                style={{ width: "100%", height: 280, minWidth: 0 }}
              >
                <ResponsiveContainer
                  width="100%"
                  height={280}
                  minWidth={1}
                  minHeight={1}
                  initialDimension={{ width: 320, height: 280 }}
                >
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid
                      stroke="var(--md-sys-color-outline-variant)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: "#cac4d0", fontSize: 12 }}
                      stroke="#49454f"
                    />
                    <YAxis
                      tick={{ fill: "#cac4d0", fontSize: 12 }}
                      stroke="#49454f"
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--bg-panel)",
                        border: "1px solid var(--border)",
                        borderRadius: "12px",
                        fontSize: "0.85rem",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "0.85rem" }} />
                    {compareStocks.map((stock, si) => {
                      if (!stock) return null;
                      return (
                        <Area
                          key={si}
                          type="monotone"
                          dataKey={`stock${si}`}
                          name={stock.ticker}
                          stroke={STROKE_COLORS[si]}
                          fill={STROKE_COLORS[si]}
                          fillOpacity={0.08}
                          strokeWidth={2}
                          dot={{
                            r: 3,
                            fill: STROKE_COLORS[si],
                            strokeWidth: 0,
                          }}
                        />
                      );
                    })}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </GlassPanel>
        </>
      )}

      {!hasAny && (
        <p
          style={{
            color: "var(--text-muted)",
            textAlign: "center",
            padding: "2rem",
          }}
        >
          {t("searchPlaceholder")} →
        </p>
      )}
    </div>
  );
};
