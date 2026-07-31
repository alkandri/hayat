export type FinanceTone = "emerald" | "rose" | "neutral";

/** The ONE place that decides sign-based color. Do not re-implement this inline elsewhere. */
export function toneForAmount(
  value: number,
  opts: { zeroIsNeutral?: boolean } = {},
): FinanceTone {
  if (opts.zeroIsNeutral && value === 0) return "neutral";
  return value >= 0 ? "emerald" : "rose";
}

export const FINANCE_TONE_CLASSES = {
  emerald: "text-emerald-700",
  rose: "text-rose-700",
  neutral: "text-slate-700",
};
