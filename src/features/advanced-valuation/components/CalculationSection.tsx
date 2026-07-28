'use client';

import React from 'react';
import { useT } from '@/features/advanced-valuation/store/useStockStore';
import { GlassPanel } from './ui/GlassPanel';
import { CalculationTable } from './CalculationTable';
import { DynamicFootnotes } from './DynamicFootnotes';

export const CalculationSection: React.FC = () => {
  const t = useT();
  return (
    <GlassPanel className="p-6" data-tour="value">
      <div className="flex items-baseline gap-2 flex-wrap mb-4">
        <h2 style={{ fontSize: '1.25rem' }}>{t('estimatedCalc')}</h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {t('weightedAvg')}
        </span>
      </div>
      <CalculationTable />
      <div className="mt-5">
        <DynamicFootnotes />
      </div>
    </GlassPanel>
  );
};
