// DCF Calculation Engine: Stock Valuation
// Converted from TypeScript to Vanilla JS

export const SCENARIO_KEYS = ['worst', 'normal', 'best'];

export const NO_OVERRIDES = { worst: null, normal: null, best: null };

export const DEFAULT_ASSUMPTIONS = {
  worst: { growthY1Y5: 5, growthY6Y10: 2, requiredReturn: 10, exitMultiple: 7, probability: 20 },
  normal: { growthY1Y5: 10, growthY6Y10: 8, requiredReturn: 10, exitMultiple: 20, probability: 60 },
  best: { growthY1Y5: 15, growthY6Y10: 10, requiredReturn: 10, exitMultiple: 25, probability: 20 },
};

function clampFinite(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

/** Edge-case clamping */
function sanitizeScenario(a, fallback = DEFAULT_ASSUMPTIONS.normal) {
  const src = a && typeof a === 'object' ? a : fallback;
  return {
    growthY1Y5: clampFinite(src.growthY1Y5, -50, 100, fallback.growthY1Y5),
    growthY6Y10: clampFinite(src.growthY6Y10, -50, 100, fallback.growthY6Y10),
    requiredReturn: clampFinite(src.requiredReturn, 1, 100, fallback.requiredReturn), // minimum 1%, max 100%
    exitMultiple: clampFinite(src.exitMultiple, 1, 100, fallback.exitMultiple),
    probability: clampFinite(src.probability, 0, 100, fallback.probability),
  };
}

export function calculateScenario(baseEPS, assumptions, overrideYear1 = null) {
  const safe = sanitizeScenario(assumptions);
  const g1 = safe.growthY1Y5 / 100;
  const g2 = safe.growthY6Y10 / 100;
  const rr = safe.requiredReturn / 100;
  const em = safe.exitMultiple;

  let eps = baseEPS;
  const projections = [];
  let totalProfit = 0;
  let totalDiscountedProfit = 0;

  for (let y = 1; y <= 10; y++) {
    const growthRate = y <= 5 ? g1 : g2;
    if (y === 1) {
      eps = overrideYear1 != null ? overrideYear1 : baseEPS * (1 + growthRate);
    } else {
      eps = eps * (1 + growthRate);
    }

    const discounted = eps / Math.pow(1 + rr, y - 1); 
    totalProfit += eps;
    totalDiscountedProfit += discounted;

    projections.push({
      year: y,
      profit: eps,
      discountedProfit: discounted,
    });
  }

  const lastYearProfit = eps;
  const exitValue = lastYearProfit * em;
  const exitValueToday = exitValue / Math.pow(1 + rr, 10);
  const totalValue = totalDiscountedProfit + exitValueToday;

  return {
    projections,
    lastYearProfit,
    totalProfit,
    totalDiscountedProfit,
    exitValue,
    exitValueToday,
    totalValue,
  };
}

export function calculateValuation(baseEPS, assumptions, currentPrice, overrides = NO_OVERRIDES) {
  let eps = baseEPS;
  if (eps <= 0) eps = 0.01; // prevent division by zero / negative compounding

  const worst = calculateScenario(eps, assumptions.worst, overrides.worst);
  const normal = calculateScenario(eps, assumptions.normal, overrides.normal);
  const best = calculateScenario(eps, assumptions.best, overrides.best);

  const weightedPrice =
    (worst.totalValue * assumptions.worst.probability +
      normal.totalValue * assumptions.normal.probability +
      best.totalValue * assumptions.best.probability) /
    100;

  const upside = currentPrice
    ? ((weightedPrice - currentPrice) / currentPrice) * 100
    : 0;

  return {
    scenarios: { worst, normal, best },
    weightedPrice,
    upside,
    isGain: upside >= 0,
  };
}

export function isProbabilityValid(assumptions) {
  const total =
    assumptions.worst.probability +
    assumptions.normal.probability +
    assumptions.best.probability;
  return Math.abs(total - 100) < 0.5;
}

export function calculateConsensusGrade(upside) {
  let grade = 50 + upside * 2;
  grade = Math.max(0, Math.min(100, grade));

  let label = '';
  if (grade < 20) label = 'strongBearish';
  else if (grade < 40) label = 'bearishLabel';
  else if (grade < 60) label = 'neutral';
  else if (grade < 80) label = 'bullishLabel';
  else label = 'strongBullish';

  return { grade, label };
}

export function calculateMomentumGrade(prices7d, prices30d) {
  const p7Valid = Array.isArray(prices7d) && prices7d.length >= 2 && Number(prices7d[0]) > 0;
  const p30Valid = Array.isArray(prices30d) && prices30d.length >= 2 && Number(prices30d[0]) > 0;
  const trend7d = p7Valid ? ((Number(prices7d[prices7d.length - 1]) - Number(prices7d[0])) / Number(prices7d[0])) * 100 : 0;
  const trend30d = p30Valid ? ((Number(prices30d[prices30d.length - 1]) - Number(prices30d[0])) / Number(prices30d[0])) * 100 : 0;

  let grade = 'C';
  if (trend7d > 5 && trend30d > 10) grade = 'A+';
  else if (trend7d > 2 && trend30d > 5) grade = 'A';
  else if (trend7d > 0 && trend30d > 0) grade = 'B+';
  else if (trend7d > -2 && trend30d > -5) grade = 'B';
  else if (trend7d < -5 || trend30d < -10) grade = 'D';

  const trend = trend7d > 0 ? 'Bullish' : 'Bearish';
  return { grade, trend };
}

export function generateAlphaNote(upside, sector, lang) {
  if (lang === 'ar') {
    if (upside > 0) {
      return `تفوق الأداء بمقدار ${upside.toFixed(1)}%: يعود الفضل بشكل رئيسي إلى تخصيص الأصول والاختيار الجيد للأسهم في قطاع ${sector}.`;
    }
    return `أداء أضعف بمقدار ${Math.abs(upside).toFixed(1)}%: فكر في مراجعة الافتراضات أو التقلبات القطاعية في ${sector}.`;
  }
  if (upside > 0) {
    return `Outperformance of ${upside.toFixed(1)}%: primarily driven by Asset Allocation and strong Stock Selection in ${sector} sector.`;
  }
  return `Underperformance of ${Math.abs(upside).toFixed(1)}%: consider reviewing assumptions or ${sector} sector volatility.`;
}

export function generateBetaNote(upside, sector, lang) {
  const impliedBeta = (1 + Math.abs(upside) / 200).toFixed(2);
  if (lang === 'ar') {
    return `معامل بيتا المقترح: ${impliedBeta}: يتأثر ب${upside > 0 ? 'فرص' : 'مخاطر'} قطاع ${sector}.`;
  }
  return `Implied Beta: ${impliedBeta}: influenced by ${sector} sector ${upside > 0 ? 'opportunities' : 'risk'}.`;
}
