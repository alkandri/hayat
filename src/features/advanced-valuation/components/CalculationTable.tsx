"use client";

import React from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { formatCurrency } from "../lib/formatter";
import { FinValue } from "./ui/FinValue";

const cellPad: React.CSSProperties = { padding: "0.65rem 1rem" };

/** Weighted Price Calculation Table — FEATURES.md §6 */
export const CalculationTable: React.FC = () => {
  const t = useT();
  const assumptions = useStockStore((s: any) => s.assumptions);
  const currency = useStockStore(
    (s: any) => s.selectedStock?.currency || s.siteCurrency,
  );
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const { scenarios, weightedPrice } = useValuation();

  // Display order per spec: Normal, Best, Worst
  const rows = [
    {
      labelKey: "normalCase",
      prob: assumptions.normal.probability,
      value: scenarios.normal.totalValue,
    },
    {
      labelKey: "bestCase",
      prob: assumptions.best.probability,
      value: scenarios.best.totalValue,
    },
    {
      labelKey: "worstCase",
      prob: assumptions.worst.probability,
      value: scenarios.worst.totalValue,
    },
  ];

  const totalProb = rows.reduce((sum, r) => sum + r.prob, 0);

  return (
    <div className="glass-panel overflow-x-auto mb-6 p-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-panel)] shadow-sm">
      <table
        className="w-full"
        style={{ borderCollapse: "collapse", fontSize: "0.95rem" }}
      >
        <thead>
          <tr>
            <th
              className="text-start"
              style={{ ...cellPad, color: "var(--text-secondary)" }}
            >
              {t("scenario")}
            </th>
            <th
              className="text-center"
              style={{ ...cellPad, color: "var(--text-secondary)" }}
            >
              {t("probabilityCol")}
            </th>
            <th
              className="text-center"
              style={{ ...cellPad, color: "var(--text-secondary)" }}
            >
              {t("priceCol")}
            </th>
            <th
              className="text-center"
              style={{ ...cellPad, color: "var(--text-secondary)" }}
            >
              {t("probTimesPrice")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.labelKey}>
              <td style={cellPad}>{t(row.labelKey)}</td>
              <td className="text-center" style={cellPad}>
                <FinValue value={`${row.prob}%`} />
              </td>
              <td className="text-center" style={cellPad}>
                <FinValue
                  value={
                    selectedStock ? formatCurrency(row.value, currency) : "—"
                  }
                  privacy
                />
              </td>
              <td className="text-center" style={cellPad}>
                <FinValue
                  value={
                    selectedStock
                      ? formatCurrency((row.value * row.prob) / 100, currency)
                      : "—"
                  }
                  privacy
                />
              </td>
            </tr>
          ))}
          {/* Total row: accent-make tint + bold + accent-make color */}
          <tr
            style={{
              background: "var(--accent-make)",
              color: "var(--text-on-make)",
              fontWeight: 700,
            }}
          >
            <td style={cellPad}>{t("estimatedPrice")}</td>
            <td className="text-center" style={cellPad}>
              <FinValue value={`${totalProb}%`} />
            </td>
            <td style={cellPad} />
            <td className="text-center" style={cellPad}>
              <FinValue
                value={
                  selectedStock ? formatCurrency(weightedPrice, currency) : "—"
                }
                privacy
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
