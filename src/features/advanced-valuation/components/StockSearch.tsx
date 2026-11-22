// @ts-nocheck
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { getStockByTicker, searchStocks, type Stock } from "../lib/stocks";
import { hydrateStockMarketData } from "../lib/marketData";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { GlassPanel } from "./ui/GlassPanel";
import { FinValue } from "./ui/FinValue";
import { formatCurrency } from "../lib/formatter";

interface ApiSearchResult {
  ticker: string;
  name: string;
}

/** Guess currency from ticker suffix for API-found stocks */
function guessCurrency(ticker: string): string {
  const t = ticker.toUpperCase();
  if (t.endsWith(".SR")) return "SAR";
  if (t.endsWith(".KW")) return "KWD";
  if (t.endsWith(".AE")) return "AED";
  return "USD";
}

/**
 * Hybrid stock search:
 *  1. Local mock array → INSTANT results (always available, has Arabic names)
 *  2. Finnhub API (/api/search-stocks) → additional worldwide results, 400ms debounce
 *  3. On selection → store gets local data immediately, then /api/fetch-financials
 *     updates price/EPS/currency with REAL market data (falls back to local on error).
 */
export const StockSearch: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const setSelectedStock = useStockStore((s: any) => s.setSelectedStock);
  const updateSelectedStock = useStockStore((s: any) => s.updateSelectedStock);
  const fetchingFinancials = useStockStore((s: any) => s.fetchingFinancials);
  const setFetchingFinancials = useStockStore(
    (s: any) => s.setFetchingFinancials,
  );

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [apiResults, setApiResults] = useState<ApiSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 1) Local results: instant, no delay
  const localResults = useMemo(
    () => (query.trim().length >= 1 ? searchStocks(query) : []),
    [query],
  );

  // 2) API results: 400ms debounce
  const debouncedQuery = useDebouncedValue(query, 400);
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 1) {
      setApiResults([]);
      setSearchLoading(false);
      setApiError(null);
      return;
    }
    const controller = new AbortController();
    setSearchLoading(true);
    setApiError(null);
    fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { results: [] }))
      .then((data) => {
        if (data.degraded) {
          setApiError(
            lang === "ar"
              ? "تعذّر البحث عن الرمز حاليًا. حاول مرة أخرى أو أدخل الرمز يدويًا."
              : "Search is currently unavailable. Please try again or enter the symbol manually.",
          );
        }
        const mappedResults = Array.isArray(data?.results)
          ? data.results.map((r: any) => ({
              ...r,
              ticker: r.symbol || r.ticker || "",
              name:
                r.shortname ||
                r.longname ||
                r.name ||
                r.symbol ||
                r.ticker ||
                "",
            }))
          : [];
        setApiResults(mappedResults);
      })
      .catch(() => setApiResults([]))
      .finally(() => setSearchLoading(false));
    return () => controller.abort();
  }, [debouncedQuery, lang]);

  // 3) Merge: local first, then API, dedupe by UPPERCASE ticker
  const merged = useMemo(() => {
    const seen = new Set(localResults.map((s: any) => s.ticker.toUpperCase()));
    const extra = apiResults.filter(
      (r) => r?.ticker && !seen.has(r.ticker.toUpperCase()),
    );
    return { local: localResults, api: extra };
  }, [localResults, apiResults]);

  const showDropdown = open && query.trim().length >= 1;

  // Close dropdown on outside click
  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  // Fetch REAL price/EPS/fundamentals for the selected ticker; keep fallback data on failure
  const fetchFinancials = async (ticker: string) => {
    const targetUpper = ticker.toUpperCase();
    setFetchingFinancials(true);
    try {
      const patch = await hydrateStockMarketData(ticker, {
        forceQuote: true,
        onQuoteReady: (quotePatch) => {
          const live = useStockStore.getState().selectedStock;
          if (!live || live.ticker.toUpperCase() !== targetUpper) return;
          const nextPrice = Number(quotePatch.price ?? live.price ?? 0);
          const nextEps =
            Number(quotePatch.eps ?? live.eps ?? 0) > 0
              ? Number(quotePatch.eps ?? live.eps)
              : nextPrice > 0
                ? Number((nextPrice / 20).toFixed(2))
                : 0;
          updateSelectedStock({
            ...quotePatch,
            ...(nextEps > 0 ? { eps: nextEps } : {}),
            ...(live.name && live.name !== live.ticker && quotePatch.name
              ? { name: live.name }
              : {}),
          });
          setFetchingFinancials(false);
        },
      });
      if (!patch) {
        const current = useStockStore.getState().selectedStock;
        if (
          current &&
          current.ticker.toUpperCase() === targetUpper &&
          !(current.price > 0)
        ) {
          setSelectedStock(null);
          setQuery(targetUpper);
          setOpen(true);
          setApiError(
            lang === "ar"
              ? "هذا الرمز غير متوفر حالياً"
              : "This symbol is not currently available",
          );
        }
        return;
      }
      // Ignore stale responses if the user switched stocks meanwhile
      const current = useStockStore.getState().selectedStock;
      if (!current || current.ticker.toUpperCase() !== targetUpper) return;
      const resolvedPrice = Number(patch.price ?? current.price ?? 0);
      const resolvedEps =
        Number(patch.eps ?? current.eps ?? 0) > 0
          ? Number(patch.eps ?? current.eps)
          : resolvedPrice > 0
            ? Number((resolvedPrice / 20).toFixed(2))
            : 0;
      updateSelectedStock({
        ...patch,
        ...(resolvedEps > 0 ? { eps: resolvedEps } : {}),
        ...(current.name && current.name !== current.ticker && patch.name
          ? { name: current.name }
          : {}),
      });
    } catch {
      // API down → local/fallback data stays in place
    } finally {
      const current = useStockStore.getState().selectedStock;
      if (current && current.ticker.toUpperCase() === targetUpper) {
        setFetchingFinancials(false);
      }
    }
  };

  // Select local stock: full data immediately, then refresh with real data
  const selectLocal = (stock: Stock) => {
    setSelectedStock(stock);
    setQuery("");
    setOpen(false);
    void fetchFinancials(stock.ticker);
  };

  // Select API-found stock: prefer curated catalog entry if available, otherwise minimal placeholder + live hydration
  const selectApi = (result: ApiSearchResult) => {
    const known = getStockByTicker(result.ticker);
    if (known) {
      selectLocal(known);
      return;
    }
    const placeholder: Stock = {
      ticker: result.ticker,
      name: result.name,
      nameAr: result.name,
      price: 0,
      eps: 0,
      sector: "Consumer", // unknown sector → Consumer defaults (safe fallback)
      currency: guessCurrency(result.ticker),
      exchange: "",
    };
    setSelectedStock(placeholder);
    setQuery("");
    setOpen(false);
    void fetchFinancials(result.ticker);
  };

  const manualTickerCandidate = useMemo(() => {
    const trimmed = query.trim().toUpperCase();
    return /^[A-Z0-9.^=-]{1,12}$/.test(trimmed) ? trimmed : null;
  }, [query]);

  const itemStyle: React.CSSProperties = {
    background: "transparent",
    border: "none",
    borderRadius: "var(--md-sys-shape-corner-medium)",
    cursor: "pointer",
    transition: "var(--transition-smooth)",
    color: "var(--text-primary)",
    fontFamily: "inherit",
    fontSize: "0.95rem",
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      style={{ zIndex: 100 }}
      data-tour="search"
    >
      <div className="relative">
        {/* Search icon: inline-start side */}
        <span
          aria-hidden
          className="absolute top-1/2 -translate-y-1/2 start-4"
          style={{ color: "var(--text-muted)", pointerEvents: "none" }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </span>
        <input
          className="input-field ps-12"
          placeholder={t("searchPlaceholder")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (merged.local.length > 0) {
                e.preventDefault();
                selectLocal(merged.local[0]);
              } else if (merged.api.length > 0) {
                e.preventDefault();
                selectApi(merged.api[0]);
              } else if (apiError && manualTickerCandidate) {
                e.preventDefault();
                selectApi({
                  ticker: manualTickerCandidate,
                  name: manualTickerCandidate,
                });
              }
            }
          }}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="stock-search-list"
          aria-label={t("searchPlaceholder")}
        />
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <GlassPanel
          id="stock-search-list"
          className="absolute mt-2 w-full max-h-80 overflow-y-auto p-2 start-0"
          style={{ zIndex: 200 }}
          role="listbox"
        >
          {merged.local.length === 0 &&
            merged.api.length === 0 &&
            !searchLoading &&
            !apiError && (
              <div className="p-3" style={{ color: "var(--text-muted)" }}>
                {t(
                  "symbolNotAvailable",
                  "This symbol is not currently available",
                )}
              </div>
            )}

          {apiError && !searchLoading && (
            <div className="flex flex-col gap-1">
              <div
                className="p-3 text-sm"
                style={{ color: "var(--error, #e57373)" }}
              >
                {apiError}
              </div>
              {manualTickerCandidate &&
                merged.local.length === 0 &&
                merged.api.length === 0 && (
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    data-testid="manual-symbol-lookup-btn"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      selectApi({
                        ticker: manualTickerCandidate,
                        name: manualTickerCandidate,
                      })
                    }
                    className="w-full text-start p-3 flex items-center justify-between gap-3"
                    style={itemStyle}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="fin font-bold"
                        dir="ltr"
                        style={{ color: "var(--accent-make)" }}
                      >
                        {manualTickerCandidate}
                      </span>
                      <span>
                        {lang === "ar"
                          ? "جلب بيانات الرمز يدوياً عبر التسعير المباشر"
                          : "Load symbol directly via live quote"}
                      </span>
                    </span>
                  </button>
                )}
            </div>
          )}

          {/* Local results: instant */}
          {merged.local.map((stock) => (
            <button
              key={stock.ticker}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectLocal(stock)}
              className="w-full text-start p-3 flex items-center justify-between gap-3"
              style={itemStyle}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "var(--bg-hover)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <span className="flex items-center gap-3">
                <span
                  className="fin font-bold"
                  dir="ltr"
                  style={{ color: "var(--accent-make)" }}
                >
                  {stock.ticker}
                </span>
                <span>{lang === "ar" ? stock.nameAr : stock.name}</span>
              </span>
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                {stock.sector}
              </span>
            </button>
          ))}

          {/* API results: after local */}
          {merged.api.map((result) => (
            <button
              key={result.ticker}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectApi(result)}
              className="w-full text-start p-3 flex items-center justify-between gap-3"
              style={itemStyle}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "var(--bg-hover)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              <span className="flex items-center gap-3">
                <span
                  className="fin font-bold"
                  dir="ltr"
                  style={{ color: "var(--accent-make)" }}
                >
                  {result.ticker}
                </span>
                <span>{result.name}</span>
              </span>
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                API
              </span>
            </button>
          ))}

          {/* Loading spinner at the bottom while API is fetching */}
          {searchLoading && (
            <div
              className="flex items-center gap-2 p-3"
              style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
            >
              <span className="inline-spinner" aria-hidden />
              {t("searching")}
            </div>
          )}
        </GlassPanel>
      )}

      {/* Selected stock info */}
      {selectedStock && (
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          <span className="font-bold" style={{ color: "var(--accent-make)" }}>
            {lang === "ar" ? selectedStock.nameAr : selectedStock.name}
          </span>
          <FinValue value={selectedStock.ticker} className="font-bold" />
          <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            {selectedStock.sector} ·{" "}
            <FinValue
              value={formatCurrency(
                selectedStock.price,
                selectedStock.currency,
              )}
              privacy
            />
            {typeof selectedStock.ttmDividend === "number" &&
              selectedStock.ttmDividend > 0 && (
                <>
                  {" · "}
                  {t("ttmDividend")}:{" "}
                  <FinValue
                    value={formatCurrency(
                      selectedStock.ttmDividend,
                      selectedStock.currency,
                    )}
                    privacy
                  />
                </>
              )}
          </span>
          {/* Earnings ↗ external link */}
          <a
            href={`https://finance.yahoo.com/quote/${encodeURIComponent(selectedStock.ticker)}/financials`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "var(--accent-make)",
              fontSize: "0.85rem",
              textDecoration: "underline",
              fontWeight: 600,
            }}
          >
            {t("earnings")} ↗
          </a>
          {fetchingFinancials && !(selectedStock.price > 0) ? (
            <span
              className="flex items-center gap-2"
              style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
            >
              <span className="inline-spinner" aria-hidden />
              {t("loadingMarketData")}
            </span>
          ) : (
            (selectedStock.changePercent == null ||
              (selectedStock as any).historicalFallback) && (
              <span
                style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}
                data-testid="valuation-price-status"
              >
                {t("historicalPricesOnly")}
              </span>
            )
          )}
          <button
            type="button"
            onClick={() => setSelectedStock(null)}
            className="btn btn-secondary"
            style={{
              padding: "0.25rem 0.9rem",
              fontSize: "0.8rem",
              width: "auto",
            }}
          >
            {t("clear")}
          </button>
        </div>
      )}
    </div>
  );
};
