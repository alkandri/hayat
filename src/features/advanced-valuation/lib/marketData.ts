import { fetchQuote } from "../../portfolios/services/quoteService";
import { fetchFundamental } from "../../portfolios/services/fundamentalsService";
import type { Stock } from "./stocks";

const inFlight = new Map<string, Promise<Partial<Stock> | null>>();

export interface DividendEvent {
  amount: number;
  date: number;
}

/**
 * Fetch live quote (/api/quote) and trailing fundamentals (/api/fundamentals)
 * in parallel for a given ticker, deduplicating concurrent requests.
 */
export async function hydrateStockMarketData(
  ticker: string,
  options: { forceQuote?: boolean } = {},
): Promise<Partial<Stock> | null> {
  const clean = (ticker || "").trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();

  const existing = inFlight.get(upper);
  if (existing && !options.forceQuote) {
    return existing;
  }

  const promise = (async (): Promise<Partial<Stock> | null> => {
    const [quoteRes, fundRes] = await Promise.allSettled([
      fetchQuote(clean, { force: options.forceQuote ?? false }),
      fetchFundamental(clean, { force: false }),
    ]);

    const quote =
      quoteRes.status === "fulfilled" && !quoteRes.value.error
        ? (quoteRes.value.quote as Record<string, any> | null)
        : null;
    const fundamental =
      fundRes.status === "fulfilled" && !fundRes.value.error
        ? (fundRes.value.fundamental as Record<string, any> | null)
        : null;

    if (!quote && !fundamental) {
      return null;
    }

    const patch: Partial<Stock> = {};

    const rawQuotePrice =
      quote?.price != null
        ? Number(quote.price)
        : quote?.regularMarketPrice != null
          ? Number(quote.regularMarketPrice)
          : NaN;
    const rawFundPrice =
      fundamental?.price != null ? Number(fundamental.price) : NaN;

    const livePrice =
      Number.isFinite(rawQuotePrice) && rawQuotePrice > 0
        ? rawQuotePrice
        : Number.isFinite(rawFundPrice) && rawFundPrice > 0
          ? rawFundPrice
          : undefined;

    if (livePrice !== undefined) {
      patch.price = livePrice;
    }

    const liveCurrency =
      typeof quote?.currency === "string" && quote.currency
        ? quote.currency
        : typeof fundamental?.currency === "string" && fundamental.currency
          ? fundamental.currency
          : undefined;
    if (liveCurrency) {
      patch.currency = liveCurrency;
    }

    if (
      quote?.previousClose != null &&
      Number.isFinite(Number(quote.previousClose)) &&
      Number(quote.previousClose) > 0
    ) {
      patch.previousClose = Number(quote.previousClose);
    }

    if (
      quote?.changePercent != null &&
      Number.isFinite(Number(quote.changePercent))
    ) {
      patch.changePercent = Number(quote.changePercent);
    }

    if (typeof quote?.marketState === "string" && quote.marketState) {
      patch.marketState = quote.marketState;
    }

    if (
      typeof quote?.epsTrailingTwelveMonths === "number" &&
      quote.epsTrailingTwelveMonths > 0
    ) {
      patch.eps = quote.epsTrailingTwelveMonths;
    }

    const liveName =
      typeof quote?.name === "string" && quote.name
        ? quote.name
        : typeof quote?.shortName === "string" && quote.shortName
          ? quote.shortName
          : undefined;
    if (liveName) {
      patch.name = liveName;
    }

    if (typeof quote?.exchange === "string" && quote.exchange) {
      patch.exchange = quote.exchange;
    }

    if (fundamental) {
      if (
        fundamental.ttmDividend != null &&
        Number.isFinite(Number(fundamental.ttmDividend)) &&
        Number(fundamental.ttmDividend) >= 0
      ) {
        const ttmDiv = Number(fundamental.ttmDividend);
        patch.ttmDividend = ttmDiv;
        if (livePrice && livePrice > 0) {
          patch.dividendYieldPct = Number(
            ((ttmDiv / livePrice) * 100).toFixed(4),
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
        patch.dividends = fundamental.dividends;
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
