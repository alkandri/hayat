// ─── Client-side Scoring Engine (mirrors backend logic) ──────────────────────
// Used for instant UI feedback before API responds.

export const METRIC_WEIGHTS: Record<string, number> = {
  pe_ratio: 0.12,
  pb_ratio: 0.07,
  roe: 0.14,
  roa: 0.10,
  debt_to_equity: 0.11,
  revenue_growth: 0.16,
  net_margin: 0.13,
  eps: 0.10,
  fcf_margin: 0.07,
}

export const METRIC_LABELS: Record<string, string> = {
  pe_ratio: 'P/E Ratio',
  pb_ratio: 'P/B Ratio',
  roe: 'Return on Equity',
  roa: 'Return on Assets',
  debt_to_equity: 'Debt / Equity',
  revenue_growth: 'Revenue Growth',
  net_margin: 'Net Margin',
  eps: 'EPS (TTM)',
  fcf_margin: 'FCF Margin',
}

export const METRIC_FORMAT: Record<string, (v: number) => string> = {
  pe_ratio: v => `${v.toFixed(1)}x`,
  pb_ratio: v => `${v.toFixed(1)}x`,
  roe: v => `${v.toFixed(1)}%`,
  roa: v => `${v.toFixed(1)}%`,
  debt_to_equity: v => `${v.toFixed(2)}x`,
  revenue_growth: v => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`,
  net_margin: v => `${v.toFixed(1)}%`,
  eps: v => `$${v.toFixed(2)}`,
  fcf_margin: v => `${v.toFixed(1)}%`,
}

const RULES: Record<string, { dir: 1 | -1; t: number[]; s: number[] }> = {
  pe_ratio:       { dir: -1, t: [10,15,20,25,35,50],    s: [95,85,72,55,35,15,5] },
  pb_ratio:       { dir: -1, t: [1,2,4,6,10,20],        s: [95,85,70,52,32,15,5] },
  roe:            { dir:  1, t: [30,20,14,8,3,0],        s: [97,84,70,52,30,14,5] },
  roa:            { dir:  1, t: [20,12,7,4,2,0],         s: [96,82,68,50,30,14,5] },
  debt_to_equity: { dir: -1, t: [0.1,0.3,0.6,1,1.5,2.5],s: [95,85,72,55,38,18,5] },
  revenue_growth: { dir:  1, t: [50,30,20,10,5,0],       s: [99,90,78,60,38,18,5] },
  net_margin:     { dir:  1, t: [30,20,14,8,3,0],        s: [97,84,70,52,30,14,5] },
  eps:            { dir:  1, t: [12,7,4,2,0.5,0],        s: [97,85,72,55,32,15,5] },
  fcf_margin:     { dir:  1, t: [30,20,12,6,2,0],        s: [97,85,70,52,30,14,5] },
}

export function scoreMetric(name: string, value: number | null): number {
  if (value === null || value === undefined || isNaN(value)) return 50
  const rule = RULES[name]
  if (!rule) return 50
  for (let i = 0; i < rule.t.length; i++) {
    if (rule.dir === 1 && value >= rule.t[i]) return rule.s[i]
    if (rule.dir === -1 && value <= rule.t[i]) return rule.s[i]
  }
  return rule.s[rule.s.length - 1]
}

export function calcFundamentalScore(metrics: Record<string, number | null>) {
  let total = 0
  const breakdown: Record<string, { score: number; weight: number; contribution: number; value: number | null }> = {}
  for (const [key, weight] of Object.entries(METRIC_WEIGHTS)) {
    const value = metrics[key] ?? null
    const score = scoreMetric(key, value)
    const contribution = score * weight
    breakdown[key] = { score, weight, contribution, value }
    total += contribution
  }
  const score = Math.round(total)
  return {
    score,
    rating: score >= 70 ? 'Strong' : score >= 45 ? 'Neutral' : 'Weak',
    breakdown,
  }
}

export function getScoreColor(score: number): string {
  if (score >= 70) return '#00d4a0'
  if (score >= 45) return '#f5a623'
  return '#ff4d6d'
}

export function getRatingClass(rating: string): string {
  if (rating === 'Strong') return 'text-accent-green border-accent-green/30 bg-accent-green/10'
  if (rating === 'Neutral') return 'text-accent-amber border-accent-amber/30 bg-accent-amber/10'
  return 'text-accent-red border-accent-red/30 bg-accent-red/10'
}

export function getSignalClass(signal: string): string {
  if (signal === 'BUY') return 'badge-buy'
  if (signal === 'SELL') return 'badge-sell'
  return 'badge-neutral'
}

export function formatMarketCap(cap?: number | null): string {
  if (!cap) return 'N/A'
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(2)}T`
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(1)}B`
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(0)}M`
  return `$${cap.toFixed(0)}`
}

export function formatVolume(v?: number | null): string {
  if (!v) return 'N/A'
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`
  return `${v}`
}
