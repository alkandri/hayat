import React, { useState, useMemo } from 'react'
import { useAppStore } from '../store/appStore'
import { useScreener } from '../hooks/useFinancial'
import { SignalBadge, LoadingState, ErrorState } from '../components/MetricCard'
import { getScoreColor } from '../lib/scoring'
import { formatMarketCap } from '../lib/scoring'
import { ScreenerRow } from '../lib/api'
import { ArrowUpDown, ExternalLink } from 'lucide-react'

type SortKey = 'fundamental_score' | 'pe_ratio' | 'rsi' | 'market_cap_b' | 'revenue_growth_pct' | 'net_margin_pct'
type SortDir = 'asc' | 'desc'

const DEFAULT_TICKERS = 'AAPL,MSFT,NVDA,GOOGL,META,AMZN,TSLA,AMD,INTC,CRM,ADBE,QCOM,AVGO,NFLX,PYPL,SHOP,UBER,SNOW,CRWD,PANW'

interface Filters {
  maxPE: boolean
  oversoldRSI: boolean
  minMcap: boolean
  minScore: boolean
}

export default function ScreenerPage() {
  const { setTicker, setView } = useAppStore()
  const [filters, setFilters] = useState<Filters>({
    maxPE: false, oversoldRSI: false, minMcap: true, minScore: false,
  })
  const [sortKey, setSortKey] = useState<SortKey>('fundamental_score')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [customTickers, setCustomTickers] = useState(DEFAULT_TICKERS)
  const [submittedTickers, setSubmittedTickers] = useState(DEFAULT_TICKERS)
  const [enabled, setEnabled] = useState(true)

  const queryParams = useMemo(() => ({
    tickers: submittedTickers,
    ...(filters.maxPE ? { max_pe: 25 } : {}),
    ...(filters.oversoldRSI ? { max_rsi: 35 } : {}),
    ...(filters.minMcap ? { min_mcap_b: 10 } : {}),
    ...(filters.minScore ? { min_fund_score: 60 } : {}),
  }), [submittedTickers, filters])

  const { data, isLoading, isError, error, refetch } = useScreener(queryParams)

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const toggleFilter = (key: keyof Filters) => {
    setFilters(f => ({ ...f, [key]: !f[key] }))
  }

  const loadTicker = (t: string) => {
    setTicker(t)
    setView('fundamentals')
  }

  const sortedData = useMemo(() => {
    if (!data?.results) return []
    return [...data.results]
      .filter(r => !r.error)
      .sort((a, b) => {
        const av = (a as any)[sortKey] ?? -Infinity
        const bv = (b as any)[sortKey] ?? -Infinity
        return sortDir === 'desc' ? bv - av : av - bv
      })
  }, [data, sortKey, sortDir])

  const SortTh = ({ label, k }: { label: string; k: SortKey }) => (
    <th
      className="cursor-pointer select-none hover:text-text-primary transition-colors"
      onClick={() => toggleSort(k)}
    >
      <div className="flex items-center gap-1 justify-end">
        {label}
        <ArrowUpDown size={9} className={sortKey === k ? 'text-accent-blue' : 'text-text-muted'} />
      </div>
    </th>
  )

  return (
    <div className="flex flex-col gap-4">

      {/* Filters & Controls */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Market Screener</div>
          {data && (
            <span className="font-mono text-[10px] text-text-muted">
              {sortedData.length} / {data.total} stocks
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border flex-wrap">
          <span className="font-mono text-[9px] text-text-muted uppercase tracking-wide">Filters:</span>
          {([
            { key: 'maxPE',       label: 'P/E < 25' },
            { key: 'oversoldRSI', label: 'RSI < 35' },
            { key: 'minMcap',     label: 'Cap > $10B' },
            { key: 'minScore',    label: 'Score > 60' },
          ] as { key: keyof Filters; label: string }[]).map(({ key, label }) => (
            <button
              key={key}
              className={filters[key] ? 'btn-active' : 'btn'}
              onClick={() => toggleFilter(key)}
            >
              {label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <input
              className="bg-card border border-border text-text-primary font-mono text-[10px]
                         px-2 py-1 rounded outline-none focus:border-accent-blue w-48"
              value={customTickers}
              onChange={e => setCustomTickers(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && setSubmittedTickers(customTickers)}
              placeholder="AAPL,MSFT,NVDA..."
            />
            <button className="btn-primary text-[10px]" onClick={() => setSubmittedTickers(customTickers)}>
              Screen ↗
            </button>
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <LoadingState message="Screening stocks — this may take 20–30s due to API rate limits..." />
        ) : isError ? (
          <ErrorState
            message={(error as any)?.response?.data?.detail ?? 'Screener error'}
            retry={() => refetch()}
          />
        ) : sortedData.length === 0 ? (
          <div className="py-12 text-center font-mono text-[11px] text-text-muted">
            No results match current filters. Try removing some filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="text-left">Ticker</th>
                  <th className="text-left">Company</th>
                  <SortTh label="Price" k="pe_ratio" />
                  <SortTh label="Mkt Cap" k="market_cap_b" />
                  <SortTh label="P/E" k="pe_ratio" />
                  <SortTh label="RSI" k="rsi" />
                  <SortTh label="Rev Growth" k="revenue_growth_pct" />
                  <SortTh label="Net Margin" k="net_margin_pct" />
                  <SortTh label="F.Score" k="fundamental_score" />
                  <th className="text-center">Rating</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {sortedData.map((row: ScreenerRow) => {
                  const scoreColor = getScoreColor(row.fundamental_score ?? 50)
                  const pct = row.change_pct ?? 0
                  const isUp = pct >= 0
                  const ratingBadge =
                    row.fundamental_rating === 'Strong' ? 'badge-buy' :
                    row.fundamental_rating === 'Weak' ? 'badge-sell' : 'badge-neutral'

                  return (
                    <tr key={row.ticker} className="cursor-pointer" onClick={() => loadTicker(row.ticker)}>
                      <td>
                        <span className="font-mono font-semibold text-accent-blue-bright">{row.ticker}</span>
                      </td>
                      <td className="text-[11px] text-text-secondary max-w-[140px] truncate">
                        {row.company ?? '—'}
                      </td>
                      <td className="text-right font-mono">
                        <div className="text-text-primary">{row.price ? `$${row.price.toFixed(2)}` : '—'}</div>
                        <div className={`text-[9px] ${isUp ? 'text-accent-green' : 'text-accent-red'}`}>
                          {isUp ? '+' : ''}{pct.toFixed(2)}%
                        </div>
                      </td>
                      <td className="text-right font-mono text-text-secondary">
                        {row.market_cap_b ? `$${row.market_cap_b.toFixed(1)}B` : '—'}
                      </td>
                      <td className={`text-right font-mono ${
                        row.pe_ratio ? (row.pe_ratio < 15 ? 'text-accent-green' : row.pe_ratio > 50 ? 'text-accent-red' : 'text-text-secondary') : 'text-text-muted'
                      }`}>
                        {row.pe_ratio ? `${row.pe_ratio.toFixed(1)}x` : 'N/M'}
                      </td>
                      <td className={`text-right font-mono ${
                        row.rsi ? (row.rsi < 30 ? 'text-accent-green' : row.rsi > 70 ? 'text-accent-red' : 'text-text-secondary') : 'text-text-muted'
                      }`}>
                        {row.rsi ? row.rsi.toFixed(1) : '—'}
                      </td>
                      <td className={`text-right font-mono ${
                        row.revenue_growth_pct != null
                          ? row.revenue_growth_pct > 15 ? 'text-accent-green' : row.revenue_growth_pct < 0 ? 'text-accent-red' : 'text-text-secondary'
                          : 'text-text-muted'
                      }`}>
                        {row.revenue_growth_pct != null ? `${row.revenue_growth_pct > 0 ? '+' : ''}${row.revenue_growth_pct.toFixed(1)}%` : '—'}
                      </td>
                      <td className={`text-right font-mono ${
                        row.net_margin_pct != null
                          ? row.net_margin_pct > 15 ? 'text-accent-green' : row.net_margin_pct < 0 ? 'text-accent-red' : 'text-text-secondary'
                          : 'text-text-muted'
                      }`}>
                        {row.net_margin_pct != null ? `${row.net_margin_pct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="text-right font-mono font-semibold" style={{ color: scoreColor }}>
                        {row.fundamental_score ?? '—'}
                      </td>
                      <td className="text-center">
                        <span className={`badge ${ratingBadge}`}>{row.fundamental_rating ?? '—'}</span>
                      </td>
                      <td className="text-center">
                        <button
                          className="btn p-1.5 text-accent-blue-bright hover:border-accent-blue"
                          onClick={(e) => { e.stopPropagation(); loadTicker(row.ticker) }}
                          title={`Deep dive into ${row.ticker}`}
                        >
                          <ExternalLink size={10} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Info Banner */}
      <div className="text-center font-mono text-[10px] text-text-muted py-2">
        Click any row to load the ticker into all dashboards · Data from Yahoo Finance via yfinance · 5-min cache
      </div>
    </div>
  )
}
