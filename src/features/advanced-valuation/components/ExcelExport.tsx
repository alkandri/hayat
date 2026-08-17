// @ts-nocheck
"use client";

/**
 * Feature 2: Excel Export
 * Uses ExcelJS to generate a .xlsx workbook with 3 sheets.
 * Install deps: npm install exceljs
 *
 * Falls back to CSV download if ExcelJS is not available.
 */

import { useState } from "react";
import { useStockStore } from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { getCurrencySymbol } from "../lib/formatter";
import { SCENARIO_KEYS } from "../lib/calculator";

// Accent colors for worksheet headers
const COLOR_WORST = "FF f43f5e".replace(" ", ""); // losses red
const COLOR_NORMAL = "FF ffb870".replace(" ", ""); // accent-make gold
const COLOR_BEST = "FF 55d6a3".replace(" ", ""); // gains green
const COLOR_HEADER = "FF 211f26".replace(" ", ""); // dark surface

function fmtNum(v: number, dp = 2): string {
  return v.toFixed(dp);
}

export function useExcelExport() {
  const [generating, setGenerating] = useState(false);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const valuation = useValuation();

  const exportExcel = async () => {
    setGenerating(true);
    try {
      // Dynamic import — runtime only

      const ExcelJS: any = await import("exceljs" as never).then(
        (m: any) => m.default ?? m,
      );
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "HayaTech";
      workbook.created = new Date();

      const ticker = selectedStock?.ticker ?? "DEMO";
      const currency =
        useStockStore.getState().selectedStock?.currency ||
        useStockStore.getState().siteCurrency;
      const sym = getCurrencySymbol(currency).trim();
      const today = new Date().toISOString().slice(0, 10);

      // ── Sheet 1: Summary ───────────────────────────────────────────────────
      const summary = workbook.addWorksheet("Summary");
      summary.columns = [{ width: 30 }, { width: 20 }];

      const titleRow = summary.addRow(["Stock Valuation Report"]);
      titleRow.font = { bold: true, size: 14, color: { argb: COLOR_HEADER } };
      titleRow.getCell(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLOR_NORMAL },
      };

      summary.addRow([`Date: ${today}`]);
      summary.addRow([`Ticker: ${ticker} — ${selectedStock?.name ?? ""}`]);
      summary.addRow([]);

      const kpiHeader = summary.addRow(["Metric", "Value"]);
      kpiHeader.font = { bold: true };
      kpiHeader.getCell(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2b2930" },
      };
      kpiHeader.getCell(2).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2b2930" },
      };

      const kpiRows = [
        [
          "Current Price",
          selectedStock ? `${sym}${fmtNum(selectedStock.price)}` : "—",
        ],
        ["Estimated Value", `${sym}${fmtNum(valuation.weightedPrice)}`],
        [
          "Upside / Downside",
          selectedStock
            ? `${valuation.upside >= 0 ? "+" : ""}${fmtNum(valuation.upside, 1)}%`
            : "—",
        ],
      ];
      kpiRows.forEach((row) => summary.addRow(row));

      // ── Sheet 2: Assumptions ───────────────────────────────────────────────
      const asmSheet = workbook.addWorksheet("Assumptions");
      asmSheet.columns = [
        { width: 32 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
      ];

      const asmHeader = asmSheet.addRow([
        "Metric",
        "Worst Case",
        "Normal Case",
        "Best Case",
      ]);
      asmHeader.font = { bold: true };
      asmHeader.getCell(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2b2930" },
      };
      asmHeader.getCell(2).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLOR_WORST.replace("FF", "FF") },
      };
      asmHeader.getCell(3).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLOR_NORMAL },
      };
      asmHeader.getCell(4).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: COLOR_BEST },
      };

      const asmRows = [
        [
          "Growth Y1-Y5 (%)",
          assumptions.worst.growthY1Y5,
          assumptions.normal.growthY1Y5,
          assumptions.best.growthY1Y5,
        ],
        [
          "Growth Y6-Y10 (%)",
          assumptions.worst.growthY6Y10,
          assumptions.normal.growthY6Y10,
          assumptions.best.growthY6Y10,
        ],
        [
          "Required Return (%)",
          assumptions.worst.requiredReturn,
          assumptions.normal.requiredReturn,
          assumptions.best.requiredReturn,
        ],
        [
          "Exit Multiple (x)",
          assumptions.worst.exitMultiple,
          assumptions.normal.exitMultiple,
          assumptions.best.exitMultiple,
        ],
        [
          "Probability (%)",
          assumptions.worst.probability,
          assumptions.normal.probability,
          assumptions.best.probability,
        ],
      ];
      asmRows.forEach((row) => asmSheet.addRow(row));

      // ── Sheet 3: Projections ───────────────────────────────────────────────
      const projSheet = workbook.addWorksheet("Projections");
      projSheet.columns = [
        { width: 8 },
        { width: 16 },
        { width: 16 }, // worst profit, worth today
        { width: 16 },
        { width: 16 }, // normal profit, worth today
        { width: 16 },
        { width: 16 }, // best profit, worth today
      ];

      const projHeader = projSheet.addRow([
        "Year",
        "Worst Profit",
        "Worst Worth Today",
        "Normal Profit",
        "Normal Worth Today",
        "Best Profit",
        "Best Worth Today",
      ]);
      projHeader.font = { bold: true };
      [1, 2, 3, 4, 5, 6, 7].forEach((ci) => {
        const color =
          ci <= 2 ? COLOR_WORST : ci <= 4 ? COLOR_NORMAL : COLOR_BEST;
        projHeader.getCell(ci).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: color },
        };
      });

      // 10 data rows
      for (let i = 0; i < 10; i++) {
        const w = valuation.scenarios.worst.projections[i];
        const n = valuation.scenarios.normal.projections[i];
        const b = valuation.scenarios.best.projections[i];
        projSheet.addRow([
          i + 1,
          Number(w.profit.toFixed(2)),
          Number(w.discountedProfit.toFixed(2)),
          Number(n.profit.toFixed(2)),
          Number(n.discountedProfit.toFixed(2)),
          Number(b.profit.toFixed(2)),
          Number(b.discountedProfit.toFixed(2)),
        ]);
      }

      // Summary rows
      projSheet.addRow([]);
      const summaryLabels: [string, ...number[]][] = [
        [
          "Last Year Profit",
          valuation.scenarios.worst.lastYearProfit,
          NaN,
          valuation.scenarios.normal.lastYearProfit,
          NaN,
          valuation.scenarios.best.lastYearProfit,
          NaN,
        ],
        [
          "Total Profit (Sum)",
          valuation.scenarios.worst.totalProfit,
          NaN,
          valuation.scenarios.normal.totalProfit,
          NaN,
          valuation.scenarios.best.totalProfit,
          NaN,
        ],
        [
          "Total Discounted Profit",
          valuation.scenarios.worst.totalDiscountedProfit,
          NaN,
          valuation.scenarios.normal.totalDiscountedProfit,
          NaN,
          valuation.scenarios.best.totalDiscountedProfit,
          NaN,
        ],
        [
          "Exit Value",
          valuation.scenarios.worst.exitValue,
          NaN,
          valuation.scenarios.normal.exitValue,
          NaN,
          valuation.scenarios.best.exitValue,
          NaN,
        ],
        [
          "Exit Value Today",
          valuation.scenarios.worst.exitValueToday,
          NaN,
          valuation.scenarios.normal.exitValueToday,
          NaN,
          valuation.scenarios.best.exitValueToday,
          NaN,
        ],
        [
          "Total Value Today",
          valuation.scenarios.worst.totalValue,
          NaN,
          valuation.scenarios.normal.totalValue,
          NaN,
          valuation.scenarios.best.totalValue,
          NaN,
        ],
      ];

      summaryLabels.forEach(([label, ...vals]) => {
        const row = projSheet.addRow([
          label,
          ...vals.map((v) =>
            isNaN(v as number) ? "" : Number((v as number).toFixed(2)),
          ),
        ]);
        row.font = { bold: true };
      });

      // Probability × price summary row
      projSheet.addRow([]);
      SCENARIO_KEYS.forEach((k) => {
        const prob = assumptions[k].probability;
        const tv = valuation.scenarios[k].totalValue;
        projSheet.addRow([
          `${k} (${prob}%): ${sym}${fmtNum(tv)} × ${prob}% = ${sym}${fmtNum((tv * prob) / 100)}`,
        ]);
      });
      projSheet.addRow([
        `Estimated Stock Price: ${sym}${fmtNum(valuation.weightedPrice)}`,
      ]).font = { bold: true, size: 12 };

      // ── Write buffer → download ────────────────────────────────────────────
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${ticker}_valuation_${today}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Excel export failed:", err);
      // Fallback: export as CSV
      const ticker = selectedStock?.ticker ?? "DEMO";
      const today = new Date().toISOString().slice(0, 10);
      const lines = ["Year,Worst Profit,Normal Profit,Best Profit"];
      for (let i = 0; i < 10; i++) {
        lines.push(
          [
            i + 1,
            valuation.scenarios.worst.projections[i].profit.toFixed(2),
            valuation.scenarios.normal.projections[i].profit.toFixed(2),
            valuation.scenarios.best.projections[i].profit.toFixed(2),
          ].join(","),
        );
      }
      const blob = new Blob(["﻿" + lines.join("\n")], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${ticker}_valuation_${today}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  };

  return { exportExcel, generating };
}
