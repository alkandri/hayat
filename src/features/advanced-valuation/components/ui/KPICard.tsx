// @ts-nocheck
'use client';

import React from 'react';
import { GlassPanel } from './GlassPanel';
import { FinValue } from './FinValue';

interface KPICardProps {
  label: string;
  value: string;
  subtext?: string;
  badge?: { text: string; type: 'gain' | 'loss' };
  valueColor?: string; // CSS variable reference, e.g. 'var(--accent-make)'
  privacy?: boolean; // value blurs in Privacy Mode
  loading?: boolean; // pulsing skeleton while fetching real-time data
  children?: React.ReactNode;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  subtext,
  badge,
  valueColor,
  privacy,
  loading,
  children,
}) => (
  <GlassPanel interactive className="p-5 flex-1 flex flex-col justify-between">
    <div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value" style={valueColor ? { color: valueColor } : undefined}>
      {loading ? (
        <span className="skeleton-pulse" aria-label="loading" />
      ) : (
        <FinValue value={value} privacy={privacy} />
      )}
    </div>
      {subtext && <div className="kpi-sub">{subtext}</div>}
    </div>
    <div className="mt-auto">
      {badge && <span className={`kpi-badge ${badge.type}`}>{badge.text}</span>}
      {children}
    </div>
  </GlassPanel>
);
