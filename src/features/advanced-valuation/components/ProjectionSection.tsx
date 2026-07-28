'use client';

import React from 'react';
import { useT } from '@/features/advanced-valuation/store/useStockStore';
import { GlassPanel } from './ui/GlassPanel';
import { ProjectionTable } from './ProjectionTable';
import { ProfitChart } from './ProfitChart';

export const ProjectionSection: React.FC = () => {
  const t = useT();
  return (
    <GlassPanel className="p-6">
      <h2 style={{ fontSize: '1.25rem' }} className="mb-4">
        {t('projectedProfit')}
      </h2>
      <ProjectionTable />
      <div className="mt-6">
        <ProfitChart />
      </div>
    </GlassPanel>
  );
};
