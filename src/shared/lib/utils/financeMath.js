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
  const r = rAnnual / 100 / 12;
  const n = years * 12;
  if (n <= 0) return 0;
  if (r === 0) return loan / n;
  return loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
}

let appLang = 'ar';
let isPrivacyMode = false;

export function setFinanceLang(lang) {
  appLang = lang;
}

export function setFinancePrivacyMode(mode) {
  isPrivacyMode = mode;
  window.financeAppPrivacyMode = mode; // Backward compatibility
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
  if (isPrivacyMode || window.financeAppPrivacyMode) {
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
  if (!income || income <= 0) return 0;
  return ((income - expenses) / income) * 100;
}
