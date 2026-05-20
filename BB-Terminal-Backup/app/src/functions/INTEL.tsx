import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  fetchQuote, fetchProfile, fetchMetrics, fetchConsensus,
  fetchNewsCompany, fetchIncome, searchSymbols, safeHref, fetchTranslation,
} from "@/lib/api";
import { fmtPrice, fmtPct, fmtVolume, fmtTime, fmtPctFromDecimal } from "@/lib/format";
import {
  sigMA, sig52w, sigPE, sigFwdPE, sigEvEbitda,
  sigMargin, sigGrowth, sigAnalystUpside, sigAnalystRec,
  sigDebtEquity, sigDividend, tally, levelDot, type Signal,
} from "@/lib/signals";
import { useWorkspace } from "@/store/workspaceStore";
import { useLang } from "@/store/langStore";
import { t, translateFinancial } from "@/lib/i18n";
import { useTranslatedText } from "@/hooks/useTranslatedText";
import { cn } from "@/lib/cn";

export function INTEL({ symbol }: { symbol: string }) {
  const openTab       = useWorkspace((s) => s.openTab);
  const { lang }      = useLang();
  const isRtl         = lang === "ar";

  const [quoteQ, profileQ, metricsQ, consensusQ, newsQ, incomeQ] = useQueries({
    queries: [
      { queryKey: ["quote",     symbol], queryFn: () => fetchQuote(symbol),            refetchInterval: 5000 },
      { queryKey: ["profile",   symbol], queryFn: () => fetchProfile(symbol) },
      { queryKey: ["metrics",   symbol], queryFn: () => fetchMetrics(symbol) },
      { queryKey: ["consensus", symbol], queryFn: () => fetchConsensus(symbol) },
      { queryKey: ["news",      symbol], queryFn: () => fetchNewsCompany(symbol, 5) },
      { queryKey: ["income",    symbol], queryFn: () => fetchIncome(symbol) },
    ],
  });

  const q      = quoteQ.data;
  const p      = profileQ.data;
  const m      = metricsQ.data;
  const e      = consensusQ.data;
  const news   = newsQ.data  ?? [];

  // Sequential batch — translate the 5 mini-headlines one-at-a-time
  const { data: arNewsTitles = {} } = useQuery<Record<string, string>>({
    queryKey: ["intel-news-ar", symbol],
    queryFn: async () => {
      const map: Record<string, string> = {};
      for (const n of news.slice(0, 5)) {
        map[n.title] = await fetchTranslation(n.title, "ar");
      }
      return map;
    },
    enabled: lang === "ar" && news.length > 0,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
  });
  const income = incomeQ.data ?? [];

  // Machine-translate the business description when Arabic is active.
  // Falls back to term-replacement (translateFinancial) while loading
  // or when the translate server is not running.
  const { text: descAr, isLoading: descLoading } = useTranslatedText(p?.long_description, lang);

  const chg    = q?.last_price != null && q?.prev_close != null ? q.last_price - q.prev_close : undefined;
  const chgPct = q?.last_price != null && q?.prev_close != null
    ? ((q.last_price - q.prev_close) / q.prev_close) * 100 : undefined;
  const dir = chg == null ? "flat" : chg >= 0 ? "up" : "down";

  // 5-year revenue sparkline
  const revSeries = useMemo(() => {
    const sorted = [...income].sort((a, b) => (a.period_ending > b.period_ending ? 1 : -1));
    return sorted.map((r) => r.total_revenue ?? 0);
  }, [income]);

  // Compute signals — whatKey uses i18n keys ("revenue" / "earnings")
  const technicals: Signal[] = [
    sigMA(q?.last_price, q?.ma_50d,  "50d MA"),
    sigMA(q?.last_price, q?.ma_200d, "200d MA"),
    sig52w(q?.last_price, q?.year_high, q?.year_low),
  ];
  const valuation: Signal[] = [
    sigPE(m?.pe_ratio),
    sigFwdPE(m?.forward_pe, m?.pe_ratio),
    sigEvEbitda(m?.enterprise_to_ebitda),
  ];
  const fundamentals: Signal[] = [
    sigGrowth(m?.revenue_growth,  "revenue"),
    sigGrowth(m?.earnings_growth, "earnings"),
    sigMargin(m?.operating_margin, "op"),
    sigMargin(m?.gross_margin,     "gross"),
    sigDebtEquity(m?.debt_to_equity),
  ];
  const analyst: Signal[] = [
    sigAnalystRec(e?.recommendation, e?.recommendation_mean),
    sigAnalystUpside(e?.current_price ?? q?.last_price, e?.target_consensus),
  ];
  const shareholder: Signal[] = [
    sigDividend(m?.dividend_yield, m?.payout_ratio),
  ];

  const allSignals = [...technicals, ...valuation, ...fundamentals, ...analyst, ...shareholder];
  const tl = tally(allSignals);

  const loading = quoteQ.isLoading || profileQ.isLoading || metricsQ.isLoading;
  if (loading) {
    return (
      <div className="p-6 text-term-muted uppercase text-[11px] tracking-widest">
        {t("panel_loading", symbol)}
      </div>
    );
  }

  const hasPrice = q?.last_price != null;
  const hasName  = (q?.name ?? p?.name) != null && (q?.name ?? p?.name) !== "";
  if (!hasPrice && !hasName) return <NoDataBlock symbol={symbol} />;

  const verdictColor =
    tl.verdict === "Bullish" ? "up"
    : tl.verdict === "Bearish" ? "down"
    : tl.verdict === "Mixed"   ? "amber"
    : "text-term-muted";

  return (
    <div
      className="p-4 grid gap-4 text-[12px]"
      style={{
        gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr)",
        gridTemplateRows: "auto auto 1fr",
      }}
    >
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className={cn(
        "col-span-3 flex items-start justify-between border-b border-term-border pb-3",
        isRtl && "flex-row-reverse"
      )}>
        <div>
          <div className={cn("flex items-baseline gap-4", isRtl && "flex-row-reverse")}>
            <div className="text-[26px] text-term-amber font-bold tracking-widest num" dir="ltr">
              {symbol}
            </div>
            <div className="text-term-heading">{translateFinancial(p?.name, lang)}</div>
            <div className="sub-header" dir="ltr">
              {p?.stock_exchange ?? q?.exchange} · {translateFinancial(p?.sector ?? "—", lang)}
            </div>
          </div>
          <div className={cn("flex items-baseline gap-3 mt-2", isRtl && "flex-row-reverse")}>
            <div className={cn("text-3xl num font-bold", dir === "up" && "up", dir === "down" && "down")} dir="ltr">
              {fmtPrice(q?.last_price)}
            </div>
            <div className={cn("text-[14px] num", dir === "up" && "up", dir === "down" && "down")} dir="ltr">
              {chg == null ? "" : (chg >= 0 ? "+" : "") + fmtPrice(chg)} ({fmtPct(chgPct)})
            </div>
            <div className="sub-header num" dir="ltr">{p?.currency ?? q?.currency}</div>
          </div>
        </div>

        {/* Verdict box */}
        <div className={cn("text-right flex flex-col items-end gap-1 min-w-[220px]", isRtl && "text-left items-start")}>
          <div className="sub-header">{t("panel_verdict")}</div>
          <div className={cn(
            "text-2xl font-bold tracking-[0.2em]",
            verdictColor === "up"    && "up",
            verdictColor === "down"  && "down",
            verdictColor === "amber" && "amber",
            verdictColor.startsWith("text") && verdictColor,
          )}>
            {tl.verdictLabel.toUpperCase()}
          </div>
          <div className={cn("flex items-center gap-3 text-[11px]", isRtl && "flex-row-reverse")}>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-term-green" />
              <span className="num text-term-green" dir="ltr">{tl.bull}</span>
              &nbsp;{t("lbl_bullish")}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-term-amber" />
              <span className="num text-term-amber" dir="ltr">{tl.neutral}</span>
              &nbsp;{t("lbl_neutral")}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-term-red" />
              <span className="num text-term-red" dir="ltr">{tl.bear}</span>
              &nbsp;{t("lbl_bearish")}
            </span>
          </div>
          <div className="sub-header">{t("panel_rule_note")}</div>
        </div>
      </div>

      {/* ── Signal groups ─────────────────────────────────────────────── */}
      <SignalGroup title={t("panel_technical")} signals={technicals} />
      <SignalGroup title={t("panel_valuation")} signals={valuation}  />
      <SignalGroup title={t("panel_fundament")} signals={fundamentals} />

      {/* ── Analyst ──────────────────────────────────────────────────── */}
      <div className="panel">
        <div className="panel-header">
          <span>{t("panel_analysts")}</span>
          <span className="sub-header normal-case tracking-normal font-normal" dir="ltr">
            {e?.number_of_analysts ?? "—"} {t("panel_covering")}
          </span>
        </div>
        <div className="p-3 flex flex-col gap-2">
          {analyst.map((s, i) => <SignalRow key={i} s={s} />)}
          <div className={cn(
            "mt-2 pt-2 border-t border-term-borderSoft grid grid-cols-2 gap-1 text-[11px]",
          )}>
            <KV k={t("panel_current")} v={fmtPrice(e?.current_price ?? q?.last_price)} />
            <KV k={t("panel_target")}  v={<span className="text-term-amber">{fmtPrice(e?.target_consensus)}</span>} />
            <KV k={t("panel_high")}    v={<span className="up">{fmtPrice(e?.target_high)}</span>} />
            <KV k={t("panel_low")}     v={<span className="down">{fmtPrice(e?.target_low)}</span>} />
          </div>
        </div>
      </div>

      {/* ── Dividend ────────────────────────────────────────────────── */}
      <div className="panel">
        <div className="panel-header"><span>{t("panel_dividend")}</span></div>
        <div className="p-3 flex flex-col gap-2">
          {shareholder.map((s, i) => <SignalRow key={i} s={s} />)}
          <div className="mt-2 pt-2 border-t border-term-borderSoft grid grid-cols-2 gap-1 text-[11px]">
            <KV k={t("panel_yield")}  v={fmtPctFromDecimal(m?.dividend_yield ?? p?.dividend_yield)} />
            <KV k={t("panel_payout")} v={fmtPctFromDecimal(m?.payout_ratio)} />
          </div>
        </div>
      </div>

      {/* ── Size & Trend ─────────────────────────────────────────────── */}
      <div className="panel">
        <div className="panel-header"><span>{t("panel_size")}</span></div>
        <div className="p-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
          <KV k={t("panel_mktcap")} v={fmtVolume(m?.market_cap ?? p?.market_cap)} />
          <KV k={t("panel_ev")}     v={fmtVolume(m?.enterprise_value)} />
          <KV k={t("panel_shares")} v={fmtVolume(p?.shares_outstanding)} />
          <KV k={t("panel_beta")}   v={p?.beta != null ? p.beta.toFixed(2) : "—"} />
          <div className="col-span-2 mt-2">
            <div className="sub-header">{t("panel_rev_trend")}</div>
            {revSeries.length > 1 && (
              <div className="mt-1 flex items-end gap-1 h-10" dir="ltr">
                {revSeries.map((v, i) => {
                  const max = Math.max(...revSeries);
                  const h   = max > 0 ? (v / max) * 100 : 0;
                  return (
                    <div
                      key={i}
                      className="flex-1 bg-term-amber/70 min-w-[8px]"
                      style={{ height: `${h}%` }}
                      title={fmtVolume(v)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Business summary + News ──────────────────────────────────── */}
      <div className="col-span-2 panel">
        <div className="panel-header"><span>{t("panel_business")}</span></div>
        <div className={cn(
          "p-3 text-[12px] text-term-text leading-relaxed max-h-[160px] overflow-auto scroll-thin",
          isRtl && "text-right",
          descLoading && "animate-pulse opacity-60"
        )}>
          {/* Arabic: machine translation via local microservice (falls back to term-replacement) */}
          {descAr || t("panel_no_desc")}
        </div>
      </div>

      <div className="panel min-h-0">
        <div className="panel-header"><span>{t("panel_headlines")}</span></div>
        <div className="flex-1 overflow-auto scroll-thin divide-y divide-term-borderSoft">
          {news.slice(0, 5).map((n, i) => (
            <a
              key={n.id + i} href={safeHref(n.url)} target="_blank" rel="noreferrer noopener"
              className="block px-3 py-2 hover:bg-term-amberSubtle group"
            >
              <div className="sub-header num" dir="ltr">{fmtTime(n.date)} · {n.source}</div>
              <div className="text-term-heading group-hover:text-term-amber mt-0.5 leading-snug">
                {lang === "ar" ? (arNewsTitles[n.title] ?? n.title) : n.title}
              </div>
            </a>
          ))}
          {news.length === 0 && (
            <div className="p-3 text-term-muted">{t("panel_no_news")}</div>
          )}
        </div>
      </div>

      {/* ── Drill-down navigation ────────────────────────────────────── */}
      <div className={cn(
        "col-span-3 flex flex-wrap items-center gap-2 border-t border-term-border pt-2 text-[11px]",
        isRtl && "flex-row-reverse"
      )}>
        <span className="sub-header">{t("panel_drill")}</span>
        {([
          { c: "GP",   lk: "qb_chart"   }, { c: "HP",   lk: "qb_ratios"  },
          { c: "KEY",  lk: "qb_ratios"  }, { c: "FA",   lk: "qb_fin"     },
          { c: "DVD",  lk: "panel_dividend" }, { c: "EE", lk: "panel_analysts" },
          { c: "NI",   lk: "qb_news"    }, { c: "OMON", lk: "qb_options" },
        ] as { c: string; lk: string }[]).map((x) => (
          <button
            key={x.c}
            onClick={() => openTab(x.c as never, symbol)}
            className="px-2 py-0.5 border border-term-border hover:border-term-amber hover:text-term-amber text-term-muted tracking-wider"
          >
            <span dir="ltr" className="num">{x.c}</span>
            <span className="text-term-muted normal-case"> · {t(x.lk)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────

function SignalGroup({ title, signals }: { title: string; signals: Signal[] }) {
  const tl = tally(signals);
  return (
    <div className="panel">
      <div className="panel-header">
        <span>{title}</span>
        <span className="text-[10px] normal-case tracking-normal font-normal" dir="ltr">
          <span className="up num">{tl.bull}</span>
          <span className="text-term-muted mx-1">·</span>
          <span className="amber num">{tl.neutral}</span>
          <span className="text-term-muted mx-1">·</span>
          <span className="down num">{tl.bear}</span>
        </span>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {signals.map((s, i) => <SignalRow key={i} s={s} />)}
      </div>
    </div>
  );
}

function SignalRow({ s }: { s: Signal }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("w-2 h-2 rounded-full shrink-0", levelDot[s.level])} />
      <span className={cn(
        "flex-1",
        s.level === "bull"    && "up",
        s.level === "bear"    && "down",
        s.level === "neutral" && "text-term-text",
        s.level === "na"      && "text-term-muted",
      )}>
        {s.label}
      </span>
      {/* Details (numbers/percentages) always LTR */}
      {s.detail && (
        <span className="num text-term-muted text-[11px]" dir="ltr">{s.detail}</span>
      )}
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <>
      <div className="sub-header py-0.5">{k}</div>
      <div className="num text-right py-0.5" dir="ltr">{v}</div>
    </>
  );
}

function NoDataBlock({ symbol }: { symbol: string }) {
  const openTab = useWorkspace((s) => s.openTab);
  const { lang } = useLang();
  const isRtl = lang === "ar";

  const sug = useQuery({
    queryKey: ["intel-suggest", symbol],
    queryFn: () => searchSymbols(symbol, 6),
    staleTime: 60_000,
  });

  return (
    <div className="p-8 flex flex-col items-start gap-4 max-w-2xl">
      <div>
        <div className="text-term-red text-[11px] uppercase tracking-[0.3em] font-bold">
          {t("no_data_title")}
        </div>
        <div className="text-term-heading text-xl mt-1">
          <span className="text-term-amber font-bold num" dir="ltr">{symbol}</span>
          &nbsp;{t("no_data_body", symbol).replace(symbol, "").trim()}
        </div>
      </div>
      <div className="text-term-text text-[12px] leading-relaxed">
        {t("no_data_note")}
      </div>

      {sug.data && sug.data.length > 0 && (
        <div className="w-full">
          <div className="sub-header mb-2">{t("no_data_didyou")}</div>
          <div className="flex flex-col border border-term-border">
            {sug.data.map((r) => (
              <button
                key={r.cik || r.symbol}
                onClick={() => openTab("INTEL", r.symbol)}
                className={cn(
                  "flex items-baseline gap-3 px-3 py-2 text-left",
                  "hover:bg-term-amberSubtle border-b border-term-borderSoft last:border-0",
                  isRtl && "flex-row-reverse text-right"
                )}
              >
                <span className="num text-term-amber font-bold w-20" dir="ltr">{r.symbol}</span>
                <span className="text-term-heading flex-1 truncate">{r.name}</span>
                <span className="sub-header">{t("no_data_open")}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={cn(
        "flex items-center flex-wrap gap-2 border-t border-term-border pt-2 text-[11px]",
        isRtl && "flex-row-reverse"
      )}>
        <span className="text-term-muted">{t("panel_drill")}</span>
        {[
          { code: "GP",   sym: true  },
          { code: "QR",   sym: true  },
          { code: "HP",   sym: true  },
          { code: "FA",   sym: true  },
          { code: "KEY",  sym: true  },
          { code: "DVD",  sym: true  },
          { code: "EE",   sym: true  },
          { code: "NI",   sym: true  },
          { code: "OMON", sym: true  },
        ].map(({ code, sym }) => (
          <button
            key={code}
            onClick={() => openTab(code as import("@/lib/functions").FunctionCode, sym ? symbol : undefined)}
            className="px-2 py-0.5 border border-term-borderSoft text-term-muted hover:border-term-amber hover:text-term-amber transition-colors"
          >
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}
