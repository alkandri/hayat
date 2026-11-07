// @ts-nocheck
"use client";

import React, { useState, useEffect } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { SCENARIO_KEYS, type ScenarioKey } from "../lib/calculator";
import {
  formatCurrency,
  formatMultiple,
  getCurrencySymbol,
} from "../lib/formatter";
import { FinValue } from "./ui/FinValue";
import FinancialNumberInput from "@/shared/ui/FinancialNumberInput";

const cellPad: React.CSSProperties = { padding: "0.65rem 1rem" };

/**
 * Editable Year-1 EPS cell.
 *
 * PRECISION INVARIANT: overrideYear1 in the store is set ONLY by user
 * keystrokes, never by React renders. This prevents the rounding round-trip:
 *
 *   calculated (full float) → toFixed(2) → displayed as "8.27"
 *   → [old bug] rounded value "8.27" fed back into store → Year 2+ drift
 *
 * Now: displayStr is local state for the <input> only. The store override
 * stays null until the user actually types. The calculator always receives
 * either null (→ full-precision baseEPS × growth) or a user-entered number.
 */
const Year1Input: React.FC<{
  scenario: ScenarioKey;
  calculated: number;
  currency: string;
}> = ({ scenario, calculated, currency }) => {
  const override = useStockStore((s: any) => s.overrideYear1[scenario]);
  const setOverrideYear1 = useStockStore((s: any) => s.setOverrideYear1);

  // Local display-only string: never fed back into calculations.
  const [displayStr, setDisplayStr] = useState(calculated.toFixed(2));

  // Sync display when stock changes (calculated changes) or override is cleared.
  useEffect(() => {
    if (override == null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayStr(calculated.toFixed(2));
    }
  }, [calculated, override]);

  return (
    <span
      dir="ltr"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.3rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--md-sys-shape-corner-medium)",
        padding: "0.4rem 0.6rem",
        background: "var(--bg-panel)",
        boxShadow: "inset 0 1px 3px rgba(0,0,0,0.05)",
      }}
    >
      <FinancialNumberInput
        min={0}
        max={999999}
        step="0.01"
        className="fin"
        value={displayStr}
        currency={currency}
        onChange={(e) => {
          const str = e.target.value;
          setDisplayStr(str); // update display immediately (responsive UX)
          const n = parseFloat(str);
          // Push to store only on valid user input.
          // Empty / invalid → null so calculator uses full-precision baseEPS × growth.
          setOverrideYear1(scenario, str === "" || isNaN(n) ? null : n);
        }}
        aria-label={`Year 1 EPS: ${scenario}`}
        style={{
          width: "72px",
          background: "transparent",
          border: "none",
          outline: "none",
          textAlign: "center",
          color: "var(--text-primary)",
          fontFamily: "inherit",
          fontSize: "0.9rem",
          fontVariantNumeric: "tabular-nums",
        }}
      />
    </span>
  );
};

export const ProjectionTable: React.FC = () => {
  const t = useT();
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const currency = selectedStock?.currency || "USD";
  const { scenarios } = useValuation();

  const scenarioHeaders = [
    { key: "worst", label: t("worstCaseDownside"), color: "var(--accent-red)" },
    { key: "normal", label: t("normalCaseBase"), color: "var(--accent-make)" },
    { key: "best", label: t("bestCaseUpside"), color: "var(--accent-green)" },
  ] as const;

  // BUG 2 FIX: reference raw ScenarioResult properties directly: no intermediate
  // rounding or recalculation. formatCurrency is applied at the final JSX render step.
  type ScenarioProp =
    | "lastYearProfit"
    | "totalProfit"
    | "totalDiscountedProfit"
    | "exitValue"
    | "exitValueToday"
    | "totalValue";
  const summaryRows: {
    code: string;
    labelKey: string;
    prop: ScenarioProp | null;
  }[] = [
    { code: "A", labelKey: "lastYearProfit", prop: "lastYearProfit" },
    { code: "", labelKey: "totalProfitSum", prop: "totalProfit" },
    {
      code: "B",
      labelKey: "totalProfitDiscounted",
      prop: "totalDiscountedProfit",
    },
    { code: "C", labelKey: "saleMultiple", prop: null }, // rendered separately as a multiple
    // Row D: s.exitValue = s.lastYearProfit × exitMultiple: full precision, never rounded
    { code: "D", labelKey: "estimatedCompanyValue", prop: "exitValue" },
    { code: "E", labelKey: "estimatedValueToday", prop: "exitValueToday" },
    { code: "F", labelKey: "totalValueToday", prop: "totalValue" },
  ];

  return (
    <div className="glass-panel overflow-x-auto mb-6 p-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-panel)] shadow-sm">
      <table
        className="w-full"
        style={{
          minWidth: "1200px",
          borderCollapse: "collapse",
          fontSize: "0.95rem",
        }}
      >
        <thead>
          <tr>
            <th
              className="text-start"
              style={{ ...cellPad, color: "var(--text-secondary)" }}
            >
              {t("year")}
            </th>
            {scenarioHeaders.map((h) => (
              <th
                key={h.key}
                className="text-center font-bold"
                style={{ ...cellPad, color: h.color }}
              >
                {h.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {scenarios.normal.projections.map((_, i) => (
            <React.Fragment key={i}>
              {/* Main row: Year 1 = editable input; Years 2-10 = static text */}
              <tr>
                <td className="font-bold" style={cellPad}>
                  <FinValue value={String(i + 1)} />
                </td>
                {SCENARIO_KEYS.map((key) => (
                  <td key={key} className="text-center" style={cellPad}>
                    {i === 0 ? (
                      selectedStock ? (
                        isPrivacy ? (
                          <FinValue
                            value={formatCurrency(
                              scenarios[key].projections[0].profit,
                              currency,
                            )}
                            privacy
                          />
                        ) : (
                          <Year1Input
                            scenario={key}
                            calculated={scenarios[key].projections[0].profit}
                            currency={currency}
                          />
                        )
                      ) : (
                        <FinValue value="-" />
                      )
                    ) : (
                      <FinValue
                        value={
                          selectedStock
                            ? formatCurrency(
                                scenarios[key].projections[i].profit,
                                currency,
                              )
                            : "-"
                        }
                        privacy
                      />
                    )}
                  </td>
                ))}
              </tr>
              {/* Sub-row: Worth Today (discounted), muted + smaller */}
              <tr>
                <td
                  className="ps-8"
                  style={{
                    ...cellPad,
                    paddingBlock: "0.2rem",
                    color: "var(--text-muted)",
                    fontSize: "0.8rem",
                  }}
                >
                  {t("worthToday")}
                </td>
                {SCENARIO_KEYS.map((key) => (
                  <td
                    key={key}
                    className="text-center"
                    style={{
                      ...cellPad,
                      paddingBlock: "0.2rem",
                      color: "var(--text-muted)",
                      fontSize: "0.8rem",
                    }}
                  >
                    <FinValue
                      value={
                        selectedStock
                          ? formatCurrency(
                              scenarios[key].projections[i].discountedProfit,
                              currency,
                            )
                          : "-"
                      }
                      privacy
                    />
                  </td>
                ))}
              </tr>
            </React.Fragment>
          ))}
        </tbody>

        {/* Summary rows: top border in --accent-make */}
        <tfoot>
          {summaryRows.map((row, idx) => (
            <tr key={row.labelKey}>
              <td
                style={{
                  ...cellPad,
                  borderTop:
                    idx === 0
                      ? "2px solid var(--accent-make)"
                      : "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontWeight: 600,
                  background: "var(--bg-panel-hover)",
                }}
              >
                {row.code && (
                  <span
                    className="fin"
                    style={{
                      color: "var(--accent-make)",
                      marginInlineEnd: "0.5rem",
                    }}
                  >
                    {row.code}
                  </span>
                )}
                {t(row.labelKey)}
              </td>
              {SCENARIO_KEYS.map((key) => (
                <td
                  key={key}
                  className="text-center font-bold"
                  style={{
                    ...cellPad,
                    borderTop:
                      idx === 0
                        ? "2px solid var(--accent-make)"
                        : "1px solid var(--border)",
                    background: "var(--bg-panel-hover)",
                  }}
                >
                  {row.prop === null ? (
                    // Row C: show the exit multiple (exitValue ÷ lastYearProfit = exact integer)
                    <FinValue
                      value={
                        selectedStock
                          ? formatMultiple(
                              scenarios[key].exitValue /
                                Math.max(scenarios[key].lastYearProfit, 1e-9),
                            )
                          : "-"
                      }
                    />
                  ) : (
                    // BUG 2 FIX: read full-precision value directly from ScenarioResult,
                    // apply formatCurrency here (the only .toFixed(2) step).
                    <FinValue
                      value={
                        selectedStock
                          ? formatCurrency(
                              scenarios[key][row.prop] as number,
                              currency,
                            )
                          : "-"
                      }
                      privacy
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tfoot>
      </table>
    </div>
  );
};
