// RebalancingAlerts.jsx: current vs. target allocation, flags drift > threshold. Bilingual.
import React from "react";
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { formatCurrency, formatPercent } from '../utils/format';
import { makeT, localize } from '../utils/i18n';

const ACTION_STYLE = { TRIM: "bg-rose-50 text-rose-700", ADD: "bg-emerald-50 text-emerald-700", HOLD: "bg-slate-100 text-slate-500" };

export default function RebalancingAlerts({ rebalance, targets, onTargetChange, currency, lang = "en" }) {
  const t = makeT(lang);
  const { rows, breaches, targetSum, thresholdPct } = rebalance;
  const actionLabel = (a) => (a === "HOLD" ? t("hold") : a === "TRIM" ? t("trim") : t("addAction"));

  return (
    <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">
          {t("smartRebalancing")}
          <span className="ms-2 text-xs font-normal text-slate-400">{t("driftThreshold")} ±{thresholdPct}%</span>
        </h3>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${breaches > 0 ? "bg-rose-100 text-rose-800" : "bg-emerald-50 text-emerald-700"}`}>
          {breaches > 0 ? `${breaches} ${breaches > 1 ? t("alerts") : t("alert")}` : t("onTarget")}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-2 py-1.5 text-start">{t("assetTypeCol")}</th>
              <th className="px-2 py-1.5 text-end">{t("currentCol")}</th>
              <th className="px-2 py-1.5 text-end">{t("targetCol")}</th>
              <th className="px-2 py-1.5 text-end">{t("driftCol")}</th>
              <th className="px-2 py-1.5 text-end">{t("actionCol")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const driftToneClass = !r.breach
                ? "text-slate-500"
                : r.action === "TRIM"
                  ? "font-semibold text-rose-600"
                  : "font-semibold text-emerald-600";
              return (
                <tr key={r.assetType} className={`border-b border-slate-50 ${r.breach ? "bg-rose-50/40" : ""}`}>
                  <td className="px-2 py-2 font-medium text-slate-800">{localize(lang, r.assetType)}</td>
                  <td className="px-2 py-2 text-end tabular-nums" dir="ltr">{r.currentPct.toFixed(1)}%</td>
                  <td className="px-2 py-2 text-end">
                    <div className="inline-flex items-center" dir="ltr">
                      <FinancialNumberInput
                        min={0} max={100} value={targets[r.assetType] ?? 0}
                        onChange={(e) => onTargetChange(r.assetType, e.target.value)}
                        className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-right text-sm focus:border-violet-400 focus:outline-none"
                      />
                      <span className="ml-0.5 text-slate-400">%</span>
                    </div>
                  </td>
                  <td className={`px-2 py-2 text-end tabular-nums ${driftToneClass}`} dir="ltr">
                    {formatPercent(r.drift, 1)}
                  </td>
                  <td className="px-2 py-2 text-end">
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${ACTION_STYLE[r.action]}`}>
                      {r.action === "HOLD" ? t("hold") : `${actionLabel(r.action)} ${formatCurrency(r.amountBase, currency)}`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {Math.abs(targetSum - 100) > 0.01 && (
        <p className="mt-2 text-xs text-rose-600">{t("targetsSumWarn", { sum: targetSum.toFixed(1) })}</p>
      )}
    </div>
  );
}
