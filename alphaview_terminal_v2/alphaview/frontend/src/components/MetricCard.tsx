import React from 'react'
import { getSignalClass } from '../lib/scoring'
import { AlertTriangle, Loader } from 'lucide-react'

// ─── MetricCard ───────────────────────────────────────────────────────────────
interface MetricCardProps {
  label: string
  value: string | null | undefined
  sub?: string
  color?: 'positive' | 'negative' | 'neutral' | 'muted'
  highlight?: boolean
}

export function MetricCard({ label, value, sub, color = 'neutral', highlight }: MetricCardProps) {
  const colorClass = {
    positive: 'text-accent-green',
    negative: 'text-accent-red',
    neutral: 'text-text-primary',
    muted: 'text-text-muted',
  }[color]

  return (
    <div className={`metric-item ${highlight ? 'border-accent-blue/40 bg-accent-blue/5' : ''}`}>
      <div className="metric-label">{label}</div>
      <div className={`metric-value ${colorClass}`}>{value ?? '—'}</div>
      {sub && <div className="font-mono text-[9px] text-text-muted mt-1">{sub}</div>}
    </div>
  )
}

// ─── SignalBadge ──────────────────────────────────────────────────────────────
export function SignalBadge({ signal }: { signal: string }) {
  return (
    <span className={getSignalClass(signal)}>
      {signal}
    </span>
  )
}

// ─── ProgressBar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="progress-bar w-20">
      <div
        className="progress-fill"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  )
}

// ─── RadialGauge ─────────────────────────────────────────────────────────────
interface GaugeProps {
  score: number
  label?: string
  size?: number
}

export function RadialGauge({ score, label = 'Score', size = 120 }: GaugeProps) {
  const r = size * 0.34
  const circumference = 2 * Math.PI * r
  const arc = (score / 100) * circumference
  const color = score >= 70 ? '#00d4a0' : score >= 45 ? '#f5a623' : '#ff4d6d'
  const rating = score >= 70 ? 'Strong' : score >= 45 ? 'Neutral' : 'Weak'
  const ratingColor = score >= 70 ? 'text-accent-green' : score >= 45 ? 'text-accent-amber' : 'text-accent-red'
  const cx = size / 2, cy = size / 2

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={cx} cy={cy} r={r}
            fill="none" stroke="#1e2535" strokeWidth="8"
            transform={`rotate(-90 ${cx} ${cy})`}
          />
          <circle
            cx={cx} cy={cy} r={r}
            fill="none" stroke={color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arc} ${circumference}`}
            transform={`rotate(-90 ${cx} ${cy})`}
            className="gauge-arc"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-mono text-2xl font-semibold" style={{ color }}>{score}</div>
          <div className="font-mono text-[10px] text-text-muted">/100</div>
        </div>
      </div>
      <div className="font-mono text-[9px] text-text-secondary uppercase tracking-wide">{label}</div>
      <div className={`font-mono text-xs font-semibold px-3 py-1 rounded border ${
        score >= 70 ? 'text-accent-green border-accent-green/30 bg-accent-green/10' :
        score >= 45 ? 'text-accent-amber border-accent-amber/30 bg-accent-amber/10' :
                      'text-accent-red border-accent-red/30 bg-accent-red/10'
      }`}>
        {rating}
      </div>
    </div>
  )
}

// ─── ConfidenceBar ────────────────────────────────────────────────────────────
interface ConfidenceBarProps {
  label: string
  value: number
  note?: string
  color?: string
}

export function ConfidenceBar({ label, value, note, color }: ConfidenceBarProps) {
  const barColor = color ?? (value >= 70 ? '#00d4a0' : value >= 45 ? '#f5a623' : '#ff4d6d')
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-text-secondary">{label}</span>
          {note && <span className="font-mono text-[9px] text-text-muted">{note}</span>}
        </div>
        <span className="font-mono text-xs font-medium" style={{ color: barColor }}>{value}%</span>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${value}%`, background: barColor }} />
      </div>
    </div>
  )
}

// ─── Loading State ────────────────────────────────────────────────────────────
export function LoadingState({ message = 'Fetching data...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4">
      <div className="spinner" />
      <div className="font-mono text-[11px] text-text-muted">{message}</div>
    </div>
  )
}

// ─── Error State ──────────────────────────────────────────────────────────────
export function ErrorState({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center px-6">
      <AlertTriangle size={24} className="text-accent-amber" />
      <div>
        <div className="font-mono text-xs text-accent-amber mb-1">Data Unavailable</div>
        <div className="font-mono text-[11px] text-text-muted">{message ?? 'API limit reached or ticker not found'}</div>
      </div>
      {retry && (
        <button className="btn" onClick={retry}>Retry</button>
      )}
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="font-mono text-[11px] text-text-muted">{message}</div>
    </div>
  )
}

// ─── ChartContainer ───────────────────────────────────────────────────────────
interface ChartContainerProps {
  title: string
  badge?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function ChartContainer({ title, badge, children, className = '' }: ChartContainerProps) {
  return (
    <div className={`card ${className}`}>
      <div className="card-header">
        <div className="card-title">{title}</div>
        {badge}
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}
