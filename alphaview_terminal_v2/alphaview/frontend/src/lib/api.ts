// ─── AlphaView API Client ─────────────────────────────────────────────────────
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

export default api

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Quote {
  ticker: string
  company: string
  sector?: string
  industry?: string
  price: number
  previous_close?: number
  change?: number
  change_pct?: number
  market_cap?: number
  volume?: number
  avg_volume?: number
  high_52w?: number
  low_52w?: number
  beta?: number
  currency: string
}

export interface MetricBreakdown {
  value: number | null
  score: number
  weight: number
  contribution: number
}

export interface HealthScore {
  score: number
  rating: 'Strong' | 'Neutral' | 'Weak'
  breakdown: Record<string, MetricBreakdown>
}

export interface FundamentalMetrics {
  pe_ratio: number | null
  pb_ratio: number | null
  roe: number | null
  roa: number | null
  debt_to_equity: number | null
  revenue_growth: number | null
  net_margin: number | null
  eps: number | null
  fcf_margin: number | null
}

export interface Fundamentals {
  ticker: string
  company: string
  sector?: string
  market_cap?: number
  metrics: FundamentalMetrics
  raw: Record<string, number | null>
  health_score: HealthScore
}

export interface Signal {
  name: string
  value: string
  signal: 'BUY' | 'SELL' | 'NEUTRAL'
  interpretation: string
}

export interface TechnicalSignals {
  signals: Signal[]
  overall_signal: 'BUY' | 'SELL' | 'NEUTRAL'
  buy_count: number
  sell_count: number
  neutral_count: number
}

export interface PivotPoints {
  pp: number
  r1: number; r2: number; r3: number
  s1: number; s2: number; s3: number
}

export interface ChartCandle {
  date: string
  open: number; high: number; low: number; close: number
  volume: number
  ema50: number; ema200: number
}

export interface Technical {
  ticker: string
  price: number
  indicators: {
    rsi: number
    macd: { macd: number; signal: number; histogram: number }
    ema50: number
    ema200: number
    bollinger: { upper: number; middle: number; lower: number }
    volume_profile: { avg_volume: number; recent_volume: number; ratio: number }
  }
  pivot_points: PivotPoints
  signals: TechnicalSignals
  chart_data: ChartCandle[]
}

export interface Decision {
  decision: 'BUY' | 'DO NOT BUY' | 'HOLD / WAIT'
  confidence: number
  fundamental_score: number
  technical_score: number
  reason: string
}

export interface FullAnalysis {
  ticker: string
  company?: string
  quote: { price: number; market_cap?: number; sector?: string }
  fundamentals: Fundamentals
  technical: Technical
  decision: Decision
}

export interface ScreenerRow {
  ticker: string
  company?: string
  sector?: string
  price?: number
  market_cap?: number
  market_cap_b?: number
  pe_ratio?: number
  pb_ratio?: number
  rsi?: number
  revenue_growth_pct?: number
  net_margin_pct?: number
  roe_pct?: number
  eps?: number
  fundamental_score?: number
  fundamental_rating?: string
  change_pct?: number
  error?: string
}

// ─── API Hooks (used with React Query) ───────────────────────────────────────

export const fetchQuote = (ticker: string) =>
  api.get<Quote>(`/quote/${ticker}`).then(r => r.data)

export const fetchFundamentals = (ticker: string) =>
  api.get<Fundamentals>(`/fundamentals/${ticker}`).then(r => r.data)

export const fetchTechnical = (ticker: string) =>
  api.get<Technical>(`/technical/${ticker}`).then(r => r.data)

export const fetchFullAnalysis = (ticker: string) =>
  api.get<FullAnalysis>(`/analysis/${ticker}`).then(r => r.data)

export const fetchScreener = (params?: {
  tickers?: string
  max_pe?: number
  max_rsi?: number
  min_mcap_b?: number
  min_fund_score?: number
}) =>
  api.get<{ results: ScreenerRow[]; total: number; filtered: number }>(
    '/screener', { params }
  ).then(r => r.data)
