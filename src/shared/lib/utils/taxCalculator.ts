export interface TaxDragInput {
  principal: number;          // initial investment
  monthlyContribution: number;
  annualReturnRatePct: number; // e.g. 8 = 8%
  taxRatePct: number;          // e.g. 15 = 15% annual tax on returns
  years: number;
}

export interface TaxDragResult {
  fvGross: number;        // wealth with 0% tax
  fvNetOfTax: number;     // الثروة المتبقية بعد الضريبة
  wastedWealth: number;   // الثروة المهدرة (cumulative compounding cost)
  effectiveDragPct: number;
}

function futureValue(principal: number, monthly: number, annualRatePct: number, years: number): number {
  const r = annualRatePct / 100 / 12;       // monthly rate
  const n = Math.round(years * 12);
  if (r === 0) return principal + monthly * n;
  const fvPrincipal = principal * Math.pow(1 + r, n);
  const fvContrib = monthly * ((Math.pow(1 + r, n) - 1) / r);
  return fvPrincipal + fvContrib;
}

export function calcTaxDrag(input: TaxDragInput): TaxDragResult {
  const { principal, monthlyContribution, annualReturnRatePct, taxRatePct, years } = input;

  // ✅ CORRECT: tax reduces the return rate BEFORE compounding
  const netReturnRate = annualReturnRatePct * (1 - taxRatePct / 100);

  const fvGross    = futureValue(principal, monthlyContribution, annualReturnRatePct, years);
  const fvNetOfTax = futureValue(principal, monthlyContribution, netReturnRate,       years);

  const wastedWealth = fvGross - fvNetOfTax;
  return {
    fvGross: round2(fvGross),
    fvNetOfTax: round2(fvNetOfTax),
    wastedWealth: round2(wastedWealth),
    effectiveDragPct: fvGross > 0 ? round2((wastedWealth / fvGross) * 100) : 0,
  };
}

const round2 = (x: number) => Math.round(x * 100) / 100;
