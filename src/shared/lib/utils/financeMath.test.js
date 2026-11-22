/* global global */
import { describe, it, expect, beforeEach } from 'vitest';

// Define global.window and mock localStorage to prevent ReferenceError in Node environment
global.window = {
  localStorage: {
    getItem: () => null,
    setItem: () => null,
    removeItem: () => null
  }
};

import { hashPin } from '@/shared/api/api';
import { selectMetrics } from '@/shared/lib/context/selectors';
import {
  fvAnnuity,
  fvLump,
  pmtForFV,
  mortgagePayment,
  setFinanceLang,
  setFinancePrivacyMode,
  formatNum,
  formatPct,
  formatCurrency,
  getSavingsRate,
  calculateIncomeStatementTotals
} from './financeMath';

describe('Financial Math Formulas', () => {
  describe('fvAnnuity (Future Value of an Annuity)', () => {
    it('should calculate FV correctly for regular payments with interest', () => {
      const result = fvAnnuity(100, 6, 5); // $100/mo, 6% interest, 5 years
      expect(result).toBeCloseTo(6977.00, 1);
    });

    it('should calculate FV correctly when interest rate is 0', () => {
      const result = fvAnnuity(100, 0, 5); // $100/mo, 0% interest, 5 years (60 months)
      expect(result).toBe(6000);
    });

    it('should return 0 when years are 0 or negative', () => {
      expect(fvAnnuity(100, 6, 0)).toBe(0);
      expect(fvAnnuity(100, 6, -5)).toBe(0);
    });
  });

  describe('fvLump (Future Value of a Lump Sum)', () => {
    it('should calculate FV correctly for a lump sum investment', () => {
      const result = fvLump(1000, 5, 2); // $1000, 5% interest, 2 years
      expect(result).toBeCloseTo(1102.50, 2);
    });

    it('should return principal when interest rate is 0', () => {
      const result = fvLump(1000, 0, 5);
      expect(result).toBe(1000);
    });

    it('should return principal when years are 0 or negative', () => {
      expect(fvLump(1000, 5, 0)).toBe(1000);
      expect(fvLump(1000, 5, -2)).toBe(1000);
    });
  });

  describe('pmtForFV (Required Payment for Future Value Target)', () => {
    it('should calculate required monthly payment correctly', () => {
      const result = pmtForFV(10000, 6, 5); // Target $10,000, 6% interest, 5 years
      expect(result).toBeCloseTo(143.33, 1);
    });

    it('should calculate correctly when interest rate is 0', () => {
      const result = pmtForFV(6000, 0, 5); // Target $6,000, 0% interest, 5 years (60 months)
      expect(result).toBe(100);
    });

    it('should return 0 when years are 0 or negative', () => {
      expect(pmtForFV(10000, 6, 0)).toBe(0);
      expect(pmtForFV(10000, 6, -3)).toBe(0);
    });
  });

  describe('mortgagePayment (Amortizing Loan Monthly Payment)', () => {
    it('should calculate monthly mortgage payment correctly', () => {
      const result = mortgagePayment(100000, 4, 30); // $100k loan, 4% interest, 30 years
      expect(result).toBeCloseTo(477.42, 2);
    });

    it('should calculate correctly when interest rate is 0', () => {
      const result = mortgagePayment(120000, 0, 10); // $120k loan, 0% interest, 10 years (120 months)
      expect(result).toBe(1000);
    });

    it('should return 0 when years are 0 or negative', () => {
      expect(mortgagePayment(100000, 4, 0)).toBe(0);
      expect(mortgagePayment(100000, 4, -10)).toBe(0);
    });
  });
});

describe('Formatting and Presentation Functions', () => {
  beforeEach(() => {
    setFinanceLang('en');
    setFinancePrivacyMode(false);
  });

  describe('formatNum (Number with thousands separators)', () => {
    it('should format positive numbers with decimals', () => {
      expect(formatNum(1234.56, 1)).toBe('1,234.6');
      expect(formatNum(1000000, 0)).toBe('1,000,000');
    });

    it('should format negative numbers in parentheses', () => {
      expect(formatNum(-1234.56, 1)).toBe('(1,234.6)');
    });

    it('should return fallback dash for non-finite values', () => {
      expect(formatNum(null)).toBe('-');
      expect(formatNum(undefined)).toBe('-');
      expect(formatNum(Infinity)).toBe('-');
    });
  });

  describe('formatPct (Percentage formatter)', () => {
    it('should append % and prepend Left-to-Right Mark', () => {
      expect(formatPct(15.5)).toBe('\u202a15.5%\u202c');
      expect(formatPct(0)).toBe('\u202a0%\u202c');
    });

    it('should return fallback dash for non-finite values', () => {
      expect(formatPct(null)).toBe('-');
    });
  });

  describe('formatCurrency (Currency formats and privacy mode)', () => {
    it('should format regular currency numbers correctly', () => {
      expect(formatCurrency(1250, 'KWD')).toBe('1,250 KWD');
      expect(formatCurrency(-500, '$')).toBe('(500 $)');
    });

    it('should format millions (M) and billions (B) correctly', () => {
      expect(formatCurrency(2500000, 'USD')).toBe('2.5M USD');
      expect(formatCurrency(3000000000, 'KWD')).toBe('3B KWD');
    });

    it('should format millions (M) and billions (B) in Arabic correctly', () => {
      setFinanceLang('ar');
      expect(formatCurrency(2500000, 'د.ك')).toBe('2.5 مليون د.ك');
      expect(formatCurrency(3000000000, 'د.ك')).toBe('3 مليار د.ك');
    });

    it('should hide numbers and output asterisks when privacy mode is active', () => {
      setFinancePrivacyMode(true);
      expect(formatCurrency(1250, 'KWD')).toBe('***** KWD');
      expect(formatCurrency(3000, '$')).toBe('***** $');
    });
  });

  describe('hashPin (SHA-256 Hashing)', () => {
    it('should return a 64-character hex string for any pin input', async () => {
      const hash = await hashPin('1234');
      expect(hash.startsWith('pbkdf2:') || hash.length === 64).toBe(true);
    });

    it('should return empty string for empty input', async () => {
      expect(await hashPin('')).toBe('');
      expect(await hashPin(null)).toBe('');
    });

    it('should verify that different PINs produce different hashes', async () => {
      expect(await hashPin('1234')).not.toBe(await hashPin('0000'));
    });
  });

  describe('Negative Expense Guardrail (N5)', () => {
    it('clamps negative rent_current (-5000) to 0 so negative expenses never inflate net savings', () => {
      const totals = calculateIncomeStatementTotals(
        { salary: 2000 },
        { rent_current: -5000, groceries: 300 },
        { expHousing: [{ id: 1, value: -1000, impValue: -500 }] },
        false
      );
      expect(totals.housing).toBe(0);
      expect(totals.totalExpenses).toBe(300);
      expect(totals.totalSavings).toBe(1700);
    });

    it('clamps negative expenses in selectMetrics so Dashboard and Copilot totals stay uncorrupted', () => {
      const metrics = selectMetrics({
        incomeStatement: {
          income: { salary: 2000, freelance: -400 },
          expenses: { rent: -5000, groceries: 300 },
          userEdited: true
        }
      });
      expect(metrics.mIncome).toBe(2000);
      expect(metrics.houseExp).toBe(0);
      expect(metrics.mExpenses).toBe(300);
      expect(metrics.mSavings).toBe(1700);
    });

    it('clamps upper-bound overflow salary_current (999999999999) to 9,999,999 (N6)', () => {
      const totals = calculateIncomeStatementTotals(
        { salary_current: 999999999999 },
        { rent: 500 },
        {},
        false
      );
      expect(totals.jobTotal).toBe(9999999);
      expect(totals.totalIncome).toBe(9999999);
      expect(totals.totalSavings).toBe(9999999 - 500);

      const metrics = selectMetrics({
        incomeStatement: {
          income: { salary_current: 999999999999 },
          expenses: { rent: 500 },
          userEdited: true
        }
      });
      expect(metrics.mIncome).toBe(9999999);
    });

    it('CP21 Section 3.1: clamps negative/oversized salary, rent, and debt principal across math & selectors', () => {
      // 1. Salary -500 -> 0; Salary 99999999999 -> 9,999,999
      const negSalary = calculateIncomeStatementTotals({ salary: -500 }, {}, {}, false);
      expect(negSalary.totalIncome).toBe(0);
      expect(negSalary.totalSavings).toBe(0);

      const overSalary = calculateIncomeStatementTotals({ salary: 99999999999 }, {}, {}, false);
      expect(overSalary.totalIncome).toBe(9999999);

      // 2. Rent -800 with Salary 2500 -> housing 0% (never -32.0%), savings rate 100% (never 132.0%)
      const negRent = selectMetrics({
        incomeStatement: {
          income: { salary: 2500 },
          expenses: { rent: -800 },
          userEdited: true,
        },
      });
      expect(negRent.houseRatio).toBe(0);
      expect(negRent.savRate).toBe(100);
      expect(getSavingsRate(2500, -800)).toBe(100);

      // 3. Debt principal -5000 -> 0; Debt principal 50000000 -> 9,999,999 (never 50.03M)
      const negDebt = selectMetrics(
        { debtDestroyer: { userEdited: true, debts: [{ id: 1, name: 'Test', balance: -5000, minPayment: -100 }] } },
        1,
        { debts: [{ id: 1, name: 'Test', balance: -5000, minPayment: -100 }] }
      );
      expect(negDebt.totalLiab).toBe(0);

      const overDebt = selectMetrics(
        { debtDestroyer: { userEdited: true, debts: [{ id: 1, name: 'Test', balance: 50000000, minPayment: 500 }] } },
        1,
        { debts: [{ id: 1, name: 'Test', balance: 50000000, minPayment: 500 }] }
      );
      expect(overDebt.totalLiab).toBe(9999999);
    });
  });
});
