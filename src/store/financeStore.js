import { create } from 'zustand';

export const useFinanceStore = create((set) => ({
  netWorth: 0,
  totalAssets: 0,
  totalLiabilities: 0,
  lastUpdated: null,

  calculateDerivedState: (financialData, isHousehold = false) => {
    if (!financialData) return;

    const hhMult = isHousehold ? 2 : 1;
    const bs = financialData.balanceSheet || {};
    const ddDebts = financialData.debtDestroyer?.debts || [];
    
    // ASSETS
    const baseAssets = Object.values(bs.assets || {}).reduce((sum, val) => sum + (Number(val) || 0), 0);
    const customAssets = (bs.customAssets || []).reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const foreignAssets = (bs.foreignAssets || []).reduce((sum, fa) => sum + ((Number(fa.amount) || 0) * (Number(fa.fxRate) || 1)), 0);
    
    // Additional Assets from other modules
    const retirementAssets = Number(financialData.retirement?.currentBalance) || 0;
    const educationAssets = Number(financialData.education?.currentBalance) || 0;
    const realEstateAssets = Number(financialData.realEstate?.propertyValue) || 0;

    const totalAssets = baseAssets + customAssets + foreignAssets + retirementAssets + educationAssets + realEstateAssets;

    // LIABILITIES
    let totalLiabilities = 0;
    const customLiabs = (bs.customLiabs || []).reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const realEstateLiab = Number(financialData.realEstate?.loanBalance) || 0;
    
    if (ddDebts.length > 0) {
      totalLiabilities = ddDebts.reduce((sum, d) => sum + (Number(d.balance) || 0), 0);
      totalLiabilities += customLiabs + realEstateLiab;
    } else {
      const baseLiab = Object.values(bs.liabilities || {}).reduce((sum, val) => sum + (Number(val) || 0), 0);
      totalLiabilities = baseLiab + customLiabs + realEstateLiab;
    }

    // NET WORTH
    const netWorth = totalAssets - totalLiabilities;

    set({
      totalAssets,
      totalLiabilities,
      netWorth,
      lastUpdated: Date.now()
    });
  }
}));
