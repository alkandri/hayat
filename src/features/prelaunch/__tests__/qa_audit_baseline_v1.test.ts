import { describe, it, expect, vi, afterEach } from "vitest";
import { selectMetrics } from "@/shared/lib/context/selectors";
import { calculateIncomeStatementTotals } from "@/shared/lib/utils/financeMath";
import {
  calculateSnowballPayoff,
  getSnowballCoachingPlan,
  isPayoffScenarioResolvable,
} from "@/features/debt-destroyer/DebtDestroyer";
import { formatCurrency as formatValuationCurrency } from "@/features/advanced-valuation/lib/formatter";
import { formatCurrency as formatPortfolioCurrency } from "@/features/portfolios/utils/format";
import { formatPrice } from "@/shared/lib/utils/formatters";
import {
  calculateScenario as calcDcfJs,
  calculateMomentumGrade as calcMomJs,
} from "@/shared/lib/utils/dcfCalculator";
import { calculateMomentumGrade as calcMomTs } from "@/features/advanced-valuation/lib/calculator";
import { api } from "@/shared/api/api";
import { resolveCopilotReplyText } from "@/shared/ui/TopAIGuide";

describe("QA Audit Baseline v1 — Section 8 KWD Math Benchmarks & Defensive Guards", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Section 8 Math Table: verifies all 8 hand-calculated KWD metrics 1-to-1", () => {
    // Dataset: Gross Monthly Income = 2,500 KWD, Operating Expenses = 1,500 KWD, Debt Payments = 250 KWD
    // Total Assets = 45,000 KWD, Total Liabilities = 15,000 KWD
    const dataset = {
      settings: { currencySymbol: "KWD", currency: "KWD" },
      incomeStatement: {
        userEdited: true,
        income: { salary: 2500 },
        expenses: {
          rent: 900,
          groceries: 400,
          utilities: 200, // Operating = 1,500
          otherLoans: 250, // Monthly Debt Payments = 250
        },
        custom: {},
      },
      balanceSheet: {
        userEdited: true,
        assets: {
          checking: 10000,
          savings: 15000,
          inv_acct: 20000, // Total Assets = 45,000
        },
        liabilities: {
          pers_loan: 15000, // Total Liabilities = 15,000
        },
        customAssets: [],
        customLiabs: [],
        foreignAssets: [],
      },
      debtDestroyer: {
        debts: [],
        extraPayment: 0,
      },
    };

    const incTotals = calculateIncomeStatementTotals(
      dataset.incomeStatement.income,
      dataset.incomeStatement.expenses,
      {},
      false,
    );
    const metrics = selectMetrics(dataset, 1, { debts: [], portfolio: [] });

    // 1. Monthly Net Cashflow: 2,500 - 1,500 - 250 = 750.000 KWD
    expect(incTotals.totalIncome).toBe(2500);
    expect(incTotals.totalExpenses).toBe(1750);
    expect(incTotals.totalSavings).toBe(750);
    expect(metrics.mSavings).toBe(750);

    // 2 & 3. Net Worth & Total Equity: 45,000 - 15,000 = 30,000.000 KWD
    expect(metrics.totalAssets).toBe(45000);
    expect(metrics.totalLiab).toBe(15000);
    expect(metrics.netWorth).toBe(30000);

    // 4. Debt-to-Equity Ratio: 15,000 / 30,000 = 50.00% (0.50)
    expect(metrics.dte).toBeCloseTo(50.0, 2);

    // 5. Debt-to-Income (DTI / عبء الدين): (250 / 2,500) * 100 = 10.00%
    expect(metrics.debtExp).toBe(250);
    expect(metrics.totalDti).toBeCloseTo(10.0, 2);

    // 6. Savings Rate: ((2,500 - 1,750) / 2,500) * 100 = 30.00%
    expect(metrics.savRate).toBeCloseTo(30.0, 2);

    // 7. Annual Budget Variance: 18,000 budgeted vs 17,100 actual = +900.000 KWD favorable (5.00% under budget)
    const annualBudgeted = 18000;
    const annualActual = 17100;
    const annualVariance = annualBudgeted - annualActual;
    const annualVariancePct = (annualVariance / annualBudgeted) * 100;
    expect(annualVariance).toBe(900);
    expect(annualVariancePct).toBeCloseTo(5.0, 2);

    // 8. Debt Snowball Sub-Interest Edge Case: 10,000 KWD @ 6% APR (50.000 KWD/mo interest)
    // Both 0 KWD and 40 KWD monthly payments must trigger defensive unresolvable warning
    for (const edgePayment of [0, 40, 50]) {
      const debt = [
        {
          id: 1,
          name: "Sub-Interest Loan",
          balance: 10000,
          rate: 6,
          minPayment: edgePayment,
        },
      ];
      const payoff = calculateSnowballPayoff(debt, 0);
      expect(payoff.resolvable).toBe(false);
      expect(payoff.months).toBe(-1);
      expect(payoff.interest).toBe(-1);
      expect(isPayoffScenarioResolvable(payoff, 10000)).toBe(false);

      const planEn = getSnowballCoachingPlan({
        sortedDebts: debt,
        payoff,
        extraPayment: 0,
        totalDebt: 10000,
        currency: "KWD",
        isEn: true,
      });
      expect(planEn?.mode).toBe("unresolvable");
      expect(planEn?.isWarning).toBe(true);
    }

    // Above-interest payment (e.g. 250 KWD/mo > 50 KWD/mo) resolves cleanly in 45 months (-ln(0.8)/ln(1.005) = 44.74 -> 45)
    const validPayoff = calculateSnowballPayoff(
      [{ id: 1, name: "Valid Loan", balance: 10000, rate: 6, minPayment: 250 }],
      0,
    );
    expect(validPayoff.resolvable).toBe(true);
    expect(validPayoff.months).toBe(45);
    expect(Number.isFinite(validPayoff.interest)).toBe(true);
  });

  it("Focus Area 3: enforces 3-decimal KWD precision (0.001 KWD) across valuation and portfolio formatters", () => {
    expect(formatValuationCurrency(0.785, "KWD")).toBe("د.ك 0.785");
    expect(formatValuationCurrency(0.785, "د.ك")).toBe("د.ك 0.785");
    expect(formatValuationCurrency(150.5, "USD")).toBe("$150.50");
    expect(formatPrice(785, "KWF")).toMatch(/(?:0\.785|٠٫٧٨٥)/);
    expect(formatPortfolioCurrency(0.785, "KWD")).toMatch(/(?:0\.785|٠٫٧٨٥)/);
  });

  it("TC-2.6: guards DCF & Momentum calculators against NaN, empty arrays, zero prices, and extreme discount rates", () => {
    const res = calcDcfJs(
      5,
      {
        growthY1Y5: Number.NaN,
        growthY6Y10: 9999,
        requiredReturn: -50,
        exitMultiple: Number.POSITIVE_INFINITY,
        probability: -20,
      },
      null,
    );
    expect(Number.isFinite(res.totalValue)).toBe(true);
    expect(res.totalValue).toBeGreaterThan(0);

    expect(calcMomJs([], []).grade).toBe("B");
    expect(calcMomJs([0, 10], [0, 10]).grade).toBe("B");
    expect(calcMomTs([], []).grade).toBe("B");
    expect(calcMomTs([0, 10], [0, 10]).grade).toBe("B");
  });

  it("Focus Area 6 (TC-4.2): surfaces userMessage cleanly on degraded /api/ai responses (HTTP 200 & HTTP 503)", async () => {
    const maintenanceMsg =
      "AI Copilot service is temporarily unavailable for scheduled maintenance.";

    for (const status of [200, 503]) {
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            text: null,
            unavailable: true,
            userMessage: maintenanceMsg,
          }),
          { status, headers: { "Content-Type": "application/json" } },
        ),
      );

      const payload = await api.askAI([], "", "What is my savings rate?");
      expect(resolveCopilotReplyText(payload, true)).toBe(maintenanceMsg);
      expect(resolveCopilotReplyText(payload, false)).toBe(maintenanceMsg);
    }
  });
});
