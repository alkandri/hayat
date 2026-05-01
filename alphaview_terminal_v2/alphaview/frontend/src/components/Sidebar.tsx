import React, { useState } from 'react'
import { BarChart2, TrendingUp, GitMerge, Search, Plus, X } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useQuote } from '../hooks/useFinancial'

const NAV_ITEMS = [
  { id: 'fundamentals', label: 'Fundamentals', icon: BarChart2 },
  { id: 'technical',    label: 'Technical Signals', icon: TrendingUp },
  { id: 'decision',     label: 'Decision Matrix', icon: GitMerge },
  { id: 'screener',     label: 'Market Screener', icon: Search },
] as const

function WatchlistRow({ ticker }: { ticker: string }) {
  const { setTicker, setView, ticker: current, removeFromWatchlist } = useAppStore()
  const { data } = useQuote(ticker)
  const isActive = ticker === current
  const pct = data?.change_pct ?? 0

  return (
    <div
      className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer transition-colors duration-100 group ${
        isActive ? 'bg-accent-blue/10 border border-accent-blue/20' : 'hover:bg-hover'
      }`}
      onClick={() => { setTicker(ticker); setView('fundamentals') }}
    >
      <span className={`font-mono text-[11px] font-medium ${isActive ? 'text-accent-green' : 'text-text-primary'}`}>
        {ticker}
      </span>
      <div className="flex items-center gap-1.5">
        <span className={`font-mono text-[10px] ${pct >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
          {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
        </span>
        <button
          className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-accent-red transition-opacity"
          onClick={(e) => { e.stopPropagation(); removeFromWatchlist(ticker) }}
        >
          <X size={10} />
        </button>
      </div>
    </div>
  )
}

export default function Sidebar() {
  const { view, setView, ticker, setTicker, watchlist, addToWatchlist } = useAppStore()
  const [input, setInput] = useState(ticker)
  const [wlInput, setWlInput] = useState('')

  const handleAnalyze = () => {
    const t = input.trim().toUpperCase()
    if (t) { setTicker(t); setView('fundamentals') }
  }

  const handleAddWatchlist = () => {
    const t = wlInput.trim().toUpperCase()
    if (t) { addToWatchlist(t); setWlInput('') }
  }

  return (
    <div className="w-[200px] min-w-[200px] bg-panel border-r border-border flex flex-col h-screen overflow-hidden">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-border">
        <div className="w-7 h-7 bg-accent-blue rounded-md flex items-center justify-center font-mono text-xs font-semibold text-white shrink-0">
          AV
        </div>
        <div>
          <div className="text-sm font-semibold tracking-wide">AlphaView</div>
          <div className="font-mono text-[9px] text-text-muted uppercase tracking-widest">Terminal v2.0</div>
        </div>
      </div>

      {/* Ticker Input */}
      <div className="px-3 py-3 border-b border-border">
        <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-1.5">Analyze Ticker</div>
        <div className="flex gap-1.5">
          <input
            className="bg-card border border-border-bright text-text-primary font-mono text-[13px] font-medium
                       px-2 py-1.5 rounded w-20 uppercase outline-none tracking-wide
                       focus:border-accent-blue transition-colors"
            value={input}
            onChange={e => setInput(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
            maxLength={6}
            placeholder="AAPL"
          />
          <button className="btn-primary flex-1 text-[10px]" onClick={handleAnalyze}>
            Analyze
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="py-2">
        <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide px-3.5 py-1.5">
          Dashboards
        </div>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <div
            key={id}
            className={`nav-item ${view === id ? 'active' : ''}`}
            onClick={() => setView(id as typeof view)}
          >
            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${view === id ? 'bg-accent-blue' : 'bg-text-muted'}`} />
            <span>{label}</span>
          </div>
        ))}
      </nav>

      {/* Watchlist */}
      <div className="flex-1 border-t border-border p-2.5 overflow-hidden flex flex-col min-h-0">
        <div className="font-mono text-[9px] text-text-muted uppercase tracking-wide mb-2">Watchlist</div>
        <div className="flex-1 overflow-y-auto flex flex-col gap-0.5 min-h-0">
          {watchlist.map(t => <WatchlistRow key={t} ticker={t} />)}
        </div>
        {/* Add to watchlist */}
        <div className="flex gap-1 mt-2 pt-2 border-t border-border">
          <input
            className="bg-card border border-border text-text-primary font-mono text-[10px]
                       px-2 py-1 rounded flex-1 uppercase outline-none focus:border-accent-blue"
            value={wlInput}
            onChange={e => setWlInput(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleAddWatchlist()}
            placeholder="Add..."
            maxLength={6}
          />
          <button className="btn p-1" onClick={handleAddWatchlist}><Plus size={12} /></button>
        </div>
      </div>
    </div>
  )
}
