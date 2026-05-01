import React from 'react'
import { useAppStore } from '../store/appStore'
import { useFullAnalysis } from '../hooks/useFinancial'
import {
  SignalBadge, ConfidenceBar, LoadingState, ErrorState
} from '../components/MetricCard'
import { getScoreColor, METRIC_LABELS, METRIC_FORMAT } from '../lib/scoring'
import { TrendingUp, TrendingDown, Minus, ShieldCheck, ShieldAlert, Shield } from 'lucide-react'

const DECISION_CONFIG = {
  'BUY': {
    label: 'BUY',
    icon: TrendingUp,
    containerClass: 'border-accent-green/30 bg-accent-green/5',
    labelClass: 'text-accent-green',
    iconColor: '#00d4a0',
  },
  'DO NOT BUY': {
    label: 'DO NOT BUY',
    icon: TrendingDown,
    containerClass: 'border-accent-red/30 bg-accent-red/5',
    labelClass: 'text-accent-red',
    iconColor: '#ff4d6d',
  },
  'HOLD / WAIT': {
    label: 'HOLD / WAIT',
    icon: Minus,
    containerClass: 'border-accent-amber/30 bg-accent-amber/5',
    labelClass: 'text-accent-amber',
    iconColor: '#f5a623',
  },
}

export default function DecisionPage() {
  const { ticker } = useAppStore()
  const { data, isLoading, isError, error, refetch } = useFullAnalysis(ticker)

  if (isLoading) return <LoadingState message={`Running decision engine for ${ticker}...`} />
  if (isError) return (
    <ErrorState
      message={(error as any)?.response?.data?.detail}
      retry={() => refetch()}
    />
  )
  if (!data) return null

  const { decision, fundamentals, technical } = data
  const cfg = DECISION_CONFIG[decision.decision] ?? DECISION_CONFIG['HOLD / WAIT']
  const Icon = cfg.icon
  const score = decision.fundamental_score
  const techScore = decision.technical_score
  const confidence = decision.confidence
  const signals = technical.signals

  const masterRows = [
    {
      dim: 'Fundamental Score',
      score,
      signal: score >= 70 ? 'STRONG' : score >= 45 ? 'NEUTRAL' : 'WEAK',
      weight: '45%',
      note: '9 metrics, weighted composite',
    },
    {
      dim: 'Technical Score',
      score: techScore,
      signal: signals.overall_signal,
      weight: '55%',
      note: `${signals.buy_count}/6 indicators bullish`,
    },
    {
      dim: 'RSI (14)',
      score: technical.indicators.rsi < 30 ? 88 : technical.indicators.rsi > 70 ? 18 : 55,
      signal: technical.indicators.rsi < 30 ? 'BUY' : technical.indicators.rsi > 70 ? 'SELL' : 'NEUTRAL',
      weight: '—',
      note: `Current: ${technical.indicators.rsi.toFixed(1)}`,
    },
    {
      dim: 'MACD Signal',
      score: technical.indicators.macd.macd > technical.indicators.macd.signal ? 80 : 25,
      signal: technical.indicators.macd.macd > technical.indicators.macd.signal ? 'BUY' : 'SELL',
      weight: '—',
      note: `${technical.indicators.macd.macd > technical.indicators.macd.signal ? 'Bullish crossover' : 'Bearish crossover'}`,
    },
    {
      dim: 'EMA 50/200 Cross',
      score: technical.indicators.ema50 > technical.indicators.ema200 ? 90 : 15,
      signal: technical.indicators.ema50 > technical.indicators.ema200 ? 'BUY' : 'SELL',
      weight: '—',
      note: technical.indicators.ema50 > technical.indicators.ema200 ? 'Golden Cross' : 'Death Cross',
    },
    {
      dim: 'Revenue Growth',
      score: fundamentals.metrics.revenue_growth != null
        ? (fundamentals.metrics.revenue_growth > 20 ? 90 : fundamentals.metrics.revenue_growth > 5 ? 60 : 30) : 50,
      signal: fundamentals.metrics.revenue_growth != null
        ? (fundamentals.metrics.revenue_growth > 15 ? 'HIGH' : fundamentals.metrics.revenue_growth > 2 ? 'MODERATE' : 'LOW') : '—',
      weight: '—',
      note: fundamentals.metrics.revenue_growth != null
        ? `${fundamentals.metrics.revenue_growth.toFixed(1)}% YoY` : 'N/A',
    },
    {
      dim: 'Valuation (P/E)',
      score: fundamentals.metrics.pe_ratio != null
        ? (fundamentals.metrics.pe_ratio < 15 ? 90 : fundamentals.metrics.pe_ratio < 25 ? 65 : fundamentals.metrics.pe_ratio < 40 ? 42 : 20) : 50,
      signal: fundamentals.metrics.pe_ratio != null
        ? (fundamentals.metrics.pe_ratio < 20 ? 'ATTRACTIVE' : fundamentals.metrics.pe_ratio > 40 ? 'EXPENSIVE' : 'FAIR') : '—',
      weight: '—',
      note: fundamentals.metrics.pe_ratio != null ? `P/E ${fundamentals.metrics.pe_ratio.toFixed(1)}x` : 'N/A',
    },
    {
      dim: 'Profitability',
      score: fundamentals.metrics.net_margin != null
        ? (fundamentals.metrics.net_margin > 20 ? 90 : fundamentals.metrics.net_margin > 10 ? 65 : 35) : 50,
      signal: fundamentals.metrics.net_margin != null
        ? (fundamentals.metrics.net_margin > 15 ? 'STRONG' : 'FAIR') : '—',
      weight: '—',
      note: fundamentals.metrics.net_margin != null ? `Net Margin ${fundamentals.metrics.net_margin.toFixed(1)}%` : 'N/A',
    },
  ]

  const getSignalBadgeCls = (sig: string) => {
    if (['BUY','STRONG','ATTRACTIVE','HIGH','GOLDEN CROSS'].includes(sig)) return 'badge-buy'
    if (['SELL','WEAK','EXPENSIVE','LOW','DEATH CROSS'].includes(sig)) return 'badge-sell'
    return 'badge-neutral'
  }

  return (
    <div className="flex flex-col gap-4">

      <div className="grid grid-cols-2 gap-4 items-start">

        {/* Main Decision Box */}
        <div className={`rounded-lg border p-6 flex flex-col items-center gap-4 text-center ${cfg.containerClass}`}>
          <Icon size={36} color={cfg.iconColor} strokeWidth={1.5} />
          <div className="font-mono text-[10px] text-text-muted uppercase tracking-widest">
            Verdict for {ticker}
          </div>
          <div className={`font-mono text-2xl font-semibold tracking-wide ${cfg.labelClass}`}>
            {cfg.label}
          </div>
          <p className="text-xs text-text-secondary leading-relaxed max-w-xs">
            {decision.reason}
          </p>
          <div className="w-full mt-2">
            <div className="flex justify-between font-mono text-[10px] text-text-muted mb-1.5">
              <span>Confidence Level</span>
              <span style={{ color: getScoreColor(confidence) }}>{confidence}%</span>
            </div>
            <div className="h-1 rounded-full bg-border overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${confidence}%`, background: getScoreColor(confidence) }}
              />
            </div>
          </div>

          {/* Score summary */}
          <div className="grid grid-cols-2 gap-3 w-full mt-2">
            <div className="bg-panel/60 border border-border rounded p-3">
              <div className="font-mono text-[9px] text-text-muted mb-1">FUND. SCORE</div>
              <div className="font-mono text-xl font-semibold" style={{ color: getScoreColor(score) }}>{score}</div>
              <div className="font-mono text-[9px] text-text-muted">/100</div>
            </div>
            <div className="bg-panel/60 border border-border rounded p-3">
              <div className="font-mono text-[9px] text-text-muted mb-1">TECH. SCORE</div>
              <div className="font-mono text-xl font-semibold" style={{ color: getScoreColor(techScore) }}>{techScore}</div>
              <div className="font-mono text-[9px] text-text-muted">/100</div>
            </div>
          </div>
        </div>

        {/* Confidence breakdown */}
        <div className="card">
          <div className="card-header"><div className="card-title">Confidence Breakdown</div></div>
          <div className="p-4 flex flex-col gap-4">
            <ConfidenceBar
              label="Fundamental Alignment"
              value={score}
              note={`${fundamentals.health_score.rating}`}
            />
            <ConfidenceBar
              label="Technical Alignment"
              value={techScore}
              note={`${signals.buy_count}/6 bullish`}
            />
            <ConfidenceBar
              label="Signal Consensus"
              value={Math.round(signals.buy_count / signals.signals.length * 100)}
              color="#4a9eff"
              note="Indicator agreement"
            />
            <ConfidenceBar
              label="Overall Confidence"
              value={confidence}
              note="Combined weighted score"
            />

            <div className="border-t border-border pt-3 mt-1">
              <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-2">
                Decision Rule Applied
              </div>
              <div className="font-mono text-[10px] text-text-secondary leading-relaxed">
                {score > 70 && signals.overall_signal === 'BUY'
                  ? `✓ Fund. Score ${score} > 70 AND Technical = BUY → BUY`
                  : score < 40
                  ? `✗ Fund. Score ${score} < 40 → DO NOT BUY`
                  : signals.overall_signal === 'SELL'
                  ? `✗ Technical Signal = SELL → DO NOT BUY`
                  : `○ Mixed: Fund ${score}/100, Tech ${signals.overall_signal} → HOLD`
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Master Decision Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Master Decision Table · {ticker}</div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] text-text-muted">Fundamental 45% · Technical 55%</span>
            <span className={`badge ${getSignalBadgeCls(decision.decision === 'BUY' ? 'BUY' : decision.decision === 'DO NOT BUY' ? 'SELL' : 'NEUTRAL')}`}>
              {decision.decision}
            </span>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Dimension</th>
              <th className="text-center">Score</th>
              <th className="text-center">Signal</th>
              <th>Note</th>
              <th>Weight</th>
              <th>Visual</th>
            </tr>
          </thead>
          <tbody>
            {masterRows.map(row => {
              const color = getScoreColor(row.score)
              return (
                <tr key={row.dim}>
                  <td className="font-mono font-medium text-text-primary">{row.dim}</td>
                  <td className="text-center font-mono font-medium" style={{ color }}>{row.score}</td>
                  <td className="text-center">
                    <span className={`badge ${getSignalBadgeCls(row.signal)}`}>{row.signal}</span>
                  </td>
                  <td className="font-mono text-[10px] text-text-muted">{row.note}</td>
                  <td className="font-mono text-[10px] text-text-muted text-center">{row.weight}</td>
                  <td className="w-24">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${row.score}%`, background: color }} />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
