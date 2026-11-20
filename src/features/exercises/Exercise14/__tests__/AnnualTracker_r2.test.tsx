import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MAX_FINANCIAL_ITEM } from "@/shared/lib/utils/financeMath";

let mockFinancialData: Record<string, unknown> = {};

vi.mock("@/shared/lib/context/FinanceContext", () => ({
  useFinanceData: () => ({
    financialData: mockFinancialData,
    updateExerciseData: vi.fn(),
    updateExerciseDataSync: vi.fn(),
    isDataLoading: false,
    privacyMode: false,
  }),
}));

vi.mock("@/shared/lib/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en" }),
}));

import AnnualTracker from "../AnnualTracker";

describe("Checkpoint 16 R2 — Annual Budget Tracker (/annual-tracker) upper bound enforcement", () => {
  beforeEach(() => {
    mockFinancialData = { settings: { currencySymbol: "KWD" } };
  });

  it("enforces min=0 and max=MAX_FINANCIAL_ITEM (9,999,999) on all monthly Actual cells", () => {
    const html = renderToStaticMarkup(<AnnualTracker />);
    expect(html).not.toContain('max="1000000000"');
    expect(html).toContain(`max="${MAX_FINANCIAL_ITEM}"`);
    expect(html).toContain('min="0"');
  });

  it("clamps oversized persisted values (99999999999) to MAX_FINANCIAL_ITEM and drops negatives (-9999)", () => {
    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      annualTracker: {
        months: {
          1: {
            __main_incJob: 99999999999,
            __main_expHousing: -9999,
          },
        },
      },
    };

    const html = renderToStaticMarkup(<AnnualTracker />);
    expect(html).not.toContain("99,999,999,999");
    expect(html).not.toContain("99999999999");
    expect(html).not.toContain("-9999");
    // Clamped 9,999,999 renders formatted inside the input and variance
    expect(html).toContain("9,999,999");
    expect(html).toContain("finance-emerald");
  });

  it("Checkpoint 16 R4 — suppresses 'saving more than planned' at 0 months logged and shows 'Right on target!' when variance is exactly 0", () => {
    mockFinancialData = { settings: { currencySymbol: "KWD" } };
    const emptyHtml = renderToStaticMarkup(<AnnualTracker />);
    expect(emptyHtml).toContain("0 Months Logged");
    expect(emptyHtml).not.toContain("You are saving more than planned!");
    expect(emptyHtml).not.toContain("You are overspending!");

    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      incomeStatement: {
        improvedIncome: { salary: 1000 },
      },
      annualTracker: {
        months: {
          1: { __main_incJob: 1000 },
        },
      },
    };
    const exactMatchHtml = renderToStaticMarkup(<AnnualTracker />);
    expect(exactMatchHtml).toContain("1 Months Logged");
    expect(exactMatchHtml).toContain("Right on target!");
    expect(exactMatchHtml).not.toContain("You are saving more than planned!");
  });
});
