// MetricsSummary.jsx: top KPI row.
import React from "react";
import { formatCurrency, formatPercent } from '../utils/format';
import { makeT } from '../utils/i18n';
import { KpiCardGrid } from '@/components/KpiCardGrid';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';

export default function MetricsSummary({ totals, currency, lang = "en" }) {
  const t = makeT(lang);
  const unrealizedTone = FINANCE_TONE_CLASSES[toneForAmount(totals.unrealizedBase, { zeroIsNeutral: true })];
  const dayChangeTone = FINANCE_TONE_CLASSES[toneForAmount(totals.dayChangeBase, { zeroIsNeutral: true })];
  
  return (
    <KpiCardGrid
      cards={[
        {
          label: t("totalValue"),
          value: formatCurrency(totals.valueBase, currency),
        },
        {
          label: t("unrealizedPnl"),
          value: (
            <div className="flex items-baseline gap-2 min-w-0 w-full">
              <span className="truncate">{formatCurrency(totals.unrealizedBase, currency)}</span>
              <span className={`shrink-0 text-sm ${unrealizedTone}`}>
                {formatPercent(totals.unrealizedPct)}
              </span>
            </div>
          ),
          tone: unrealizedTone,
        },
        {
          label: t("dailyChange"),
          value: (
            <div className="flex items-baseline gap-2 min-w-0 w-full">
              <span className="truncate">{formatCurrency(totals.dayChangeBase, currency)}</span>
              <span className={`shrink-0 text-sm ${dayChangeTone}`}>
                {formatPercent(totals.dayChangePct)}
              </span>
            </div>
          ),
          tone: dayChangeTone,
        },
        {
          label: t("estAnnualDividends"),
          value: formatCurrency(totals.annualDividendBase, currency),
          target: `${formatPercent(totals.dividendYieldPct)} ${t("yield")}`,
        }
      ]}
    />
  );
}
