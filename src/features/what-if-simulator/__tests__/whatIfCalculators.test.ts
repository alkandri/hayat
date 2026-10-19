import { describe, it, expect } from "vitest";
import {
  calcPurchaseScenario,
  calcIncomeScenario,
  calcShockScenario,
  resolveBaselineFinances,
  DEFAULT_SHOCK_DEFAULTS,
} from "../whatIfCalculators";

describe("What-If Decision Lab Calculators", () => {
  describe('Purchase Scenario ("Buy Large Asset")', () => {
    it("computes correctly: -18,511 KWD impact over 10 years for 30k asset with 5k down", () => {
      const result = calcPurchaseScenario({
        cost: 30000,
        down: 5000,
        rate: 5,
        years: 5,
        baselineSavings: 0,
        startNw: 0,
      });

      expect(result.nwImpact).toBe(-18511);
      expect(result.data).toHaveLength(120);
    });
  });

  describe('Income Scenario ("Increase Income")', () => {
    it("computes correctly: +73,524 KWD impact over 10 years for +500/mo boost with 50% invest at 7%", () => {
      const result = calcIncomeScenario({
        incomeBoost: 500,
        investRatio: 50,
        annualReturn: 0.07,
        baselineSavings: 0,
        startNw: 0,
      });

      expect(result.nwImpact).toBe(73524);
      expect(result.data).toHaveLength(120);
    });
  });

  describe("Economic Shock Scenario (Job-Loss Simulation)", () => {
    it("handles empty profile gracefully and never yields 0 impact when duration is non-zero", () => {
      const baseline = resolveBaselineFinances({});
      expect(baseline.hasProfileData).toBe(false);
      expect(baseline.defaultIncome).toBe(DEFAULT_SHOCK_DEFAULTS.monthlyIncome); // 1500
      expect(baseline.defaultExpenses).toBe(
        DEFAULT_SHOCK_DEFAULTS.monthlyExpenses,
      ); // 1000

      // Test 6-month shock
      const shock6 = calcShockScenario({
        shockMonths: 6,
        shockIncome: baseline.defaultIncome,
        shockExpenses: baseline.defaultExpenses,
        emergencyFund: baseline.defaultCash,
      });
      expect(shock6.nwImpact).toBe(-9000);
      expect(shock6.nwImpact).not.toBe(0);

      // Test 5-month shock
      const shock5 = calcShockScenario({
        shockMonths: 5,
        shockIncome: baseline.defaultIncome,
        shockExpenses: baseline.defaultExpenses,
        emergencyFund: baseline.defaultCash,
      });
      expect(shock5.nwImpact).toBe(-7500);
      expect(shock5.nwImpact).not.toBe(0);
    });

    it("correctly tracks emergency fund depletion during shock", () => {
      // 3000 emergency fund with 1000/mo expenses:
      // Month 1: 2000, Month 2: 1000, Month 3: 0, Month 4: -1000 (depleted)
      const result = calcShockScenario({
        shockMonths: 6,
        shockIncome: 1500,
        shockExpenses: 1000,
        emergencyFund: 3000,
      });

      expect(result.depletedMonth).toBe(4);
      expect(result.isDepletedDuringShock).toBe(true);
    });

    it("confirms resilience when emergency fund is sufficient", () => {
      const result = calcShockScenario({
        shockMonths: 6,
        shockIncome: 1500,
        shockExpenses: 1000,
        emergencyFund: 10000, // 10 months of expenses > 6 months
      });

      expect(result.depletedMonth).toBeNull();
      expect(result.isDepletedDuringShock).toBe(false);
      // Impact on wealth is still the 6 months of lost salary
      expect(result.nwImpact).toBe(-9000);
    });

    it("dynamically responds to interactive slider changes (custom salary and duration)", () => {
      // 2000 salary lost for 6 months -> -12000 KWD
      const shock2k_6m = calcShockScenario({
        shockMonths: 6,
        shockIncome: 2000,
        shockExpenses: 1200,
        emergencyFund: 5000,
      });
      expect(shock2k_6m.nwImpact).toBe(-12000);

      // 2000 salary lost for 5 months -> -10000 KWD
      const shock2k_5m = calcShockScenario({
        shockMonths: 5,
        shockIncome: 2000,
        shockExpenses: 1200,
        emergencyFund: 5000,
      });
      expect(shock2k_5m.nwImpact).toBe(-10000);
    });
  });

  describe("resolveBaselineFinances helper", () => {
    it("correctly extracts populated user financial data", () => {
      const mockData = {
        exercise3: { totalIncome: 2800, totalExpenses: 1600 },
        balanceSheet: {
          assets: { checking: 4000, savings: 6000 },
          liabilities: { car_loan: 2000 },
        },
      };

      const resolved = resolveBaselineFinances(mockData);
      expect(resolved.hasProfileData).toBe(true);
      expect(resolved.mIncomeOrig).toBe(2800);
      expect(resolved.mExpensesOrig).toBe(1600);
      expect(resolved.mSavingsOrig).toBe(1200);
      expect(resolved.startNw).toBe(8000);
      expect(resolved.cashAssets).toBe(10000);
      expect(resolved.defaultIncome).toBe(2800);
      expect(resolved.defaultExpenses).toBe(1600);
      expect(resolved.defaultCash).toBe(10000);
    });
  });
});
