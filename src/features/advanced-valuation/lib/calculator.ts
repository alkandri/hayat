// @ts-nocheck
// DCF Calculation Engine: Stock Valuation
// Implements CALCULATION-ENGINE.md, plus optional Year-1 EPS override.

export interface ScenarioAssumptions {
  growthY1Y5: number; // percentage (e.g., 12 means 12%)
  growthY6Y10: number; // percentage
  requiredReturn: number; // percentage
  exitMultiple: number; // multiplier (e.g., 20)
  probability: number; // percentage
}

export interface Assumptions {
  worst: ScenarioAssumptions;
  normal: ScenarioAssumptions;
  best: ScenarioAssumptions;
}

export interface YearlyProjection {
  year: number;
  profit: number;
  discountedProfit: number;
}

export interface ScenarioResult {
  projections: YearlyProjection[];
  lastYearProfit: number;
  totalProfit: number;
  totalDiscountedProfit: number;
  exitValue: number;
  exitValueToday: number;
  totalValue: number;
}

export interface ValuationResult {
  scenarios: {
    worst: ScenarioResult;
    normal: ScenarioResult;
    best: ScenarioResult;
  };
  weightedPrice: number;
  upside: number; // percentage
  isGain: boolean;
}

export type ScenarioKey = "worst" | "normal" | "best";

export const SCENARIO_KEYS: ScenarioKey[] = ["worst", "normal", "best"];

/** Per-scenario Year-1 EPS override (null = use baseEPS × growth) */
export interface OverrideYear1 {
  worst: number | null;
  normal: number | null;
  best: number | null;
}

export const NO_OVERRIDES: OverrideYear1 = {
  worst: null,
  normal: null,
  best: null,
};

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  worst: {
    growthY1Y5: 5,
    growthY6Y10: 2,
    requiredReturn: 10,
    exitMultiple: 7,
    probability: 20,
  },
  normal: {
    growthY1Y5: 10,
    growthY6Y10: 8,
    requiredReturn: 10,
    exitMultiple: 20,
    probability: 60,
  },
  best: {
    growthY1Y5: 15,
    growthY6Y10: 10,
    requiredReturn: 10,
    exitMultiple: 25,
    probability: 20,
  },
};

export const ASSUMPTION_BOUNDS = {
  growthY1Y5: { min: -20, max: 40 },
  growthY6Y10: { min: -20, max: 40 },
  requiredReturn: { min: 1, max: 100 },
  exitMultiple: { min: 1, max: 50 },
  probability: { min: 0, max: 100 },
} as const;

function clampField(
  val: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

/** Strict domain clamping for scenario assumptions (Checkpoint 16 P4 / J3) */
export function sanitizeScenario(
  a: ScenarioAssumptions,
  fallback: ScenarioAssumptions = DEFAULT_ASSUMPTIONS.normal,
): ScenarioAssumptions {
  const src = a || fallback;
  return {
    growthY1Y5: clampField(
      src.growthY1Y5,
      ASSUMPTION_BOUNDS.growthY1Y5.min,
      ASSUMPTION_BOUNDS.growthY1Y5.max,
      fallback.growthY1Y5,
    ),
    growthY6Y10: clampField(
      src.growthY6Y10,
      ASSUMPTION_BOUNDS.growthY6Y10.min,
      ASSUMPTION_BOUNDS.growthY6Y10.max,
      fallback.growthY6Y10,
    ),
    requiredReturn: clampField(
      src.requiredReturn,
      ASSUMPTION_BOUNDS.requiredReturn.min,
      ASSUMPTION_BOUNDS.requiredReturn.max,
      fallback.requiredReturn,
    ),
    exitMultiple: clampField(
      src.exitMultiple,
      ASSUMPTION_BOUNDS.exitMultiple.min,
      ASSUMPTION_BOUNDS.exitMultiple.max,
      fallback.exitMultiple,
    ),
    probability: clampField(
      src.probability,
      ASSUMPTION_BOUNDS.probability.min,
      ASSUMPTION_BOUNDS.probability.max,
      fallback.probability,
    ),
  };
}

export function sanitizeAssumptions(a: Assumptions): Assumptions {
  const src = a || DEFAULT_ASSUMPTIONS;
  return {
    worst: sanitizeScenario(src.worst, DEFAULT_ASSUMPTIONS.worst),
    normal: sanitizeScenario(src.normal, DEFAULT_ASSUMPTIONS.normal),
    best: sanitizeScenario(src.best, DEFAULT_ASSUMPTIONS.best),
  };
}

export function calculateScenario(
  baseEPS: number,
  assumptions: ScenarioAssumptions,
  overrideYear1: number | null = null,
): ScenarioResult {
  const safe = sanitizeScenario(assumptions);
  const g1 = safe.growthY1Y5 / 100;
  const g2 = safe.growthY6Y10 / 100;
  const rr = safe.requiredReturn / 100;
  const em = safe.exitMultiple;

  let eps = baseEPS;
  const projections: YearlyProjection[] = [];
  let totalProfit = 0;
  let totalDiscountedProfit = 0;

  for (let y = 1; y <= 10; y++) {
    const growthRate = y <= 5 ? g1 : g2;
    if (y === 1) {
      // Year 1: use override if set, otherwise baseEPS × growth.
      // Explicitly reference baseEPS (not the loop variable) so floating-point
      // precision is identical to 100xBetter: no accumulated error from y=0.
      eps = overrideYear1 != null ? overrideYear1 : baseEPS * (1 + growthRate);
    } else {
      eps = eps * (1 + growthRate); // NO rounding: full float precision
    }

    const discounted = eps / Math.pow(1 + rr, y - 1); // 100xBetter: Year 1 not discounted (exponent 0)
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

export function calculateValuation(
  baseEPS: number,
  assumptions: Assumptions,
  currentPrice: number | null,
  overrides: OverrideYear1 = NO_OVERRIDES,
): ValuationResult {
  // Edge cases: no stock → demo EPS 1.00; unprofitable → 0.01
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

/** Probabilities must sum to 100% (±0.5% tolerance) */
export function isProbabilityValid(assumptions: Assumptions): boolean {
  const total =
    assumptions.worst.probability +
    assumptions.normal.probability +
    assumptions.best.probability;
  return Math.abs(total - 100) < 0.5;
}

// ============================================================
// Intelligence Engine
// ============================================================

/** Value-Weighted Consensus Grade */
export function calculateConsensusGrade(
  upside: number,
  _marketCap: number = 0,
): { grade: number; label: string } {
  // Convert upside percentage to a 0-100 scale; 0% = neutral (50)
  let grade = 50 + upside * 2; // each 1% upside = 2 points
  grade = Math.max(0, Math.min(100, grade));

  let label = "";
  if (grade < 20) label = "strongBearish";
  else if (grade < 40) label = "bearishLabel";
  else if (grade < 60) label = "neutral";
  else if (grade < 80) label = "bullishLabel";
  else label = "strongBullish";

  return { grade, label };
}

/** Momentum Fallback (for stocks without fundamental data) */
export function calculateMomentumGrade(
  prices7d: number[],
  prices30d: number[],
): { grade: string; trend: string } {
  const p7Valid =
    Array.isArray(prices7d) && prices7d.length >= 2 && Number(prices7d[0]) > 0;
  const p30Valid =
    Array.isArray(prices30d) &&
    prices30d.length >= 2 &&
    Number(prices30d[0]) > 0;
  const trend7d = p7Valid
    ? ((prices7d[prices7d.length - 1] - prices7d[0]) / prices7d[0]) * 100
    : 0;
  const trend30d = p30Valid
    ? ((prices30d[prices30d.length - 1] - prices30d[0]) / prices30d[0]) * 100
    : 0;

  let grade = "C";
  if (trend7d > 5 && trend30d > 10) grade = "A+";
  else if (trend7d > 2 && trend30d > 5) grade = "A";
  else if (trend7d > 0 && trend30d > 0) grade = "B+";
  else if (trend7d > -2 && trend30d > -5) grade = "B";
  else if (trend7d < -5 || trend30d < -10) grade = "D";

  const trend = trend7d > 0 ? "Bullish" : "Bearish";
  return { grade, trend };
}

/** Dynamic Footnotes: Alpha */
export function generateAlphaNote(
  upside: number,
  sector: string,
  lang: "en" | "ar",
): string {
  if (lang === "ar") {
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

/** Dynamic Footnotes: Beta */
export function generateBetaNote(
  upside: number,
  sector: string,
  lang: "en" | "ar",
): string {
  const impliedBeta = (1 + Math.abs(upside) / 200).toFixed(2);
  if (lang === "ar") {
    return `معامل بيتا المقترح: ${impliedBeta}: يتأثر ب${upside > 0 ? "فرص" : "مخاطر"} قطاع ${sector}.`;
  }
  return `Implied Beta: ${impliedBeta}: influenced by ${sector} sector ${upside > 0 ? "opportunities" : "risk"}.`;
}
