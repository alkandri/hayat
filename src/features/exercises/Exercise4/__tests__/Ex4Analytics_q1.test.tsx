import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

let mockFinancialData: Record<string, unknown> = {};

vi.mock("@/shared/lib/context/FinanceContext", () => ({
  useFinanceData: () => ({
    financialData: mockFinancialData,
    updateExerciseData: vi.fn(),
    privacyMode: false,
  }),
}));

vi.mock("@/shared/lib/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en" }),
}));

import Ex4Analytics from "../Ex4Analytics";

describe("Checkpoint 16 Q1 — Financial Health Review (/analytics) Current Status coloring", () => {
  beforeEach(() => {
    mockFinancialData = { settings: { currencySymbol: "KWD" } };
  });

  it("renders all three KPI Current Status figures as finance-neutral on a zero-data baseline", () => {
    const html = renderToStaticMarkup(<Ex4Analytics />);
    const matches = [
      ...html.matchAll(
        /<strong[^>]*data-testid="kpi-current-status"[^>]*>([^<]+)<\/strong>/g,
      ),
    ];
    expect(matches).toHaveLength(3);
    for (const m of matches) {
      expect(m[0]).toContain("finance-neutral");
      expect(m[0]).toContain("color:var(--text-muted)");
      expect(m[1]).toBe("0.0%");
    }
  });

  it("colors Savings Rate 5.0% and Housing 95.0% as finance-rose, and Debt Ratio 0.0% as finance-emerald when salary=1000 and rent=950", () => {
    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      incomeStatement: {
        userEdited: true,
        income: { salary_current: 1000 },
        expenses: { rent_current: 950 },
      },
    };

    const html = renderToStaticMarkup(<Ex4Analytics />);
    const matches = [
      ...html.matchAll(
        /<strong[^>]*data-testid="kpi-current-status"[^>]*>([^<]+)<\/strong>/g,
      ),
    ];
    expect(matches).toHaveLength(3);

    // 1. Savings Rate: 5.0% (< 10% minimum) -> finance-rose
    expect(matches[0]![1]).toBe("5.0%");
    expect(matches[0]![0]).toContain("finance-rose");
    expect(matches[0]![0]).toContain("color:var(--danger)");

    // 2. Housing KPI: 95.0% (> 28% limit) -> finance-rose
    expect(matches[1]![1]).toBe("95.0%");
    expect(matches[1]![0]).toContain("finance-rose");
    expect(matches[1]![0]).toContain("color:var(--danger)");

    // 3. Debt Ratio: 0.0% (<= 15% limit with active income) -> finance-emerald
    expect(matches[2]![1]).toBe("0.0%");
    expect(matches[2]![0]).toContain("finance-emerald");
    expect(matches[2]![0]).toContain("color:var(--accent-save)");
  });

  it("colors all three KPI Current Status figures as finance-emerald when healthy (salary=2000, rent=400)", () => {
    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      incomeStatement: {
        userEdited: true,
        income: { salary_current: 2000 },
        expenses: { rent_current: 400 },
      },
    };

    const html = renderToStaticMarkup(<Ex4Analytics />);
    const matches = [
      ...html.matchAll(
        /<strong[^>]*data-testid="kpi-current-status"[^>]*>([^<]+)<\/strong>/g,
      ),
    ];
    expect(matches).toHaveLength(3);
    expect(matches[0]![1]).toBe("80.0%");
    expect(matches[0]![0]).toContain("finance-emerald");
    expect(matches[1]![1]).toBe("20.0%");
    expect(matches[1]![0]).toContain("finance-emerald");
    expect(matches[2]![1]).toBe("0.0%");
    expect(matches[2]![0]).toContain("finance-emerald");
  });

  it("Checkpoint 16 Q2 — clamps out-of-range Custom KPI targets (-999999% and 999999%) into [0..100%] and avoids inverted verdicts", () => {
    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      ex4Analytics: {
        customKPIs: [
          {
            id: 101,
            title: "Negative Target KPI",
            mode: "manual",
            manualCurrent: 0,
            targetVal: -999999,
            invertIdeal: true,
          },
          {
            id: 102,
            title: "Oversized Target KPI",
            mode: "manual",
            manualCurrent: 120,
            targetVal: 999999,
            invertIdeal: false,
          },
        ],
      },
    };

    const html = renderToStaticMarkup(<Ex4Analytics />);
    expect(html).not.toContain("-999999");
    expect(html).not.toContain("999999");
    expect(html).not.toContain("You have missed your custom target");
    expect(html).toContain("within your 0.0% maximum limit");
    expect(html).toContain("meets or exceeds your 100.0% target");
  });
});
