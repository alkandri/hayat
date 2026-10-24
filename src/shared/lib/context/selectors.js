import { getSavingsRate } from '@/shared/lib/utils/financeMath';
import { useFinanceStore } from '@/shared/store/financeStore';

/**
 * @param {any} financialData
 * @param {number} [hhMult=1]
 * @param {any} [storeState=null]
 */
export const selectMetrics = (financialData, hhMult = 1, storeState = null) => {
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const cSum = (sec) => (financialData?.incomeStatement?.custom?.[sec] || []).reduce((s, i) => s + (Number(i.value) || 0), 0) * hhMult;

  let rawIncome = (Object.values(dInc).reduce((a, b) => a + (Number(b)||0), 0) + (financialData?.incomeStatement?.custom?.incJob || []).reduce((s, i) => s + (Number(i.value) || 0), 0) + (financialData?.incomeStatement?.custom?.incOther || []).reduce((s, i) => s + (Number(i.value) || 0), 0)) * hhMult;
  if (!rawIncome) {
    rawIncome = (Number(financialData?.exercise3?.totalIncome) || Number(financialData?.exercise2?.totalIncome) || Number(financialData?.budget?.current?.salary) || 0) * hhMult;
  }
  const taxSum = ((dExp.fedTax||0) + (dExp.stateTax||0) + (dExp.hcTax||0) + (dExp.otherTax||0)) * hhMult + cSum('expTaxes');
  const mIncome = Math.max(0, rawIncome - taxSum);

  let baseExpenses = Object.values(dExp).reduce((s, v) => s + (Number(v)||0), 0) * hhMult;
  if (!baseExpenses) {
    baseExpenses = (Number(financialData?.exercise3?.totalExpenses) || 0) * hhMult;
  }
  const customExpSum = cSum('expHousing') + cSum('expCar') + cSum('expFood') + cSum('expOther') + cSum('expTaxes');
  
  // LIVE DEBTS: Resolve from passed storeState, fallback to useFinanceStore.getState(), or financialData
  const activeStore = storeState || (typeof window !== 'undefined' ? useFinanceStore.getState() : null);
  const rawStoreDebts = (activeStore?.debts || []).filter(d => !d.isExample);
  const rawFinancialDebts = (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const ddDebts = rawStoreDebts.length > 0 ? rawStoreDebts : rawFinancialDebts;

  const ddMinPayments = ddDebts.reduce((sum, d) => sum + (Number(d.minPayment) || 0), 0) * hhMult;
  const explicitDebtExp = ((Number(dExp.carPmt) || 0) + (Number(dExp.otherLoans) || 0) + (Number(dExp.studentLoans) || 0) + (Number(dExp.ccInterest) || 0) + (Number(dExp.otherDebt) || 0)) * hhMult;
  const debtExp = Math.max(explicitDebtExp, ddMinPayments);

  // TRUE LIVE EXPENSES: Use Income Statement expenses when present; fall back to debt minimum payments when Income Statement is empty
  const trueTotalExpenses = (baseExpenses + customExpSum) > 0
    ? (baseExpenses + customExpSum)
    : debtExp;
  
  const mExpenses = Math.max(0, trueTotalExpenses - taxSum);
  const mSavings = mIncome - mExpenses;
  const savRate = rawIncome > 0 ? getSavingsRate(rawIncome, trueTotalExpenses) : null;

  const bs = financialData?.balanceSheet || {};
  const assets = bs.assets || {};
  const liab = bs.liabilities || {};
  const foreignAssets = bs.foreignAssets || [];
  const customAssets = bs.customAssets || [];
  const customLiabs = bs.customLiabs || [];

  const mortgagePmt = Number(dExp.mortgage) || 0;
  const houseExp = ((dExp.rent||0) + mortgagePmt + (dExp.utilities||0) + (dExp.cable||0) + (dExp.homeIns||0) + (dExp.propTax||0) + (dExp.homeMaint||0) + (dExp.furniture||0)) * hhMult + cSum('expHousing');
  const foodExp = ((dExp.groceries||0) + (dExp.dining||0) + (dExp.coffee||0)) * hhMult + cSum('expFood');

  const houseRatio = mIncome > 0 ? (houseExp / mIncome) * 100 : null;
  const debtRatio = mIncome > 0 ? (debtExp / mIncome) * 100 : null;

  const customSumA = customAssets.reduce((s, c) => s + (Number(c.amount)||0), 0);
  const customSumL = customLiabs.reduce((s, c) => s + (Number(c.amount)||0), 0);
  const foreignSumA = foreignAssets.reduce((s, fa) => s + ((Number(fa.amount)||0) * (Number(fa.fxRate)||1)), 0);
  const ddDebtsSum = ddDebts.reduce((s, d) => s + (Number(d.balance)||0), 0);

  // LIVE PORTFOLIO: Resolve from passed storeState, fallback to useFinanceStore.getState(), or financialData
  const rawStorePortfolio = activeStore?.portfolio || [];
  const rawFinancialPortfolio = financialData?.portfolioJournal?.holdings || [];
  const storePortfolio = rawStorePortfolio.length > 0 ? rawStorePortfolio : rawFinancialPortfolio;
  const portfolioSum = storePortfolio.reduce((s, h) => { const price = (h.currentPrice && h.currentPrice > 0) ? h.currentPrice : h.avgPrice; return s + ((Number(h.quantity) || 0) * (Number(price) || 0)); }, 0);

  const liveAssets = Object.values(assets).reduce((s, v) => s + (Number(v)||0), 0) + customSumA + foreignSumA + portfolioSum;
  
  // LIVE LIAB: Include Balance Sheet liabilities and avoid double-counting consumer debts synced with Debt Destroyer.
  const mortgageAndTaxLiab = (Number(liab.mortg_bal)||0) + (Number(liab.heloc)||0) + (Number(liab.tax_owed)||0);
  const consumerLiab = Object.entries(liab)
    .filter(([k]) => !['mortg_bal', 'heloc', 'tax_owed'].includes(k))
    .reduce((s, [, v]) => s + (Number(v) || 0), 0);
  const liveLiab = mortgageAndTaxLiab + customSumL + Math.max(consumerLiab, ddDebtsSum);
  const liveNW = liveAssets - liveLiab;

  const totalAssets = liveAssets * hhMult;
  const totalLiab = liveLiab * hhMult;
  const netWorth = liveNW * hhMult;
  const solvency = totalAssets > 0 ? (netWorth / totalAssets) * 100 : null;
  const dte = netWorth !== 0 ? (totalLiab / netWorth) * 100 : null;
  const liquid = ((assets.checking||0) + (assets.savings||0) + (assets.cash||0) + (assets.money_market||0)) * hhMult;
  const efMonths = mExpenses > 0 ? liquid / mExpenses : null;

  const monthlyInvested = (Number(financialData?.retirement?.monthlySavings || 0) + Number(financialData?.education?.monthlySavings || 0) + Number(financialData?.feeImpact?.monthlySavings || 0)) * hhMult;
  const investRate = mSavings > 0 ? Math.min(100, (monthlyInvested / mSavings) * 100) : 0;
  const passiveInc = ((Number(dInc.rental) || 0) + (Number(dInc.dividends) || 0) + (Number(dInc.interest) || 0)) * hhMult;
  const passiveCover = mExpenses > 0 ? (passiveInc / mExpenses) * 100 : 0;
  const getDtiRate = (inc, debt) => { if (!inc || inc <= 0) return 0; return (debt / inc) * 100; };
  const totalDti = rawIncome > 0 ? getDtiRate(rawIncome, (debtExp || 0) + (mortgagePmt * hhMult)) : null;

  const fiNum = mExpenses > 0 ? mExpenses * 12 * 25 : null;
  const fiPct = fiNum && netWorth > 0 ? Math.min(100, (netWorth / fiNum) * 100) : null;

  const lifeIns = bs.life_ins_payout || financialData?.settings?.lifeInsurance || 0;
  const lifeInsRatio = mIncome > 0 ? (lifeIns / (mIncome * 12)) : null;

  return { mIncome, mExpenses, mSavings, savRate, rawIncome, taxSum, baseExpenses, customExpSum, houseExp, debtExp, foodExp, houseRatio, debtRatio, totalAssets, totalLiab, netWorth, solvency, dte, liquid, efMonths, monthlyInvested, investRate, passiveInc, passiveCover, totalDti, fiNum, fiPct, lifeIns, lifeInsRatio };
};


