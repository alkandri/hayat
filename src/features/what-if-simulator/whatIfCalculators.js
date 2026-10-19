/**
 * Pure calculation functions for the What-If Decision Lab scenarios.
 */

export const DEFAULT_SHOCK_DEFAULTS = {
  monthlyIncome: 1500, // Benchmark median monthly income (KWD)
  monthlyExpenses: 1000, // Benchmark living expenses (KWD)
  emergencyFundMonths: 3, // 3 months of emergency expenses
};

/**
 * Extracts baseline income, expenses, and assets from financialData,
 * providing sensible Kuwait/GCC defaults if the profile is empty.
 */
export function resolveBaselineFinances(financialData) {
  const ex3 = financialData?.exercise3 || {};
  const mIncomeOrig = Number(ex3.totalIncome) || 
    Object.values(financialData?.incomeStatement?.income || {}).reduce((a, b) => a + (Number(b) || 0), 0) ||
    (financialData?.exercise2?.incomeSources || []).reduce((a, b) => a + (Number(b.amount) || 0), 0);
    
  const mExpensesOrig = Number(ex3.totalExpenses) || 
    Object.values(financialData?.incomeStatement?.expenses || {}).reduce((a, b) => a + (Number(b) || 0), 0) ||
    Number(financialData?.settings?.monthlyExpenses) || 0;

  const assets = financialData?.balanceSheet?.assets || {};
  const liab = financialData?.balanceSheet?.liabilities || {};
  const startAssets = Object.values(assets).reduce((a, b) => a + (Number(b) || 0), 0);
  const startLiab = Object.values(liab).reduce((a, b) => a + (Number(b) || 0), 0);
  const startNw = startAssets - startLiab;

  const cashAssets = (Number(assets['cash']) || 0) + (Number(assets['checking']) || 0) + (Number(assets['savings']) || 0);

  const hasProfileData = mIncomeOrig > 0 || mExpensesOrig > 0 || cashAssets > 0;

  // Fallbacks if user profile has zero/empty entries
  const defaultIncome = mIncomeOrig > 0 ? mIncomeOrig : DEFAULT_SHOCK_DEFAULTS.monthlyIncome;
  const defaultExpenses = mExpensesOrig > 0 ? mExpensesOrig : (mIncomeOrig > 0 ? Math.round(mIncomeOrig * 0.7) : DEFAULT_SHOCK_DEFAULTS.monthlyExpenses);
  const defaultCash = cashAssets > 0 ? cashAssets : Math.round(defaultExpenses * DEFAULT_SHOCK_DEFAULTS.emergencyFundMonths);

  return {
    mIncomeOrig,
    mExpensesOrig,
    mSavingsOrig: mIncomeOrig - mExpensesOrig,
    startNw,
    cashAssets,
    hasProfileData,
    defaultIncome,
    defaultExpenses,
    defaultCash
  };
}

export function calcPurchaseScenario({
  cost = 30000,
  down = 5000,
  rate = 5,
  years = 5,
  baselineSavings = 0,
  startNw = 0,
  chartPoints = 120
}) {
  const financed = Math.max(0, cost - down);
  const monthlyRate = rate / 100 / 12;
  const numPayments = years * 12;
  const monthlyPayment = rate === 0 
    ? (numPayments > 0 ? financed / numPayments : 0)
    : (numPayments > 0 ? (financed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -numPayments)) : 0);
  const immediateDepreciation = cost * 0.10;

  let nwBase = startNw;
  let nwSim = startNw - immediateDepreciation;
  let assetValue = cost - immediateDepreciation;
  let currentDebt = financed;
  const data = [];

  for (let m = 1; m <= chartPoints; m++) {
    nwBase += baselineSavings;
    const currentMonthlyPayment = m <= numPayments ? monthlyPayment : 0;
    const monthSavingsSim = baselineSavings - currentMonthlyPayment;
    const intPaid = m <= numPayments ? currentDebt * monthlyRate : 0;
    if (m <= numPayments) {
      currentDebt -= (currentMonthlyPayment - intPaid);
    }
    const depAmount = assetValue * 0.005;
    assetValue -= depAmount;
    nwSim = nwSim + monthSavingsSim + (m <= numPayments ? (currentMonthlyPayment - intPaid) : 0) - depAmount;

    data.push({
      month: m,
      year: Math.floor(m / 12),
      baseline: Math.round(nwBase),
      simulated: Math.round(nwSim),
      simCash: 0
    });
  }

  const lastPoint = data[data.length - 1] || { baseline: 0, simulated: 0 };
  const baselineNW = lastPoint.baseline;
  const simulatedNW = lastPoint.simulated;
  const nwImpact = simulatedNW - baselineNW;

  return {
    data,
    monthlyPayment,
    baselineNW,
    simulatedNW,
    nwImpact,
    nwImpactPercent: baselineNW !== 0 ? (nwImpact / Math.abs(baselineNW)) * 100 : 0
  };
}

export function calcIncomeScenario({
  incomeBoost = 500,
  investRatio = 50,
  annualReturn = 0.07,
  baselineSavings = 0,
  startNw = 0,
  chartPoints = 120
}) {
  let nwBase = startNw;
  let nwSim = startNw;
  let investedBalance = 0;
  const data = [];

  for (let m = 1; m <= chartPoints; m++) {
    nwBase += baselineSavings;
    const invested = incomeBoost * (investRatio / 100);
    const monthSavingsSim = baselineSavings + incomeBoost;

    investedBalance += invested;
    const interestThisMonth = investedBalance * (annualReturn / 12);
    investedBalance += interestThisMonth;

    nwSim += monthSavingsSim + interestThisMonth;

    data.push({
      month: m,
      year: Math.floor(m / 12),
      baseline: Math.round(nwBase),
      simulated: Math.round(nwSim),
      simCash: 0
    });
  }

  const lastPoint = data[data.length - 1] || { baseline: 0, simulated: 0 };
  const baselineNW = lastPoint.baseline;
  const simulatedNW = lastPoint.simulated;
  const nwImpact = simulatedNW - baselineNW;

  return {
    data,
    baselineNW,
    simulatedNW,
    nwImpact,
    nwImpactPercent: baselineNW !== 0 ? (nwImpact / Math.abs(baselineNW)) * 100 : 0
  };
}

export function calcShockScenario({
  shockMonths = 6,
  shockIncome = 1500,
  shockExpenses = 1000,
  emergencyFund = 3000,
  startNw = 0,
  chartPoints = 120
}) {
  const shockSavingsBase = shockIncome - shockExpenses;
  let nwBase = startNw;
  let nwSim = startNw;
  let simCash = emergencyFund;
  const data = [];

  for (let m = 1; m <= chartPoints; m++) {
    nwBase += shockSavingsBase;

    let monthSavingsSim;
    if (m <= shockMonths) {
      monthSavingsSim = -shockExpenses; // salary halted, expenses continue
    } else {
      monthSavingsSim = shockSavingsBase; // recovered back to full income
    }

    simCash += monthSavingsSim;
    nwSim += monthSavingsSim;

    data.push({
      month: m,
      year: Math.floor(m / 12),
      baseline: Math.round(nwBase),
      simulated: Math.round(nwSim),
      simCash: Math.round(simCash)
    });
  }

  const lastPoint = data[data.length - 1] || { baseline: 0, simulated: 0 };
  const baselineNW = lastPoint.baseline;
  const simulatedNW = lastPoint.simulated;
  const nwImpact = simulatedNW - baselineNW;

  const depletedIndex = data.findIndex(d => d.simCash < 0);
  const depletedMonth = depletedIndex !== -1 ? data[depletedIndex].month : null;

  return {
    data,
    baselineNW,
    simulatedNW,
    nwImpact,
    nwImpactPercent: baselineNW !== 0 ? (nwImpact / Math.abs(baselineNW)) * 100 : 0,
    depletedMonth,
    isDepletedDuringShock: depletedMonth !== null && depletedMonth <= shockMonths
  };
}
