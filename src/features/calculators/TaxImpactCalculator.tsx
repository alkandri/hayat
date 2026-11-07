import { useMemo, useState } from "react";
import FinancialNumberInput from "@/shared/ui/FinancialNumberInput";
import { useFinanceData } from "@/shared/lib/context/FinanceContext";

interface TaxDragResult {
  fvGross: number;
  fvNetOfTax: number;
  wastedWealth: number;
  effectiveDragPct: number;
}

/** FV of annual end-of-year contributions at annual rate r% for n years. */
function fvAnnuity(
  annualContribution: number,
  ratePct: number,
  years: number,
): number {
  const r = ratePct / 100;
  if (r === 0) return annualContribution * years;
  return annualContribution * ((Math.pow(1 + r, years) - 1) / r);
}

export function calcTaxDrag(
  annualContribution: number,
  grossReturnPct: number,
  taxRatePct: number,
  years: number,
): TaxDragResult {
  // ✅ CORE FORMULA: tax reduces the return rate BEFORE compounding
  const netReturnPct = grossReturnPct * (1 - taxRatePct / 100);
  const fvGross = fvAnnuity(annualContribution, grossReturnPct, years);
  const fvNetOfTax = fvAnnuity(annualContribution, netReturnPct, years);
  const wastedWealth = fvGross - fvNetOfTax;
  return {
    fvGross: Math.round(fvGross),
    fvNetOfTax: Math.round(fvNetOfTax),
    wastedWealth: Math.round(wastedWealth),
    effectiveDragPct:
      fvGross > 0 ? +((wastedWealth / fvGross) * 100).toFixed(1) : 0,
  };
}

export function TaxImpactCalculator() {
  const financeCtx = useFinanceData() as {
    financialData?: {
      settings?: {
        investReturn?: number | string | null;
        currencySymbol?: string;
      };
    };
  } | null;
  const settings = financeCtx?.financialData?.settings || {};
  const defaultReturn =
    settings.investReturn !== undefined && settings.investReturn !== null
      ? Math.min(30, Math.max(0, Number(settings.investReturn)))
      : 8;
  const currencySym = settings.currencySymbol || "KWD";
  const [contribution, setContribution] = useState(16000);
  const [returnPct, setReturnPct] = useState(defaultReturn);
  const [taxPct, setTaxPct] = useState(5);
  const [years, setYears] = useState(30);

  const r = useMemo(
    () => calcTaxDrag(contribution, returnPct, taxPct, years),
    [contribution, returnPct, taxPct, years],
  );
  const fmt = (n: number) =>
    n.toLocaleString("en-US") +
    " " +
    (currencySym === "KWD" ? "د.ك" : currencySym);

  return (
    <section className="card p-6" aria-label="حاسبة أثر الضريبة">
      <h3 className="text-lg font-bold mb-4">حاسبة أثر الضريبة على الثروة</h3>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <label className="flex flex-col gap-1 text-sm">
          المساهمة السنوية ({currencySym === "KWD" ? "د.ك" : currencySym})
          <FinancialNumberInput
            min={0}
            currency={currencySym}
            value={contribution}
            onChange={(e) => setContribution(Math.max(0, +e.target.value || 0))}
            className="input-field"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          العائد السنوي المتوقع (%)
          <FinancialNumberInput
            formatAs="number"
            min={0}
            max={30}
            step={0.1}
            value={returnPct}
            onChange={(e) =>
              setReturnPct(Math.min(30, Math.max(0, +e.target.value || 0)))
            }
            className="input-field"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          معدل الضريبة السنوي (%)
          <FinancialNumberInput
            formatAs="number"
            min={0}
            max={60}
            step={0.5}
            value={taxPct}
            onChange={(e) =>
              setTaxPct(Math.min(60, Math.max(0, +e.target.value || 0)))
            }
            className="input-field"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          عدد السنوات
          <FinancialNumberInput
            formatAs="number"
            min={1}
            max={60}
            value={years}
            onChange={(e) =>
              setYears(
                Math.min(60, Math.max(1, Math.round(+e.target.value || 1))),
              )
            }
            className="input-field"
          />
        </label>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50 p-4">
          <div className="text-xs text-muted-foreground">الثروة بدون ضريبة</div>
          <div className="text-xl font-bold">{fmt(r.fvGross)}</div>
        </div>
        <div className="rounded-xl bg-sky-50 p-4">
          <div className="text-xs text-muted-foreground">
            الثروة المتبقية بعد الضريبة
          </div>
          <div className="text-xl font-bold">{fmt(r.fvNetOfTax)}</div>
        </div>
        <div className="rounded-xl bg-red-50 p-4">
          <div className="text-xs text-muted-foreground">
            الثروة المهدرة ({r.effectiveDragPct}%)
          </div>
          <div className="text-xl font-bold">{fmt(r.wastedWealth)}</div>
        </div>
      </div>
    </section>
  );
}
