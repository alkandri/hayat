// MetricsSummary.jsx: top KPI row.
import React from "react";
import { formatCurrency, formatPercent } from '../utils/format';
import { makeT } from '../utils/i18n';
import { KpiCardGrid } from '@/components/KpiCardGrid';

export default function MetricsSummary({ totals, currency, lang = "en" }) {
  const t = makeT(lang);
  
  return (
    <KpiCardGrid
      cards={[
        {
          label: t("totalValue"),
          value: formatCurrency(totals.valueBase, currency),
          tone: 'text-slate-900',
        },
        {
          label: t("unrealizedPnl"),
          value: (
            <div className="flex items-baseline gap-2 min-w-0 w-full">
              <span className="truncate">{formatCurrency(totals.unrealizedBase, currency)}</span>
              <span className={`shrink-0 text-sm ${totals.unrealizedBase >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatPercent(totals.unrealizedPct)}
              </span>
            </div>
          ),
          tone: totals.unrealizedBase >= 0 ? 'text-emerald-600' : 'text-rose-600',
        },
        {
          label: t("dailyChange"),
          value: (
            <div className="flex items-baseline gap-2 min-w-0 w-full">
              <span className="truncate">{formatCurrency(totals.dayChangeBase, currency)}</span>
              <span className={`shrink-0 text-sm ${totals.dayChangeBase >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatPercent(totals.dayChangePct)}
              </span>
            </div>
          ),
          tone: totals.dayChangeBase >= 0 ? 'text-emerald-600' : 'text-rose-600',
        },
        {
          label: t("estAnnualDividends"),
          value: formatCurrency(totals.annualDividendBase, currency),
          target: `${formatPercent(totals.dividendYieldPct)} ${t("yield")}`,
          tone: 'text-slate-800',
        }
      ]}
    />
  );
}
