// @ts-nocheck
"use client";

import React from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { calculateConsensusGrade } from "../lib/calculator";
import { formatCurrency, formatPercent } from "../lib/formatter";
import { KPICard } from "./ui/KPICard";
import { GlassPanel } from "./ui/GlassPanel";
import { FinValue } from "./ui/FinValue";

/** Card 1: Current Market Price: in the stock's own currency */
const CurrentPriceCard: React.FC = () => {
  const t = useT();
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const fetchingFinancials = useStockStore((s: any) => s.fetchingFinancials);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const dayChangePct =
    typeof selectedStock?.changePercent === "number" &&
    Number.isFinite(selectedStock.changePercent)
      ? selectedStock.changePercent
      : null;
  const divYieldPct =
    typeof selectedStock?.dividendYieldPct === "number" &&
    Number.isFinite(selectedStock.dividendYieldPct) &&
    selectedStock.dividendYieldPct > 0
      ? selectedStock.dividendYieldPct
      : null;
  const isLiveQuote = Boolean(
    selectedStock &&
    (dayChangePct !== null || selectedStock.marketState) &&
    !(selectedStock as any).historicalFallback,
  );
  const subtextParts = [
    selectedStock && !fetchingFinancials && !isLiveQuote
      ? t("historicalPricesOnly")
      : t("asOfToday"),
  ];
  if (divYieldPct !== null) {
    subtextParts.push(
      `${t("dividendYield")}: ${isPrivacy ? "••••" : `${divYieldPct.toFixed(2)}%`}`,
    );
  }
  const showSkeleton =
    fetchingFinancials && !(selectedStock && selectedStock.price > 0);
  return (
    <KPICard
      label={t("currentPrice")}
      value={
        selectedStock
          ? formatCurrency(selectedStock.price, selectedStock.currency)
          : "-"
      }
      subtext={selectedStock ? subtextParts.join(" · ") : t("asOfToday")}
      badge={
        selectedStock && !fetchingFinancials && dayChangePct !== null
          ? {
              text: isPrivacy
                ? "••••"
                : `${dayChangePct >= 0 ? "+" : ""}${dayChangePct.toFixed(2)}%`,
              type: dayChangePct >= 0 ? "gain" : "loss",
            }
          : undefined
      }
      privacy
      loading={showSkeleton}
    />
  );
};

/** Card 2: Estimated Stock Value (gold, privacy-aware) */
const EstimatedValueCard: React.FC = () => {
  const t = useT();
  const fetchingFinancials = useStockStore((s: any) => s.fetchingFinancials);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const currency = selectedStock?.currency || "USD";
  const { weightedPrice } = useValuation();
  const showSkeleton =
    fetchingFinancials && !(selectedStock && selectedStock.price > 0);
  return (
    <KPICard
      label={t("estimatedValue")}
      value={selectedStock ? formatCurrency(weightedPrice, currency) : "-"}
      subtext={t("basedOnAssumptions")}
      valueColor="var(--accent-make)"
      privacy
      loading={showSkeleton}
    />
  );
};

/** Card 3: Upside / Downside */
const UpsideDownsideCard: React.FC = () => {
  const t = useT();
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const fetchingFinancials = useStockStore((s: any) => s.fetchingFinancials);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const { upside, isGain } = useValuation();
  const showSkeleton =
    fetchingFinancials && !(selectedStock && selectedStock.price > 0);
  return (
    <KPICard
      label={t("upsideDownside")}
      value={selectedStock ? formatPercent(upside) : "-"}
      valueColor={isGain ? "var(--accent-green)" : "var(--accent-red)"}
      privacy
      loading={showSkeleton}
      badge={
        selectedStock && !fetchingFinancials && !isPrivacy
          ? {
              text: isGain ? t("gain") : t("loss"),
              type: isGain ? "gain" : "loss",
            }
          : undefined
      }
    />
  );
};

/** Card 4: Consensus Grade: horizontal gauge Bearish → Bullish */
const ConsensusGradeCard: React.FC = () => {
  const t = useT();
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const { upside, isGain } = useValuation();
  const { grade, label } = calculateConsensusGrade(selectedStock ? upside : 0);

  const gradient = isGain
    ? "linear-gradient(to right, var(--accent-make), var(--accent-green))"
    : "linear-gradient(to right, var(--accent-red), var(--accent-make))";

  return (
    <GlassPanel
      interactive
      className="p-5 flex-1 flex flex-col justify-between"
    >
      <div>
        <div className="kpi-label">{t("consensusGrade")}</div>
        <div className="kpi-value" style={{ fontSize: "1.1rem" }}>
          <FinValue value={selectedStock ? t(label) : "-"} privacy />
        </div>
      </div>
      <div className="mt-auto">
        {/* Gauge track */}
        <div
          dir="ltr"
          style={{
            background: "var(--bg-hover)",
            borderRadius: "var(--md-sys-shape-corner-full)",
            height: "8px",
            marginBlockStart: "0.6rem",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${isPrivacy ? 50 : grade}%`,
              height: "100%",
              borderRadius: "var(--md-sys-shape-corner-full)",
              background: gradient,
              transition: "width 0.2s cubic-bezier(0.2, 0, 0, 1)",
            }}
          />
        </div>
        <div
          className="kpi-sub"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "0.25rem",
          }}
        >
          <span>{t("bearish")}</span>
          <span>{t("bullish")}</span>
        </div>
      </div>
    </GlassPanel>
  );
};

/** KPI Strip: CSS Grid: 4 columns */
export const KPIStrip: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
    <div data-tour="kpi-price" className="flex flex-col">
      <CurrentPriceCard />
    </div>
    <div data-tour="kpi-value" className="flex flex-col">
      <EstimatedValueCard />
    </div>
    <div data-tour="kpi-upside" className="flex flex-col">
      <UpsideDownsideCard />
    </div>
    <div className="flex flex-col">
      <ConsensusGradeCard />
    </div>
  </div>
);

export {
  CurrentPriceCard,
  EstimatedValueCard,
  UpsideDownsideCard,
  ConsensusGradeCard,
};
