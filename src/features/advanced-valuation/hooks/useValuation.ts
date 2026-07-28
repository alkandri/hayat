// @ts-nocheck
'use client';

import { useMemo } from 'react';
import { useStockStore } from '@/features/advanced-valuation/store/useStockStore';
import { calculateValuation, ValuationResult } from '../lib/calculator';
import { useDebouncedValue } from './useDebouncedValue';

export function useValuation(): ValuationResult {
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const overrideYear1 = useStockStore((s: any) => s.overrideYear1);
  const debouncedAssumptions = useDebouncedValue(assumptions, 150);
  const debouncedOverrides = useDebouncedValue(overrideYear1, 150);

  return useMemo(() => {
    const baseEPS = selectedStock?.eps ?? 1.0; // demo mode when no stock selected
    const currentPrice = selectedStock?.price ?? null;
    return calculateValuation(baseEPS, debouncedAssumptions, currentPrice, debouncedOverrides);
  }, [selectedStock, debouncedAssumptions, debouncedOverrides]);
}
