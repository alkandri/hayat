import { describe, it, expect } from 'vitest';
import { calculateScenario } from '../lib/calculator';

describe('calculator.ts', () => {
  it('calculates scenario without override', () => {
    const baseEPS = 10;
    const assumptions = {
      growthY1Y5: 10,
      growthY6Y10: 5,
      requiredReturn: 10,
      exitMultiple: 15,
      probability: 100,
    };
    
    const result = calculateScenario(baseEPS, assumptions, null);
    
    expect(result.projections.length).toBe(10);
    expect(result.projections[0]!.profit).toBeCloseTo(11, 5); // 10 * 1.10 = 11
    expect(result.totalValue).toBeGreaterThan(0);
  });

  it('calculates scenario with override', () => {
    const baseEPS = 10;
    const assumptions = {
      growthY1Y5: 10,
      growthY6Y10: 5,
      requiredReturn: 10,
      exitMultiple: 15,
      probability: 100,
    };
    
    const result = calculateScenario(baseEPS, assumptions, 15);
    
    expect(result.projections[0]!.profit).toBe(15);
  });
});
