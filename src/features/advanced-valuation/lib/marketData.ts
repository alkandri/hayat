import { fetchQuote } from "../../portfolios/services/quoteService";
import { fetchFundamental } from "../../portfolios/services/fundamentalsService";
import type { Stock } from "./stocks";

const inFlight = new Map<string, Promise<Partial<Stock> | null>>();

export interface DividendEvent {
  amount: number;
  date: number;
}

export interface HydrateMarketOptions {
  forceQuote?: boolean;
  onQuoteReady?: (quotePatch: Partial<Stock>) => void;
}

function extractQuotePatch(
  quote: Record<string, unknown> | null,
): Partial<Stock> {
  if (!quote) return {};
  const patch: Partial<Stock> = {};

  const rawQuotePrice =
    quote.price != null
      ? Number(quote.price)
      : quote.regularMarketPrice != null
        ? Number(quote.regularMarketPrice)
        : NaN;

  if (Number.isFinite(rawQuotePrice) && rawQuotePrice > 0) {
    patch.price = rawQuotePrice;
  }

  if (typeof quote.currency === "string" && quote.currency) {
    patch.currency = quote.currency;
  }

  if (
    quote.previousClose != null &&
    Number.isFinite(Number(quote.previousClose)) &&
    Number(quote.previousClose) > 0
  ) {
    patch.previousClose = Number(quote.previousClose);
  }

  if (
    quote.changePercent != null &&
    Number.isFinite(Number(quote.changePercent))
  ) {
    patch.changePercent = Number(quote.changePercent);
  }

  if (typeof quote.marketState === "string" && quote.marketState) {
    patch.marketState = quote.marketState;
  }

  if (
    typeof quote.epsTrailingTwelveMonths === "number" &&
    quote.epsTrailingTwelveMonths > 0
  ) {
    patch.eps = quote.epsTrailingTwelveMonths;
  }

  const liveName =
    typeof quote.name === "string" && quote.name
      ? quote.name
      : typeof quote.shortName === "string" && quote.shortName
        ? quote.shortName
        : undefined;
  if (liveName) {
    patch.name = liveName;
  }

  if (typeof quote.exchange === "string" && quote.exchange) {
    patch.exchange = quote.exchange;
  }

  if (quote.historicalFallback === true) {
    (patch as Record<string, unknown>).historicalFallback = true;
  }

  return patch;
}

/**
 * Fetch live quote (/api/quote) and trailing fundamentals (/api/fundamentals)
 * in parallel for a given ticker. Applies `onQuoteReady` immediately when
 * `/api/quote` resolves so UI price never waits on slower fundamentals I/O.
 */
export async function hydrateStockMarketData(
  ticker: string,
  options: HydrateMarketOptions = {},
): Promise<Partial<Stock> | null> {
  const clean = (ticker || "").trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();

  const existing = inFlight.get(upper);
  if (existing && !options.forceQuote && !options.onQuoteReady) {
    return existing;
  }

  const promise = (async (): Promise<Partial<Stock> | null> => {
    const quotePromise = fetchQuote(clean, {
      force: options.forceQuote ?? true,
    }).then((res) => {
      const q =
        !res.error && res.quote ? (res.quote as Record<string, unknown>) : null;
      const qPatch = extractQuotePatch(q);
      if (options.onQuoteReady && Object.keys(qPatch).length > 0) {
        options.onQuoteReady(qPatch);
      }
      return { q, qPatch };
    });

    const [quoteRes, fundRes] = await Promise.allSettled([
      quotePromise,
      fetchFundamental(clean, { force: false }),
    ]);

    const qPatch = quoteRes.status === "fulfilled" ? quoteRes.value.qPatch : {};
    const fundamental =
      fundRes.status === "fulfilled" && !fundRes.value.error
        ? (fundRes.value.fundamental as Record<string, unknown> | null)
        : null;

    if (Object.keys(qPatch).length === 0 && !fundamental) {
      return null;
    }

    const patch: Partial<Stock> = { ...qPatch };

    if (fundamental) {
      const rawFundPrice =
        fundamental.price != null ? Number(fundamental.price) : NaN;
      if (
        patch.price === undefined &&
        Number.isFinite(rawFundPrice) &&
        rawFundPrice > 0
      ) {
        patch.price = rawFundPrice;
      }

      if (
        !patch.currency &&
        typeof fundamental.currency === "string" &&
        fundamental.currency
      ) {
        patch.currency = fundamental.currency;
      }

      const effectivePrice = patch.price;
      if (
        fundamental.ttmDividend != null &&
        Number.isFinite(Number(fundamental.ttmDividend)) &&
        Number(fundamental.ttmDividend) >= 0
      ) {
        const ttmDiv = Number(fundamental.ttmDividend);
        patch.ttmDividend = ttmDiv;
        if (effectivePrice && effectivePrice > 0) {
          patch.dividendYieldPct = Number(
            ((ttmDiv / effectivePrice) * 100).toFixed(4),
          );
        } else if (
          fundamental.dividendYieldPct != null &&
          Number.isFinite(Number(fundamental.dividendYieldPct))
        ) {
          patch.dividendYieldPct = Number(fundamental.dividendYieldPct);
        } else {
          patch.dividendYieldPct = 0;
        }
      } else if (
        fundamental.dividendYieldPct != null &&
        Number.isFinite(Number(fundamental.dividendYieldPct))
      ) {
        patch.dividendYieldPct = Number(fundamental.dividendYieldPct);
      }

      if (Array.isArray(fundamental.dividends)) {
        patch.dividends = fundamental.dividends as DividendEvent[];
      }
    }

    return Object.keys(patch).length > 0 ? patch : null;
  })();

  inFlight.set(upper, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(upper);
  }
}
