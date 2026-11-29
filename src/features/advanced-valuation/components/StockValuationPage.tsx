// @ts-nocheck
"use client";

import React, { useCallback, useEffect, useRef } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { useValuation } from "@/features/advanced-valuation/hooks/useValuation";
import { getStockByTicker } from "../lib/stocks";
import { hydrateStockMarketData } from "../lib/marketData";
import { loadSession, saveSession } from "../lib/sessionStorage";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useLanguage } from "@/shared/lib/context/LanguageContext";
import { useTheme } from "@/shared/lib/context/ThemeContext";
import { useFinanceData } from "@/shared/lib/context/FinanceContext";
import { SCENARIO_KEYS } from "../lib/calculator";
import { PageHeader } from "./PageHeader";
import { KPIStrip } from "./KPIStrip";
import { StockSearch } from "./StockSearch";
import { AssumptionsEditor } from "./AssumptionsEditor";
import { ProjectionSection } from "./ProjectionSection";
import { CalculationSection } from "./CalculationSection";
import { TourModal } from "./TourModal";
import { GuidedTour } from "./GuidedTour";
import { MarginOfSafety } from "./MarginOfSafety";
import { SensitivityTable } from "./SensitivityTable";
import { NewsFeed } from "./NewsFeed";
import { ComparisonView } from "./ComparisonView";

interface StockValuationPageProps {
  embedded?: boolean;
  initialSymbol?: string;
}

export const StockValuationPage: React.FC<StockValuationPageProps> = ({
  embedded = false,
  initialSymbol,
}) => {
  const t = useT();
  const setShowTour = useStockStore((s: any) => s.setShowTour);
  const setTourStep = useStockStore((s: any) => s.setTourStep);
  const setSelectedStock = useStockStore((s: any) => s.setSelectedStock);
  const setAssumptions = useStockStore((s: any) => s.setAssumptions);
  const setOverrideYear1 = useStockStore((s: any) => s.setOverrideYear1);
  const setTheme = useStockStore((s: any) => s.setTheme);
  const setLang = useStockStore((s: any) => s.setLang);
  const setPrivacy = useStockStore((s: any) => s.setPrivacy);
  const togglePrivacy = useStockStore((s: any) => s.togglePrivacy);
  const setMarginOfSafety = useStockStore((s: any) => s.setMarginOfSafety);
  const applyMarketMode = useStockStore((s: any) => s.applyMarketMode);
  const setSessionToast = useStockStore((s: any) => s.setSessionToast);
  const sessionToast = useStockStore((s: any) => s.sessionToast);
  const compareMode = useStockStore((s: any) => s.compareMode);

  // Snapshot of store fields needed for session saving
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const assumptions = useStockStore((s: any) => s.assumptions);
  const overrideYear1 = useStockStore((s: any) => s.overrideYear1);
  const theme = useStockStore((s: any) => s.theme);
  const lang = useStockStore((s: any) => s.lang);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const marginOfSafety = useStockStore((s: any) => s.marginOfSafety);
  const marketMode = useStockStore((s: any) => s.marketMode);

  // Sync site currency and global privacyMode from FinanceContext (TC-097)
  const financeCtx = useFinanceData() || {};
  const { financialData, privacyMode } = financeCtx;
  const siteCurrency = financialData?.settings?.currencySymbol || "KWD";
  const setSiteCurrency = useStockStore((s: any) => s.setSiteCurrency);

  useEffect(() => {
    setSiteCurrency(siteCurrency);
  }, [siteCurrency, setSiteCurrency]);

  useEffect(() => {
    if (typeof privacyMode === "boolean") {
      setPrivacy(privacyMode);
    }
  }, [privacyMode, setPrivacy]);

  const currentUser = useAuthStore((s: any) => s.currentUser);
  const activeUserKey = String(currentUser?.id || currentUser?.name || "");
  const ownerKeyRef = useRef(activeUserKey);
  const hydratedUserKeyRef = useRef<string | null>(null);

  const valuation = useValuation();
  const sessionRestored = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync with global app contexts
  const { lang: globalLang } = useLanguage();
  const { theme: globalTheme } = useTheme();

  useEffect(() => {
    if (globalLang && globalLang !== lang) {
      setLang(globalLang as any);
    }
  }, [globalLang, lang, setLang]);

  useEffect(() => {
    if (globalTheme && globalTheme !== theme) {
      setTheme(globalTheme as any);
    }
  }, [globalTheme, theme, setTheme]);

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      ownerKeyRef.current = activeUserKey;
      sessionRestored.current = false;
      useStockStore.getState().reset();
    }
  }, [activeUserKey]);

  // ── Feature 4: Session Restore (runs on mount and user identity switch) ───
  useEffect(() => {
    if (
      hydratedUserKeyRef.current === activeUserKey &&
      (sessionRestored.current || useStockStore.getState().hasHydratedSession)
    ) {
      return;
    }
    hydratedUserKeyRef.current = activeUserKey;
    sessionRestored.current = true;
    useStockStore.getState().setHasHydratedSession(true);

    const session = loadSession();
    const profileHasSeen = financialData?.settings?.tourCompleted === true;

    if (!session) {
      if (initialSymbol) {
        const initStock = getStockByTicker(initialSymbol);
        if (initStock) {
          setSelectedStock(initStock);
        } else {
          setSelectedStock({
            ticker: initialSymbol.toUpperCase(),
            name: initialSymbol.toUpperCase(),
            nameAr: initialSymbol.toUpperCase(),
            price: 0,
            eps: 0,
            sector: "Consumer",
            currency: initialSymbol.toUpperCase().endsWith(".KW")
              ? "KWD"
              : "USD",
            exchange: "",
          });
        }
        return;
      }
      // Show welcome tour on first visit
      if (!embedded) {
        try {
          const localHasSeen =
            localStorage.getItem("hayat_stock_tour_seen") ||
            localStorage.getItem("tour_seen") ||
            localStorage.getItem("tourCompleted");
          if (!localHasSeen && !profileHasSeen) {
            setTourStep(0);
          }
        } catch (e) {}
      }
      return;
    }

    // Restore theme (do not override active LanguageContext lang or active global privacyMode)
    setTheme(session.theme);
    if (session.isPrivacy && typeof privacyMode !== "boolean") togglePrivacy();
    if (session.marginOfSafety !== 0) setMarginOfSafety(session.marginOfSafety);
    if (session.marketMode !== "normal") applyMarketMode(session.marketMode);

    // Restore stock: getStockByTicker gives us the local DB entry (name, sector, etc.)
    if (session.ticker) {
      const stock = getStockByTicker(session.ticker);
      if (stock) {
        setSelectedStock(stock);
      } else {
        // Fallback for API stocks not in local DB
        const placeholder: any = {
          ticker: session.ticker,
          name: session.ticker,
          nameAr: session.ticker,
          price: 0,
          eps: 0,
          sector: "Consumer",
          currency: "USD",
          exchange: "",
        };
        setSelectedStock(placeholder);
      }
      // Override the default assumptions with saved ones
      setAssumptions(session.assumptions);
      // Restore per-scenario Year-1 overrides
      SCENARIO_KEYS.forEach((sk) => {
        const val = session.overrideYear1[sk];
        if (val != null) setOverrideYear1(sk, val);
      });
    }

    // Toast notification: only notify user if an active stock valuation was actually restored
    if (session?.ticker) {
      setSessionToast(t("session.restored"));
      setTimeout(() => setSessionToast(null), 4000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserKey]);

  // ── Live Quote + Fundamentals Hydration on Any Stock Selection ────────────
  const hydratedTickerRef = useRef<string | null>(null);
  useEffect(() => {
    const ticker = selectedStock?.ticker;
    if (!ticker) {
      hydratedTickerRef.current = null;
      return;
    }
    const upper = ticker.toUpperCase();
    if (hydratedTickerRef.current === upper) return;
    hydratedTickerRef.current = upper;

    useStockStore.getState().setFetchingFinancials(true);
    const safetyTimer = setTimeout(() => {
      const current = useStockStore.getState().selectedStock;
      if (current && current.ticker.toUpperCase() === upper) {
        useStockStore.getState().setFetchingFinancials(false);
      }
    }, 6000);

    hydrateStockMarketData(ticker, {
      forceQuote: true,
      onQuoteReady: (quotePatch) => {
        const live = useStockStore.getState().selectedStock;
        if (live && live.ticker.toUpperCase() === upper) {
          const nextPrice = Number(quotePatch.price ?? live.price ?? 0);
          const nextEps =
            Number(quotePatch.eps ?? live.eps ?? 0) > 0
              ? Number(quotePatch.eps ?? live.eps)
              : nextPrice > 0
                ? Number((nextPrice / 20).toFixed(2))
                : 0;
          useStockStore.getState().updateSelectedStock({
            ...quotePatch,
            ...(nextEps > 0 ? { eps: nextEps } : {}),
            ...(live.name && live.name !== live.ticker && quotePatch.name
              ? { name: live.name }
              : {}),
          });
          useStockStore.getState().setFetchingFinancials(false);
        }
      },
    })
      .then((patch) => {
        const current = useStockStore.getState().selectedStock;
        if (patch && current && current.ticker.toUpperCase() === upper) {
          const resolvedPrice = Number(patch.price ?? current.price ?? 0);
          const resolvedEps =
            Number(patch.eps ?? current.eps ?? 0) > 0
              ? Number(patch.eps ?? current.eps)
              : resolvedPrice > 0
                ? Number((resolvedPrice / 20).toFixed(2))
                : 0;
          useStockStore.getState().updateSelectedStock({
            ...patch,
            ...(resolvedEps > 0 ? { eps: resolvedEps } : {}),
            ...(current.name && current.name !== current.ticker && patch.name
              ? { name: current.name }
              : {}),
          });
        }
      })
      .finally(() => {
        clearTimeout(safetyTimer);
        const current = useStockStore.getState().selectedStock;
        if (current && current.ticker.toUpperCase() === upper) {
          useStockStore.getState().setFetchingFinancials(false);
        }
      });

    return () => {
      clearTimeout(safetyTimer);
    };
  }, [selectedStock?.ticker]);

  // ── Feature 4: Session Save (debounced, 800ms after last change) ──────────
  const doSave = useCallback(() => {
    if (!activeUserKey || ownerKeyRef.current !== activeUserKey) return;
    saveSession(
      {
        ticker: selectedStock?.ticker ?? null,
        assumptions,
        overrideYear1,
        theme,
        lang,
        isPrivacy,
        marginOfSafety,
        marketMode,
        savedAt: Date.now(),
      },
      ownerKeyRef.current,
    );
  }, [
    activeUserKey,
    selectedStock,
    assumptions,
    overrideYear1,
    theme,
    lang,
    isPrivacy,
    marginOfSafety,
    marketMode,
  ]);

  const isFirstSaveRender = useRef(true);
  useEffect(() => {
    if (isFirstSaveRender.current) {
      isFirstSaveRender.current = false;
      return;
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(doSave, 800);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [doSave]);

  // ── PostMessage API (embed integration) ───────────────────────────────────
  useEffect(() => {
    if (!embedded) return;
    const handler = (event: MessageEvent) => {
      const { type } = event.data || {};
      if (type === "SET_STOCK") {
        const stock = getStockByTicker(event.data.ticker);
        if (stock) setSelectedStock(stock);
      }
      if (type === "SET_THEME") setTheme(event.data.theme);
      if (type === "SET_LANGUAGE") setLang(event.data.lang);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [embedded, setSelectedStock, setTheme, setLang]);

  // ── PostMessage: broadcast valuation result to parent ─────────────────────
  useEffect(() => {
    if (!embedded) return;
    window.parent.postMessage(
      {
        type: "VALUATION_COMPLETE",
        data: {
          estimatedPrice: Number(valuation.weightedPrice.toFixed(2)),
          upside: Number(valuation.upside.toFixed(1)),
        },
      },
      "*",
    );
  }, [embedded, valuation.weightedPrice, valuation.upside]);

  return (
    <>
      {/* ── Session Toast ─────────────────────────────────────────────────── */}
      {sessionToast && (
        <div className="session-toast" role="status" aria-live="polite">
          ✓ {sessionToast}
        </div>
      )}

      {/* ── Guided Tour overlay (Feature 3) ──────────────────────────────── */}
      <GuidedTour />

      <main
        id="valuation-content"
        className="screen-container mx-auto flex flex-col gap-6 p-6 w-full min-w-0"
        style={{ paddingBlockEnd: embedded ? undefined : "6rem" }}
      >
        <PageHeader />

        {/* ── Compare Mode (Feature 5) ────────────────────────────────────── */}
        {compareMode ? (
          <ComparisonView />
        ) : (
          <>
            <div className="animate-fade-in-up stagger-1">
              <KPIStrip />
            </div>

            {/* zIndex keeps search dropdown above later siblings */}
            <div
              className="animate-fade-in-up stagger-2 relative"
              style={{ zIndex: 100 }}
              data-tour="search"
            >
              <StockSearch />
            </div>

            {/* News feed (Feature 7): visible only when stock selected */}
            <NewsFeed />

            <div
              className="animate-fade-in-up stagger-2 relative"
              style={{ zIndex: 1 }}
            >
              <AssumptionsEditor />
            </div>

            <div
              className="animate-fade-in-up stagger-3"
              data-tour="projection"
            >
              <ProjectionSection />
            </div>

            <div className="animate-fade-in-up stagger-3" data-tour="value">
              <CalculationSection />
            </div>

            {/* Margin of Safety (Feature 9) */}
            <MarginOfSafety />

            {/* Sensitivity / What-If Table (Feature 6) */}
            <SensitivityTable />

            {/* Disclaimer */}
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.8rem",
                textAlign: "center",
              }}
            >
              {t("disclaimer")}
            </p>
          </>
        )}

        {/* Legacy tour modal (kept for backward compat; new GuidedTour replaces it) */}
        <TourModal />
      </main>
    </>
  );
};

export default StockValuationPage;
