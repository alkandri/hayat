// MyPortfolios.jsx: dashboard container. Wires data + live quotes + fundamentals
// into metrics, charts, heatmap, rebalancing, and an advanced analytics suite.
// Bilingual (EN/AR) with an RTL-aware layout.
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./portfolios-theme.css";
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useFinanceData as useGlobalFinance } from '@/shared/lib/context/FinanceContext';
import { usePortfolioData } from "./hooks/usePortfolioData";
import { useQuotes } from "./hooks/useQuotes";
import { useFundamentals } from "./hooks/useFundamentals";
import {
  computePortfolio,
  allocationByAssetType,
  allocationByPortfolio,
  benchmarkComparison,
  computeRebalance,
  sectorAllocation,
  dividendCalendar,
  diversificationScore,
  analystConsensus,
  strengthsWeaknesses,
  convertResultToCurrency,
  resolveFxRate,
  uniqueTickers,
  round,
} from "./utils/finance";
import { makeT, isRTL } from "./utils/i18n";
import { setPrivacyMode } from "./utils/format";
import { exportToExcel } from "./utils/excelExport";
import { BASE_CURRENCIES } from "./data/seed";
import PortfolioManager from "./components/PortfolioManager";
import MetricsSummary from "./components/MetricsSummary";
import AllocationCharts from "./components/AllocationCharts";
import InvestmentsTable from "./components/InvestmentsTable";
import TransactionForm from "./components/TransactionForm";
import DividendTracker from "./components/DividendTracker";
import BenchmarkComparison from "./components/BenchmarkComparison";
import PortfolioHeatmap from "./components/PortfolioHeatmap";
import RebalancingAlerts from "./components/RebalancingAlerts";
import AssetClassDonut from "./components/analytics/AssetClassDonut";
import SectorAllocation from "./components/analytics/SectorAllocation";
import IncomeCalendar from "./components/analytics/IncomeCalendar";
import IncomeGoalProgress from "./components/analytics/IncomeGoalProgress";
import PortfolioHealthScore from "./components/analytics/PortfolioHealthScore";
import CompareWidget from "./components/analytics/CompareWidget";
import AnalystConsensus from "./components/analytics/AnalystConsensus";
import AnalystSentimentGauge from "./components/analytics/AnalystSentimentGauge";
import StrengthsWeaknesses from "./components/analytics/StrengthsWeaknesses";

const AUTO_OPTIONS = [
  { key: "off", ms: 0 },
  { key: "30s", ms: 30000 },
  { key: "1m", ms: 60000 },
  { key: "5m", ms: 300000 },
];

function mergeTotals(results) {
  const acc = { valueBase: 0, costBase: 0, unrealizedBase: 0, dayChangeBase: 0, annualDividendBase: 0, realizedBase: 0 };
  for (const r of results) for (const k of Object.keys(acc)) acc[k] += r.totals[k];
  const unrealizedPct = acc.costBase > 0 ? (acc.unrealizedBase / acc.costBase) * 100 : 0;
  const prev = acc.valueBase - acc.dayChangeBase;
  const dayChangePct = prev > 0 ? (acc.dayChangeBase / prev) * 100 : 0;
  const dividendYieldPct = acc.valueBase > 0 ? (acc.annualDividendBase / acc.valueBase) * 100 : 0;

  return {
    valueBase: round(acc.valueBase, 2),
    costBase: round(acc.costBase, 2),
    unrealizedBase: round(acc.unrealizedBase, 2),
    unrealizedPct: round(unrealizedPct, 2),
    dayChangeBase: round(acc.dayChangeBase, 2),
    dayChangePct: round(dayChangePct, 2),
    annualDividendBase: round(acc.annualDividendBase, 2),
    realizedBase: round(acc.realizedBase, 2),
    dividendYieldPct: round(dividendYieldPct, 2),
  };
}

function attachBroker(holdings, portfolioId, portfolios) {
  const name = portfolios.find((p) => p.id === portfolioId)?.name || portfolioId;
  return holdings.map((h) => ({ ...h, broker: name, portfolioId }));
}

function indexReturn(q) {
  if (!q) return null;
  if (q.changePercent != null) return round(q.changePercent, 2);
  if (q.previousClose) return round(((q.price - q.previousClose) / q.previousClose) * 100, 2);
  return null;
}

export default function MyPortfolios() {
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const { addToast } = useToast();
  const { privacyMode: privacy, currentUser: financeUser } = useGlobalFinance();
  const { currentUser: authUser } = useAuth();
  const currentUser = authUser || financeUser;

  const userId = currentUser ? (currentUser.id || currentUser.name) : "guest";
  const data = usePortfolioData(userId);
  const { portfolios, transactions } = data;

  const t = makeT(lang);
  const rtl = isRTL(lang);

  const [autoMs, setAutoMs] = useState(0);
  const [selectedId, setSelectedId] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const fileRef = useRef(null);

  // Apply privacy synchronously during render so every child's formatCurrency
  // call (read of the module flag) masks/unmasks in lock-step with the toggle.
  setPrivacyMode(privacy);

  const benchmarks = ["SPY", "^KWSE"];
  const { quotes, fxQuotes, benchmarkQuotes, status, errors, lastUpdated, refresh } =
    useQuotes(portfolios, transactions, { autoRefreshMs: autoMs, benchmarks });

  const defaultDisplay = useMemo(() => {
    const counts = {};
    portfolios.forEach((p) => (counts[p.baseCurrency] = (counts[p.baseCurrency] || 0) + 1));
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "USD";
  }, [portfolios]);
  const [userDisplayCcy, setUserDisplayCcy] = useState(null);
  const displayCcy = userDisplayCcy || defaultDisplay;
  const isDemoAccount = Boolean(
    currentUser &&
      ["user", "demo-user", "demo user", "hamad (demo)", "حمد (تجريبي)", "مستخدم تجريبي"].includes(
        String(currentUser.name || "").trim().toLowerCase()
      )
  );

  const results = useMemo(
    () => portfolios.map((p) => computePortfolio(p, transactions, quotes, fxQuotes, data.costOverrides)),
    [portfolios, transactions, quotes, fxQuotes, data.costOverrides]
  );

  const view = useMemo(() => {
    if (selectedId !== "ALL") {
      const r = results.find((x) => x.portfolioId === selectedId);
      if (!r) return { currency: displayCcy, holdings: [], totals: mergeTotals([]), byType: [], byPortfolio: [] };
      return {
        currency: r.baseCurrency,
        holdings: attachBroker(r.holdings, selectedId, portfolios),
        totals: r.totals,
        byType: allocationByAssetType(r.holdings),
        byPortfolio: allocationByPortfolio([r], portfolios),
      };
    }
    const converted = results.map((r) => convertResultToCurrency(r, displayCcy, fxQuotes));
    const allHoldings = converted.flatMap((r) => attachBroker(r.holdings, r.portfolioId, portfolios));
    return {
      currency: displayCcy,
      holdings: allHoldings,
      totals: mergeTotals(converted),
      byType: allocationByAssetType(allHoldings),
      byPortfolio: allocationByPortfolio(converted, portfolios),
    };
  }, [results, selectedId, displayCcy, fxQuotes, portfolios]);

  // Fundamentals key off the stable transaction-derived ticker list (the same
  // source useQuotes uses) so the fetch fires on page load independent of the
  // quotes/view pipeline: Grades + Analyst data hydrate even before prices land.
  const fundSymbols = uniqueTickers(data.tickers); // Set-deduped: no redundant fundamentals calls
  const { fundamentals, status: fundStatus } = useFundamentals(fundSymbols);

  const bench = benchmarkComparison(view.totals.unrealizedPct, benchmarkQuotes.SPY);
  const rebalance = useMemo(() => computeRebalance(view.holdings, data.targets, 5), [view.holdings, data.targets]);

  const sectorAlloc = useMemo(() => sectorAllocation(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const divCalendar = useMemo(() => dividendCalendar(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const diversification = useMemo(() => diversificationScore(view.holdings, sectorAlloc), [view.holdings, sectorAlloc]);
  const consensus = useMemo(() => analystConsensus(view.holdings, fundamentals), [view.holdings, fundamentals]);
  const incomeTargetProgress = data.incomeTarget > 0 ? (view.totals.annualDividendBase / data.incomeTarget) * 100 : 0;
  const sw = useMemo(
    () => strengthsWeaknesses({ totals: view.totals, sectorAlloc, diversification, consensus, holdings: view.holdings, incomeTargetProgress }),
    [view.totals, sectorAlloc, diversification, consensus, view.holdings, incomeTargetProgress]
  );
  const compareRows = useMemo(() => {
    const rows = [{ name: t("myPortfolio"), returnPct: view.totals.unrealizedPct, yieldPct: view.totals.dividendYieldPct, isPortfolio: true }];
    const spy = indexReturn(benchmarkQuotes.SPY);
    const kwse = indexReturn(benchmarkQuotes["^KWSE"]);
    if (spy != null) rows.push({ name: t("sp500"), returnPct: spy, yieldPct: null, isPortfolio: false });
    if (kwse != null) rows.push({ name: t("kuwaitKwse"), returnPct: kwse, yieldPct: null, isPortfolio: false });
    return rows;
  }, [view.totals, benchmarkQuotes, t]);

  // ---- inline CRUD from the Investments table ----
  const handleDelete = (row) => {
    if (typeof window !== "undefined" && !window.confirm(`${t("deleteAsset")} ${row.ticker}?`)) return;
    data.removeHolding(row.portfolioId, row.ticker);
  };
  const handleAdjust = (row, delta) => {
    data.adjustHolding(
      {
        portfolioId: row.portfolioId,
        ticker: row.ticker,
        assetType: row.assetType,
        assetName: row.name,
        currency: row.assetCurrency,
        fxRate: row.fxToBase,
        price: row.avgCostAsset, // nudge at avg cost keeps cost-averaging stable
      },
      delta
    );
  };
  const handleAvgCostChange = (row, value) => data.setCostOverride(row.portfolioId, row.ticker, value);

  // ---- Excel report (SheetJS): Summary / Transactions / Current Holdings ----
  const buildExcelReport = () => {
    const nameById = Object.fromEntries(portfolios.map((p) => [p.id, p.name]));
    const summary = results.map((r) => ({
      portfolio: nameById[r.portfolioId] || r.portfolioId,
      baseCurrency: r.baseCurrency,
      value: r.totals.valueBase, cost: r.totals.costBase,
      unrealized: r.totals.unrealizedBase, unrealizedPct: r.totals.unrealizedPct,
      dayChange: r.totals.dayChangeBase, annualDividend: r.totals.annualDividendBase,
    }));
    const gt = mergeTotals(results.map((r) => convertResultToCurrency(r, displayCcy, fxQuotes)));
    const grandTotal = {
      currency: displayCcy, value: gt.valueBase, cost: gt.costBase, unrealized: gt.unrealizedBase,
      unrealizedPct: gt.unrealizedPct, dayChange: gt.dayChangeBase, annualDividend: gt.annualDividendBase,
    };
    const txRows = transactions.map((tx) => {
      const gross = (Number(tx.quantity) || 0) * (Number(tx.purchasePrice) || 0);
      const fees = Number(tx.fees) || 0;
      const total = (tx.side || "BUY").toUpperCase() === "SELL" ? gross - fees : gross + fees;
      return { ticker: tx.ticker, name: tx.assetName || tx.ticker, side: tx.side || "BUY", date: tx.purchaseDate,
        qty: Number(tx.quantity) || 0, price: Number(tx.purchasePrice) || 0, currency: tx.currency, fees, total };
    });
    const holdings = view.holdings.map((h) => ({
      ticker: h.ticker, name: h.name, broker: h.broker, type: h.assetType, qty: h.quantity,
      avgCost: h.avgCostAsset, avgCostCcy: h.assetCurrency,
      price: h.currentPriceAsset, priceCcy: h.assetCurrency,
      value: h.marketValueBase, unrealized: h.unrealizedBase, unrealizedPct: h.unrealizedPct, valueCcy: view.currency,
    }));
    const allocations = (rebalance.rows || []).map((r) => ({
      assetClass: r.assetType, currentPct: r.currentPct, targetPct: r.targetPct, driftPct: r.drift,
    }));
    const labels = {
      summary: t("xlSummary"), transactions: t("xlTransactions"), holdings: t("xlHoldings"), allocations: t("allocByAssetType"),
      portfolio: t("xlPortfolio"), baseCurrency: t("xlBaseCurrency"), marketValue: t("xlMarketValue"), costBasis: t("xlCostBasis"),
      unrealized: t("xlUnrealized"), unrealizedPct: t("xlUnrealizedPct"), dayChange: t("xlDayChange"), annualDividend: t("xlAnnualDividend"),
      grandTotal: t("xlGrandTotal"), ticker: t("xlTicker"), name: t("xlName"), side: t("xlSide"), date: t("xlDate"), qty: t("xlQty"),
      price: t("xlPrice"), currency: t("xlCurrency"), fees: t("xlFees"), total: t("xlTotal"), broker: t("xlBroker"), type: t("colType"),
      avgCost: t("xlAvgCost"), assetClass: t("xlAssetClass"), currentPct: t("xlCurrentPct"), targetPct: t("xlTargetPct"), driftPct: t("xlDriftPct"),
    };
    return { meta: { displayCcy, appTitle: t("appTitle") }, labels, summary, grandTotal, transactions: txRows, holdings, allocations };
  };
  const handleExportExcel = () => {
    exportToExcel(buildExcelReport(), `myportfolios-report-${new Date().toISOString().slice(0, 10)}.xlsx`)
      .catch((e) => { addToast((lang === "en" ? "Excel export failed: " : "فشل تصدير ملف إكسل: ") + (e?.message || ""), "error"); });
    setExportOpen(false);
  };
  const handleExportJson = () => { data.exportData(); setExportOpen(false); };

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      data.importData(await file.text());
      addToast(lang === "en" ? "Portfolio data imported successfully!" : "تم استيراد بيانات المحفظة بنجاح!", "success");
    } catch (err) {
      addToast((lang === "en" ? "Import failed: " : "فشل الاستيراد: ") + (err?.message || ""), "error");
    }
    e.target.value = "";
  };

  const usedCurrencies = useMemo(
    () => [...new Set([...portfolios.map((p) => p.baseCurrency), ...BASE_CURRENCIES])],
    [portfolios]
  );



  // Live-state, derived strictly from a successful fetch that produced real
  // prices. There is no mock/demo mode: this simply reflects whether live
  // quotes hydrated the holdings on the last refresh.
  const hasHoldings = view.holdings.length > 0;
  const livePriceCount = view.holdings.filter((h) => h.priceAvailable).length;
  const hasLiveNonFallback = Object.values(quotes).some(
    (q) => q && q.price != null && !q.synthetic && !q.historicalFallback
  );
  const isLive = status === "success" && livePriceCount > 0 && hasLiveNonFallback;

  return (
    <div className="portfolios-container mx-auto w-full max-w-full min-w-0 overflow-x-hidden space-y-4 px-4 py-4 sm:px-6 sm:py-5">
      <div className="sticky top-0 z-20 mb-1 flex w-full max-w-full min-w-0 flex-col xl:flex-row xl:flex-wrap xl:items-center justify-between gap-3 border-b border-slate-100 bg-canvas/80 px-2 py-3 backdrop-blur supports-[backdrop-filter]:bg-canvas/70">
        <div className="min-w-0 w-full xl:w-auto xl:flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="truncate text-xl font-bold text-slate-900">{t("appTitle")}</h1>
            {isDemoAccount && (
              <span
                data-testid="demo-portfolio-badge"
                className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800"
              >
                {lang === "ar" ? "بيانات تجريبية" : "Demo Sample"}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-slate-500" data-testid="portfolio-price-status">
            {!hasHoldings
              ? (lang === "ar"
                  ? "لا توجد مقتنيات مسجّلة بعد — أضف أول صفقة لبدء التتبع الفوري"
                  : "No holdings added yet — add your first transaction to start live tracking")
              : status === "loading" && lastUpdated
                ? t("refreshing")
                : isLive && lastUpdated
                  ? `${t("updated")} ${lastUpdated.toLocaleTimeString()}`
                  : t("historicalPricesOnly")}
          </p>
          <span
            className={`mt-1 inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              !hasHoldings
                ? "bg-slate-100 text-slate-600"
                : isLive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                !hasHoldings ? "bg-slate-400" : isLive ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="truncate">
              {!hasHoldings
                ? (lang === "ar" ? "محفظة فارغة (0 مقتنيات)" : "Empty portfolio (0 holdings)")
                : `${isLive ? t("liveData") : t("offlineData")} · ${t("livePricesCount", { n: livePriceCount })}`}
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 w-full xl:w-auto xl:justify-center">
          <select aria-label={t("portfolio")} title={t("portfolio")} value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="max-w-full rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm min-w-0">
            <option value="ALL">{t("allPortfolios")}</option>
            {portfolios.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>

          {selectedId === "ALL" && (
            <select aria-label={t("displayCurrency")} value={displayCcy} onChange={(e) => setUserDisplayCcy(e.target.value)} title={t("displayCurrency")} className="max-w-full rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm min-w-0">
              {usedCurrencies.map((c) => (<option key={c}>{c}</option>))}
            </select>
          )}

          <select aria-label={t("autoRefresh")} value={autoMs} onChange={(e) => setAutoMs(Number(e.target.value))} title={t("autoRefresh")} className="max-w-full rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm min-w-0">
            {AUTO_OPTIONS.map((o) => (<option key={o.ms} value={o.ms}>{t("auto")}: {o.key === "off" ? t("off") : o.key}</option>))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 w-full xl:w-auto xl:ms-auto">
          <button type="button" onClick={() => refresh(true)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("refresh")}</button>
          <button type="button" onClick={() => setShowManager(true)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("manage")}</button>
          <button type="button" onClick={() => setShowForm((s) => !s)} className="rounded-full bg-violet-500 px-5 py-1.5 text-sm font-semibold text-white shadow-soft transition hover:bg-violet-600">{showForm ? t("close") : t("add")}</button>
          <div className="relative">
            <button type="button" aria-haspopup="menu" aria-expanded={exportOpen} onClick={() => setExportOpen((o) => !o)} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("export")} ▾</button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setExportOpen(false)} />
                <div role="menu" className="absolute end-0 z-30 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1.5 shadow-soft-lg">
                  <button type="button" role="menuitem" onClick={handleExportJson} className="block w-full px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50">{t("exportJson")}</button>
                  <button type="button" role="menuitem" onClick={handleExportExcel} className="block w-full px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50">{t("exportExcel")}</button>
                </div>
              </>
            )}
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">{t("import")}</button>
          <input ref={fileRef} type="file" accept="application/json" aria-label={t("import")} onChange={onImportFile} className="hidden" />
        </div>
      </div>

      {portfolios.length === 0 && transactions.length === 0 && !showForm && !showManager && (
        <div
          data-testid="empty-portfolio-banner"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/80 px-4 py-3.5 text-sm text-slate-600"
        >
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">
              {lang === "ar" ? "ابدأ ببناء محفظتك الاستثمارية الحقيقية" : "Start building your real investment portfolio"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === "ar"
                ? "حسابك الجديد يبدأ فارغاً بالكامل دون أي بيانات افتراضية. أنشئ محفظة وسيط أو أضف أول صفقة للبدء."
                : "Your fresh account starts completely empty with zero placeholder holdings. Create a broker portfolio or log your first trade."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowManager(true)}
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t("managePortfolios")}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="rounded-full bg-violet-500 px-4 py-1.5 text-xs font-semibold text-white shadow-soft transition hover:bg-violet-600"
            >
              {t("add")}
            </button>
          </div>
        </div>
      )}

      {showManager && (
        <PortfolioManager
          portfolios={portfolios}
          onAdd={data.addPortfolio}
          onUpdate={data.updatePortfolio}
          onRemove={data.removePortfolio}
          onClose={() => setShowManager(false)}
          lang={lang}
        />
      )}

      {showForm && (
        <TransactionForm
          portfolios={portfolios}
          transactions={data.transactions}
          onAdd={data.addTransaction}
          onCreatePortfolio={data.addPortfolio}
          onOpenManager={() => setShowManager(true)}
          lang={lang}
        />
      )}

      {isLive && Object.keys(errors).filter((k) => k !== "_global").length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          {t("noLiveQuoteFor")}: {Object.keys(errors).filter((k) => k !== "_global").join(", ")}. {t("costBasisShown")}
        </div>
      )}

      <MetricsSummary totals={view.totals} currency={view.currency} lang={lang} />

      <AllocationCharts byAssetType={view.byType} byPortfolio={view.byPortfolio} currency={view.currency} lang={lang} />

      <PortfolioHeatmap holdings={view.holdings} currency={view.currency} lang={lang} />

      <RebalancingAlerts rebalance={rebalance} targets={data.targets} onTargetChange={data.setTarget} currency={view.currency} lang={lang} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DividendTracker holdings={view.holdings} currency={view.currency} lang={lang} fundamentals={fundamentals} />
        <BenchmarkComparison comparison={bench} benchmarkLabel="SPY" hasHoldings={view.holdings.length > 0} lang={lang} />
      </div>

      <InvestmentsTable rows={view.holdings} baseCurrency={view.currency} lang={lang} onDelete={handleDelete} onAdjust={handleAdjust} onAvgCostChange={handleAvgCostChange} overrides={data.costOverrides} fundamentals={fundamentals} />

      <section className="space-y-4 border-t border-slate-200 pt-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("advancedAnalytics")}</h2>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AssetClassDonut data={view.byType} currency={view.currency} lang={lang} />
          <SectorAllocation data={sectorAlloc} currency={view.currency} loading={fundStatus === "loading"} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <IncomeCalendar data={divCalendar} currency={view.currency} lang={lang} />
          <IncomeGoalProgress annual={view.totals.annualDividendBase} target={data.incomeTarget} currency={view.currency} onTargetChange={data.setIncomeTarget} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PortfolioHealthScore diversification={diversification} lang={lang} />
          <CompareWidget rows={compareRows} lang={lang} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AnalystSentimentGauge mean={consensus.agg.meanScore} lang={lang} />
          <AnalystConsensus consensus={consensus} loading={fundStatus === "loading"} lang={lang} />
        </div>

        <StrengthsWeaknesses strengths={sw.strengths} risks={sw.risks} lang={lang} />
      </section>
    </div>
  );
}
