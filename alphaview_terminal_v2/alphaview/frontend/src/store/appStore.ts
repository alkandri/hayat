import { create } from 'zustand'

type View = 'fundamentals' | 'technical' | 'decision' | 'screener'

interface AppState {
  ticker: string
  view: View
  watchlist: string[]
  setTicker: (t: string) => void
  setView: (v: View) => void
  addToWatchlist: (t: string) => void
  removeFromWatchlist: (t: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  ticker: 'NVDA',
  view: 'fundamentals',
  watchlist: ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'GOOGL', 'META', 'AMZN'],

  setTicker: (ticker) => set({ ticker: ticker.toUpperCase().trim() }),
  setView: (view) => set({ view }),
  addToWatchlist: (ticker) =>
    set((s) => ({
      watchlist: s.watchlist.includes(ticker)
        ? s.watchlist
        : [...s.watchlist, ticker].slice(0, 20),
    })),
  removeFromWatchlist: (ticker) =>
    set((s) => ({ watchlist: s.watchlist.filter((t) => t !== ticker) })),
}))
