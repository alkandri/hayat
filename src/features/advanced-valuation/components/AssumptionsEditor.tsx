// @ts-nocheck
"use client";

import React from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import {
  ASSUMPTION_BOUNDS,
  isProbabilityValid,
  SCENARIO_KEYS,
  type ScenarioKey,
} from "../lib/calculator";
import FinancialNumberInput from "@/shared/ui/FinancialNumberInput";
import { GlassPanel } from "./ui/GlassPanel";

type Field =
  | "growthY1Y5"
  | "growthY6Y10"
  | "requiredReturn"
  | "exitMultiple"
  | "probability";

const ROWS: {
  field: Field;
  labelKey: string;
  suffix: string;
  rangeHint: string;
}[] = [
  {
    field: "growthY1Y5",
    labelKey: "growthY1Y5",
    suffix: "%",
    rangeHint: "-20% .. 40%",
  },
  {
    field: "growthY6Y10",
    labelKey: "growthY6Y10",
    suffix: "%",
    rangeHint: "-20% .. 40%",
  },
  {
    field: "requiredReturn",
    labelKey: "requiredReturn",
    suffix: "%",
    rangeHint: "1% .. 100%",
  },
  {
    field: "exitMultiple",
    labelKey: "exitMultiple",
    suffix: "x",
    rangeHint: "1x .. 50x",
  },
  {
    field: "probability",
    labelKey: "probability",
    suffix: "%",
    rangeHint: "0% .. 100%",
  },
];

const SCENARIO_LABELS: Record<ScenarioKey, string> = {
  worst: "worstCase",
  normal: "normalCase",
  best: "bestCase",
};

export const AssumptionsEditor: React.FC = () => {
  const t = useT();
  const assumptions = useStockStore((s: any) => s.assumptions);
  const setAssumption = useStockStore((s: any) => s.setAssumption);
  const valid = isProbabilityValid(assumptions);

  const headerCell: React.CSSProperties = {
    background: "color-mix(in srgb, var(--accent-make) 15%, transparent)",
    color: "var(--text-primary)",
    fontWeight: 700,
    padding: "0.75rem 1rem",
    fontSize: "0.9rem",
  };

  return (
    <GlassPanel className="p-6" data-tour="assumptions">
      <div className="flex items-baseline gap-2 flex-wrap mb-4">
        <h2 style={{ fontSize: "1.25rem" }}>{t("yourAssumptions")}</h2>
        <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
          {t("editBelow")}
        </span>
      </div>

      <div className="overflow-x-auto" style={{ paddingTop: "0.25rem" }}>
        {/* CSS Grid: 4 columns × 6 rows */}
        <div
          className="grid"
          style={{
            gridTemplateColumns:
              "minmax(220px, 1.6fr) repeat(3, minmax(120px, 1fr))",
            gap: "1px",
            background: "var(--border)",
            border: "1px solid var(--border)",
            borderRadius: "var(--md-sys-shape-corner-extra-small)",
            overflow: "visible",
            minWidth: "640px",
          }}
        >
          {/* Header row */}
          <div style={headerCell}>{t("whatItMeans")}</div>
          {SCENARIO_KEYS.map((s: any) => (
            <div key={s} style={{ ...headerCell, textAlign: "center" }}>
              {t(SCENARIO_LABELS[s])}
            </div>
          ))}

          {/* Field rows */}
          {ROWS.map((row) => {
            const bounds = ASSUMPTION_BOUNDS[row.field];
            return (
              <React.Fragment key={row.field}>
                {/* "What It Means" column: slightly darker background */}
                <div
                  data-tour={
                    row.field === "growthY1Y5"
                      ? "growth-row"
                      : row.field === "requiredReturn"
                        ? "return-row"
                        : undefined
                  }
                  style={{
                    background: "var(--bg-hover)",
                    color: "var(--text-primary)",
                    fontWeight: "500",
                    padding: "0.75rem 1rem",
                    fontSize: "0.9rem",
                  }}
                >
                  <div>{t(row.labelKey)}</div>
                  <div
                    dir="ltr"
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "0.75rem",
                      marginTop: "0.15rem",
                    }}
                  >
                    ({row.rangeHint})
                  </div>
                </div>
                {SCENARIO_KEYS.map((scenario) => (
                  <div
                    key={`${row.field}-${scenario}`}
                    className="relative focus-within:z-20"
                    style={{ background: "var(--bg-panel)", padding: "0.5rem" }}
                  >
                    <div className="relative">
                      <FinancialNumberInput
                        name={`${row.field}_${scenario}`}
                        aria-label={`${t(row.labelKey)} - ${t(SCENARIO_LABELS[scenario])}`}
                        className="input-field input-field-sm fin text-center"
                        dir="ltr"
                        formatAs="number"
                        value={assumptions[scenario][row.field]}
                        min={bounds.min}
                        max={bounds.max}
                        allowNegative={bounds.min < 0}
                        step={row.field === "exitMultiple" ? 1 : 0.5}
                        onChange={(e: any) => {
                          const raw = e?.target?.value;
                          if (raw === "" || raw === "-") return;
                          const parsed = Number(raw);
                          if (!Number.isFinite(parsed)) return;
                          setAssumption(scenario, row.field, parsed);
                        }}
                        onBlur={(e: any) => {
                          const raw = e?.target?.value;
                          const parsed = Number(raw);
                          if (
                            raw === "" ||
                            raw === "-" ||
                            !Number.isFinite(parsed)
                          ) {
                            setAssumption(
                              scenario,
                              row.field,
                              assumptions[scenario][row.field],
                            );
                          }
                        }}
                      />
                      <span
                        aria-hidden
                        style={{
                          position: "absolute",
                          top: "50%",
                          transform: "translateY(-50%)",
                          right: "0.5rem",
                          color: "var(--text-muted)",
                          fontSize: "0.85rem",
                          pointerEvents: "none",
                        }}
                      >
                        {row.suffix}
                      </span>
                    </div>
                  </div>
                ))}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Probability validation: real-time */}
      <div
        role="status"
        className="mt-4 font-bold"
        style={{
          color: valid ? "var(--accent-green)" : "var(--accent-red)",
          fontSize: "0.9rem",
        }}
      >
        {valid ? `✓ ${t("totalProb100")}` : t("probWarn")}
      </div>
    </GlassPanel>
  );
};
