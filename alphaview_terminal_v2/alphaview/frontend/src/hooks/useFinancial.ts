import { useQuery } from '@tanstack/react-query'
import {
  fetchQuote,
  fetchFundamentals,
  fetchTechnical,
  fetchFullAnalysis,
  fetchScreener,
} from '../lib/api'

const STALE_TIME = 5 * 60 * 1000 // 5 minutes (matches backend TTL)
const RETRY = 1

export function useQuote(ticker: string) {
  return useQuery({
    queryKey: ['quote', ticker],
    queryFn: () => fetchQuote(ticker),
    staleTime: STALE_TIME,
    retry: RETRY,
    enabled: !!ticker,
  })
}

export function useFundamentals(ticker: string) {
  return useQuery({
    queryKey: ['fundamentals', ticker],
    queryFn: () => fetchFundamentals(ticker),
    staleTime: STALE_TIME,
    retry: RETRY,
    enabled: !!ticker,
  })
}

export function useTechnical(ticker: string) {
  return useQuery({
    queryKey: ['technical', ticker],
    queryFn: () => fetchTechnical(ticker),
    staleTime: STALE_TIME,
    retry: RETRY,
    enabled: !!ticker,
  })
}

export function useFullAnalysis(ticker: string) {
  return useQuery({
    queryKey: ['analysis', ticker],
    queryFn: () => fetchFullAnalysis(ticker),
    staleTime: STALE_TIME,
    retry: RETRY,
    enabled: !!ticker,
  })
}

export function useScreener(params?: Parameters<typeof fetchScreener>[0]) {
  return useQuery({
    queryKey: ['screener', params],
    queryFn: () => fetchScreener(params),
    staleTime: STALE_TIME,
    retry: RETRY,
  })
}
