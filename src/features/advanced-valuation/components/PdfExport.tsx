// @ts-nocheck
"use client";

/**
 * Feature 1: Professional PDF Export
 * Uses html2canvas + jsPDF to capture the valuation and produce an A4 PDF.
 * Install deps: npm install html2canvas jspdf
 *
 * Falls back to window.print() if the libraries are not available.
 */

import React, { useState } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { formatCurrency, formatPercent } from "../lib/formatter";

export function usePdfExport() {
  const [generating, setGenerating] = useState(false);
  const t = useT();
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const valuation = useValuation();

  const exportPdf = async () => {
    setGenerating(true);
    try {
      // Dynamically import — only runs client-side, graceful fail if not installed
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas" as never) as Promise<{
          default: (
            el: HTMLElement,
            opts?: Record<string, unknown>,
          ) => Promise<HTMLCanvasElement>;
        }>,
        import("jspdf" as never) as Promise<{
          jsPDF: new (opts?: Record<string, unknown>) => JsPDFInstance;
        }>,
      ]);

      const ticker = selectedStock?.ticker ?? "DEMO";
      const name = selectedStock?.name ?? "Stock Valuation";
      const currency =
        useStockStore.getState().selectedStock?.currency ||
        useStockStore.getState().siteCurrency;
      const today = new Date().toISOString().slice(0, 10);

      // Capture the main valuation content area
      const contentEl = document.getElementById("valuation-content");
      if (!contentEl) throw new Error("valuation-content element not found");

      // Use theme-appropriate background color for capture
      const isLightTheme =
        document.documentElement.getAttribute("data-theme") === "light";
      const canvas = await html2canvas(contentEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: isLightTheme ? "#ffffff" : "#141218",
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 14;
      const contentW = pageW - margin * 2;

      // ── Header ──────────────────────────────────────────────────────────────
      // Gold accent bar
      pdf.setFillColor(255, 184, 112); // --accent-make
      pdf.rect(margin, 10, contentW, 1.5, "F");

      pdf.setFontSize(18);
      pdf.setTextColor(255, 184, 112);
      pdf.text("Stock Valuation Report", margin, 22);

      pdf.setFontSize(10);
      pdf.setTextColor(160, 155, 166);
      pdf.text(`${ticker} · ${name}`, margin, 29);
      pdf.text(`Generated: ${today}`, pageW - margin, 29, { align: "right" });

      // ── KPI Summary ─────────────────────────────────────────────────────────
      pdf.setFontSize(12);
      pdf.setTextColor(230, 224, 233);
      pdf.text("Key Metrics", margin, 38);

      const kpis = [
        {
          label: t("currentPrice"),
          value: selectedStock
            ? formatCurrency(selectedStock.price, currency)
            : "—",
        },
        {
          label: t("estimatedValue"),
          value: formatCurrency(valuation.weightedPrice, currency),
        },
        {
          label: t("upsideDownside"),
          value: selectedStock ? formatPercent(valuation.upside) : "—",
        },
      ];

      kpis.forEach((kpi, i) => {
        const x = margin + i * (contentW / 3);
        pdf.setFillColor(44, 42, 50);
        pdf.rect(x, 42, contentW / 3 - 3, 16, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(147, 143, 153);
        pdf.text(kpi.label, x + 2, 48);
        pdf.setFontSize(11);
        pdf.setTextColor(255, 184, 112);
        pdf.text(kpi.value, x + 2, 54);
      });

      // ── Assumptions ─────────────────────────────────────────────────────────
      let y = 66;
      pdf.setFontSize(12);
      pdf.setTextColor(230, 224, 233);
      pdf.text("Assumptions", margin, y);
      y += 6;

      const asmCols = ["", "Worst", "Normal", "Best"];
      const asmColW = contentW / 4;
      asmCols.forEach((col, ci) => {
        pdf.setFillColor(44, 42, 50);
        pdf.rect(margin + ci * asmColW, y, asmColW - 1, 7, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(255, 184, 112);
        pdf.text(col, margin + ci * asmColW + 2, y + 5);
      });
      y += 8;

      const asmRows = [
        {
          label: "Growth Y1-Y5 (%)",
          values: [
            assumptions.worst.growthY1Y5,
            assumptions.normal.growthY1Y5,
            assumptions.best.growthY1Y5,
          ],
        },
        {
          label: "Growth Y6-Y10 (%)",
          values: [
            assumptions.worst.growthY6Y10,
            assumptions.normal.growthY6Y10,
            assumptions.best.growthY6Y10,
          ],
        },
        {
          label: "Required Return (%)",
          values: [
            assumptions.worst.requiredReturn,
            assumptions.normal.requiredReturn,
            assumptions.best.requiredReturn,
          ],
        },
        {
          label: "Exit Multiple (x)",
          values: [
            assumptions.worst.exitMultiple,
            assumptions.normal.exitMultiple,
            assumptions.best.exitMultiple,
          ],
        },
        {
          label: "Probability (%)",
          values: [
            assumptions.worst.probability,
            assumptions.normal.probability,
            assumptions.best.probability,
          ],
        },
      ];

      asmRows.forEach((row, ri) => {
        const bg = ri % 2 === 0 ? 33 : 44;
        pdf.setFillColor(bg, bg - 2, bg + 6);
        pdf.rect(margin, y, contentW, 6, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(202, 196, 208);
        pdf.text(row.label, margin + 2, y + 4.5);
        row.values.forEach((v, ci) => {
          pdf.text(String(v), margin + (ci + 1) * asmColW + 2, y + 4.5);
        });
        y += 7;
      });

      // ── Projection Table (condensed: Y1, Y5, Y10 + summary) ─────────────────
      y += 4;
      pdf.setFontSize(12);
      pdf.setTextColor(230, 224, 233);
      pdf.text("Key Projections", margin, y);
      y += 6;

      const projCols = ["Year", "Worst", "Normal", "Best"];
      const projColW = contentW / 4;
      projCols.forEach((col, ci) => {
        pdf.setFillColor(44, 42, 50);
        pdf.rect(margin + ci * projColW, y, projColW - 1, 7, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(255, 184, 112);
        pdf.text(col, margin + ci * projColW + 2, y + 5);
      });
      y += 8;

      const keyYears = [0, 4, 9]; // indices for Y1, Y5, Y10
      keyYears.forEach((idx, ri) => {
        const yearNum = idx + 1;
        const bg = ri % 2 === 0 ? 33 : 44;
        pdf.setFillColor(bg, bg - 2, bg + 6);
        pdf.rect(margin, y, contentW, 6, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(202, 196, 208);
        pdf.text(`Year ${yearNum}`, margin + 2, y + 4.5);
        [
          valuation.scenarios.worst,
          valuation.scenarios.normal,
          valuation.scenarios.best,
        ].forEach((sc, ci) => {
          pdf.text(
            formatCurrency(sc.projections[idx].profit, currency),
            margin + (ci + 1) * projColW + 2,
            y + 4.5,
          );
        });
        y += 7;
      });

      // Summary rows
      const summaryRows = [
        {
          label: "Total Value Today",
          values: [
            valuation.scenarios.worst.totalValue,
            valuation.scenarios.normal.totalValue,
            valuation.scenarios.best.totalValue,
          ],
        },
      ];
      summaryRows.forEach((row, ri) => {
        const bg = ri % 2 === 0 ? 55 : 44;
        pdf.setFillColor(bg, bg - 2, bg + 6);
        pdf.rect(margin, y, contentW, 6, "F");
        pdf.setFontSize(8);
        pdf.setTextColor(255, 184, 112);
        pdf.text(row.label, margin + 2, y + 4.5);
        row.values.forEach((v, ci) => {
          pdf.text(
            formatCurrency(v, currency),
            margin + (ci + 1) * projColW + 2,
            y + 4.5,
          );
        });
        y += 7;
      });

      // ── Weighted Price ───────────────────────────────────────────────────────
      y += 6;
      pdf.setFillColor(44, 42, 50);
      pdf.rect(margin, y, contentW, 16, "F");
      pdf.setFontSize(10);
      pdf.setTextColor(147, 143, 153);
      pdf.text(t("estimatedPrice"), margin + 2, y + 6);
      pdf.setFontSize(16);
      pdf.setTextColor(255, 184, 112);
      pdf.text(
        formatCurrency(valuation.weightedPrice, currency),
        margin + 2,
        y + 13,
      );

      // ── Main content screenshot (on a new page if it fits) ───────────────────
      pdf.addPage();
      const imgH = (canvas.height / canvas.width) * contentW;
      let imgY = 10;
      const maxImgH = pageH - 20;
      if (imgH <= maxImgH) {
        pdf.addImage(imgData, "PNG", margin, imgY, contentW, imgH);
      } else {
        // Multi-page image splitting
        let srcY = 0;
        while (srcY < canvas.height) {
          const sliceH = Math.min(
            (maxImgH / contentW) * canvas.width,
            canvas.height - srcY,
          );
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceH;
          sliceCanvas
            .getContext("2d")
            ?.drawImage(
              canvas,
              0,
              srcY,
              canvas.width,
              sliceH,
              0,
              0,
              canvas.width,
              sliceH,
            );
          pdf.addImage(
            sliceCanvas.toDataURL("image/png"),
            "PNG",
            margin,
            imgY,
            contentW,
            (sliceH / canvas.width) * contentW,
          );
          srcY += sliceH;
          if (srcY < canvas.height) {
            pdf.addPage();
            imgY = 10;
          }
        }
      }

      // ── Footer ───────────────────────────────────────────────────────────────
      const totalPages = (
        pdf as unknown as { internal: { getNumberOfPages(): number } }
      ).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(7);
        pdf.setTextColor(100, 95, 108);
        pdf.text(
          "Values are estimates for informational purposes only. Not financial advice. Generated by HayaTech.",
          pageW / 2,
          pageH - 6,
          { align: "center" },
        );
      }

      pdf.save(`${ticker}_valuation_${today}.pdf`);
    } catch (err) {
      console.error("PDF export failed, falling back to print:", err);
      window.print();
    } finally {
      setGenerating(false);
    }
  };

  return { exportPdf, generating };
}

// Type shim so TypeScript is happy with the dynamic import
interface JsPDFInstance {
  internal: {
    pageSize: { getWidth(): number; getHeight(): number };
    getNumberOfPages(): number;
  };
  addImage(
    data: string,
    format: string,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void;
  addPage(): void;
  setPage(n: number): void;
  save(filename: string): void;
  setFontSize(size: number): void;
  setTextColor(r: number, g: number, b: number): void;
  setFillColor(r: number, g: number, b: number): void;
  text(
    text: string,
    x: number,
    y: number,
    opts?: Record<string, unknown>,
  ): void;
  rect(x: number, y: number, w: number, h: number, style: string): void;
}
