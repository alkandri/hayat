import { describe, it, expect, beforeEach } from 'vitest';
import { useFinanceStore } from '../src/store/financeStore';

describe('BUG-DATA-07: Net Worth Panel Disconnected', () => {
  let mockFinancialData;

  beforeEach(() => {
    mockFinancialData = {
      balanceSheet: {
        assets: {
          checking: 1000,
          savings: 5000
        },
        liabilities: {
          carPmt: 2000
        },
        customAssets: [
          { id: 'ca_1', amount: 3000 }
        ],
        customLiabs: [
          { id: 'cl_1', amount: 500 }
        ],
        foreignAssets: [
          { id: 'fa_1', amount: 1000, fxRate: 1.5 } // 1500
        ]
      },
      debtDestroyer: {
        debts: [] // Not active
      }
    };
  });

  it('calculates totalAssets, totalLiabilities, and netWorth correctly based on isolated data inputs', () => {
    useFinanceStore.getState().calculateDerivedState(mockFinancialData);

    // Assets = 1000 + 5000 (base) + 3000 (custom) + 1500 (foreign) = 10500
    expect(useFinanceStore.getState().totalAssets).toBe(10500);

    // Liab = 2000 (base) + 500 (custom) = 2500
    expect(useFinanceStore.getState().totalLiabilities).toBe(2500);

    // Net Worth = 10500 - 2500 = 8000
    expect(useFinanceStore.getState().netWorth).toBe(8000);
    expect(useFinanceStore.getState().lastUpdated).not.toBeNull();
  });

  it('updates derived state live when a financial input module saves new data', () => {
    // 1. Initial State
    useFinanceStore.getState().calculateDerivedState(mockFinancialData);
    expect(useFinanceStore.getState().netWorth).toBe(8000);

    // 2. User adds a new Custom Asset in the Balance Sheet module
    mockFinancialData.balanceSheet.customAssets.push({ id: 'ca_2', amount: 2000 });

    useFinanceStore.getState().calculateDerivedState(mockFinancialData);

    // Assets should increase by 2000 -> 12500
    // Net Worth should be 12500 - 2500 = 10000
    expect(useFinanceStore.getState().totalAssets).toBe(12500);
    expect(useFinanceStore.getState().netWorth).toBe(10000);
  });

  it('correctly defers to Debt Destroyer balances if they are active', () => {
    // User activated Debt Destroyer, which tracks exactly 4000 in debts.
    mockFinancialData.debtDestroyer.debts = [
      { id: 'd_1', balance: 4000 }
    ];

    useFinanceStore.getState().calculateDerivedState(mockFinancialData);

    // Liab = 4000 (DD) + 500 (custom) = 4500
    expect(useFinanceStore.getState().totalLiabilities).toBe(4500);
    // Net Worth = 10500 - 4500 = 6000
    expect(useFinanceStore.getState().netWorth).toBe(6000);
  });
});
