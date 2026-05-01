import React from 'react'
import { useAppStore } from '../store/appStore'
import { useQuote } from '../hooks/useFinancial'
import { formatMarketCap } from '../lib/scoring'
import { RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'

export default function Topbar() {
  const { ticker } = useAppStore()
  const { data, isLoading, isFetching } = useQuote(ticker)
  const qc = useQueryClient()

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['quote', ticker] })
    qc.invalidateQueries({ queryKey: ['fundamentals', ticker] })
    qc.invalidateQueries({ queryKey: ['technical', ticker] })
    qc.invalidateQueries({ queryKey: ['analysis', ticker] })
  }

  const pct = data?.change_pct ?? 0
  const pctStr = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`
  const isUp = pct >= 0

  return (
    <div className="bg-panel border-b border-border px-5 py-2.5 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-5">
        {/* Ticker + Name */}
        <div>
          <div className="font-mono text-xl font-semibold text-accent-green tracking-wide">
            {ticker}
          </div>
          <div className="text-[11px] text-text-muted mt-0.5">
            {data?.company ?? '—'}
          </div>
        </div>

        {/* Price */}
        <div className={`font-mono text-lg font-semibold ${isUp ? 'text-accent-green' : 'text-accent-red'}`}>
          {data?.price ? `$${data.price.toFixed(2)}` : '—'}
        </div>

        {/* Change */}
        <div className={`font-mono text-xs ${isUp ? 'text-accent-green' : 'text-accent-red'}`}>
          {data ? pctStr : '—'}
        </div>

        {/* Metadata pills */}
        <div className="flex items-center gap-2 ml-2">
          {data?.market_cap && (
            <span className="font-mono text-[10px] text-text-muted border border-border px-2 py-0.5 rounded">
              MCap {formatMarketCap(data.market_cap)}
            </span>
          )}
          {data?.sector && (
            <span className="font-mono text-[10px] text-text-muted border border-border px-2 py-0.5 rounded">
              {data.sector}
            </span>
          )}
          {data?.high_52w && data?.low_52w && (
            <span className="font-mono text-[10px] text-text-muted border border-border px-2 py-0.5 rounded">
              52W ${data.low_52w.toFixed(0)}–${data.high_52w.toFixed(0)}
            </span>
          )}
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <span className="font-mono text-[10px] text-text-muted">
          {isLoading ? 'Loading...' : `Updated ${new Date().toLocaleTimeString('en-US', { hour12: false })}`}
        </span>
        <button
          className={`btn p-1.5 ${isFetching ? 'text-accent-blue' : ''}`}
          onClick={refresh}
          title="Refresh data"
        >
          <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
        </button>
        <div className={`status-pill ${isFetching ? 'status-loading' : 'status-live'}`}>
          {isFetching ? 'LOADING' : 'LIVE'}
        </div>
      </div>
    </div>
  )
}
