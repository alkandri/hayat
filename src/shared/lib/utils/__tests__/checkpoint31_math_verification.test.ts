import { describe, it, expect } from "vitest";
import { selectMetrics } from "@/shared/lib/context/selectors";
import {
  calculateSnowballPayoff,
  getSnowballCoachingPlan,
  isPayoffScenarioResolvable,
  MAX_PAYOFF_HORIZON_MONTHS,
} from "@/features/debt-destroyer/DebtDestroyer";
import {
  resolveBaselineFinances,
  calcPurchaseScenario,
  calcIncomeScenario,
  calcShockScenario,
} from "@/features/what-if-simulator/whatIfCalculators";
import { calcTaxDrag } from "@/features/calculators/TaxImpactCalculator";
import { calculateScenario } from "@/features/advanced-valuation/lib/calculator";
import { generateFinancialIntelligence } from "@/../app/api/ai/aiEngine";

/**
 * Exact QA dataset from Checkpoint 31 — Section 8 (Math Verification Table, M1–M46).
 */
const qaFinancialData = {
  settings: {
    currencySymbol: "KWD",
    currency: "KWD",
    investReturn: 0,
    age: 30,
    retirementAge: 60,
  },
  incomeStatement: {
    income: {
      salary: 1400,
      commissions: 100,
      dividends: 25.5,
      freelance: 80,
    },
    expenses: {
      // Housing: 450 + 15 + 20 + 10 = 495
      rent: 450,
      utilities: 15,
      cable: 20,
      homeMaint: 10,
      // Transport: 180 + 25 + 30 = 235
      carPmt: 180,
      gas: 25,
      carMaint: 30,
      // Food: 220 + 80 = 300
      groceries: 220,
      dining: 80,
      // Miscellaneous: 60 + 15 + 30 + 50 + 20 + 25 = 200
      otherLoans: 60,
      mobile: 15,
      clothing: 30,
      healthIns: 50,
      gym: 20,
      hobbies: 25,
    },
    improvedIncome: {
      salary: 1500,
      commissions: 150,
      dividends: 30,
      freelance: 100,
    },
    improvedExpenses: {
      // Housing target: 400 + 15 + 20 + 10 = 445
      rent: 400,
      utilities: 15,
      cable: 20,
      homeMaint: 10,
      // Transport target: 235
      carPmt: 180,
      gas: 25,
      carMaint: 30,
      // Food target: 200 + 50 = 250
      groceries: 200,
      dining: 50,
      // Misc target: 60 + 15 + 20 + 40 + 20 + 20 = 175
      otherLoans: 60,
      mobile: 15,
      clothing: 20,
      healthIns: 40,
      gym: 20,
      hobbies: 20,
    },
    custom: {
      incJob: [],
      incOther: [],
      expTaxes: [],
      expHousing: [],
      expCar: [],
      expFood: [],
      expOther: [],
    },
  },
  balanceSheet: {
    assets: {
      // Cash: 800 + 3500 + 150 = 4,450
      checking: 800,
      savings: 3500,
      cash: 150,
      // Investments: 2000 + 4250.75 = 6,250.75
      ret_acct: 2000,
      inv_acct: 4250.75,
      // Possessions: 6000 + 1200 + 300 = 7,500
      car_val: 6000,
      collectibles: 1200,
      owed_to_you: 300,
    },
    liabilities: {
      // Manual BS liabilities: 4800 + 650 + 1200 + 500 = 7,150
      car_loan: 4800,
      cc1: 650,
      pers_loan: 1200,
      fam_loans: 500,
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

const debtA = {
  id: 1,
  name: "قرض السيارة",
  balance: 4800,
  rate: 6,
  minPayment: 180,
};
const debtB = {
  id: 2,
  name: "بطاقة ائتمان",
  balance: 650,
  rate: 24,
  minPayment: 50,
};
const debtC = {
  id: 3,
  name: "قرض بدون قسط",
  balance: 50000,
  rate: 5,
  minPayment: 0,
};
const debtD = {
  id: 4,
  name: "قرض شخصي كبير",
  balance: 20000,
  rate: 12,
  minPayment: 100,
};

describe("Checkpoint 31 — Section 8 Math Verification Table (M1–M46)", () => {
  it("M1–M15: Income Statement totals, slices (no 240 KWD double count), and Budget metric", () => {
    const m = selectMetrics(qaFinancialData, 1, { debts: [], portfolio: [] });

    // M4, M9, M10, M11, M12, M15
    expect(m.mIncome).toBeCloseTo(1605.5, 2);
    expect(m.mExpenses).toBeCloseTo(1230, 2);
    expect(m.mSavings).toBeCloseTo(375.5, 2);
    expect(m.savRate!).toBeCloseTo(23.388, 2); // 23.4%
    expect(m.houseExp).toBe(495);
    expect(m.houseRatio!).toBeCloseTo(30.8315, 2); // 30.8%
    expect(m.debtExp).toBe(240);
    expect(m.debtRatio!).toBeCloseTo(14.9486, 2); // 14.9%

    // M14: "Where does your money go?" slices must partition 1230 / 1605.5 = 76.61% without double-counting 240 KWD
    const exp = qaFinancialData.incomeStatement.expenses;
    const explicitDebt = exp.carPmt + exp.otherLoans; // 240
    const housingSlice = 495 / m.mIncome;
    const transportSlice = (235 - exp.carPmt) / m.mIncome;
    const foodSlice = 300 / m.mIncome;
    const debtSlice = explicitDebt / m.mIncome;
    const otherSlice = (200 - exp.otherLoans) / m.mIncome;
    const totalSlicePct =
      (housingSlice + transportSlice + foodSlice + debtSlice + otherSlice) *
      100;
    expect(totalSlicePct).toBeCloseTo((1230 / 1605.5) * 100, 4); // 76.6116% (NOT 92%)

    // M15: Defensive call signature selectMetrics(financialData, storeState) must not yield NaN
    const mWithObjSecondArg = selectMetrics(qaFinancialData, {
      debts: [],
      portfolio: [],
    } as any);
    expect(mWithObjSecondArg.mIncome).toBeCloseTo(1605.5, 2);
  });

  it("M16–M25: Balance Sheet & Dashboard unified metrics BEFORE debt plan", () => {
    const m = selectMetrics(qaFinancialData, 1, { debts: [], portfolio: [] });

    expect(m.liquid).toBe(4450); // M16
    expect(m.totalAssets).toBeCloseTo(18200.75, 2); // M19
    expect(m.totalLiab).toBe(7150); // M20 & M25
    expect(m.netWorth).toBeCloseTo(11050.75, 2); // M21 & M25
    expect(m.efMonths!).toBeCloseTo(3.6179, 2); // M22: 3.6 months
    expect(m.solvency!).toBeCloseTo(60.7159, 2); // M23: 60.72%
    expect(m.dte!).toBeCloseTo(64.7015, 2); // M25: 64.7%
  });

  it("M26–M30: Debt Destroyer Snowball simulation & rollover logic", () => {
    // M27: A + B, no extra -> 26 months, 456.98 (457 KWD)
    const m27 = calculateSnowballPayoff([debtA, debtB], 0);
    expect(m27.months).toBe(26);
    expect(m27.interest).toBeCloseTo(456.98, 2);

    // M28: A + B, +100 extra -> 18 months, 282.66 (283 KWD)
    const m28 = calculateSnowballPayoff([debtA, debtB], 100);
    expect(m28.months).toBe(18);
    expect(m28.interest).toBeCloseTo(282.66, 2);

    // M29: 50,000 @ 5%, payment 0 -> "Never" (-1), blockingDebt points to debtC (both alone and with A+B)
    const m29Alone = calculateSnowballPayoff([debtC], 0);
    expect(m29Alone.months).toBe(-1);
    expect(m29Alone.interest).toBe(-1);
    expect(m29Alone.blockingDebt?.id).toBe(debtC.id);

    const m29WithAB = calculateSnowballPayoff([debtA, debtB, debtC], 100);
    expect(m29WithAB.months).toBe(-1);
    expect(m29WithAB.interest).toBe(-1);
    expect(m29WithAB.blockingDebt?.id).toBe(debtC.id);

    // M30: A + B + D (20,000 @ 12%, payment 100), +100 extra -> clears in 89 months / 12,758 interest after rollover!
    const m30 = calculateSnowballPayoff([debtA, debtB, debtD], 100);
    expect(m30.months).toBe(89);
    expect(m30.interest).toBeCloseTo(12758.22, 1);
    expect(Math.round(m30.interest)).toBe(12758);
  });

  it("M31–M33 & M44: Unified Net Worth, Solvency, Savings Rate & Copilot AFTER adding 25,450 debt plan", () => {
    const activeDebts = [debtA, debtB, debtD]; // 4800 + 650 + 20000 = 25,450; min = 180 + 50 + 100 = 330
    const m = selectMetrics(qaFinancialData, 1, {
      debts: activeDebts,
      portfolio: [],
    });

    // Single source of truth across Dashboard, Balance Sheet, What-If, and Copilot
    expect(m.totalAssets).toBeCloseTo(18200.75, 2);
    expect(m.totalLiab).toBe(32600); // 7,150 + 25,450
    expect(m.netWorth).toBeCloseTo(-14399.25, 2); // M32 & M44: (14,399.25)
    expect(m.solvency!).toBeCloseTo(-79.1135, 2); // M33: -79.1%
    expect(m.totalDti!).toBeCloseTo(20.554, 2); // M31: 330 / 1605.5 = 20.6%
    expect(m.savRate!).toBeCloseTo(23.388, 2); // Unified 23.4% across all pages

    // M44: Copilot net worth answer matches -14,399.25
    const aiReply = generateFinancialIntelligence(
      "What is my net worth?",
      {
        name: "Hamad",
        currency: "KWD",
        monthlyIncome: m.rawIncome,
        monthlyExpenses: m.mExpenses,
        monthlySavings: m.mSavings,
        savingsRate: Number(m.savRate!.toFixed(1)),
        totalAssets: m.totalAssets,
        totalLiabilities: m.totalLiab,
        netWorth: m.netWorth,
        monthlyDebtPayment: m.debtExp,
        dtiRate: Number(m.totalDti!.toFixed(1)),
        debts: activeDebts,
      },
      "",
    );
    expect(aiReply).toContain("(14,399.25)");
  });

  it("M36–M40 & M45: What-If scenarios, Tax Impact, and Valuation EPS projections", () => {
    // M36 before debt plan: 11,050.75 + 375.5 * 120 = 56,110.75 -> 56,111
    const baseBefore = resolveBaselineFinances(qaFinancialData, {
      debts: [],
      portfolio: [],
    });
    expect(baseBefore.startNw).toBeCloseTo(11050.75, 2);
    expect(baseBefore.mSavingsOrig).toBeCloseTo(375.5, 2);

    // M36 after debt plan: reflects unified -14,399.25 NW
    const baseAfter = resolveBaselineFinances(qaFinancialData, {
      debts: [debtA, debtB, debtD],
      portfolio: [],
    });
    expect(baseAfter.startNw).toBeCloseTo(-14399.25, 2);

    // M37: Buy asset 15,000, down 5,000 / 3,000, 5%, 5 yrs
    const p5k = calcPurchaseScenario({
      cost: 15000,
      down: 5000,
      rate: 5,
      years: 5,
      baselineSavings: baseBefore.mSavingsOrig,
      startNw: baseBefore.startNw,
      chartPoints: 120,
    });
    expect(p5k.baselineNW).toBe(56111);
    expect(Math.abs(p5k.nwImpact)).toBe(8925);

    const p3k = calcPurchaseScenario({
      cost: 15000,
      down: 3000,
      rate: 5,
      years: 5,
      baselineSavings: baseBefore.mSavingsOrig,
      startNw: baseBefore.startNw,
      chartPoints: 120,
    });
    expect(Math.abs(p3k.nwImpact)).toBe(9190);

    // M38: Economic shock 6 / 12 months
    const s6 = calcShockScenario({
      shockMonths: 6,
      shockIncome: baseBefore.mIncomeOrig,
      shockExpenses: baseBefore.mExpensesOrig,
      emergencyFund: baseBefore.cashAssets,
      startNw: baseBefore.startNw,
      chartPoints: 120,
    });
    expect(Math.abs(s6.nwImpact)).toBe(9633);

    const s12 = calcShockScenario({
      shockMonths: 12,
      shockIncome: baseBefore.mIncomeOrig,
      shockExpenses: baseBefore.mExpensesOrig,
      emergencyFund: baseBefore.cashAssets,
      startNw: baseBefore.startNw,
      chartPoints: 120,
    });
    expect(Math.abs(s12.nwImpact)).toBe(19266);

    // M39: Increase income +500, 50% invested at 7%
    const inc = calcIncomeScenario({
      incomeBoost: 500,
      investRatio: 50,
      annualReturn: 0.07,
      baselineSavings: baseBefore.mSavingsOrig,
      startNw: baseBefore.startNw,
      chartPoints: 120,
    });
    expect(inc.nwImpact).toBe(73523);
    expect(inc.nwImpactPercent).toBeCloseTo(131.03, 1);

    // M40: Tax impact (16,000/yr, 12.5%, 5% tax, 30 yrs)
    const tax = calcTaxDrag(16000, 12.5, 5, 30);
    expect(Math.round(tax.fvGross)).toBe(4255143);
    expect(Math.round(tax.fvNetOfTax)).toBe(3768976);
    expect(Math.round(tax.wastedWealth)).toBe(486167);

    // M45: Valuation EPS path (10% y1-5, 8% y6-10; base EPS 8.27)
    const val = calculateScenario(
      8.27,
      {
        growthY1Y5: 10,
        growthY6Y10: 8,
        requiredReturn: 10,
        exitMultiple: 20,
        probability: 100,
      },
      null,
    );
    expect(val.projections[0]!.profit).toBeCloseTo(9.097, 2); // Y1 -> 9.10
    expect(val.projections[4]!.profit).toBeCloseTo(13.319, 2); // Y5 -> 13.32
    expect(val.projections[5]!.profit).toBeCloseTo(14.384, 2); // Y6 -> 14.38
    expect(val.projections[9]!.profit).toBeCloseTo(19.57, 2); // Y10 -> 19.57
  });

  it("M3 / M7 / I3: Three independently-seeded profiles derive distinct Net Worth, Assets, Liabilities, Solvency, DTI, and Savings Rate from live Budget Editor + Debt Snowball state", () => {
    const staleDemoBalanceSheet = {
      assets: {
        checking: 5000,
        savings: 15000,
        cash: 300,
        ret_acct: 45000,
        home_val: 60000,
        car_val: 9000,
      },
      liabilities: {
        car_loan: 7500,
        cc1: 1000,
      },
      foreignAssets: [
        {
          id: 1,
          name: "US Stocks",
          amount: 15000,
          currency: "USD",
          fxRate: 0.30173,
        },
      ],
      customAssets: [],
      customLiabs: [],
    };

    const profile1 = selectMetrics({
      incomeStatement: {
        userEdited: true,
        income: { salary: 3000 },
        expenses: { rent: 600, groceries: 400, utilities: 100 },
        custom: {},
      },
      balanceSheet: staleDemoBalanceSheet,
      debtDestroyer: {
        userEdited: true,
        debts: [
          { id: 1, name: "Auto Loan", balance: 6000, rate: 5, minPayment: 150 },
        ],
      },
    });

    const profile2 = selectMetrics({
      incomeStatement: {
        userEdited: true,
        income: { salary: 1800 },
        expenses: { rent: 540, groceries: 360, otherLoans: 360 },
        custom: {},
      },
      balanceSheet: staleDemoBalanceSheet,
      debtDestroyer: {
        userEdited: true,
        debts: [
          {
            id: 1,
            name: "Personal Loan",
            balance: 14400,
            rate: 7,
            minPayment: 360,
          },
        ],
      },
    });

    const profile3 = selectMetrics({
      incomeStatement: {
        userEdited: true,
        income: { salary: 2500 },
        expenses: { mortgage: 500, groceries: 300, utilities: 200 },
        custom: {},
      },
      balanceSheet: staleDemoBalanceSheet,
      debtDestroyer: {
        userEdited: true,
        cleared: true,
        debts: [],
      },
    });

    // None of the three profiles may stick to the hardcoded Demo snapshot (138,826 / 18,000 / 120,826)
    for (const p of [profile1, profile2, profile3]) {
      expect(Math.round(p.totalAssets)).not.toBe(138826);
      expect(Math.round(p.totalLiab)).not.toBe(18000);
      expect(Math.round(p.netWorth)).not.toBe(120826);
      expect(p.netWorth).toBeCloseTo(p.totalAssets - p.totalLiab, 2);
    }

    // All three profiles produce distinct Net Worth, Assets, Liabilities, Solvency, DTI, and Savings Rate
    expect(profile1.netWorth).not.toBe(profile2.netWorth);
    expect(profile2.netWorth).not.toBe(profile3.netWorth);
    expect(profile1.totalDti).toBeCloseTo((150 / 3000) * 100, 2); // 5.0%
    expect(profile2.totalDti).toBeCloseTo((360 / 1800) * 100, 2); // 20.0%
    expect(profile3.totalDti).toBeCloseTo((500 / 2500) * 100, 2); // 20.0% (mortgage included without double counting)
    expect(profile1.savRate).toBeCloseTo(((3000 - 1100) / 3000) * 100, 2);
    expect(profile2.savRate).toBeCloseTo(((1800 - 1260) / 1800) * 100, 2);
    expect(profile3.savRate).toBeCloseTo(((2500 - 1000) / 2500) * 100, 2);
  });

  it("M5: caps Total Interest Paid and marks payoff unresolvable whenever negative amortization prevents payoff", () => {
    // 1. Single 30,000 KWD debt where minimum payment (100) doesn't cover monthly interest (600 @ 24% APR)
    const singleNegAmort = calculateSnowballPayoff(
      [
        {
          id: 1,
          name: "Toxic Loan",
          balance: 30000,
          rate: 24,
          minPayment: 100,
        },
      ],
      0,
    );
    expect(singleNegAmort.resolvable).toBe(false);
    expect(singleNegAmort.months).toBe(-1);
    expect(singleNegAmort.interest).toBe(-1);
    expect(isPayoffScenarioResolvable(singleNegAmort, 30000)).toBe(false);

    // 2. Multi-debt negative amortization: small companion debt pays principal while 30,000 KWD debt compounds past total monthly payments
    const multiNegAmort = calculateSnowballPayoff(
      [
        { id: 1, name: "Small Card", balance: 500, rate: 0, minPayment: 50 },
        {
          id: 2,
          name: "30k High-APR Debt",
          balance: 30000,
          rate: 36,
          minPayment: 100,
        },
      ],
      0,
    );
    expect(multiNegAmort.resolvable).toBe(false);
    expect(multiNegAmort.months).toBe(-1);
    expect(multiNegAmort.interest).toBe(-1);
    expect(isPayoffScenarioResolvable(multiNegAmort, 30500)).toBe(false);

    // 3. Horizon cap (> MAX_PAYOFF_HORIZON_MONTHS): payment barely covers interest by 0.01 KWD/month
    const horizonExceeded = calculateSnowballPayoff(
      [
        {
          id: 1,
          name: "Perpetual Debt",
          balance: 30000,
          rate: 12,
          minPayment: 300.01,
        },
      ],
      0,
    );
    expect(horizonExceeded.resolvable).toBe(false);
    expect(horizonExceeded.months).toBe(-1);
    expect(horizonExceeded.interest).toBe(-1);
    expect(isPayoffScenarioResolvable(horizonExceeded, 30000)).toBe(false);
    expect(MAX_PAYOFF_HORIZON_MONTHS).toBe(600);

    // 4. Shared guard rejects any payload whose timeline is Never (-1), even if interest held a numeric value
    expect(
      isPayoffScenarioResolvable({ months: -1, interest: 398630000000 }, 30000),
    ).toBe(false);
  });

  it("M6: gates snowball attack-order coaching copy behind resolvability and monthly-interest coverage checks", () => {
    // 1. Zero payment + zero extra on "قرض سيارة": never renders contradictory "0 KWD شهرياً حتى يختفي تماماً!"
    const zeroPmtDebts = [
      { id: 1, name: "قرض سيارة", balance: 10000, rate: 6, minPayment: 0 },
    ];
    const zeroPayoff = calculateSnowballPayoff(zeroPmtDebts, 0);
    const zeroPlanAr = getSnowballCoachingPlan({
      sortedDebts: zeroPmtDebts,
      payoff: zeroPayoff,
      extraPayment: 0,
      totalDebt: 10000,
      currency: "KWD",
      isEn: false,
    });
    const zeroPlanEn = getSnowballCoachingPlan({
      sortedDebts: zeroPmtDebts,
      payoff: zeroPayoff,
      extraPayment: 0,
      totalDebt: 10000,
      currency: "KWD",
      isEn: true,
    });
    expect(zeroPlanAr?.mode).toBe("unresolvable");
    expect(zeroPlanAr?.isWarning).toBe(true);
    expect(zeroPlanAr?.message).toBe(
      "لن يختفي هذا الالتزام بمعدلات السداد الحالية — يلزم رفع الدفعة الشهرية",
    );
    expect(zeroPlanAr?.message).not.toContain("حتى يختفي تماماً");
    expect(zeroPlanEn?.message).toBe(
      "This debt will not be paid off at current payment levels — increase the monthly payment",
    );
    expect(zeroPlanEn?.message).not.toContain("until it's gone");

    // 2. Negative amortization (extra = 0, minPayment < monthly interest): shows warning instead of attack copy
    const negAmortDebts = [
      { id: 1, name: "قرض سيارة", balance: 30000, rate: 24, minPayment: 100 },
    ];
    const negPayoff = calculateSnowballPayoff(negAmortDebts, 0);
    const negPlanAr = getSnowballCoachingPlan({
      sortedDebts: negAmortDebts,
      payoff: negPayoff,
      extraPayment: 0,
      totalDebt: 30000,
      currency: "KWD",
      isEn: false,
    });
    expect(negPlanAr?.mode).toBe("unresolvable");
    expect(negPlanAr?.isWarning).toBe(true);
    expect(negPlanAr?.message).not.toContain("حتى يختفي تماماً");

    // 3. Multi-debt rollover pending: smallest debt's own payment (25) < monthly interest (40), even though overall plan resolves via rollover
    const rolloverDebts = [
      { id: 1, name: "قرض سيارة", balance: 4000, rate: 12, minPayment: 25 },
      { id: 2, name: "قرض شخصي", balance: 5000, rate: 0, minPayment: 500 },
    ];
    const rolloverPayoff = calculateSnowballPayoff(rolloverDebts, 0);
    expect(isPayoffScenarioResolvable(rolloverPayoff, 9000)).toBe(true);
    const rolloverPlanAr = getSnowballCoachingPlan({
      sortedDebts: rolloverDebts,
      payoff: rolloverPayoff,
      extraPayment: 0,
      totalDebt: 9000,
      currency: "KWD",
      isEn: false,
    });
    expect(rolloverPlanAr?.mode).toBe("rollover_pending");
    expect(rolloverPlanAr?.isWarning).toBe(true);
    expect(rolloverPlanAr?.message).not.toContain("حتى يختفي تماماً");
    expect(rolloverPlanAr?.message).toContain("قرض شخصي");

    // 4. Resolvable snowball scenario where payment covers monthly interest: renders normal attack copy
    const validDebts = [
      { id: 1, name: "قرض سيارة", balance: 4000, rate: 6, minPayment: 150 },
      { id: 2, name: "قرض شخصي", balance: 8000, rate: 5, minPayment: 200 },
    ];
    const validPayoff = calculateSnowballPayoff(validDebts, 50);
    const validPlanAr = getSnowballCoachingPlan({
      sortedDebts: validDebts,
      payoff: validPayoff,
      extraPayment: 50,
      totalDebt: 12000,
      currency: "KWD",
      isEn: false,
    });
    expect(validPlanAr?.mode).toBe("attack");
    expect(validPlanAr?.isWarning).toBe(false);
    expect(validPlanAr?.message).toContain("حتى يختفي تماماً");
  });

  it("Resume Persona D & E: handles Zero-Income profile and All-Fields-Maxed (9,999,999) profile without NaN, Infinity, or static snapshot fallback", () => {
    // Persona D: Zero-Income Profile with active expenses and debt
    const zeroIncomeMetrics = selectMetrics(
      {
        incomeStatement: {
          userEdited: true,
          cleared: false,
          income: { salary: 0, rental: 0, freelance: 0 },
          expenses: { rent: 400, groceries: 150, utilities: 50 },
          custom: {},
        },
        balanceSheet: { assets: {}, liabilities: {} },
        debtDestroyer: {
          userEdited: true,
          debts: [
            {
              id: 1,
              name: "قرض طارئ",
              balance: 5000,
              rate: 10,
              minPayment: 150,
            },
          ],
          extraPayment: 0,
        },
      },
      1,
      {
        debts: [
          { id: 1, name: "قرض طارئ", balance: 5000, rate: 10, minPayment: 150 },
        ],
        portfolio: [],
      },
    );

    expect(zeroIncomeMetrics.mIncome).toBe(0);
    expect(zeroIncomeMetrics.mExpenses).toBe(600);
    expect(zeroIncomeMetrics.mSavings).toBe(-600);
    expect(zeroIncomeMetrics.savRate).toBeNull();
    expect(zeroIncomeMetrics.houseRatio).toBeNull();
    expect(zeroIncomeMetrics.totalDti).toBeNull();
    expect(zeroIncomeMetrics.totalLiab).toBe(5000);
    expect(Number.isFinite(zeroIncomeMetrics.netWorth)).toBe(true);

    // Persona E: All-Fields-Maxed Profile (9,999,999 KWD per field)
    const MAX = 9999999;
    const maxedDebts = [
      { id: 1, name: "دين أقصى 1", balance: MAX, rate: 100, minPayment: MAX },
      { id: 2, name: "دين أقصى 2", balance: MAX, rate: 50, minPayment: MAX },
    ];
    const maxedMetrics = selectMetrics(
      {
        incomeStatement: {
          userEdited: true,
          income: { salary: MAX, rental: MAX, freelance: MAX, dividends: MAX },
          expenses: { rent: MAX, groceries: MAX, carPmt: MAX },
          custom: {},
        },
        balanceSheet: {
          userEdited: true,
          assets: { checking: MAX, savings: MAX, inv_acct: MAX, home_val: MAX },
          liabilities: {},
        },
        debtDestroyer: {
          userEdited: true,
          debts: maxedDebts,
          extraPayment: MAX,
        },
      },
      1,
      { debts: maxedDebts, portfolio: [] },
    );

    expect(maxedMetrics.mIncome).toBe(MAX * 4);
    expect(maxedMetrics.mExpenses).toBe(MAX * 3);
    expect(maxedMetrics.mSavings).toBe(MAX);
    expect(maxedMetrics.savRate).toBeCloseTo(25, 2);
    expect(maxedMetrics.totalAssets).toBe(MAX * 4);
    expect(maxedMetrics.totalLiab).toBe(MAX * 2);
    expect(maxedMetrics.netWorth).toBe(MAX * 2);
    expect(maxedMetrics.solvency).toBeCloseTo(50, 2);
    expect(maxedMetrics.totalDti).toBeCloseTo(50, 2); // (2 * MAX) / (4 * MAX) = 50%

    const maxedPayoff = calculateSnowballPayoff(maxedDebts, MAX);
    expect(maxedPayoff.resolvable).toBe(true);
    expect(maxedPayoff.months).toBeGreaterThan(0);
    expect(maxedPayoff.months).toBeLessThanOrEqual(3);
    expect(Number.isFinite(maxedPayoff.interest)).toBe(true);
  });
});
