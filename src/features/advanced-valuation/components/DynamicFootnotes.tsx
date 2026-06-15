'use client';

import React from 'react';
import { useStockStore, useT } from '../store/useStockStore';
import { useValuation } from '../hooks/useValuation';
import { generateAlphaNote, generateBetaNote } from '../lib/calculator';
import { GlassPanel } from './ui/GlassPanel';

/** Dynamic Footnotes — FEATURES.md §7 */
export const DynamicFootnotes: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s) => s.lang);
  const selectedStock = useStockStore((s) => s.selectedStock);
  const { upside } = useValuation();

  const alpha = selectedStock
    ? generateAlphaNote(upside, selectedStock.sector, lang)
    : t('alphaDefault');
  const beta = selectedStock
    ? generateBetaNote(upside, selectedStock.sector, lang)
    : t('betaDefault');

  return (
    <GlassPanel
      className="p-5"
      style={{ borderInlineStart: '3px solid var(--accent-make)' }}
    >
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0 }}>
        <strong style={{ color: 'var(--accent-make)' }}>α</strong> — {alpha}
      </p>
      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0.6rem 0 0' }}>
        <strong style={{ color: 'var(--accent-make)' }}>β</strong> — {beta}
      </p>
    </GlassPanel>
  );
};
