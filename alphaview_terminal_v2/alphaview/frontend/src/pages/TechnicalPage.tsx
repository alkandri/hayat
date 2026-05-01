import React from 'react'
import { useAppStore } from '../store/appStore'
import { useTechnical } from '../hooks/useFinancial'
import { SignalBadge, LoadingState, ErrorState } from '../components/MetricCard'
import { LoadingState as LS } from '../components/MetricCard'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, ReferenceLine,
  ComposedChart, Line
} from 'recharts'

// ─── Custom Tooltip ────────────────────────────────────────────────────────────
function DarkTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-panel border border-border rounded p-2 font-mono text-[10px]">
      <div className="text-text-muted mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ color: p.color ?? '#e8edf5' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
        </div>
      ))}
    </div>
  )
}

export default function TechnicalPage() {
  const { ticker } = useAppStore()
  const { data, isLoading, isError, error, refetch } = useTechnical(ticker)

  if (isLoading) return <LoadingState message={`Computing technical indicators for ${ticker}...`} />
  if (isError) return (
    <ErrorState
      message={(error as any)?.response?.data?.detail}
      retry={() => refetch()}
    />
  )
  if (!data) return null

  const { indicators, signals, pivot_points: pv, chart_data } = data
  const price = data.price

  // Pivot range for price marker
  const pivotRange = pv.r3 - pv.s3
  const priceMarkerPct = pivotRange > 0
    ? Math.max(0, Math.min(100, ((price - pv.s3) / pivotRange) * 100))
    : 50

  const pivotLevels = [
    { level: 'R3', value: pv.r3, cls: 'text-accent-green' },
    { level: 'R2', value: pv.r2, cls: 'text-accent-green' },
    { level: 'R1', value: pv.r1, cls: 'text-accent-green' },
    { level: 'PP', value: pv.pp, cls: 'text-accent-blue-bright', highlight: true },
    { level: 'S1', value: pv.s1, cls: 'text-accent-red' },
    { level: 'S2', value: pv.s2, cls: 'text-accent-red' },
    { level: 'S3', value: pv.s3, cls: 'text-accent-red' },
  ]

  return (
    <div className="flex flex-col gap-4">

      {/* Price Chart */}
      {chart_data.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Price · EMA 50/200 · 90 Days</div>
            <div className="flex items-center gap-3">
              {[
                { color: '#4a9eff', label: 'Price' },
                { color: '#f5a623', label: 'EMA50' },
                { color: '#9f7aea', label: 'EMA200' },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-sm" style={{ background: l.color }} />
                  <span className="font-mono text-[9px] text-text-muted">{l.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart data={chart_data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2535" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#4a5568', fontFamily: 'JetBrains Mono' }}
                  tickFormatter={d => d.slice(5)} interval={14} />
                <YAxis tick={{ fontSize: 9, fill: '#4a5568', fontFamily: 'JetBrains Mono' }}
                  domain={['auto', 'auto']} tickFormatter={v => `$${v}`} width={55} />
                <Tooltip content={<DarkTooltip />} />
                <Area type="monotone" dataKey="close" stroke="#4a9eff" fill="rgba(74,158,255,0.06)"
                  strokeWidth={1.5} name="Price" dot={false} />
                <Line type="monotone" dataKey="ema50" stroke="#f5a623" strokeWidth={1} dot={false} name="EMA50" />
                <Line type="monotone" dataKey="ema200" stroke="#9f7aea" strokeWidth={1} dot={false} name="EMA200" />
              </ComposedChart>
            </ResponsiveContainer>

            {/* Volume */}
            <ResponsiveContainer width="100%" height={60}>
              <BarChart data={chart_data} margin={{ top: 4, right: 10, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Bar dataKey="volume" fill="#2a3550" name="Volume" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 items-start">

        {/* Signal Table */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Signal Engine</div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-accent-green">{signals.buy_count} BUY</span>
              <span className="font-mono text-[10px] text-accent-red">{signals.sell_count} SELL</span>
              <span className="font-mono text-[10px] text-accent-amber">{signals.neutral_count} NEUTRAL</span>
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Indicator</th>
                <th>Value</th>
                <th className="text-center">Signal</th>
                <th>Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {signals.signals.map(s => (
                <tr key={s.name}>
                  <td className="font-mono font-medium text-text-primary whitespace-nowrap">{s.name}</td>
                  <td className="font-mono text-text-secondary whitespace-nowrap">{s.value}</td>
                  <td className="text-center"><SignalBadge signal={s.signal} /></td>
                  <td className="text-[11px] text-text-muted">{s.interpretation}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 border-t border-border flex items-center justify-between">
            <span className="font-mono text-[10px] text-text-muted">Overall Technical Signal</span>
            <SignalBadge signal={signals.overall_signal} />
          </div>
        </div>

        {/* Pivot Points + Indicators */}
        <div className="flex flex-col gap-4">

          {/* Pivot Points */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Pivot Points · Standard</div>
              <span className="font-mono text-[10px] text-text-muted">Current: ${price.toFixed(2)}</span>
            </div>
            <div className="p-3 grid grid-cols-4 gap-2">
              {pivotLevels.map(pl => (
                <div
                  key={pl.level}
                  className={`metric-item text-center ${pl.highlight ? 'border-accent-blue/40 bg-accent-blue/5' : ''}`}
                >
                  <div className="font-mono text-[9px] text-text-muted uppercase mb-1">{pl.level}</div>
                  <div className={`font-mono text-xs font-medium ${pl.cls}`}>${pl.value.toFixed(2)}</div>
                </div>
              ))}
            </div>
            {/* Price range bar */}
            <div className="px-3 pb-3">
              <div className="text-[9px] font-mono text-text-muted mb-1.5">Price position relative to S3–R3</div>
              <div className="relative h-1.5 bg-border rounded-full">
                <div
                  className="absolute w-0.5 h-4 -top-1.5 rounded-full bg-accent-blue-bright transition-all duration-500"
                  style={{ left: `${priceMarkerPct}%`, transform: 'translateX(-50%)' }}
                />
                {/* Zone labels */}
                <div className="absolute left-0 -bottom-4 font-mono text-[8px] text-accent-red">S3</div>
                <div className="absolute left-1/2 -bottom-4 font-mono text-[8px] text-accent-blue-bright -translate-x-1/2">PP</div>
                <div className="absolute right-0 -bottom-4 font-mono text-[8px] text-accent-green">R3</div>
              </div>
            </div>
          </div>

          {/* Live Indicator Values */}
          <div className="card">
            <div className="card-header"><div class="card-title">Live Indicator Values</div></div>
            <div className="grid grid-cols-2 gap-2 p-3">
              {[
                { label: 'RSI (14)', value: indicators.rsi.toFixed(1), color: indicators.rsi < 30 ? 'text-accent-green' : indicators.rsi > 70 ? 'text-accent-red' : 'text-text-primary' },
                { label: 'MACD', value: indicators.macd.macd.toFixed(2), color: indicators.macd.macd > 0 ? 'text-accent-green' : 'text-accent-red' },
                { label: 'MACD Signal', value: indicators.macd.signal.toFixed(2), color: 'text-text-primary' },
                { label: 'MACD Hist', value: indicators.macd.histogram.toFixed(2), color: indicators.macd.histogram > 0 ? 'text-accent-green' : 'text-accent-red' },
                { label: 'EMA 50', value: `$${indicators.ema50.toFixed(2)}`, color: 'text-accent-amber' },
                { label: 'EMA 200', value: `$${indicators.ema200.toFixed(2)}`, color: 'text-accent-purple' },
                { label: 'BB Upper', value: `$${indicators.bollinger.upper.toFixed(2)}`, color: 'text-accent-green' },
                { label: 'BB Lower', value: `$${indicators.bollinger.lower.toFixed(2)}`, color: 'text-accent-red' },
                { label: 'Vol Ratio', value: `${(indicators.volume_profile.ratio * 100).toFixed(0)}%`, color: 'text-text-primary' },
              ].map(item => (
                <div key={item.label} className="flex justify-between items-center py-1 border-b border-border/30">
                  <span className="font-mono text-[10px] text-text-muted">{item.label}</span>
                  <span className={`font-mono text-[11px] font-medium ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
