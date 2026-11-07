"use client";

import React from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { generateAlphaNote, generateBetaNote } from "../lib/calculator";
import { GlassPanel } from "./ui/GlassPanel";

/** Dynamic Footnotes: FEATURES.md §7 */
export const DynamicFootnotes: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const { upside } = useValuation();

  const rawAlpha = selectedStock
    ? generateAlphaNote(upside, selectedStock.sector, lang)
    : t("alphaDefault");
  const rawBeta = selectedStock
    ? generateBetaNote(upside, selectedStock.sector, lang)
    : t("betaDefault");
  const maskDigits = (str: string) =>
    isPrivacy ? str.replace(/[+-]?\d+(?:\.\d+)?%/g, "••••%") : str;
  const alpha = maskDigits(rawAlpha);
  const beta = maskDigits(rawBeta);

  return (
    <GlassPanel
      className="p-5"
      style={{ borderInlineStart: "3px solid var(--accent-make)" }}
    >
      <p
        style={{
          fontSize: "0.9rem",
          color: "var(--text-secondary)",
          margin: 0,
        }}
      >
        <strong style={{ color: "var(--accent-make)" }}>α</strong>: {alpha}
      </p>
      <p
        style={{
          fontSize: "0.9rem",
          color: "var(--text-secondary)",
          margin: "0.6rem 0 0",
        }}
      >
        <strong style={{ color: "var(--accent-make)" }}>β</strong>: {beta}
      </p>
    </GlassPanel>
  );
};
