// useQuotes.js: fetches live asset quotes + required FX pairs, with manual and
// optional auto-refresh. Derives the set of FX symbols from the assets' currencies
// vs. each portfolio's base currency.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchQuotes } from '../services/quoteService';
import { fxSymbol } from '../utils/finance';
import { BASE_CURRENCIES } from "../data/seed";

const DEFAULT_BENCHMARKS = ["SPY", "^KWSE"];

function lookupQuoteEntry(map, rawTicker) {
  if (!map || !rawTicker) return null;
  if (map[rawTicker]) return map[rawTicker];
  const trimmed = String(rawTicker).trim();
  if (map[trimmed]) return map[trimmed];
  const upper = trimmed.toUpperCase();
  return map[upper] || map[`${upper}.KW`] || null;
}

// Build the list of FX pairs needed to convert every asset currency to every
// base currency in use. We can't know an asset's true currency until quoted, so
// we seed from the transaction-declared currency and refine after the first fetch.
function deriveFxSymbols(portfolios, transactions, quotes) {
  const bases = new Set(portfolios.map((p) => p.baseCurrency));
  const assetCcys = new Set();
  for (const t of transactions) {
    const q = lookupQuoteEntry(quotes, t.ticker);
    assetCcys.add((q && q.currency) || t.currency);
  }
  const pairs = new Set();
  for (const base of bases) {
    for (const ccy of assetCcys) {
      if (ccy && base && ccy !== base) pairs.add(fxSymbol(ccy, base));
    }
  }
  // Base -> every selectable display currency, so switching the global currency
  // dropdown (incl. currencies that aren't a portfolio base) always has a live
  // cross-rate to convert with instead of falling back to a flat 1:1.
  const displayCcys = new Set([...bases, ...BASE_CURRENCIES]);
  for (const base of bases) {
    for (const disp of displayCcys) {
      if (base && disp && base !== disp) pairs.add(fxSymbol(base, disp));
    }
  }
  return [...pairs];
}

export async function resolvePortfolioQuotes({
  portfolios = [],
  transactions = [],
  benchmarks = DEFAULT_BENCHMARKS,
  force = true,
  signal,
  onAssetQuotesReady,
}) {
  const assetSymbols = [...new Set(transactions.map((t) => t.ticker).filter(Boolean))];
  if (assetSymbols.length === 0 && benchmarks.length === 0) {
    return {
      aborted: false,
      assetMap: {},
      benchMap: {},
      fxMap: {},
      errors: {},
      hasRealAssetQuote: false,
      hasLiveNonFallback: false,
    };
  }

  // First pass: assets + benchmarks. FX depends on resolved currencies.
  const { quotes: aQ, errors: aErr } = await fetchQuotes(
    [...assetSymbols, ...benchmarks],
    { force, signal }
  );
  if (signal && signal.aborted) {
    return { aborted: true };
  }

  const upperIndex = {};
  for (const [sym, q] of Object.entries(aQ)) {
    upperIndex[sym] = q;
    upperIndex[String(sym).trim().toUpperCase()] = q;
  }

  const assetMap = {};
  const benchMap = {};
  for (const bSym of benchmarks) {
    const hit = lookupQuoteEntry(upperIndex, bSym);
    if (hit) benchMap[bSym] = hit;
  }
  for (const aSym of assetSymbols) {
    const hit = lookupQuoteEntry(upperIndex, aSym);
    if (hit) {
      assetMap[aSym] = hit;
      if (hit.symbol) assetMap[hit.symbol] = hit;
    }
  }

  const hasRealAssetQuote =
    assetSymbols.length > 0
      ? assetSymbols.some((sym) => assetMap[sym] && assetMap[sym].price != null && !assetMap[sym].synthetic)
      : Object.values(aQ).some((q) => q && q.price != null && !q.synthetic);

  const hasLiveNonFallback =
    assetSymbols.length > 0
      ? assetSymbols.some(
          (sym) =>
            assetMap[sym] &&
            assetMap[sym].price != null &&
            !assetMap[sym].synthetic &&
            !assetMap[sym].historicalFallback
        )
      : Object.values(aQ).some(
          (q) => q && q.price != null && !q.synthetic && !q.historicalFallback
        );

  // Q2 Fix: Commit Pass-1 asset & benchmark quotes immediately so a Pass-2 FX
  // timeout or error can NEVER discard valid HTTP-200 asset quotes ("0 live prices" bug).
  if (typeof onAssetQuotesReady === "function") {
    onAssetQuotesReady({ assetMap, benchMap, errors: aErr });
  }

  // Second pass: FX pairs now that currencies are known (isolated in its own try/catch).
  const fxSyms = deriveFxSymbols(portfolios, transactions, assetMap);
  let fxMap = {};
  if (fxSyms.length && hasRealAssetQuote) {
    try {
      const { quotes: fQ } = await fetchQuotes(fxSyms, {
        force,
        signal,
      });
      if (signal && signal.aborted) {
        return { aborted: true };
      }
      fxMap = fQ;
    } catch (fxErr) {
      if (fxErr?.name === "AbortError" && signal?.aborted) {
        return { aborted: true };
      }
    }
  }

  return {
    aborted: Boolean(signal && signal.aborted),
    assetMap,
    benchMap,
    fxMap,
    errors: aErr,
    hasRealAssetQuote,
    hasLiveNonFallback,
  };
}

export function useQuotes(portfolios, transactions, options = {}) {
  const { autoRefreshMs = 0, benchmarks = DEFAULT_BENCHMARKS } = options;
  const [quotes, setQuotes] = useState({});
  const [fxQuotes, setFxQuotes] = useState({});
  const [benchmarkQuotes, setBenchmarkQuotes] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading | success | unavailable | error
  const [errors, setErrors] = useState({});
  const [lastUpdated, setLastUpdated] = useState(null);
  const abortRef = useRef(null);

  const assetSymbols = useMemo(
    () => [...new Set(transactions.map((t) => t.ticker).filter(Boolean))],
    [transactions]
  );

  const refresh = useCallback(
    async (force = true) => {
      if (assetSymbols.length === 0 && benchmarks.length === 0) {
        setStatus("unavailable");
        return;
      }
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStatus("loading");
      try {
        const res = await resolvePortfolioQuotes({
          portfolios,
          transactions,
          benchmarks,
          force,
          signal: ctrl.signal,
          onAssetQuotesReady: ({ assetMap, benchMap, errors: aErr }) => {
            if (ctrl.signal.aborted || abortRef.current !== ctrl) return;
            setQuotes(assetMap);
            setBenchmarkQuotes(benchMap);
            setErrors(aErr);
          },
        });
        if (res.aborted || ctrl.signal.aborted || abortRef.current !== ctrl) return;

        if (res.fxMap && Object.keys(res.fxMap).length > 0) {
          setFxQuotes(res.fxMap);
        }

        if (!res.hasRealAssetQuote || !res.hasLiveNonFallback) {
          setStatus("unavailable");
        } else {
          setLastUpdated(new Date());
          setStatus("success");
        }
      } catch (e) {
        if (e.name === "AbortError" || ctrl.signal.aborted || abortRef.current !== ctrl) return;
        setStatus("unavailable");
        setErrors((prev) => ({ ...prev, _global: String(e.message || e) }));
      }
    },
    [assetSymbols, benchmarks, portfolios, transactions]
  );

  // Initial + dependency-driven fetch.
  useEffect(() => {
    refresh(false);
    return () => abortRef.current && abortRef.current.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetSymbols.join(",")]);

  // Optional auto-refresh.
  useEffect(() => {
    if (!autoRefreshMs) return;
    const id = setInterval(() => refresh(true), autoRefreshMs);
    return () => clearInterval(id);
  }, [autoRefreshMs, refresh]);

  return {
    quotes,
    fxQuotes,
    benchmarkQuotes,
    status,
    errors,
    lastUpdated,
    refresh,
  };
}
