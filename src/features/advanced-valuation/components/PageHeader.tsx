"use client";

import React from "react";
import {
  useStockStore,
  useT,
  type Theme,
} from "@/features/advanced-valuation/store/useStockStore";
import { PrivacyToggle } from "./PrivacyToggle";
import { ExportDropdown } from "./ExportDropdown";
import { MarketModeToggle } from "./MarketModeToggle";

const THEMES: Theme[] = ["dark", "light", "executive"];

export const PageHeader: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const setLang = useStockStore((s: any) => s.setLang);
  const theme = useStockStore((s: any) => s.theme);
  const setTheme = useStockStore((s: any) => s.setTheme);
  const setTourStep = useStockStore((s: any) => s.setTourStep);
  const compareMode = useStockStore((s: any) => s.compareMode);
  const setCompareMode = useStockStore((s: any) => s.setCompareMode);

  return (
    <header style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Top row: title + controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 style={{ color: "var(--accent-make)" }}>{t("title")}</h1>
          <p
            style={{
              color: "var(--text-secondary)",
              marginBlockStart: "0.25rem",
            }}
          >
            {t("subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <PrivacyToggle />
          <ExportDropdown />

          {/* Compare mode toggle */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCompareMode(!compareMode)}
            style={{ width: "auto" }}
            aria-pressed={compareMode}
          >
            <span className="btn-text-mobile-hide">
              {compareMode ? t("compare.back") : t("compare.title")}
            </span>
            <span aria-hidden>⇄</span>
          </button>
        </div>
      </div>

      {/* Second row: Market Mode Toggle (bear/normal/bull): affects assumptions */}
      <div className="no-print">
        <MarketModeToggle />
      </div>
    </header>
  );
};
