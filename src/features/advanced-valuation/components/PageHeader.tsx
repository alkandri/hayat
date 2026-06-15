'use client';

import React from 'react';
import { useStockStore, useT, type Theme } from '../store/useStockStore';
import { PrivacyToggle } from './PrivacyToggle';
import { ExportDropdown } from './ExportDropdown';
import { MarketModeToggle } from './MarketModeToggle';

const THEMES: Theme[] = ['dark', 'light', 'executive'];

export const PageHeader: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s) => s.lang);
  const setLang = useStockStore((s) => s.setLang);
  const theme = useStockStore((s) => s.theme);
  const setTheme = useStockStore((s) => s.setTheme);
  const setTourStep = useStockStore((s) => s.setTourStep);
  const compareMode = useStockStore((s) => s.compareMode);
  const setCompareMode = useStockStore((s) => s.setCompareMode);

  return (
    <header style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top row: title + controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 style={{ color: 'var(--accent-make)' }}>{t('title')}</h1>
          <p style={{ color: 'var(--text-secondary)', marginBlockStart: '0.25rem' }}>
            {t('subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <PrivacyToggle />
          <ExportDropdown />

          {/* Compare mode toggle */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setCompareMode(!compareMode)}
            style={{ width: 'auto' }}
            aria-pressed={compareMode}
          >
            <span className="btn-text-mobile-hide">{compareMode ? t('compare.back') : t('compare.title')}</span>
            <span aria-hidden>⇄</span>
          </button>

          {/* Start guided tour — launches new GuidedTour (step 0) */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setTourStep(0)}
            style={{ width: 'auto' }}
          >
            <span className="btn-text-mobile-hide">{t('startTour')}</span>
            <span aria-hidden>✦</span>
          </button>

          {/* Theme switcher */}
          <select
            className="input-field input-field-sm"
            style={{ width: 'auto', cursor: 'pointer' }}
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
            aria-label="Theme"
          >
            {THEMES.map((th) => (
              <option key={th} value={th}>
                {th}
              </option>
            ))}
          </select>

          {/* Language switcher */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            style={{ width: 'auto' }}
          >
            {lang === 'ar' ? 'EN' : 'عربي'}
          </button>
        </div>
      </div>

      {/* Second row: Market Mode Toggle (bear/normal/bull) — affects assumptions */}
      <div className="no-print">
        <MarketModeToggle />
      </div>
    </header>
  );
};
