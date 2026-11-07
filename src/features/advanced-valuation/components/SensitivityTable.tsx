"use client";

/**
 * Feature 6: Sensitivity Analysis / What-If Table
 * Uses the existing calculateValuation function: no new math.
 * Shows how estimated value changes as one assumption varies ±10/20%.
 */

import React, { useMemo, useState } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import {
  calculateValuation,
  NO_OVERRIDES,
  type Assumptions,
  type ScenarioKey,
} from "../lib/calculator";
import { formatCurrency } from "../lib/formatter";
import { GlassPanel } from "./ui/GlassPanel";
import { FinValue } from "./ui/FinValue";

type SensVar = "growthY1Y5" | "growthY6Y10" | "requiredReturn" | "exitMultiple";
type SensScenario = ScenarioKey | "weighted";

const VARIABLES: { key: SensVar; labelKey: string }[] = [
  { key: "growthY1Y5", labelKey: "sensitivity.growthY1Y5" },
  { key: "growthY6Y10", labelKey: "sensitivity.growthY6Y10" },
  { key: "requiredReturn", labelKey: "sensitivity.requiredReturn" },
  { key: "exitMultiple", labelKey: "sensitivity.exitMultiple" },
];

const SCENARIOS: { key: SensScenario; labelKey: string }[] = [
  { key: "worst", labelKey: "worstCase" },
  { key: "normal", labelKey: "normalCase" },
  { key: "best", labelKey: "bestCase" },
  { key: "weighted", labelKey: "sensitivity.weighted" },
];

/** Generate 5 variation points for the chosen variable */
function getVariations(base: number, variable: SensVar): number[] {
  if (variable === "requiredReturn") {
    return [base - 2, base - 1, base, base + 1, base + 2];
  }
  if (variable === "exitMultiple") {
    return [
      Math.max(1, base - 4),
      Math.max(1, base - 2),
      base,
      base + 2,
      base + 4,
    ];
  }
  // growthY1Y5 / growthY6Y10: ±10% / ±20% of base
  return [
    Math.max(-50, base - base * 0.2),
    Math.max(-50, base - base * 0.1),
    base,
    base + base * 0.1,
    base + base * 0.2,
  ].map((v) => Math.round(v * 10) / 10);
}

/** Compute estimated value for a single variation */
function computeForVariation(
  assumptions: Assumptions,
  variable: SensVar,
  varValue: number,
  currentPrice: number | null,
  baseEPS: number,
  sensScenario: SensScenario,
): number {
  const modifiedAssumptions: Assumptions = {
    worst: { ...assumptions.worst },
    normal: { ...assumptions.normal },
    best: { ...assumptions.best },
  };

  if (sensScenario === "weighted") {
    // Modify the variable in ALL three scenarios
    (Object.keys(modifiedAssumptions) as ScenarioKey[]).forEach((sk) => {
      (modifiedAssumptions[sk] as unknown as Record<string, number>)[variable] =
        varValue;
    });
  } else {
    // Modify only the chosen scenario
    (modifiedAssumptions[sensScenario] as unknown as Record<string, number>)[
      variable
    ] = varValue;
  }

  const result = calculateValuation(
    baseEPS,
    modifiedAssumptions,
    currentPrice,
    NO_OVERRIDES,
  );

  if (sensScenario === "weighted") return result.weightedPrice;
  return result.scenarios[sensScenario].totalValue;
}

export const SensitivityTable: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const currency = selectedStock?.currency || "USD";
  const currentPrice = selectedStock?.price ?? null;
  const baseEPS = selectedStock?.eps ?? 1.0;

  const [open, setOpen] = useState(false);
  const [variable, setVariable] = useState<SensVar>("growthY1Y5");
  const [sensScenario, setSensScenario] = useState<SensScenario>("weighted");

  // Base value of the selected variable (from Normal case or cross-scenario average)
  const baseValue = useMemo(() => {
    if (sensScenario === "weighted") {
      // Use Normal case as reference base for weighted
      return assumptions.normal[
        variable as keyof typeof assumptions.normal
      ] as number;
    }
    return assumptions[sensScenario][
      variable as keyof typeof assumptions.normal
    ] as number;
  }, [assumptions, variable, sensScenario]);

  const variations = useMemo(
    () => getVariations(baseValue, variable),
    [baseValue, variable],
  );

  const results = useMemo(
    () =>
      variations.map((v) =>
        computeForVariation(
          assumptions,
          variable,
          v,
          currentPrice,
          baseEPS,
          sensScenario,
        ),
      ),
    [assumptions, variable, variations, currentPrice, baseEPS, sensScenario],
  );

  const currentIdx = 2; // middle variation = current value

  const selectStyle: React.CSSProperties = {
    background: "var(--bg-input)",
    border: "1px solid var(--border)",
    borderRadius: "var(--md-sys-shape-corner-extra-small)",
    color: "var(--text-primary)",
    padding: "0.4rem 0.6rem",
    fontSize: "0.85rem",
    fontFamily: "inherit",
    cursor: "pointer",
  };

  return (
    <div>
      {/* Collapsible header */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          color: "var(--text-secondary)",
          fontFamily: "inherit",
          fontSize: "0.95rem",
          fontWeight: 600,
          padding: "0.5rem 0",
          width: "100%",
          textAlign: "start",
        }}
        aria-expanded={open}
      >
        <span
          style={{
            display: "inline-block",
            transform: open ? "rotate(90deg)" : "none",
            transition: "transform 0.2s cubic-bezier(0.2,0,0,1)",
          }}
          aria-hidden
        >
          ▶
        </span>
        {t("sensitivity.title")}
      </button>

      {open && (
        <GlassPanel className="p-5 mt-2" data-tour="sensitivity">
          {/* Controls */}
          <div
            className="flex flex-wrap gap-4 mb-5"
            style={{ alignItems: "center" }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <label
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                {t("sensitivity.variable")}:
              </label>
              <select
                key={`var-${lang}`}
                aria-label={t("sensitivity.variable")}
                style={selectStyle}
                value={variable}
                onChange={(e) => setVariable(e.target.value as SensVar)}
              >
                {VARIABLES.map(({ key, labelKey }) => (
                  <option key={key} value={key}>
                    {t(labelKey)}
                  </option>
                ))}
              </select>
            </div>
            <div
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <label
                style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}
              >
                {t("sensitivity.scenario")}:
              </label>
              <select
                key={`scen-${lang}`}
                aria-label={t("sensitivity.scenario")}
                style={selectStyle}
                value={sensScenario}
                onChange={(e) =>
                  setSensScenario(e.target.value as SensScenario)
                }
              >
                {SCENARIOS.map(({ key, labelKey }) => (
                  <option key={key} value={key}>
                    {t(labelKey)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.9rem",
                minWidth: "480px",
              }}
            >
              <tbody>
                {/* Variable values row */}
                <tr>
                  <td
                    style={{
                      padding: "0.6rem 0.8rem",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      fontSize: "0.8rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {t(
                      VARIABLES.find((v) => v.key === variable)?.labelKey ??
                        variable,
                    )}
                  </td>
                  {variations.map((v, i) => (
                    <td
                      key={i}
                      style={{
                        padding: "0.6rem 0.8rem",
                        textAlign: "center",
                        fontWeight: i === currentIdx ? 700 : 400,
                        color:
                          i === currentIdx
                            ? "var(--accent-make)"
                            : "var(--text-secondary)",
                        border:
                          i === currentIdx
                            ? "2px solid var(--accent-make)"
                            : "1px solid var(--border)",
                        borderRadius: "var(--md-sys-shape-corner-extra-small)",
                        background:
                          i === currentIdx
                            ? "color-mix(in srgb, var(--accent-make) 8%, transparent)"
                            : undefined,
                        fontVariantNumeric: "tabular-nums",
                      }}
                      className="fin"
                      dir="ltr"
                    >
                      {variable === "exitMultiple"
                        ? `${v.toFixed(0)}x`
                        : `${v.toFixed(1)}%`}
                    </td>
                  ))}
                </tr>

                {/* Estimated value row */}
                <tr>
                  <td
                    style={{
                      padding: "0.6rem 0.8rem",
                      color: "var(--text-secondary)",
                      fontWeight: 600,
                      fontSize: "0.8rem",
                    }}
                  >
                    {t("estimatedPrice")}
                  </td>
                  {results.map((val, i) => {
                    const isOver = currentPrice != null && val > currentPrice;
                    const isUnder = currentPrice != null && val <= currentPrice;
                    const cellColor = isOver
                      ? "var(--accent-green)"
                      : isUnder
                        ? "var(--accent-red)"
                        : "var(--text-primary)";
                    return (
                      <td
                        key={i}
                        style={{
                          padding: "0.6rem 0.8rem",
                          textAlign: "center",
                          fontWeight: i === currentIdx ? 700 : 500,
                          color: cellColor,
                          border:
                            i === currentIdx
                              ? "2px solid var(--accent-make)"
                              : "1px solid var(--border)",
                          borderRadius:
                            "var(--md-sys-shape-corner-extra-small)",
                          background:
                            i === currentIdx
                              ? "color-mix(in srgb, var(--accent-make) 8%, transparent)"
                              : undefined,
                          fontVariantNumeric: "tabular-nums",
                        }}
                        className="fin"
                        dir="ltr"
                      >
                        <FinValue
                          value={formatCurrency(val, currency)}
                          privacy
                        />
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {currentPrice && (
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--text-muted)",
                marginBlockStart: "0.75rem",
              }}
            >
              <span style={{ color: "var(--accent-green)" }}>● </span>
              {t("upsideDownside")} ↑ &nbsp;
              <span style={{ color: "var(--accent-red)" }}>● </span>
              {t("upsideDownside")} ↓ &nbsp;
              {t("chart.currentPrice").replace(
                "{price}",
                formatCurrency(currentPrice, currency, isPrivacy),
              )}
            </div>
          )}
        </GlassPanel>
      )}
    </div>
  );
};
