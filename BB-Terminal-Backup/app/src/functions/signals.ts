/**
 * BB-Terminal — Rule-based signal classifiers.
 * These are heuristics, not predictions.
 *
 * All user-visible strings now go through t() so they render in the
 * active language (EN / AR). Numbers and financial codes are never
 * translated — they always appear in their original form.
 */

import { t } from "@/lib/i18n";

export type SignalLevel = "bull" | "bear" | "neutral" | "na";

export interface Signal {
  level: SignalLevel;
  label: string;
  detail?: string;
}

const bull    = (label: string, detail?: string): Signal => ({ level: "bull",    label, detail });
const bear    = (label: string, detail?: string): Signal => ({ level: "bear",    label, detail });
const neutral = (label: string, detail?: string): Signal => ({ level: "neutral", label, detail });
const na      = (label: string):                  Signal => ({ level: "na",      label });

// ─── Technical ────────────────────────────────────────────────────────────

export function sigMA(price?: number, ma?: number, name = "50d MA"): Signal {
  if (price == null || ma == null) return na(t("sig.ma_na", name));
  const diff   = ((price - ma) / ma) * 100;
  const detail = `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}%`;
  if (diff >=  2) return bull(`${t("above")} ${name}`, detail);
  if (diff <= -2) return bear(`${t("below")} ${name}`, detail);
  return neutral(`${t("at_word")} ${name}`, detail);
}

export function sig52w(price?: number, high?: number, low?: number): Signal {
  if (price == null || high == null || low == null) return na(t("sig.52w_na"));
  const fromHigh = ((price - high) / high) * 100;
  const rangePct = ((price - low) / (high - low)) * 100;
  const detail   = `${rangePct.toFixed(0)}%`;
  if (fromHigh >= -3)  return neutral(t("sig.52w_high"),    detail);
  if (fromHigh >= -15) return bull   (t("sig.upper_range"), detail);
  if (fromHigh >= -35) return neutral(t("sig.mid_range"),   detail);
  return                      bear   (t("sig.lower_range"), detail);
}

// ─── Valuation ────────────────────────────────────────────────────────────

export function sigPE(pe?: number): Signal {
  if (pe == null) return na(t("sig.pe_na"));
  if (pe <  0)   return bear(t("sig.pe_loss"),  `${pe.toFixed(1)}x`);
  if (pe < 12)   return bull(t("sig.pe_cheap"), `${pe.toFixed(1)}x`);
  if (pe < 22)   return neutral(t("sig.pe_fair"), `${pe.toFixed(1)}x`);
  if (pe < 40)   return bear(t("sig.pe_rich"),  `${pe.toFixed(1)}x`);
  return                bear(t("sig.pe_vrich"), `${pe.toFixed(1)}x`);
}

export function sigFwdPE(fwd?: number, trailing?: number): Signal {
  if (fwd == null) return na(t("sig.fpe_na"));
  if (fwd < 0)     return bear(t("sig.fpe_neg"));
  const base = `${fwd.toFixed(1)}x`;
  if (trailing != null && trailing > 0) {
    const chg = ((fwd - trailing) / trailing) * 100;
    if (chg < -15) return bull(t("sig.fpe_improv"), `${base} (↑)`);
    if (chg >  15) return bear(t("sig.fpe_rising"), `${base} (↓)`);
  }
  if (fwd < 15)  return bull   (t("sig.fpe_low"),  base);
  if (fwd < 25)  return neutral(t("sig.fpe_fair"), base);
  return                bear   (t("sig.fpe_rich"), base);
}

export function sigEvEbitda(ev?: number): Signal {
  if (ev == null) return na(t("sig.ev_na"));
  if (ev < 0)     return bear(t("sig.ev_neg"));
  if (ev < 10)    return bull   (t("sig.ev_cheap"), `${ev.toFixed(1)}x`);
  if (ev < 18)    return neutral(t("sig.ev_fair"),  `${ev.toFixed(1)}x`);
  return                 bear   (t("sig.ev_rich"),  `${ev.toFixed(1)}x`);
}

// ─── Fundamentals ─────────────────────────────────────────────────────────

export function sigMargin(
  margin?: number,
  kind: "gross" | "op" | "net" = "op"
): Signal {
  if (margin == null) return na(`${t(`margin_${kind}`)} ${t("na_word")}`);
  const pct    = margin * 100;
  const label  = t(`margin_${kind}`);
  const detail = `${pct.toFixed(1)}%`;
  const thresholds = { gross: [20, 40], op: [8, 18], net: [5, 12] } as const;
  const [lo, hi] = thresholds[kind];
  if (pct >= hi)  return bull   (`${label} ${t("strong")}`,  detail);
  if (pct >= lo)  return neutral(`${label} ${t("average")}`, detail);
  if (pct >   0)  return bear   (`${label} ${t("thin")}`,    detail);
  return                 bear   (`${label} ${t("negative")}`, detail);
}

export function sigGrowth(rate?: number, whatKey = "revenue"): Signal {
  // whatKey: "revenue" | "earnings"  (maps to i18n keys)
  const what = t(whatKey);
  if (rate == null) return na(t("growth_na", what));
  const pct    = rate * 100;
  const detail = `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% YoY`;
  if (pct >= 15) return bull   (t("growth_accel",   what), detail);
  if (pct >=  5) return bull   (t("growth_growing", what), detail);
  if (pct >=  0) return neutral(t("growth_flat",    what), detail);
  if (pct > -10) return bear   (t("growth_decline", what), detail);
  return                bear   (t("growth_shrink",  what), detail);
}

export function sigAnalystUpside(current?: number, target?: number): Signal {
  if (current == null || target == null) return na(t("sig.target_na"));
  const up     = ((target - current) / current) * 100;
  const detail = `${up >= 0 ? "+" : ""}${up.toFixed(1)}%`;
  if (up >= 15) return bull   (t("sig.target_bull"),  detail);
  if (up >=  0) return neutral(t("sig.target_near"),  detail);
  return               bear   (t("sig.target_below"), detail);
}

export function sigAnalystRec(rec?: string, score?: number): Signal {
  if (!rec) return na(t("sig.rec_na"));
  const up     = rec.toUpperCase();
  const s      = score ?? 3;
  const detail = `score ${s.toFixed(2)}/5`;
  if (/STRONG.BUY/.test(up) || s <= 1.8) return bull   (t("sig.rec_sbuy"), detail);
  if (/BUY/.test(up)         || s <= 2.5) return bull   (t("sig.rec_buy"),  detail);
  if (/HOLD|NEUTRAL/.test(up)|| s <= 3.5) return neutral(t("sig.rec_hold"), detail);
  return                                         bear   (t("sig.rec_sell"), detail);
}

export function sigDebtEquity(de?: number): Signal {
  if (de == null) return na(t("sig.de_na"));
  const detail = `${de.toFixed(2)}`;
  if (de < 0.5) return bull   (t("sig.de_low"),   detail);
  if (de < 1.5) return neutral(t("sig.de_mod"),   detail);
  if (de < 3.0) return bear   (t("sig.de_high"),  detail);
  return               bear   (t("sig.de_vhigh"), detail);
}

export function sigDividend(yieldDec?: number, payout?: number): Signal {
  if (yieldDec == null || yieldDec === 0) return neutral(t("sig.div_none"));
  const y      = yieldDec * 100;
  const yLabel = `${y.toFixed(2)}%`;
  if (payout != null) {
    const p = payout * 100;
    if (p > 90) return bear   (t("sig.div_stretch"), `${yLabel} · ${p.toFixed(0)}%`);
    if (p > 60) return neutral(t("sig.div_high"),    `${yLabel} · ${p.toFixed(0)}%`);
    if (p >  0) return bull   (t("sig.div_healthy"), `${yLabel} · ${p.toFixed(0)}%`);
  }
  return neutral(yLabel);
}

// ─── Tally ────────────────────────────────────────────────────────────────

export interface ScoreTally {
  bull: number; bear: number; neutral: number; na: number;
  net: number;
  verdict: "Bullish" | "Bearish" | "Mixed" | "Sparse";
  /** Translated verdict label (safe to render directly). */
  verdictLabel: string;
}

export function tally(signals: Signal[]): ScoreTally {
  const counts = { bull: 0, bear: 0, neutral: 0, na: 0 };
  for (const s of signals) counts[s.level]++;
  const informative = signals.length - counts.na;
  const net         = counts.bull - counts.bear;

  let verdict: ScoreTally["verdict"] = "Mixed";
  if (informative < 3)                                    verdict = "Sparse";
  else if (net >=  Math.max(2, Math.ceil(informative * 0.4))) verdict = "Bullish";
  else if (net <= -Math.max(2, Math.ceil(informative * 0.4))) verdict = "Bearish";

  const verdictLabel = t(`verdict_${verdict.toLowerCase()}` as Parameters<typeof t>[0]);

  return { ...counts, net, verdict, verdictLabel };
}

// ─── Colour helpers ───────────────────────────────────────────────────────

export const levelColor = (lvl: SignalLevel) =>
  lvl === "bull"    ? "up"
  : lvl === "bear"  ? "down"
  : lvl === "neutral" ? "amber"
  : "text-term-muted";

export const levelDot = (lvl: SignalLevel) =>
  lvl === "bull"    ? "bg-term-green"
  : lvl === "bear"  ? "bg-term-red"
  : lvl === "neutral" ? "bg-term-amber"
  : "bg-term-muted";
