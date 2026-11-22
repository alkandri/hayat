/**
 * Future Value of an Annuity (regular monthly payments)
 * FV = PMT * [((1+r)^n - 1)/r]
 */
export function fvAnnuity(pmt, rAnnual, years, freq = 12, isAnnuityDue = false) {
  const r = rAnnual / 100 / freq;
  const n = years * freq;
  if (n <= 0) return 0;
  if (r === 0) return pmt * n;
  const factor = isAnnuityDue ? (1 + r) : 1;
  return pmt * ((Math.pow(1 + r, n) - 1) / r) * factor;
}

/**
 * Future Value of a Lump Sum
 * FV = PV * (1 + r)^n
 */
export function fvLump(pv, rAnnual, years) {
  if (years <= 0) return pv;
  return pv * Math.pow(1 + rAnnual / 100, years);
}

/**
 * Payment required to reach a Future Value
 */
export function pmtForFV(fv, rAnnual, years, freq = 12, isAnnuityDue = false) {
  const r = rAnnual / 100 / freq;
  const n = years * freq;
  if (n <= 0) return 0;
  if (r === 0) return fv / n;
  const factor = isAnnuityDue ? (1 + r) : 1;
  return (fv * r) / ((Math.pow(1 + r, n) - 1) * factor);
}

/**
 * Mortgage Monthly Payment calculation
 */
export function mortgagePayment(loan, rAnnual, years) {
  const safeLoan = Math.max(0, Number(loan) || 0);
  const safeRate = Math.min(100, Math.max(0, Number(rAnnual) || 0));
  const safeYears = Math.min(50, Math.max(0, Number(years) || 0));
  const r = safeRate / 100 / 12;
  const n = safeYears * 12;
  if (n <= 0 || safeLoan <= 0) return 0;
  if (r === 0) return safeLoan / n;
  const pow = Math.pow(1 + r, n);
  if (!Number.isFinite(pow) || pow <= 1) return safeLoan * r;
  const pmt = (safeLoan * r * pow) / (pow - 1);
  return Number.isFinite(pmt) ? pmt : 0;
}

let appLang = 'ar';
let isPrivacyMode = false;

export function setFinanceLang(lang) {
  appLang = lang;
}

export function setFinancePrivacyMode(mode) {
  isPrivacyMode = mode;
  if (typeof window !== 'undefined') {
    window.financeAppPrivacyMode = mode; // Backward compatibility
  }
}

export function formatNum(n, decimals = 0) {
  if (n === null || n === undefined || !isFinite(n)) return '-';
  const str = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'decimal', maximumFractionDigits: decimals }).format(Math.abs(n));
  return n < 0 ? `(${str})` : str;
}

export function formatPct(n, decimals = 1) {
  if (n === null || n === undefined || !isFinite(n)) return '-';
  const isAr = appLang === 'ar';
  const numStr = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'decimal', maximumFractionDigits: decimals }).format(Math.abs(n));
  const sign = n < 0 ? '-' : '';
  
  // Always format as LTR (number then %) to maintain consistency with hardcoded UI strings (like 40%)
  return `\u202A${sign}${numStr}%\u202C`;
}

export function formatCurrency(n, curSymbol = '', exact = false) {
  if (isPrivacyMode || (typeof window !== 'undefined' && window.financeAppPrivacyMode)) {
    return curSymbol ? `***** ${curSymbol}` : `*****`;
  }
  if (n === null || n === undefined || !isFinite(n)) n = 0;
  const isAr = appLang === 'ar';
  
  const abs = Math.abs(n);
  const formatter = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'decimal', maximumFractionDigits: 2 });
  const noDecFormatter = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'decimal', maximumFractionDigits: 0 });
  
  let formattedValue;
  let suffix = '';

  if (!exact && abs >= 1000000000) {
    formattedValue = formatter.format(abs / 1000000000);
    suffix = isAr ? ' مليار' : 'B';
  } else if (!exact && abs >= 1000000) {
    formattedValue = formatter.format(abs / 1000000);
    suffix = isAr ? ' مليون' : 'M';
  } else {
    // For normal numbers limit decimals
    formattedValue = noDecFormatter.format(abs);
  }

  const finalSymbol = curSymbol ? ` ${curSymbol}` : '';
  const coreStr = `${formattedValue}${suffix}${finalSymbol}`.trim();
  return n < 0 ? `(${coreStr})` : coreStr;
}

export function getSavingsRate(income, expenses) {
  const safeInc = Number(income);
  if (!Number.isFinite(safeInc) || safeInc <= 0) return 0;
  const safeExp = Math.max(0, Number(expenses) || 0);
  return ((safeInc - safeExp) / safeInc) * 100;
}

export const MAX_FINANCIAL_ITEM = 9999999;

const toNonNegativeFinite = (raw) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(MAX_FINANCIAL_ITEM, n) : 0;
};

export function getExpFieldVal(obj, key, aliases = []) {
  if (!obj) return 0;
  if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return toNonNegativeFinite(obj[key]);
  if (obj[`${key}_target`] !== undefined && obj[`${key}_target`] !== null && obj[`${key}_target`] !== '') return toNonNegativeFinite(obj[`${key}_target`]);
  if (obj[`${key}_current`] !== undefined && obj[`${key}_current`] !== null && obj[`${key}_current`] !== '') return toNonNegativeFinite(obj[`${key}_current`]);
  for (const a of aliases) {
    if (obj[a] !== undefined && obj[a] !== null && obj[a] !== '') return toNonNegativeFinite(obj[a]);
    if (obj[`${a}_target`] !== undefined && obj[`${a}_target`] !== null && obj[`${a}_target`] !== '') return toNonNegativeFinite(obj[`${a}_target`]);
    if (obj[`${a}_current`] !== undefined && obj[`${a}_current`] !== null && obj[`${a}_current`] !== '') return toNonNegativeFinite(obj[`${a}_current`]);
  }
  return 0;
}

export function getIncFieldVal(obj, key) {
  if (!obj) return 0;
  if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return toNonNegativeFinite(obj[key]);
  if (obj[`${key}_target`] !== undefined && obj[`${key}_target`] !== null && obj[`${key}_target`] !== '') return toNonNegativeFinite(obj[`${key}_target`]);
  if (obj[`${key}_current`] !== undefined && obj[`${key}_current`] !== null && obj[`${key}_current`] !== '') return toNonNegativeFinite(obj[`${key}_current`]);
  return 0;
}

export function calculateIncomeStatementTotals(incomeData = {}, expensesData = {}, customData = {}, isImproved = false) {
  const sumCustom = (sec) =>
    (customData?.[sec] || []).reduce(
      (s, i) => s + toNonNegativeFinite(isImproved ? i.impValue : i.value),
      0
    );
  const vInc = (key) => getIncFieldVal(incomeData, key);
  const vExp = (key, aliases = []) => getExpFieldVal(expensesData, key, aliases);

  const jobTotal =
    vInc('salary') +
    vInc('commissions') +
    vInc('bonus') +
    vInc('jobOther1') +
    vInc('jobOther2') +
    sumCustom('incJob');
  const otherIncTotal =
    vInc('dividends') +
    vInc('interest') +
    vInc('rental') +
    vInc('freelance') +
    vInc('otherIncome') +
    vInc('other1') +
    vInc('other2') +
    sumCustom('incOther');
  const totalIncome = jobTotal + otherIncTotal;

  const tax =
    vExp('fedTax') +
    vExp('stateTax') +
    vExp('ssTax') +
    vExp('hcTax') +
    vExp('otherTax') +
    sumCustom('expTaxes');
  const housing =
    vExp('rent') +
    vExp('mortgage') +
    vExp('utilities', ['water']) +
    vExp('cable', ['internet', 'streaming']) +
    vExp('homeIns') +
    vExp('propTax') +
    vExp('homeMaint') +
    vExp('furniture') +
    sumCustom('expHousing');
  const car =
    vExp('carIns') +
    vExp('carMaint') +
    vExp('carPmt') +
    vExp('gas') +
    vExp('parking') +
    vExp('transit') +
    vExp('transportOther') +
    sumCustom('expCar');
  const food =
    vExp('groceries') +
    vExp('dining') +
    vExp('coffee') +
    vExp('otherFood') +
    sumCustom('expFood');
  const other =
    vExp('otherLoans') +
    vExp('studentLoans') +
    vExp('ccInterest') +
    vExp('otherDebt') +
    vExp('daycare') +
    vExp('mobile') +
    vExp('hobbies') +
    vExp('clothing') +
    vExp('healthIns', ['medical', 'healthInsurance', 'pharmacy', 'health']) +
    vExp('gym') +
    vExp('otherExp1') +
    vExp('otherExp2') +
    sumCustom('expOther');

  const totalExpenses = tax + housing + car + food + other;
  const totalSavings = totalIncome - totalExpenses;
  const savingsRate = getSavingsRate(totalIncome, totalExpenses);

  return {
    jobTotal,
    otherIncTotal,
    totalIncome,
    tax,
    housing,
    car,
    food,
    other,
    total: totalExpenses,
    totalExpenses,
    totalSavings,
    savingsRate
  };
}
