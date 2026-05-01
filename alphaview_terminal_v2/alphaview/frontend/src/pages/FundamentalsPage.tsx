import React from 'react'
import { useAppStore } from '../store/appStore'
import { useFundamentals } from '../hooks/useFinancial'
import {
  MetricCard, RadialGauge, ProgressBar,
  LoadingState, ErrorState
} from '../components/MetricCard'
import {
  getScoreColor, METRIC_LABELS, METRIC_FORMAT, METRIC_WEIGHTS
} from '../lib/scoring'
import { formatMarketCap } from '../lib/scoring'

const METRIC_ORDER = [
  'revenue_growth', 'net_margin', 'eps', 'pe_ratio',
  'pb_ratio', 'roe', 'roa', 'debt_to_equity', 'fcf_margin',
]

export default function FundamentalsPage() {
  const { ticker } = useAppStore()
  const { data, isLoading, isError, error, refetch } = useFundamentals(ticker)

  if (isLoading) return <LoadingState message={`Loading fundamentals for ${ticker}...`} />
  if (isError) return (
    <ErrorState
      message={(error as any)?.response?.data?.detail ?? 'Could not load fundamental data'}
      retry={() => refetch()}
    />
  )
  if (!data) return null

  const { metrics, health_score, raw } = data
  const score = health_score.score
  const breakdown = health_score.breakdown

  // Metric display config
  const topMetrics = [
    { label: 'P/E Ratio',     value: metrics.pe_ratio != null ? `${metrics.pe_ratio.toFixed(1)}x` : null,  color: 'neutral' as const },
    { label: 'P/B Ratio',     value: metrics.pb_ratio != null ? `${metrics.pb_ratio.toFixed(1)}x` : null,  color: 'neutral' as const },
    { label: 'ROE',           value: metrics.roe != null ? `${metrics.roe.toFixed(1)}%` : null,            color: (metrics.roe ?? 0) > 15 ? 'positive' as const : 'neutral' as const },
    { label: 'ROA',           value: metrics.roa != null ? `${metrics.roa.toFixed(1)}%` : null,            color: (metrics.roa ?? 0) > 8 ? 'positive' as const : 'neutral' as const },
    { label: 'Debt/Equity',   value: metrics.debt_to_equity != null ? `${metrics.debt_to_equity.toFixed(2)}x` : null, color: (metrics.debt_to_equity ?? 0) < 0.5 ? 'positive' as const : 'neutral' as const },
    { label: 'Rev Growth',    value: metrics.revenue_growth != null ? `${metrics.revenue_growth > 0 ? '+' : ''}${metrics.revenue_growth.toFixed(1)}%` : null, color: (metrics.revenue_growth ?? 0) > 0 ? 'positive' as const : 'negative' as const },
    { label: 'Net Margin',    value: metrics.net_margin != null ? `${metrics.net_margin.toFixed(1)}%` : null, color: (metrics.net_margin ?? 0) > 10 ? 'positive' as const : 'neutral' as const },
    { label: 'EPS (TTM)',     value: metrics.eps != null ? `$${metrics.eps.toFixed(2)}` : null,            color: (metrics.eps ?? 0) > 0 ? 'positive' as const : 'negative' as const },
    { label: 'FCF Margin',    value: metrics.fcf_margin != null ? `${metrics.fcf_margin.toFixed(1)}%` : null, color: (metrics.fcf_margin ?? 0) > 10 ? 'positive' as const : 'neutral' as const },
    { label: 'Market Cap',    value: formatMarketCap(data.market_cap), color: 'neutral' as const },
  ]

  const additionalMetrics = [
    { label: 'Forward P/E',   value: raw.forward_pe ? `${raw.forward_pe.toFixed(1)}x` : null },
    { label: 'PEG Ratio',     value: raw.peg_ratio ? `${raw.peg_ratio.toFixed(2)}` : null },
    { label: 'Price/Sales',   value: raw.price_to_sales ? `${raw.price_to_sales.toFixed(2)}x` : null },
    { label: 'EV',            value: formatMarketCap(raw.enterprise_value) },
    { label: 'EBITDA',        value: formatMarketCap(raw.ebitda) },
    { label: 'Free Cash Flow',value: formatMarketCap(raw.free_cash_flow) },
    { label: 'Net Income',    value: formatMarketCap(raw.net_income) },
    { label: 'Revenue',       value: formatMarketCap(raw.revenue) },
    { label: 'Div Yield',     value: raw.dividend_yield ? `${(raw.dividend_yield * 100).toFixed(2)}%` : 'None' },
    { label: 'Total Assets',  value: formatMarketCap(raw.total_assets) },
  ]

  return (
    <div className="flex flex-col gap-4">
      {/* Top row: Gauge + Additional Metrics */}
      <div className="grid grid-cols-2 gap-4 items-start">

        {/* Health Score Card */}
        <div className="card">
          <div className="card-header"><div className="card-title">Fundamental Health Score</div></div>
          <div className="flex items-center gap-6 p-5">
            <RadialGauge score={score} label="Health Score" size={130} />
            <div className="flex flex-col gap-3 flex-1">
              <div>
                <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-1">Company</div>
                <div className="text-sm font-medium">{data.company}</div>
                {data.sector && <div className="font-mono text-[10px] text-text-muted mt-0.5">{data.sector}</div>}
              </div>
              <div>
                <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-1">Score Breakdown</div>
                <div className="flex flex-col gap-1.5">
                  {['revenue_growth','roe','net_margin','eps'].map(k => {
                    const b = breakdown[k]
                    if (!b) return null
                    const color = getScoreColor(b.score)
                    return (
                      <div key={k} className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-text-muted w-24 shrink-0">{METRIC_LABELS[k]}</span>
                        <div className="progress-bar flex-1">
                          <div className="progress-fill" style={{ width: `${b.score}%`, background: color }} />
                        </div>
                        <span className="font-mono text-[10px]" style={{ color }}>{b.score}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Additional metrics */}
        <div className="card">
          <div className="card-header"><div className="card-title">Additional Metrics</div></div>
          <div className="grid grid-cols-2 gap-2 p-3">
            {additionalMetrics.map(m => (
              <div key={m.label} className="flex justify-between items-center py-1 border-b border-border/30">
                <span className="font-mono text-[10px] text-text-muted">{m.label}</span>
                <span className="font-mono text-[11px] text-text-secondary">{m.value ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="card">
        <div className="card-header"><div className="card-title">Key Metrics</div></div>
        <div className="grid grid-cols-5 gap-2 p-3">
          {topMetrics.map(m => (
            <MetricCard key={m.label} label={m.label} value={m.value} color={m.color} />
          ))}
        </div>
      </div>

      {/* Scoring Breakdown Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Scoring Breakdown</div>
          <div className="font-mono text-[10px] text-text-muted">
            Weighted composite → <span style={{ color: getScoreColor(score) }}>{score}/100</span>
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Value</th>
              <th className="text-center">Score</th>
              <th className="text-center">Weight</th>
              <th className="text-center">Contribution</th>
              <th>Visual</th>
            </tr>
          </thead>
          <tbody>
            {METRIC_ORDER.map(key => {
              const b = breakdown[key]
              if (!b) return null
              const color = getScoreColor(b.score)
              const fmt = METRIC_FORMAT[key]
              return (
                <tr key={key}>
                  <td className="font-mono font-medium text-text-primary">{METRIC_LABELS[key]}</td>
                  <td className="font-mono text-text-secondary">
                    {b.value != null ? fmt(b.value) : '—'}
                  </td>
                  <td className="text-center font-mono font-medium" style={{ color }}>{b.score}</td>
                  <td className="text-center font-mono text-text-muted">{(b.weight * 100).toFixed(0)}%</td>
                  <td className="text-center font-mono text-text-secondary">{b.contribution.toFixed(1)}</td>
                  <td className="w-24">
                    <ProgressBar value={b.score} color={color} />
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
