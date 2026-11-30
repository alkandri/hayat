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

  it("Checkpoint 26 — renders all 12 populated months accurately, honors explicit zeros, and purges legacy zero-only water/internet keys", () => {
    const months: Record<number, Record<string, unknown>> = {};
    for (let m = 1; m <= 12; m++) {
      months[m] = {
        __main_incJob: 1500,
        __main_incOther: 0,
        __main_expTaxes: 0,
        __main_expHousing: 500,
        __main_expCar: 200,
        __main_expFood: 300,
        __main_expDebt: 0,
        __main_expOther: 100,
      };
    }
    // Month 2 uses detail breakdown including legacy water/internet + negative noise
    months[2] = {
      __main_incJob: 1500,
      __main_incOther: 0,
      __main_expTaxes: 0,
      rent: 450,
      utilities: 20,
      water: 15,
      cable: 10,
      internet: 5,
      __main_expCar: 200,
      __main_expFood: 300,
      __main_expDebt: -50,
      __main_expOther: 100,
    };

    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      incomeStatement: {
        improvedIncome: { salary: 1500 },
        improvedExpenses: {
          rent: 500,
          carPmt: 200,
          groceries: 300,
          mobile: 100,
        },
      },
      annualTracker: { months },
    };

    const html = renderToStaticMarkup(<AnnualTracker />);
    expect(html).toContain("12 Months Logged");
    // Month 1 & Months 3..12: actual exp = 1100 vs target 1100 -> 0 variance
    // Month 2: housing details = 450 + (20+15) + (10+5) = 500 -> exact target match across all 12 months!
    expect(html).toContain("Right on target!");

    // Month with only zero legacy water/internet and no real entries stays unlogged (0 months logged)
    mockFinancialData = {
      settings: { currencySymbol: "KWD" },
      annualTracker: {
        months: {
          1: { water: 0, internet: 0, streaming: 0 },
        },
      },
    };
    const zeroLegacyHtml = renderToStaticMarkup(<AnnualTracker />);
    expect(zeroLegacyHtml).toContain("0 Months Logged");
  });
});
