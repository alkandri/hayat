"use client";

/**
 * Feature 10: Market Mode Toggle: 🐻 Bear | ⚖️ Normal | 🐂 Bull
 * Shifts default assumptions. Only resets if user hasn't manually edited.
 * If user has edited: shows confirmation dialog before resetting.
 */

import React, { useState } from "react";
import {
  useStockStore,
  useT,
  type MarketMode,
} from "@/features/advanced-valuation/store/useStockStore";
import { GlassPanel } from "./ui/GlassPanel";

const MODES: { key: MarketMode; emoji: string; labelKey: string }[] = [
  { key: "bear", emoji: "🐻", labelKey: "market.bear" },
  { key: "normal", emoji: "⚖️", labelKey: "market.normal" },
  { key: "bull", emoji: "🐂", labelKey: "market.bull" },
];

export const MarketModeToggle: React.FC = () => {
  const t = useT();
  const marketMode = useStockStore((s: any) => s.marketMode);
  const applyMarketMode = useStockStore((s: any) => s.applyMarketMode);
  const assumptionsUserModified = useStockStore(
    (s: any) => s.assumptionsUserModified,
  );
  const [pendingMode, setPendingMode] = useState<MarketMode | null>(null);

  const handleSelect = (mode: MarketMode) => {
    if (mode === marketMode) return;
    if (assumptionsUserModified) {
      setPendingMode(mode); // show confirm dialog
    } else {
      applyMarketMode(mode);
    }
  };

  const confirmReset = () => {
    if (pendingMode) applyMarketMode(pendingMode);
    setPendingMode(null);
  };

  const pillStyle = (active: boolean): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: "0.3rem",
    padding: "0.5rem 0.9rem",
    minHeight: "44px",
    minWidth: "44px",
    border: `1px solid ${active ? "var(--accent-make)" : "var(--border)"}`,
    background: active ? "var(--accent-make)" : "transparent",
    color: active
      ? "var(--md-sys-color-on-secondary)"
      : "var(--text-secondary)",
    borderRadius: "var(--md-sys-shape-corner-full)",
    cursor: "pointer",
    fontSize: "0.8rem",
    fontFamily: "inherit",
    transition: "var(--transition-smooth)",
    fontWeight: active ? 600 : 400,
  });

  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
        role="group"
        aria-label={t("market.mode")}
      >
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
          {t("market.mode")}:
        </span>
        {MODES.map(({ key, emoji, labelKey }) => (
          <button
            key={key}
            type="button"
            style={pillStyle(marketMode === key)}
            onClick={() => handleSelect(key)}
            aria-pressed={marketMode === key}
          >
            <span aria-hidden>{emoji}</span>
            {t(labelKey)}
          </button>
        ))}
      </div>

      {/* Confirmation dialog */}
      {pendingMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1500] flex items-center justify-center p-4"
          style={{
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(4px)",
          }}
        >
          <GlassPanel className="p-6 w-full max-w-sm">
            <p style={{ marginBlockEnd: "1.25rem" }}>
              {t("market.confirmReset")}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "auto" }}
                onClick={() => setPendingMode(null)}
              >
                {t("market.confirmNo")}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "auto" }}
                onClick={confirmReset}
              >
                {t("market.confirmYes")}
              </button>
            </div>
          </GlassPanel>
        </div>
      )}
    </>
  );
};
