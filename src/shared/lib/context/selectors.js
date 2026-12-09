import { getSavingsRate, calculateIncomeStatementTotals, getExpFieldVal, getIncFieldVal, MAX_FINANCIAL_ITEM } from '@/shared/lib/utils/financeMath';
import { useFinanceStore } from '@/shared/store/financeStore';

const nonNeg = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const clampItem = (v) => Math.min(MAX_FINANCIAL_ITEM, nonNeg(v));

/**
 * Debt category buckets, so a Balance Sheet row (cc1, car_loan, mortg_bal, …) and a Debt Destroyer
 * row ("Visa card", "Car loan", …) can be compared on meaning instead of on an exact name.
 */
const DEBT_CATEGORY_PATTERNS = [
  ["credit_card", /(credit|visa|master|amex|card|cc\d|بطاق|فيزا|ماستر)/i],
  ["mortgage", /(mortgage|mortg|heloc|home\s*loan|عقار|إسكان|رهن)/i],
  ["vehicle", /(car|auto|vehicle|سيارة|مركبة)/i],
  ["student", /(student|education\s*loan|دراس)/i],
  ["personal", /(personal|family|friend|pers_loan|fam_loan|شخصي|عائلي|صديق)/i],
  ["tax", /(tax|ضريب)/i],
];

const debtCategory = (value) => {
  const text = String(value || "");
  if (!text) return "";
  for (const [category, pattern] of DEBT_CATEGORY_PATTERNS) {
    if (pattern.test(text)) return category;
  }
  return "";
};

/**
 * A Debt Destroyer debt is only already counted in the Balance Sheet when the user recorded the
 * *same debt* in both places. Matching on amount alone silently deletes real debt (a 5,000 KWD car
 * loan would hide an unrelated 5,000 KWD credit card), so amounts are only matched inside the same
 * debt category, and amount-only matching is a last resort for rows that carry no name at all.
 *
 * @param {object} liabilities Balance Sheet liability fields ({ cc1, car_loan, ... })
 * @param {Array<{id?:string,name?:string,amount?:number,category?:string}>} customLiabs Custom Balance Sheet rows
 * @param {Array<{name?:string,balance?:number,bsField?:string,bsCustomId?:string,linkedToBalanceSheet?:boolean}>} ddDebts
 * @returns {number} the Debt Destroyer total that is NOT already inside the Balance Sheet
 */
export const getUncountedDebtDestroyerBalance = (liabilities = {}, customLiabs = [], ddDebts = []) => {
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const normName = (v) =>
    String(v || "")
      .trim()
      .normalize("NFC")
      .toLowerCase()
      .replace(/\s+/g, " ");

  const manualEntries = [
    ...Object.entries(liabilities || {}).map(([key, amount]) => ({
      key: normName(key),
      name: "",
      category: debtCategory(key),
      amount: num(amount),
    })),
    ...(customLiabs || []).map((c) => ({
      key: "",
      id: c?.id,
      name: normName(c?.name),
      category: debtCategory(c?.name),
      amount: num(c?.amount),
    })),
  ].filter((entry) => entry.amount > 0);

  const used = new Set();
  let uncounted = 0;

  for (const debt of ddDebts || []) {
    const balance = num(debt?.balance);
    if (!balance) continue;

    // The UI linked this row to a specific Balance Sheet line: it is already counted there.
    if (debt?.linkedToBalanceSheet) continue;

    const debtName = normName(debt?.name);
    const debtField = normName(debt?.bsField);
    const debtCat = debtCategory(debt?.name) || debtCategory(debt?.bsField);

    const matchedIndex = manualEntries.findIndex((entry, i) => {
      if (used.has(i)) return false;
      if (debt?.bsCustomId && entry.id && debt.bsCustomId === entry.id) return true;
      if (debtField && entry.key && debtField === entry.key) return true;
      if (debtName && entry.name && debtName === entry.name) return true;

      const sameCategory = debtCat && entry.category && debtCat === entry.category;
      const closeEnough = Math.abs(entry.amount - balance) <= Math.max(1, balance * 0.005);
      if (sameCategory && closeEnough) return true;

      // Last resort: neither side names the debt, so the amount is the only signal available.
      const nothingToCompare = !debtName && !debtField && !entry.name;
      return nothingToCompare && closeEnough;
    });

    if (matchedIndex === -1) {
      uncounted += balance;
    } else {
      used.add(matchedIndex);
    }
  }
  return uncounted;
};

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
  const cSum = (sec) => (dCustom?.[sec] || []).reduce((s, i) => s + nonNeg(i.value), 0) * hhMult;

  const isTotals = calculateIncomeStatementTotals(dInc, dExp, dCustom, false);
  let rawIncome = isTotals.totalIncome * hhMult;
  if (!rawIncome && !financialData?.incomeStatement?.cleared) {
    rawIncome = (nonNeg(financialData?.exercise3?.totalIncome) || nonNeg(financialData?.exercise2?.totalIncome) || nonNeg(financialData?.budget?.current?.salary)) * hhMult;
  }
  const taxSum = isTotals.tax * hhMult;
  const mIncome = Math.max(0, rawIncome - taxSum);

  const customExpSum = cSum('expHousing') + cSum('expCar') + cSum('expFood') + cSum('expOther') + cSum('expTaxes');
  let baseExpenses = Math.max(0, (isTotals.totalExpenses * hhMult) - customExpSum);
  if (!baseExpenses && !customExpSum && !financialData?.incomeStatement?.cleared) {
    baseExpenses = nonNeg(financialData?.exercise3?.totalExpenses) * hhMult;
  }
  
  // LIVE DEBTS: Resolve from passed storeState, fallback to useFinanceStore.getState(), or financialData
  const activeStore = storeState || (typeof window !== 'undefined' ? useFinanceStore.getState() : null);
  const rawStoreDebts = (activeStore?.debts || []).filter(d => !d.isExample);
  const rawFinancialDebts = (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const ddCleared = Boolean(financialData?.debtDestroyer?.cleared);
  const isIncomeEdited = Boolean(financialData?.incomeStatement?.userEdited || financialData?.incomeStatement?.cleared);
  const isDebtEdited = Boolean(financialData?.debtDestroyer?.userEdited || ddCleared);
  const isDemoSnapshot = Boolean(
    financialData?.settings?.firstName &&
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user'].includes(String(financialData.settings.firstName).trim().toLowerCase())
  );

  const ddDebts = ddCleared
    ? (rawStoreDebts.length > 0 ? rawStoreDebts : [])
    : (rawStoreDebts.length > 0 && (!isDemoSnapshot || !isIncomeEdited || isDebtEdited)
        ? rawStoreDebts
        : ((isDemoSnapshot && isIncomeEdited && !isDebtEdited) ? [] : rawFinancialDebts));

  const ddMinPayments = ddDebts.reduce((sum, d) => sum + clampItem(d.minPayment), 0) * hhMult;
  const rawExplicitDebtExp = (getExpFieldVal(dExp, 'carPmt') + getExpFieldVal(dExp, 'otherLoans') + getExpFieldVal(dExp, 'studentLoans') + getExpFieldVal(dExp, 'ccInterest') + getExpFieldVal(dExp, 'otherDebt')) * hhMult;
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

  const mortgagePmt = getExpFieldVal(dExp, 'mortgage');
  const effectiveMortgageExp = (isDebtEdited && !isIncomeEdited) ? 0 : (mortgagePmt * hhMult);
  const houseExp = (getExpFieldVal(dExp, 'rent') + mortgagePmt + getExpFieldVal(dExp, 'utilities', ['water']) + getExpFieldVal(dExp, 'cable', ['internet', 'streaming']) + getExpFieldVal(dExp, 'homeIns') + getExpFieldVal(dExp, 'propTax') + getExpFieldVal(dExp, 'homeMaint') + getExpFieldVal(dExp, 'furniture')) * hhMult + cSum('expHousing');
  const foodExp = (getExpFieldVal(dExp, 'groceries') + getExpFieldVal(dExp, 'dining', ['coffee', 'otherFood'])) * hhMult + cSum('expFood');

  const houseRatio = mIncome > 0 ? (houseExp / mIncome) * 100 : null;
  const debtRatio = mIncome > 0 ? (debtExp / mIncome) * 100 : null;

  const customSumA = customAssets.reduce((s, c) => s + clampItem(c.amount), 0);
  const customSumL = customLiabs.reduce((s, c) => s + clampItem(c.amount), 0);
  const foreignSumA = foreignAssets.reduce((s, fa) => s + (clampItem(fa.amount) * (nonNeg(fa.fxRate) || 1)), 0);
  const ddDebtsSum = ddDebts.reduce((s, d) => s + clampItem(d.balance), 0);

  // LIVE PORTFOLIO: Resolve from passed storeState, fallback to useFinanceStore.getState(), or financialData
  const rawStorePortfolio = activeStore?.portfolio || [];
  const rawFinancialPortfolio = financialData?.portfolioJournal?.holdings || [];
  const storePortfolio = rawStorePortfolio.length > 0 ? rawStorePortfolio : rawFinancialPortfolio;
  const portfolioSum = storePortfolio.reduce((s, h) => { const price = (h.currentPrice && h.currentPrice > 0) ? h.currentPrice : h.avgPrice; return s + (nonNeg(h.quantity) * nonNeg(price)); }, 0);

  const monthlyInvested = (clampItem(financialData?.retirement?.monthlySavings) + clampItem(financialData?.education?.monthlySavings) + clampItem(financialData?.feeImpact?.monthlySavings)) * hhMult;
  const investRate = mSavings > 0 ? Math.min(100, (monthlyInvested / mSavings) * 100) : 0;
  const passiveInc = (getIncFieldVal(dInc, 'rental') + getIncFieldVal(dInc, 'dividends') + getIncFieldVal(dInc, 'interest')) * hhMult;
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
    liquid = (clampItem(assets.checking) + clampItem(assets.savings) + clampItem(assets.cash) + clampItem(assets.money_market)) * hhMult;
    liveAssets = Object.values(assets).reduce((s, v) => s + clampItem(v), 0) + customSumA + foreignSumA + portfolioSum;
    // LIVE LIAB: Single source of truth across Dashboard, Balance Sheet, What-If & AI Copilot (BS liabilities + custom + Debt Destroyer)
    const bsLiabSum = Object.values(liab).reduce((s, v) => s + clampItem(v), 0);
    liveLiab = bsLiabSum + customSumL + getUncountedDebtDestroyerBalance(liab, customLiabs, ddDebts);
  }

  const liveNW = liveAssets - liveLiab;

  const totalAssets = liveAssets * hhMult;
  const totalLiab = liveLiab * hhMult;
  const netWorth = liveNW * hhMult;
  const solvency = totalAssets > 0 && netWorth >= 0 ? (netWorth / totalAssets) * 100 : null;
  // Debt-to-equity is only meaningful with positive equity. With zero/negative net worth the ratio
  // is mathematically defined but financially meaningless (it renders as a negative percentage and
  // would score as "healthy debt"). Report null and let the UI show "n/a".
  const dte = netWorth > 0 ? (totalLiab / netWorth) * 100 : null;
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


