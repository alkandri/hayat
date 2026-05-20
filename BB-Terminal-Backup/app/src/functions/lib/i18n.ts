/**
 * BB-Terminal — Dual-Language System (EN / AR)
 * Module-level translator: safe to call from non-React files (signals.ts, etc.)
 *
 * Usage:
 *   import { t } from '@/lib/i18n'
 *   t('above')        → "Above" | "فوق"
 *   t('verdict_bull') → "Bullish" | "صاعد"
 */

export type Lang = "en" | "ar";
export type Dir  = "ltr" | "rtl";

// ─── Translation map ───────────────────────────────────────────────────────
const translations: Record<Lang, Record<string, string>> = {
  en: {
    // ── Verdict ──
    verdict_bull   : "Bullish",
    verdict_bear   : "Bearish",
    verdict_mixed  : "Mixed",
    verdict_sparse : "Sparse",

    // ── Signal qualifiers ──
    above      : "Above",
    below      : "Below",
    at_word    : "At",
    na_word    : "n/a",
    strong     : "strong",
    average    : "average",
    thin       : "thin",
    negative   : "negative",
    strong_cap : "Strong",

    // ── Technical ──
    "sig.ma_na"        : "{0} n/a",
    "sig.52w_na"       : "52w range n/a",
    "sig.52w_high"     : "At 52w high",
    "sig.upper_range"  : "Upper range",
    "sig.mid_range"    : "Mid range",
    "sig.lower_range"  : "Lower range",

    // ── Valuation ──
    "sig.pe_na"         : "P/E n/a",
    "sig.pe_loss"       : "Unprofitable (P/E)",
    "sig.pe_cheap"      : "Cheap P/E",
    "sig.pe_fair"       : "Fair P/E",
    "sig.pe_rich"       : "Rich P/E",
    "sig.pe_vrich"      : "Very rich P/E",
    "sig.fpe_na"        : "Fwd P/E n/a",
    "sig.fpe_neg"       : "Fwd earnings negative",
    "sig.fpe_improv"    : "Fwd P/E improving",
    "sig.fpe_rising"    : "Fwd P/E rising",
    "sig.fpe_low"       : "Low Fwd P/E",
    "sig.fpe_fair"      : "Fair Fwd P/E",
    "sig.fpe_rich"      : "Rich Fwd P/E",
    "sig.ev_na"         : "EV/EBITDA n/a",
    "sig.ev_neg"        : "EBITDA negative",
    "sig.ev_cheap"      : "Cheap EV/EBITDA",
    "sig.ev_fair"       : "Fair EV/EBITDA",
    "sig.ev_rich"       : "Rich EV/EBITDA",

    // ── Margins ──
    margin_gross  : "Gross margin",
    margin_op     : "Operating margin",
    margin_net    : "Net margin",

    // ── Growth ──
    growth_accel   : "{0} accelerating",
    growth_growing : "{0} growing",
    growth_flat    : "{0} flat",
    growth_decline : "{0} declining",
    growth_shrink  : "{0} shrinking",
    growth_na      : "{0} growth n/a",
    revenue        : "Revenue",
    earnings       : "Earnings",

    // ── Debt ──
    "sig.de_na"    : "D/E n/a",
    "sig.de_low"   : "Low leverage",
    "sig.de_mod"   : "Moderate leverage",
    "sig.de_high"  : "High leverage",
    "sig.de_vhigh" : "Very high leverage",

    // ── Analyst ──
    "sig.target_na"      : "Analyst target n/a",
    "sig.target_bull"    : "Bullish analyst target",
    "sig.target_near"    : "Target near price",
    "sig.target_below"   : "Target below price",
    "sig.rec_na"         : "No analyst coverage",
    "sig.rec_sbuy"       : "Strong buy consensus",
    "sig.rec_buy"        : "Buy consensus",
    "sig.rec_hold"       : "Hold consensus",
    "sig.rec_sell"       : "Sell/underperform",

    // ── Dividend ──
    "sig.div_none"     : "No dividend",
    "sig.div_stretch"  : "Stretched payout",
    "sig.div_high"     : "High payout",
    "sig.div_healthy"  : "Healthy payout",

    // ── UI — CommandBar ──
    ui_cmd_placeholder : "TRY:  AAPL   |   TSLA INTEL   |   CC   |   WEI   |   MOV   |   HELP",
    ui_cmd_error       : "UNKNOWN COMMAND — TRY: HELP",
    ui_cmd_label       : "CMD",
    ui_ctx             : "CTX",
    ui_history_hint    : "↑↓ history   ⇥ autocomplete",
    ui_go              : "<GO>",

    // ── UI — QuickBar ──
    ui_quick    : "QUICK",
    qb_home     : "Home",
    qb_intel    : "Intel",
    qb_chart    : "Chart",
    qb_ratios   : "Ratios",
    qb_fin      : "Financials",
    qb_options  : "Options",
    qb_news     : "News",
    qb_movers   : "Movers",
    qb_global   : "Global",
    qb_crypto   : "Crypto",
    qb_fx       : "FX",
    qb_yields   : "Yields",
    qb_help     : "Help",

    // ── UI — StatusBar ──
    ui_provider : "PROVIDER",
    ui_tabs     : "TABS",
    ui_live     : "LIVE",
    ui_down     : "DOWN",

    // ── UI — INTEL panel headers ──
    panel_verdict   : "INTELLIGENCE VERDICT",
    panel_rule_note : "RULE-BASED · NOT INVESTMENT ADVICE",
    panel_technical : "TECHNICAL",
    panel_valuation : "VALUATION",
    panel_fundament : "FUNDAMENTALS",
    panel_analysts  : "ANALYSTS",
    panel_covering  : "covering",
    panel_current   : "CURRENT",
    panel_target    : "TARGET",
    panel_high      : "HIGH",
    panel_low       : "LOW",
    panel_dividend  : "DIVIDEND",
    panel_yield     : "YIELD",
    panel_payout    : "PAYOUT",
    panel_size      : "SIZE & TREND",
    panel_mktcap    : "MKT CAP",
    panel_ev        : "EV",
    panel_shares    : "SHARES",
    panel_beta      : "BETA",
    panel_rev_trend : "REVENUE TREND (ANNUAL)",
    panel_business  : "BUSINESS",
    panel_headlines : "LATEST HEADLINES",
    panel_drill     : "DRILL DOWN:",
    panel_no_news   : "No news.",
    panel_no_desc   : "No description available.",
    panel_loading   : "Loading intelligence for {0}…",

    // ── UI — INTEL verdict colors labels ──
    lbl_bullish : "bullish",
    lbl_neutral : "neutral",
    lbl_bearish : "bearish",

    // ── UI — No Data block ──
    no_data_title  : "NO DATA",
    no_data_body   : "{0} returned no usable data.",
    no_data_note   : "This ticker may be: a mutual fund / OTC / delisted security, or simply a typo.",
    no_data_didyou : "Did you mean…",
    no_data_open   : "OPEN INTEL →",
    no_data_try    : "TRY:",

    // ── Language toggle ──
    lang_toggle : "عربي",
  },

  ar: {
    // ── Verdict ──
    verdict_bull   : "صاعد",
    verdict_bear   : "هابط",
    verdict_mixed  : "محايد",
    verdict_sparse : "بيانات شحيحة",

    // ── Signal qualifiers ──
    above      : "فوق",
    below      : "تحت",
    at_word    : "عند",
    na_word    : "غير متاح",
    strong     : "قوي",
    average    : "متوسط",
    thin       : "ضعيف",
    negative   : "سالب",
    strong_cap : "قوي",

    // ── Technical ──
    "sig.ma_na"        : "{0} غير متاح",
    "sig.52w_na"       : "نطاق ٥٢ أسبوع غير متاح",
    "sig.52w_high"     : "عند أعلى ٥٢ أسبوع",
    "sig.upper_range"  : "النطاق العلوي",
    "sig.mid_range"    : "النطاق الأوسط",
    "sig.lower_range"  : "النطاق الأدنى",

    // ── Valuation ──
    "sig.pe_na"         : "م/ع غير متاح",
    "sig.pe_loss"       : "غير مربح (م/ع)",
    "sig.pe_cheap"      : "م/ع رخيص",
    "sig.pe_fair"       : "م/ع عادل",
    "sig.pe_rich"       : "م/ع مرتفع",
    "sig.pe_vrich"      : "م/ع مرتفع جداً",
    "sig.fpe_na"        : "م/ع مستقبلي غير متاح",
    "sig.fpe_neg"       : "أرباح مستقبلية سالبة",
    "sig.fpe_improv"    : "م/ع مستقبلي محسّن",
    "sig.fpe_rising"    : "م/ع مستقبلي مرتفع",
    "sig.fpe_low"       : "م/ع مستقبلي منخفض",
    "sig.fpe_fair"      : "م/ع مستقبلي عادل",
    "sig.fpe_rich"      : "م/ع مستقبلي مرتفع",
    "sig.ev_na"         : "إج.ق/أ.م.ق غير متاح",
    "sig.ev_neg"        : "أ.م.ق سالبة",
    "sig.ev_cheap"      : "إج.ق/أ.م.ق رخيص",
    "sig.ev_fair"       : "إج.ق/أ.م.ق عادل",
    "sig.ev_rich"       : "إج.ق/أ.م.ق مرتفع",

    // ── Margins ──
    margin_gross  : "هامش إجمالي",
    margin_op     : "هامش تشغيلي",
    margin_net    : "هامش صافي",

    // ── Growth ──
    growth_accel   : "{0} متسارع",
    growth_growing : "{0} نامٍ",
    growth_flat    : "{0} مستقر",
    growth_decline : "{0} متراجع",
    growth_shrink  : "{0} منكمش",
    growth_na      : "نمو {0} غير متاح",
    revenue        : "إيرادات",
    earnings       : "أرباح",

    // ── Debt ──
    "sig.de_na"    : "د/ح غير متاح",
    "sig.de_low"   : "رافعة منخفضة",
    "sig.de_mod"   : "رافعة معتدلة",
    "sig.de_high"  : "رافعة عالية",
    "sig.de_vhigh" : "رافعة عالية جداً",

    // ── Analyst ──
    "sig.target_na"      : "هدف المحللين غير متاح",
    "sig.target_bull"    : "هدف المحللين إيجابي",
    "sig.target_near"    : "الهدف قرب السعر",
    "sig.target_below"   : "الهدف دون السعر",
    "sig.rec_na"         : "لا تغطية تحليلية",
    "sig.rec_sbuy"       : "إجماع شراء قوي",
    "sig.rec_buy"        : "إجماع شراء",
    "sig.rec_hold"       : "إجماع احتفاظ",
    "sig.rec_sell"       : "بيع / أداء دون المتوقع",

    // ── Dividend ──
    "sig.div_none"     : "لا توزيعات",
    "sig.div_stretch"  : "توزيع مجهد",
    "sig.div_high"     : "توزيع مرتفع",
    "sig.div_healthy"  : "توزيع صحي",

    // ── UI — CommandBar ──
    ui_cmd_placeholder : "جرّب:  AAPL   |   TSLA INTEL   |   CC   |   WEI   |   MOV   |   HELP",
    ui_cmd_error       : "أمر غير معروف — جرّب: HELP",
    ui_cmd_label       : "أمر",
    ui_ctx             : "CTX",
    ui_history_hint    : "↑↓ السجل   ⇥ إكمال تلقائي",
    ui_go              : "تنفيذ",

    // ── UI — QuickBar ──
    ui_quick    : "سريع",
    qb_home     : "الرئيسية",
    qb_intel    : "تحليل",
    qb_chart    : "رسم بياني",
    qb_ratios   : "نسب",
    qb_fin      : "ماليات",
    qb_options  : "خيارات",
    qb_news     : "أخبار",
    qb_movers   : "محركات",
    qb_global   : "عالمي",
    qb_crypto   : "كريبتو",
    qb_fx       : "عملات",
    qb_yields   : "عوائد",
    qb_help     : "مساعدة",

    // ── UI — StatusBar ──
    ui_provider : "مزود",
    ui_tabs     : "تبويبات",
    ui_live     : "مباشر",
    ui_down     : "متوقف",

    // ── UI — INTEL panel headers ──
    panel_verdict   : "حكم الذكاء",
    panel_rule_note : "قواعد إرشادية · ليست نصيحة استثمارية",
    panel_technical : "فني",
    panel_valuation : "تقييم",
    panel_fundament : "أساسيات",
    panel_analysts  : "محللون",
    panel_covering  : "مغطٍّ",
    panel_current   : "الحالي",
    panel_target    : "الهدف",
    panel_high      : "أعلى",
    panel_low       : "أدنى",
    panel_dividend  : "توزيعات",
    panel_yield     : "العائد",
    panel_payout    : "نسبة التوزيع",
    panel_size      : "الحجم والاتجاه",
    panel_mktcap    : "رأس المال",
    panel_ev        : "القيمة المؤسسية",
    panel_shares    : "الأسهم",
    panel_beta      : "بيتا",
    panel_rev_trend : "اتجاه الإيرادات (سنوي)",
    panel_business  : "النشاط التجاري",
    panel_headlines : "آخر الأخبار",
    panel_drill     : "تعمق أكثر:",
    panel_no_news   : "لا توجد أخبار.",
    panel_no_desc   : "لا يوجد وصف.",
    panel_loading   : "جاري تحليل {0}…",

    // ── UI — INTEL verdict color labels ──
    lbl_bullish : "صاعد",
    lbl_neutral : "محايد",
    lbl_bearish : "هابط",

    // ── UI — No Data block ──
    no_data_title  : "لا توجد بيانات",
    no_data_body   : "{0} لم تُرجع أي بيانات صالحة.",
    no_data_note   : "قد يكون الرمز: صندوق استثمار / خارج البورصة / محذوف / خطأ إملائي.",
    no_data_didyou : "هل تقصد…",
    no_data_open   : "فتح INTEL ←",
    no_data_try    : "جرّب:",

    // ── Language toggle ──
    lang_toggle : "English",
  },
};

// ─── Module-level state (callable from non-React code) ────────────────────
let _lang: Lang = "en";

/** Called once from langStore to sync module state with React state. */
export function setModuleLang(lang: Lang): void {
  _lang = lang;
}

export function getModuleLang(): Lang {
  return _lang;
}

/**
 * Translate a key. Supports `{0}` `{1}` placeholder substitution.
 * Falls back: ar → en → key itself.
 */
export function t(key: string, ...args: (string | number)[]): string {
  const map = translations[_lang];
  const raw = map[key] ?? translations.en[key] ?? key;
  if (args.length === 0) return raw;
  return raw.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ""));
}

/** Convenience: current text direction. */
export function dir(): Dir {
  return _lang === "ar" ? "rtl" : "ltr";
}

export { translations };
