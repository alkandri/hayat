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
});
