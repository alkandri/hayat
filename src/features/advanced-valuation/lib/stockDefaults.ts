// Default assumptions — 100xBetter uses the SAME defaults for ALL stocks
// (no sector-specific logic).
//
// Derivation from the 100xBetter source code:
//   Best  = Normal + (growth5Y +5%, growth10Y +2%, same discount, terminal +5)
//   Worst = Normal − (growth5Y −5%, growth10Y −6%, same discount, terminal −13)
//   Probabilities: Normal = 60%, Best = 20%, Worst = 20%
import type { Assumptions } from './calculator';
import { DEFAULT_ASSUMPTIONS } from './calculator';
import type { Stock } from './stocks';

export const GENERIC_DEFAULTS: Assumptions = DEFAULT_ASSUMPTIONS;

/** Same universal defaults regardless of stock or sector */
export function getStockDefaults(_stock: Stock | null): Assumptions {
  return GENERIC_DEFAULTS;
}
