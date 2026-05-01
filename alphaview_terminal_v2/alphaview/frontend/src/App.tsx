import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import FundamentalsPage from './pages/FundamentalsPage'
import TechnicalPage from './pages/TechnicalPage'
import DecisionPage from './pages/DecisionPage'
import ScreenerPage from './pages/ScreenerPage'
import { useAppStore } from './store/appStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function Dashboard() {
  const { view } = useAppStore()

  const pages: Record<typeof view, React.ReactNode> = {
    fundamentals: <FundamentalsPage />,
    technical: <TechnicalPage />,
    decision: <DecisionPage />,
    screener: <ScreenerPage />,
  }

  return (
    <div className="flex h-screen overflow-hidden bg-base">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-5">
          {pages[view]}
        </main>
        <footer className="bg-panel border-t border-border px-5 py-1.5 flex justify-between items-center shrink-0">
          <span className="font-mono text-[9px] text-text-muted tracking-wide">
            ALPHAVIEW TERMINAL v2.0 · DATA FROM YAHOO FINANCE · NOT FINANCIAL ADVICE
          </span>
          <span className="font-mono text-[9px] text-text-muted">
            {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </footer>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Dashboard />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
