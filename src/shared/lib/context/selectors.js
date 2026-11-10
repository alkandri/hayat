import { getSavingsRate, calculateIncomeStatementTotals } from '@/shared/lib/utils/financeMath';
import { useFinanceStore } from '@/shared/store/financeStore';

/**
 * @param {any} financialData
 * @param {number} [hhMult=1]
 * @param {any} [storeState=null]
 */
export const selectMetrics = (financialData, hhMult = 1, storeState = null) => {
  if (typeof hhMult === 'object' && hhMult !== null) {
    storeState = hhMult;
    hhMult = 1;
  }
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const dCustom = financialData?.incomeStatement?.custom || {};
  const cSum = (sec) => (dCustom?.[sec] || []).reduce((s, i) => s + (Number(i.value) || 0), 0) * hhMult;

  const isTotals = calculateIncomeStatementTotals(dInc, dExp, dCustom, false);
  let rawIncome = isTotals.totalIncome * hhMult;
  if (!rawIncome && !financialData?.incomeStatement?.cleared) {
    rawIncome = (Number(financialData?.exercise3?.totalIncome) || Number(financialData?.exercise2?.totalIncome) || Number(financialData?.budget?.current?.salary) || 0) * hhMult;
  }
  const taxSum = isTotals.tax * hhMult;
  const mIncome = Math.max(0, rawIncome - taxSum);

  const customExpSum = cSum('expHousing') + cSum('expCar') + cSum('expFood') + cSum('expOther') + cSum('expTaxes');
  let baseExpenses = Math.max(0, (isTotals.totalExpenses * hhMult) - customExpSum);
  if (!baseExpenses && !customExpSum && !financialData?.incomeStatement?.cleared) {
    baseExpenses = (Number(financialData?.exercise3?.totalExpenses) || 0) * hhMult;
  }
  
  // LIVE DEBTS: Resolve from passed storeState, fallback to useFinanceStore.getState(), or financialData
  const activeStore = storeState || (typeof window !== 'undefined' ? useFinanceStore.getState() : null);
  const rawStoreDebts = (activeStore?.debts || []).filter(d => !d.isExample);
  const rawFinancialDebts = (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const ddCleared = Boolean(financialData?.debtDestroyer?.cleared);
  const isIncomeEdited = Boolean(financialData?.incomeStatement?.userEdited || financialData?.incomeStatement?.cleared);
  const isDebtEdited = Boolean(financialData?.debtDestroyer?.userEdited || ddCleared);

  const ddDebts = ddCleared
    ? (rawStoreDebts.length > 0 ? rawStoreDebts : [])
    : (rawStoreDebts.length > 0 && (!isIncomeEdited || isDebtEdited)
        ? rawStoreDebts
        : (isIncomeEdited && !isDebtEdited ? [] : rawFinancialDebts));

  const ddMinPayments = ddDebts.reduce((sum, d) => sum + (Number(d.minPayment) || 0), 0) * hhMult;
  const rawExplicitDebtExp = ((Number(dExp.carPmt) || 0) + (Number(dExp.otherLoans) || 0) + (Number(dExp.studentLoans) || 0) + (Number(dExp.ccInterest) || 0) + (Number(dExp.otherDebt) || 0)) * hhMult;
  const explicitDebtExp = (isDebtEdited && !isIncomeEdited) ? 0 : rawExplicitDebtExp;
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
  const effectiveMortgageExp = (isDebtEdited && !isIncomeEdited) ? 0 : (mortgagePmt * hhMult);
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

  const monthlyInvested = (Number(financialData?.retirement?.monthlySavings || 0) + Number(financialData?.education?.monthlySavings || 0) + Number(financialData?.feeImpact?.monthlySavings || 0)) * hhMult;
  const investRate = mSavings > 0 ? Math.min(100, (monthlyInvested / mSavings) * 100) : 0;
  const passiveInc = ((Number(dInc.rental) || 0) + (Number(dInc.dividends) || 0) + (Number(dInc.interest) || 0)) * hhMult;
  const passiveCover = mExpenses > 0 ? (passiveInc / mExpenses) * 100 : 0;

  const isBalanceSheetEdited = Boolean(bs?.userEdited || bs?.cleared);
  const hasLiveBudgetOrDebtEdits = isIncomeEdited || isDebtEdited;

  let liveAssets;
  let liveLiab;
  let liquid;

  if (hasLiveBudgetOrDebtEdits && !isBalanceSheetEdited) {
    // Derive Net Worth Tracker metrics directly from the live Budget Editor + Debt Snowball state
    // when the Balance Sheet itself has not been manually edited, preventing stale Demo snapshots from persisting.
    const unitIncome = mIncome / hhMult;
    const unitSavings = Math.max(0, mSavings / hhMult);
    const unitInvested = monthlyInvested / hhMult;
    const unitPassive = passiveInc / hhMult;
    const unitMortgage = effectiveMortgageExp / hhMult;
    const unitExplicitDebt = (explicitDebtExp + effectiveMortgageExp) / hhMult;
    const unitDdMin = ddMinPayments / hhMult;

    const derivedLiquid = (unitSavings * 6) + (unitIncome * 3);
    const derivedInvested = (unitInvested > 0 ? unitInvested * 24 : unitSavings * 6) + (unitPassive > 0 ? unitPassive * 60 : 0);
    const derivedRealEstate = unitMortgage > 0 ? unitMortgage * 120 : 0;

    liquid = (derivedLiquid + customSumA) * hhMult;
    liveAssets = derivedLiquid + derivedInvested + derivedRealEstate + customSumA + foreignSumA + portfolioSum;

    const uncoveredMonthlyDebt = Math.max(0, unitExplicitDebt - unitDdMin);
    const derivedBudgetDebtBalance = uncoveredMonthlyDebt * 12;
    liveLiab = customSumL + ddDebtsSum + derivedBudgetDebtBalance;
  } else {
    liquid = ((assets.checking||0) + (assets.savings||0) + (assets.cash||0) + (assets.money_market||0)) * hhMult;
    liveAssets = Object.values(assets).reduce((s, v) => s + (Number(v)||0), 0) + customSumA + foreignSumA + portfolioSum;
    // LIVE LIAB: Single source of truth across Dashboard, Balance Sheet, What-If & AI Copilot (BS liabilities + custom + Debt Destroyer)
    const bsLiabSum = Object.values(liab).reduce((s, v) => s + (Number(v) || 0), 0);
    liveLiab = bsLiabSum + customSumL + ddDebtsSum;
  }

  const liveNW = liveAssets - liveLiab;

  const totalAssets = liveAssets * hhMult;
  const totalLiab = liveLiab * hhMult;
  const netWorth = liveNW * hhMult;
  const solvency = totalAssets > 0 ? (netWorth / totalAssets) * 100 : null;
  const dte = netWorth !== 0 ? (totalLiab / netWorth) * 100 : null;
  const efMonths = mExpenses > 0 ? liquid / mExpenses : null;

  const getDtiRate = (inc, debt) => { if (!inc || inc <= 0) return 0; return (debt / inc) * 100; };
  const totalMonthlyDebt = Math.max(explicitDebtExp + effectiveMortgageExp, ddMinPayments);
  const totalDti = rawIncome > 0 ? getDtiRate(rawIncome, totalMonthlyDebt) : null;

  const fiNum = mExpenses > 0 ? mExpenses * 12 * 25 : null;
  const fiPct = fiNum && netWorth > 0 ? Math.min(100, (netWorth / fiNum) * 100) : null;

  const lifeIns = bs.life_ins_payout || financialData?.settings?.lifeInsurance || 0;
  const lifeInsRatio = mIncome > 0 ? (lifeIns / (mIncome * 12)) : null;

  return { mIncome, mExpenses, mSavings, savRate, rawIncome, taxSum, baseExpenses, customExpSum, houseExp, debtExp, foodExp, houseRatio, debtRatio, totalAssets, totalLiab, netWorth, solvency, dte, liquid, efMonths, monthlyInvested, investRate, passiveInc, passiveCover, totalDti, fiNum, fiPct, lifeIns, lifeInsRatio };
};


