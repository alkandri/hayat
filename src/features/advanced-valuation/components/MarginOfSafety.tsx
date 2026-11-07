"use client";

/**
 * Feature 9: Margin of Safety
 * Slider 0–50%. Display-level adjustment only: does NOT touch calculations.
 *
 * Formula (explicit):
 *   marginDecimal  = marginOfSafety / 100          e.g. 10 → 0.10
 *   adjustedValue  = weightedPrice × (1 − marginDecimal)
 *
 * Example: $237.09 × (1 − 0.10) = $237.09 × 0.90 = $213.38
 *
 * Badge color rules (per spec):
 *   adjustedValue < currentPrice  → stock STILL EXPENSIVE → RED  (#f43f5e)
 *   adjustedValue >= currentPrice → stock SAFE TO BUY     → GREEN (#55d6a3)
 */

import React from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { formatCurrency, formatPercent } from "../lib/formatter";
import { FinValue } from "./ui/FinValue";
import { GlassPanel } from "./ui/GlassPanel";

export const MarginOfSafety: React.FC = () => {
  const t = useT();
  const marginOfSafety = useStockStore((s: any) => s.marginOfSafety); // 0–50 integer
  const setMarginOfSafety = useStockStore((s: any) => s.setMarginOfSafety);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const currency = selectedStock?.currency || "USD";
  const { weightedPrice } = useValuation();

  // ── Core calculation ────────────────────────────────────────────────────────
  // Step 1: convert slider integer (0–50) to decimal fraction (0.00–0.50)
  const marginDecimal = marginOfSafety / 100;

  // Step 2: multiply fair value by (1 − discount), e.g. $237.09 × 0.90 = $213.38
  const adjustedValue = weightedPrice * (1 - marginDecimal);

  // ── Badge logic (spec): adjustedValue < currentPrice → still expensive → RED ─
  const currentPrice = selectedStock?.price ?? null;

  // "Safe to buy" only when the discounted fair value is AT OR ABOVE market price.
  // If even a discounted estimate is below the market price, the stock is still expensive.
  const isSafe: boolean =
    currentPrice !== null && adjustedValue >= currentPrice;

  // Colors: use CSS variables, no hardcoded hex (per design rules)
  const safeColor = "var(--accent-green)"; // #55d6a3
  const dangerColor = "var(--accent-red)"; // #f43f5e

  const badgeColor =
    marginOfSafety > 0
      ? isSafe
        ? safeColor
        : dangerColor
      : "var(--text-muted)";

  // ── Adjusted upside vs current price ────────────────────────────────────────
  const adjustedUpside =
    currentPrice !== null && currentPrice > 0
      ? ((adjustedValue - currentPrice) / currentPrice) * 100
      : 0;

  return (
    <GlassPanel className="p-5" data-tour="margin-of-safety">
      {/* Title row */}
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <div>
          <div style={{ fontWeight: 600, fontSize: "1rem" }}>
            {t("margin.title")}
          </div>
          <div
            style={{
              color: "var(--text-muted)",
              fontSize: "0.8rem",
              marginBlockStart: "0.2rem",
            }}
          >
            {t("margin.description")}
          </div>
        </div>
        <span
          className="fin"
          dir="ltr"
          style={{
            fontWeight: 700,
            fontSize: "1.2rem",
            color: "var(--accent-make)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {marginOfSafety}%
        </span>
      </div>

      {/* Slider: sends integer 0, 5, 10, … 50 to store */}
      <input
        type="range"
        min={0}
        max={50}
        step={5}
        value={marginOfSafety}
        onChange={(e) => setMarginOfSafety(Number(e.target.value))}
        aria-label={t("margin.title")}
        style={{
          width: "100%",
          accentColor: "var(--accent-make)",
          cursor: "pointer",
        }}
      />
      <div
        dir="ltr"
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "0.75rem",
          color: "var(--text-muted)",
          marginBlockStart: "0.25rem",
        }}
      >
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
      </div>

      {/* Result card: only when a margin is applied */}
      {marginOfSafety > 0 && (
        <div
          className="mt-4 p-3"
          style={{
            background: "var(--bg-hover)",
            borderRadius: "var(--md-sys-shape-corner-medium)",
            border: `1px solid ${badgeColor}`,
          }}
        >
          {/* Label row */}
          <div
            style={{
              fontSize: "0.8rem",
              color: "var(--text-muted)",
              marginBlockEnd: "0.3rem",
            }}
          >
            {t("margin.withSafety")} {marginOfSafety}%
          </div>

          {/* Adjusted value: this IS the discounted number */}
          <div
            className="fin"
            dir="ltr"
            style={{
              fontWeight: 700,
              fontSize: "1.3rem",
              color: "var(--accent-make)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <FinValue value={formatCurrency(adjustedValue, currency)} privacy />
          </div>

          {/* Safe / Overvalued badge */}
          {currentPrice !== null && (
            <div
              style={{
                marginBlockStart: "0.4rem",
                fontSize: "0.85rem",
                color: badgeColor,
                fontWeight: 600,
              }}
            >
              {isSafe
                ? `${t("margin.safeToBuy")} ${formatCurrency(currentPrice, currency, isPrivacy)}`
                : `${t("margin.stillOvervalued")} ${marginOfSafety}%`}
            </div>
          )}

          {/* Adjusted upside % */}
          {currentPrice !== null && (
            <div
              style={{
                marginBlockStart: "0.3rem",
                fontSize: "0.78rem",
                color: "var(--text-muted)",
              }}
            >
              {t("upsideDownside")}:{" "}
              <span
                className="fin"
                dir="ltr"
                style={{
                  color: isSafe ? safeColor : dangerColor,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <FinValue value={formatPercent(adjustedUpside)} privacy />
              </span>
            </div>
          )}
        </div>
      )}
    </GlassPanel>
  );
};
