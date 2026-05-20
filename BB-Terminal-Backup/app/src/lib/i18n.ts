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
    "sig.fpe_improv"      : "Fwd P/E improving",
    "sig.fpe_improv_hint" : "earnings rising",
    "sig.fpe_rising"      : "Fwd P/E rising",
    "sig.fpe_rising_hint" : "earnings falling",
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
    // ── Signal detail strings ──
    "sig.of_range"   : "of range",
    "sig.to_target"  : "to target",
    "sig.rec_detail" : "score {0}/5 (1=strong buy)",
    "sig.yield_pct"  : "yield",
    "sig.payout_pct" : "payout",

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
    lbl_bullish : "إيجابي",
    lbl_neutral : "neutral",
    lbl_bearish : "bearish",

    // ── UI — No Data block ──
    no_data_title  : "NO DATA",
    no_data_body   : "{0} returned no usable data.",
    no_data_note   : "This ticker may be: a mutual fund / OTC / delisted security, or simply a typo.",
    no_data_didyou : "Did you mean…",
    no_data_open   : "OPEN INTEL →",
    no_data_try    : "TRY:",

    // ── HELP screen ──
    help_welcome  : "WELCOME TO BBTERMINAL",
    help_intro    : "Type a function code in the command bar above, optionally prefixed with a ticker, then press",
    help_or       : "or",
    help_examples : "EXAMPLES:",
    help_footer   : "Data is polled (not streaming). All price data comes from Yahoo Finance via OpenBB Platform. Some functions require API keys (economic calendar, CPI, global news) — configure via",

    // ── HELP — group headers ──
    grp_Security : "Security",
    grp_Markets  : "Markets",
    grp_Macro    : "Macro",
    grp_System   : "System",

    // ── HELP — function names ──
    "fn.CC.name"     : "Command Center",
    "fn.HELP.name"   : "Function Directory",
    "fn.INTEL.name"  : "Stock Intelligence",
    "fn.DES.name"    : "Security Description",
    "fn.GP.name"     : "Graph / Chart",
    "fn.QR.name"     : "Quote Recap",
    "fn.HP.name"     : "Historical Prices",
    "fn.FA.name"     : "Financial Analysis",
    "fn.KEY.name"    : "Key Ratios & Metrics",
    "fn.DVD.name"    : "Dividend History",
    "fn.EE.name"     : "Analyst Estimates",
    "fn.NI.name"     : "News — Company",
    "fn.OMON.name"   : "Options Monitor",
    "fn.WEI.name"    : "World Equity Indices",
    "fn.MOV.name"    : "Market Movers",
    "fn.CRYPTO.name" : "Crypto Monitor",
    "fn.FXC.name"    : "FX Cross Rates",
    "fn.CURV.name"   : "US Yield Curve",

    // ── HELP — function summaries ──
    "fn.CC.sum"     : "Morning briefing · markets, curve, FX, movers, news",
    "fn.HELP.sum"   : "List of all terminal functions",
    "fn.INTEL.sum"  : "Full scorecard — signals across technical, value, fundamentals, analysts",
    "fn.DES.sum"    : "Company profile, sector, HQ, employees",
    "fn.GP.sum"     : "Historical candlestick chart + volume",
    "fn.QR.sum"     : "Live quote: last, bid/ask, volume, day range",
    "fn.HP.sum"     : "OHLCV table",
    "fn.FA.sum"     : "Income statement — last 5 fiscal years",
    "fn.KEY.sum"    : "PE, EV/EBITDA, margins, ROE, etc.",
    "fn.DVD.sum"    : "All historical dividends",
    "fn.EE.sum"     : "Target prices, recommendation, analyst count",
    "fn.NI.sum"     : "Latest headlines for the symbol",
    "fn.OMON.sum"   : "Options chain with bid/ask, IV, OI, volume",
    "fn.WEI.sum"    : "Major global indices — level & daily change",
    "fn.MOV.sum"    : "US gainers, losers, most active",
    "fn.CRYPTO.sum" : "Top crypto prices + sparkline",
    "fn.FXC.sum"    : "Major FX pairs matrix",
    "fn.CURV.sum"   : "Treasury par yield curve",

    // ── Language toggle ──
    lang_toggle : "عربي",
  },

  ar: {
    // ── Verdict ──
    verdict_bull   : "إيجابي",
    verdict_bear   : "سلبي",
    verdict_mixed  : "محايد",
    verdict_sparse : "بيانات غير كافية",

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
    "sig.52w_na"   : "نطاق 52 أسبوعاً غير متاح",
    "sig.52w_high"     : "عند قمة 52 أسبوعاً",
    "sig.upper_range"  : "النطاق العلوي لـ 52 أسبوعاً",
    "sig.mid_range"    : "منتصف نطاق 52 أسبوعاً",
    "sig.lower_range"  : "النطاق الأدنى لـ 52 أسبوعاً",

    // ── Valuation ──
    "sig.pe_na"         : "مضاعف الأرباح غير متاح",
    "sig.pe_loss"       : "الشركة غير مربحة",
    "sig.pe_cheap"      : "مضاعف أرباح منخفض",
    "sig.pe_fair"       : "مضاعف أرباح عادل",
    "sig.pe_rich"       : "مضاعف أرباح مرتفع",
    "sig.pe_vrich"      : "مضاعف أرباح مرتفع جداً",
    "sig.fpe_na"        : "مضاعف الأرباح الآجل غير متاح",
    "sig.fpe_neg"       : "أرباح آجلة سالبة",
    "sig.fpe_improv"      : "مضاعف الأرباح الآجل يتحسن",
    "sig.fpe_improv_hint" : "الأرباح في ارتفاع",
    "sig.fpe_rising"      : "مضاعف الأرباح الآجل مرتفع",
    "sig.fpe_rising_hint" : "الأرباح في تراجع",
    "sig.fpe_low"       : "مضاعف أرباح آجل منخفض",
    "sig.fpe_fair"      : "مضاعف أرباح آجل عادل",
    "sig.fpe_rich"      : "مضاعف أرباح آجل مرتفع",
    "sig.ev_na"         : "EV/EBITDA غير متاح",
    "sig.ev_neg"        : "EBITDA سالبة",
    "sig.ev_cheap"      : "EV/EBITDA منخفض",
    "sig.ev_fair"       : "EV/EBITDA عادل",
    "sig.ev_rich"       : "EV/EBITDA مرتفع",

    // ── Margins ──
    margin_gross  : "هامش الربح الإجمالي",
    margin_op     : "هامش الربح التشغيلي",
    margin_net    : "هامش صافي الربح",

    // ── Growth ──
    growth_accel   : "تسارع نمو {0}",
    growth_growing : "نمو {0}",
    growth_flat    : "ثبات {0}",
    growth_decline : "تراجع {0}",
    growth_shrink  : "انكماش {0}",
    growth_na   : "بيانات نمو {0} غير متاحة",
    revenue        : "الإيرادات",
    earnings       : "الأرباح",

    // ── Debt ──
    "sig.de_na"    : "نسبة المديونية غير متاحة",
    "sig.de_low"   : "رافعة مالية منخفضة",
    "sig.de_mod"   : "رافعة مالية معتدلة",
    "sig.de_high"  : "رافعة مالية عالية",
    "sig.de_vhigh" : "رافعة مالية مفرطة",

    // ── Analyst ──
    "sig.target_na"      : "السعر المستهدف غير متاح",
    "sig.target_bull"    : "السعر المستهدف أعلى من الحالي",
    "sig.target_near"    : "السعر المستهدف قريب من الحالي",
    "sig.target_below"   : "السعر المستهدف دون الحالي",
    "sig.rec_na"         : "لا تغطية من المحللين",
    "sig.rec_sbuy"       : "توصية: شراء قوي",
    "sig.rec_buy"        : "توصية: شراء",
    "sig.rec_hold"       : "توصية: احتفاظ",
    "sig.rec_sell"       : "توصية: بيع",

    // ── Dividend ──
    "sig.div_none"     : "لا توزيعات نقدية",
    "sig.div_stretch"  : "نسبة توزيع مرهقة",
    "sig.div_high"     : "نسبة توزيع مرتفعة",
    "sig.div_healthy"  : "نسبة توزيع معقولة",
    // ── Signal detail strings ──
    "sig.of_range"   : "من نطاق 52 أسبوعاً",
    "sig.to_target"  : "نحو السعر المستهدف",
    "sig.rec_detail" : "تقييم المحللين {0}/5",
    "sig.yield_pct"  : "عائد توزيعات",
    "sig.payout_pct" : "نسبة التوزيع",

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
    panel_covering  : "مغطّن",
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

    // ── HELP screen ──
    help_welcome  : "أهلاً بك في BBTERMINAL",
    help_intro    : "اكتب رمز الوظيفة في شريط الأوامر أعلاه، مع رمز السهم اختيارياً، ثم اضغط",
    help_or       : "أو",
    help_examples : "أمثلة:",
    help_footer   : "البيانات تُحدَّث دورياً (غير مباشر). تأتي بيانات الأسعار من Yahoo Finance عبر OpenBB Platform. بعض الوظائف تحتاج مفاتيح API — اضبطها في",

    // ── HELP — group headers ──
    grp_Security : "أوراق مالية",
    grp_Markets  : "أسواق",
    grp_Macro    : "ماكرو",
    grp_System   : "النظام",

    // ── HELP — function names ──
    "fn.CC.name"     : "مركز الأوامر",
    "fn.HELP.name"   : "دليل الوظائف",
    "fn.INTEL.name"  : "تحليل السهم",
    "fn.DES.name"    : "وصف الورقة المالية",
    "fn.GP.name"     : "الرسم البياني",
    "fn.QR.name"     : "ملخص الأسعار",
    "fn.HP.name"     : "الأسعار التاريخية",
    "fn.FA.name"     : "التحليل المالي",
    "fn.KEY.name"    : "النسب والمعايير الرئيسية",
    "fn.DVD.name"    : "تاريخ التوزيعات",
    "fn.EE.name"     : "توقعات المحللين",
    "fn.NI.name"     : "أخبار الشركة",
    "fn.OMON.name"   : "مراقب الخيارات",
    "fn.WEI.name"    : "مؤشرات الأسهم العالمية",
    "fn.MOV.name"    : "محركات السوق",
    "fn.CRYPTO.name" : "مراقب العملات الرقمية",
    "fn.FXC.name"    : "أسعار صرف العملات",
    "fn.CURV.name"   : "منحنى العائد الأمريكي",

    // ── HELP — function summaries ──
    "fn.CC.sum"     : "ملخص الصباح · الأسواق، المنحنى، العملات، المحركات، الأخبار",
    "fn.HELP.sum"   : "قائمة جميع وظائف المحطة",
    "fn.INTEL.sum"  : "تقرير شامل — إشارات تقنية وتقييمية وأساسية وتحليلية",
    "fn.DES.sum"    : "ملف الشركة، القطاع، المقر، الموظفون",
    "fn.GP.sum"     : "رسم شمعي تاريخي + حجم التداول",
    "fn.QR.sum"     : "اقتباس مباشر: السعر، العرض/الطلب، الحجم، نطاق اليوم",
    "fn.HP.sum"     : "جدول OHLCV",
    "fn.FA.sum"     : "قائمة الدخل — آخر 5 سنوات مالية",
    "fn.KEY.sum"    : "م/ع، إج.ق/أ.م.ق، الهوامش، العائد على حقوق الملكية، إلخ.",
    "fn.DVD.sum"    : "جميع التوزيعات التاريخية",
    "fn.EE.sum"     : "أسعار مستهدفة، توصية، عدد المحللين",
    "fn.NI.sum"     : "آخر عناوين الأخبار للرمز",
    "fn.OMON.sum"   : "سلسلة الخيارات: العرض/الطلب، IV، OI، الحجم",
    "fn.WEI.sum"    : "المؤشرات العالمية الرئيسية — المستوى والتغير اليومي",
    "fn.MOV.sum"    : "الرابحون والخاسرون والأكثر نشاطاً في السوق الأمريكية",
    "fn.CRYPTO.sum" : "أبرز أسعار العملات الرقمية + مخطط مصغّر",
    "fn.FXC.sum"    : "مصفوفة أزواج العملات الرئيسية",
    "fn.CURV.sum"   : "منحنى العائد على سندات الخزانة",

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

// ─── Dynamic financial text translation ──────────────────────────────────────────────
const FIN_TERMS_AR: [string, string][] = [
  ["quarterly results","\u0646\u062a\u0627\u0626\u062c \u0631\u0628\u0639 \u0633\u0646\u0648\u064a\u0629"],
  ["annual results","\u0646\u062a\u0627\u0626\u062c \u0633\u0646\u0648\u064a\u0629"],
  ["earnings per share","\u0631\u0628\u062d\u064a\u0629 \u0627\u0644\u0633\u0647\u0645"],
  ["earnings report","\u062a\u0642\u0631\u064a\u0631 \u0627\u0644\u0623\u0631\u0628\u0627\u062d"],
  ["net income","\u0635\u0627\u0641\u064a \u0627\u0644\u062f\u062e\u0644"],
  ["net profit","\u0635\u0627\u0641\u064a \u0627\u0644\u0631\u0628\u062d"],
  ["net loss","\u0635\u0627\u0641\u064a \u0627\u0644\u062e\u0633\u0627\u0631\u0629"],
  ["gross profit","\u0627\u0644\u0631\u0628\u062d \u0627\u0644\u0625\u062c\u0645\u0627\u0644\u064a"],
  ["operating income","\u0627\u0644\u062f\u062e\u0644 \u0627\u0644\u062a\u0634\u063a\u064a\u0644\u064a"],
  ["revenue growth","\u0646\u0645\u0648 \u0627\u0644\u0625\u064a\u0631\u0627\u062f\u0627\u062a"],
  ["total revenue","\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0625\u064a\u0631\u0627\u062f\u0627\u062a"],
  ["market cap","\u0627\u0644\u0642\u064a\u0645\u0629 \u0627\u0644\u0633\u0648\u0642\u064a\u0629"],
  ["stock price","\u0633\u0639\u0631 \u0627\u0644\u0633\u0647\u0645"],
  ["share price","\u0633\u0639\u0631 \u0627\u0644\u0633\u0647\u0645"],
  ["interest rate","\u0633\u0639\u0631 \u0627\u0644\u0641\u0627\u0626\u062f\u0629"],
  ["interest rates","\u0623\u0633\u0639\u0627\u0631 \u0627\u0644\u0641\u0627\u0626\u062f\u0629"],
  ["federal reserve","\u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637\u064a \u0627\u0644\u0641\u064a\u062f\u0631\u0627\u0644\u064a"],
  ["central bank","\u0627\u0644\u0628\u0646\u0643 \u0627\u0644\u0645\u0631\u0643\u0632\u064a"],
  ["artificial intelligence","\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a"],
  ["cloud computing","\u0627\u0644\u062d\u0648\u0633\u0628\u0629 \u0627\u0644\u0633\u062d\u0627\u0628\u064a\u0629"],
  ["supply chain","\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u0625\u0645\u062f\u0627\u062f"],
  ["profit margin","\u0647\u0627\u0645\u0634 \u0627\u0644\u0631\u0628\u062d"],
  ["cash flow","\u0627\u0644\u062a\u062f\u0641\u0642 \u0627\u0644\u0646\u0642\u062f\u064a"],
  ["free cash flow","\u0627\u0644\u062a\u062f\u0641\u0642 \u0627\u0644\u0646\u0642\u062f\u064a \u0627\u0644\u062d\u0631"],
  ["price target","\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u0633\u062a\u0647\u062f\u0641"],
  ["strong buy","\u0634\u0631\u0627\u0621 \u0642\u0648\u064a"],
  ["outperform","\u0623\u062f\u0627\u0621 \u0645\u062a\u0641\u0648\u0642"],
  ["underperform","\u0623\u062f\u0627\u0621 \u062f\u0648\u0646 \u0627\u0644\u0645\u062a\u0648\u0642\u0639"],
  ["revenue","\u0627\u0644\u0625\u064a\u0631\u0627\u062f\u0627\u062a"],
  ["earnings","\u0627\u0644\u0623\u0631\u0628\u0627\u062d"],
  ["profit","\u0627\u0644\u0631\u0628\u062d"],
  ["loss","\u0627\u0644\u062e\u0633\u0627\u0631\u0629"],
  ["dividend","\u0627\u0644\u062a\u0648\u0632\u064a\u0639\u0627\u062a"],
  ["inflation","\u0627\u0644\u062a\u0636\u062e\u0645"],
  ["recession","\u0627\u0644\u0631\u0643\u0648\u062f"],
  ["growth","\u0627\u0644\u0646\u0645\u0648"],
  ["acquisition","\u0627\u0644\u0627\u0633\u062a\u062d\u0648\u0627\u0630"],
  ["merger","\u0627\u0644\u0627\u0646\u062f\u0645\u0627\u062c"],
  ["quarterly","\u0631\u0628\u0639 \u0633\u0646\u0648\u064a"],
  ["annual","\u0633\u0646\u0648\u064a"],
  ["shares","\u0627\u0644\u0623\u0633\u0647\u0645"],
  ["investors","\u0627\u0644\u0645\u0633\u062a\u062b\u0645\u0631\u0648\u0646"],
  ["analysts","\u0627\u0644\u0645\u062d\u0644\u0644\u0648\u0646"],
  ["upgrade","\u062a\u0631\u0642\u064a\u0629"],
  ["downgrade","\u062a\u062e\u0641\u064a\u0636"],
  // Sectors
  ["Technology","تكنولوجيا"],
  ["Healthcare","رعاية صحية"],
  ["Financial Services","خدمات مالية"],
  ["Consumer Cyclical","استهلاك دوري"],
  ["Consumer Defensive","استهلاك دفاعي"],
  ["Communication Services","خدمات اتصالات"],
  ["Industrials","صناعات"],
  ["Basic Materials","مواد أساسية"],
  ["Energy","طاقة"],
  ["Utilities","مرافق"],
  ["Real Estate","عقارات"],
  // Common news words
  ["shares rose","ارتفعت الأسهم"],
  ["shares fell","تراجعت الأسهم"],
  ["shares gained","ارتفعت الأسهم"],
  ["shares dropped","هبطت الأسهم"],
  ["beat estimates","تجاوز التوقعات"],
  ["missed estimates","خيّب التوقعات"],
  ["raised guidance","رفع التوجيهات"],
  ["lowered guidance","خفض التوجيهات"],
  ["stock split","تقسيم الأسهم"],
  ["buyback","إعادة شراء"],
  ["IPO","طرح عام أولي"],
  ["forecast","توقعات"],
  ["outlook","التوقعات المستقبلية"],
  ["raises","يرفع"],
  ["lowers","يخفض"],
  ["reports","يُفصح"],
  ["announces","يُعلن"],
  ["surges","يرتفع بحدة"],
  ["plunges","يهوي"],
  ["jumps","يقفز"],
  ["falls","يهبط"],
  ["drops","يتراجع"],
  ["climbs","يصعد"],
  ["bank","بنك"],
  ["fund","صندوق"],
  ["CEO","الرئيس التنفيذي"],
  ["CFO","المدير المالي"],
  ["board","مجلس الإدارة"],
].sort((a, b) => b[0].length - a[0].length) as [string, string][];

export function translateFinancial(text: string | undefined | null, lang?: Lang): string {
  if (!text) return "";
  const activeLang = lang ?? _lang;
  if (activeLang !== "ar") return text;
  let result = text;
  for (const [en, ar] of FIN_TERMS_AR) {
    const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    result = result.replace(re, ar);
  }
  return result;
}
