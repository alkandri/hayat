// useFundamentals.js: loads per-ticker fundamentals (sector, analyst trend,
// valuation/profitability, dividend timing). Fires on mount as soon as there are
// tickers. Hardened hydration: if the first pass returns slowly or some US
// tickers are still missing, it retries ONLY the missing symbols (cached hits are
// skipped by the service) with backoff, so grades like MSFT fill in reliably.
// A cancelled-flag guard makes React 18 StrictMode's double-invoke safe; results
// accumulate across passes.

import { useEffect, useState } from "react";
import { fetchFundamentals } from '../services/fundamentalsService';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_PASSES = 4;

export function useFundamentals(symbols) {
  const [fundamentals, setFundamentals] = useState({});
  const [status, setStatus] = useState("idle"); // idle | loading | success | unavailable | error

  // Stable dependency: sorted, de-duped ticker string (a Set guarantees uniqueness).
  const key = [...new Set((symbols || []).map((s) => (s || "").trim()).filter(Boolean))].sort().join(",");

  useEffect(() => {
    if (!key) {
      return;
    }
    let cancelled = false;
    const ctrl = new AbortController();
    const wanted = key.split(",");
    const acc = {};

    (async () => {
      setStatus("loading");
      for (let pass = 1; pass <= MAX_PASSES && !cancelled; pass++) {
        let got = null;
        let errs = {};
        try {
          // Re-request the full set each pass; the service serves cached (already
          // resolved) tickers instantly and only re-hits the network for the ones
          // still missing: so retries are cheap and never redundant.
          const res = await fetchFundamentals(wanted, { signal: ctrl.signal });
          got = res.fundamentals || {};
          errs = res.errors || {};
        } catch (e) {
          if (e.name === "AbortError" || cancelled) return;
          break;
        }
        if (cancelled) return;

        let added = false;
        for (const sym of Object.keys(got)) {
          if (!acc[sym]) added = true;
          acc[sym] = got[sym];
        }
        if (added) setFundamentals((prev) => ({ ...prev, ...got }));

        const missing = wanted.filter((s) => !acc[s]);
        if (missing.length === 0) { setStatus("success"); return; }
        // If every requested symbol failed (e.g. 404 or endpoint unavailable), stop immediately
        const allErrored = missing.every((s) => errs[s]);
        if (allErrored && Object.keys(acc).length === 0) {
          setStatus("unavailable");
          return;
        }
        if (pass < MAX_PASSES) await sleep(500 * pass);
      }
      if (!cancelled) setStatus(Object.keys(acc).length > 0 ? "success" : "unavailable");
    })();

    return () => { cancelled = true; ctrl.abort(); };
  }, [key]);

  return { fundamentals, status: !key ? "idle" : status };
}
