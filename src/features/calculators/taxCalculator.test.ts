import { test, expect } from 'vitest';
import { calcTaxDrag } from './TaxImpactCalculator';

test('tax drag compounds annually — QA reference values', () => {
  const r = calcTaxDrag(16000, 12.5, 5, 30);
  expect(r.fvGross).toBeCloseTo(4_255_000, -4);
  expect(r.fvNetOfTax).toBeCloseTo(3_769_000, -4);
  expect(r.wastedWealth).toBeGreaterThan(450_000); // old wrong formula gave ~213k
});

test('zero tax → zero drag', () => {
  const r = calcTaxDrag(10000, 8, 0, 20);
  expect(r.wastedWealth).toBe(0);
});
