// @ts-nocheck
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useStockStore, useT } from '@/features/advanced-valuation/store/useStockStore';
import { useValuation } from '@/features/advanced-valuation/hooks/useValuation';
import { SCENARIO_KEYS } from '../lib/calculator';
import { GlassPanel } from './ui/GlassPanel';
import { usePdfExport } from './PdfExport';
import { useExcelExport } from './ExcelExport';

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ExportDropdown: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const valuation = useValuation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { exportPdf, generating: pdfGenerating } = usePdfExport();
  const { exportExcel, generating: xlsxGenerating } = useExcelExport();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const ticker = selectedStock?.ticker ?? 'DEMO';

  const exportCSV = () => {
    const header = [t('year'), t('worstCase'), t('normalCase'), t('bestCase')];
    const lines = [header.join(',')];
    for (let i = 0; i < 10; i++) {
      lines.push(
        [
          i + 1,
          valuation.scenarios.worst.projections[i].profit.toFixed(2),
          valuation.scenarios.normal.projections[i].profit.toFixed(2),
          valuation.scenarios.best.projections[i].profit.toFixed(2),
        ].join(',')
      );
    }
    lines.push('');
    lines.push([t('estimatedPrice'), valuation.weightedPrice.toFixed(2)].join(','));
    download(`valuation-${ticker}.csv`, '﻿' + lines.join('\n'), 'text/csv;charset=utf-8');
    setOpen(false);
  };

  const exportJSON = () => {
    const payload = {
      stock: selectedStock,
      lang,
      assumptions,
      results: {
        weightedPrice: valuation.weightedPrice,
        upside: valuation.upside,
        isGain: valuation.isGain,
        scenarios: Object.fromEntries(
          SCENARIO_KEYS.map((k) => [k, valuation.scenarios[k]])
        ),
      },
      exportedAt: new Date().toISOString(),
    };
    download(`valuation-${ticker}.json`, JSON.stringify(payload, null, 2), 'application/json');
    setOpen(false);
  };

  const itemStyle: React.CSSProperties = {
    width: '100%',
    textAlign: 'start',
    background: 'transparent',
    border: 'none',
    borderRadius: 'var(--md-sys-shape-corner-medium)',
    cursor: 'pointer',
    padding: '0.6rem 0.9rem',
    color: 'var(--text-primary)',
    fontFamily: 'inherit',
    fontSize: '0.9rem',
    transition: 'var(--transition-smooth)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  };

  const busy = pdfGenerating || xlsxGenerating;

  const options = [
    {
      label: pdfGenerating ? t('pdf.generating') : t('pdf.export'),
      action: async () => { setOpen(false); await exportPdf(); },
      icon: '📄',
    },
    {
      label: xlsxGenerating ? '...' : t('excel.export'),
      action: async () => { setOpen(false); await exportExcel(); },
      icon: '📊',
    },
    { label: t('exportCSV'), action: exportCSV, icon: '📋' },
    { label: t('exportJSON'), action: exportJSON, icon: '{ }' },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        disabled={busy}
        style={{ width: 'auto' }}
      >
        {busy ? (
          <span className="inline-spinner" style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border)', display: 'inline-block' }} />
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" x2="12" y1="15" y2="3" />
          </svg>
        )}
        <span className="btn-text-mobile-hide">{t('export')}</span>
      </button>

      {open && (
        <GlassPanel className="absolute z-50 mt-2 p-2 w-52 end-0">
          {options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              style={itemStyle}
              onClick={opt.action}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <span aria-hidden style={{ fontSize: '1rem' }}>{opt.icon}</span>
              {opt.label}
            </button>
          ))}
        </GlassPanel>
      )}
    </div>
  );
};
