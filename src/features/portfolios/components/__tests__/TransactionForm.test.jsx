import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import TransactionForm from '../TransactionForm';

describe('TransactionForm - Portfolio Dropdown & Click Registration Fix', () => {
  const samplePortfolio = {
    id: 'pf_test_123',
    name: 'محفظة اختبارية',
    baseCurrency: 'USD',
  };

  const secondPortfolio = {
    id: 'pf_test_456',
    name: 'محفظة النمو',
    baseCurrency: 'KWD',
  };

  it('1. Renders empty state with disabled placeholder when no portfolios exist', () => {
    const html = renderToString(
      <TransactionForm portfolios={[]} onAdd={vi.fn()} lang="ar" />
    );

    expect(html).toContain('id="portfolioId"');
    expect(html).toContain('<option value="" disabled');
  });

  it('2. Pre-selects the first portfolio and does NOT render empty placeholder when portfolios exist', () => {
    const html = renderToString(
      <TransactionForm portfolios={[samplePortfolio]} onAdd={vi.fn()} lang="ar" />
    );

    expect(html).toContain('id="portfolioId"');
    expect(html).toContain('value="pf_test_123"');
    expect(html).toContain('selected=""');
    expect(html).toContain('محفظة اختبارية');
    expect(html).toContain('USD');
    // Empty disabled placeholder should NOT be rendered when valid portfolios exist
    expect(html).not.toContain('<option value="" disabled');
  });

  it('3. Renders multiple portfolio options with proper IDs and base currencies', () => {
    const html = renderToString(
      <TransactionForm portfolios={[samplePortfolio, secondPortfolio]} onAdd={vi.fn()} lang="ar" />
    );

    expect(html).toContain('value="pf_test_123"');
    expect(html).toContain('محفظة اختبارية');
    expect(html).toContain('value="pf_test_456"');
    expect(html).toContain('محفظة النمو');
  });

  it('4. Handles English language label and strings cleanly', () => {
    const html = renderToString(
      <TransactionForm portfolios={[samplePortfolio]} onAdd={vi.fn()} lang="en" />
    );

    expect(html).toContain('Add Transaction');
    expect(html).toContain('Portfolio');
    expect(html).toContain('محفظة اختبارية');
    expect(html).toContain('selected=""');
  });

  it('5. Sets the default transaction currency matching the preselected portfolio baseCurrency', () => {
    const kwdPortfolio = {
      id: 'pf_kwd_999',
      name: 'محفظة كويتية',
      baseCurrency: 'KWD',
    };

    const html = renderToString(
      <TransactionForm portfolios={[kwdPortfolio]} onAdd={vi.fn()} lang="ar" />
    );

    expect(html).toContain('value="pf_kwd_999"');
    expect(html).toContain('محفظة كويتية');
    expect(html).toContain('value="KWD"');
  });
});
