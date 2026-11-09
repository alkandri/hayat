import { KW_BASE_SET, DEAD_KW_SYMBOLS, resolveKuwaitiQuery } from './kuwaitTickers.js';

export const KW_INDEX_ALIASES = new Set(['^KWSE', 'KWSE', 'BKA', '^BKA']);

export const KW_INDEX_BASKET = ['KFH.KW', 'NBK.KW', 'ZAIN.KW', 'BOUBYAN.KW', 'GBK.KW'];

export const CURATED_STOCK_CATALOG = {
  'KFH.KW': { name: 'Kuwait Finance House', price: 0.78, previousClose: 0.775, currency: 'KWD', sector: 'Financial Services', industry: 'Islamic Banking', ttmDividend: 0.039, trailingPE: 16.2, forwardPE: 15.1, returnOnEquity: 0.145, payoutRatio: 0.52 },
  'NBK.KW': { name: 'National Bank of Kuwait', price: 0.92, previousClose: 0.914, currency: 'KWD', sector: 'Financial Services', industry: 'Commercial Banking', ttmDividend: 0.035, trailingPE: 13.8, forwardPE: 13.0, returnOnEquity: 0.152, payoutRatio: 0.48 },
  'ZAIN.KW': { name: 'Mobile Telecommunications Co. (Zain)', price: 0.49, previousClose: 0.487, currency: 'KWD', sector: 'Communication Services', industry: 'Telecom Services', ttmDividend: 0.035, trailingPE: 11.4, forwardPE: 10.8, returnOnEquity: 0.168, payoutRatio: 0.71 },
  'BOUBYAN.KW': { name: 'Boubyan Bank', price: 0.59, previousClose: 0.586, currency: 'KWD', sector: 'Financial Services', industry: 'Islamic Banking', ttmDividend: 0.012, trailingPE: 24.5, forwardPE: 21.8, returnOnEquity: 0.105, payoutRatio: 0.42 },
  'GBK.KW': { name: 'Gulf Bank', price: 0.31, previousClose: 0.308, currency: 'KWD', sector: 'Financial Services', industry: 'Commercial Banking', ttmDividend: 0.012, trailingPE: 14.9, forwardPE: 13.7, returnOnEquity: 0.098, payoutRatio: 0.50 },
  'BURG.KW': { name: 'Burgan Bank', price: 0.195, previousClose: 0.193, currency: 'KWD', sector: 'Financial Services', industry: 'Commercial Banking', ttmDividend: 0.008, trailingPE: 15.6, forwardPE: 14.2, returnOnEquity: 0.075, payoutRatio: 0.45 },
  'MABANEE.KW': { name: 'Mabanee Company', price: 0.84, previousClose: 0.835, currency: 'KWD', sector: 'Real Estate', industry: 'Real Estate Development', ttmDividend: 0.014, trailingPE: 17.8, forwardPE: 16.4, returnOnEquity: 0.112, payoutRatio: 0.30 },
  'KIB.KW': { name: 'Kuwait International Bank', price: 0.185, previousClose: 0.184, currency: 'KWD', sector: 'Financial Services', industry: 'Islamic Banking', ttmDividend: 0.005, trailingPE: 16.0, forwardPE: 14.8, returnOnEquity: 0.068, payoutRatio: 0.40 },
  'ABK.KW': { name: 'Al Ahli Bank of Kuwait', price: 0.29, previousClose: 0.288, currency: 'KWD', sector: 'Financial Services', industry: 'Commercial Banking', ttmDividend: 0.009, trailingPE: 14.2, forwardPE: 13.5, returnOnEquity: 0.084, payoutRatio: 0.44 },
  'CBK.KW': { name: 'Commercial Bank of Kuwait', price: 0.52, previousClose: 0.518, currency: 'KWD', sector: 'Financial Services', industry: 'Commercial Banking', ttmDividend: 0.035, trailingPE: 10.5, forwardPE: 10.1, returnOnEquity: 0.148, payoutRatio: 0.65 },
  'STC.KW': { name: 'Kuwait Telecommunications Co. (stc)', price: 0.56, previousClose: 0.556, currency: 'KWD', sector: 'Communication Services', industry: 'Telecom Services', ttmDividend: 0.035, trailingPE: 16.8, forwardPE: 15.9, returnOnEquity: 0.138, payoutRatio: 0.82 },
  'OOREDOO.KW': { name: 'Ooredoo Kuwait', price: 1.08, previousClose: 1.07, currency: 'KWD', sector: 'Communication Services', industry: 'Telecom Services', ttmDividend: 0.07, trailingPE: 11.2, forwardPE: 10.6, returnOnEquity: 0.125, payoutRatio: 0.68 },
  'JAZEERA.KW': { name: 'Jazeera Airways', price: 1.02, previousClose: 1.01, currency: 'KWD', sector: 'Industrials', industry: 'Airlines', ttmDividend: 0.028, trailingPE: 18.4, forwardPE: 15.2, returnOnEquity: 0.24, payoutRatio: 0.50 },
  'MEZZAN.KW': { name: 'Mezzan Holding', price: 0.91, previousClose: 0.902, currency: 'KWD', sector: 'Consumer Defensive', industry: 'Packaged Foods', ttmDividend: 0.02, trailingPE: 19.5, forwardPE: 17.8, returnOnEquity: 0.118, payoutRatio: 0.45 },
  'ALIMTIAZ.KW': { name: 'Al Imtiaz Investment Group', price: 0.062, previousClose: 0.061, currency: 'KWD', sector: 'Financial Services', industry: 'Asset Management', ttmDividend: 0, trailingPE: 14.0, forwardPE: 12.8, returnOnEquity: 0.05, payoutRatio: 0 },
  'HUMANSOFT.KW': { name: 'Humansoft Holding', price: 2.65, previousClose: 2.63, currency: 'KWD', sector: 'Consumer Defensive', industry: 'Education & Training', ttmDividend: 0.35, trailingPE: 8.6, forwardPE: 8.4, returnOnEquity: 0.34, payoutRatio: 0.85 },
  'NIND.KW': { name: 'National Industries Group', price: 0.24, previousClose: 0.238, currency: 'KWD', sector: 'Industrials', industry: 'Conglomerates', ttmDividend: 0.005, trailingPE: 13.4, forwardPE: 12.5, returnOnEquity: 0.082, payoutRatio: 0.35 },
  'KPROJ.KW': { name: 'KIPCO', price: 0.105, previousClose: 0.104, currency: 'KWD', sector: 'Financial Services', industry: 'Diversified Financials', ttmDividend: 0, trailingPE: 15.0, forwardPE: 13.5, returnOnEquity: 0.048, payoutRatio: 0 },
  AAPL: { name: 'Apple Inc.', price: 213.25, previousClose: 211.10, currency: 'USD', sector: 'Technology', industry: 'Consumer Electronics', ttmDividend: 1.0, trailingPE: 25.8, forwardPE: 24.1, returnOnEquity: 1.45, payoutRatio: 0.15, recommendationKey: 'buy', recommendationMean: 2.0, analyst: { strongBuy: 14, buy: 20, hold: 10, sell: 2, strongSell: 0 } },
  MSFT: { name: 'Microsoft Corp.', price: 468.50, previousClose: 464.20, currency: 'USD', sector: 'Technology', industry: 'Software', ttmDividend: 3.0, trailingPE: 27.9, forwardPE: 25.4, returnOnEquity: 0.36, payoutRatio: 0.24, recommendationKey: 'strong_buy', recommendationMean: 1.6, analyst: { strongBuy: 24, buy: 26, hold: 4, sell: 0, strongSell: 0 } },
  GOOGL: { name: 'Alphabet Inc.', price: 178.30, previousClose: 176.80, currency: 'USD', sector: 'Communication Services', industry: 'Internet Content & Information', ttmDividend: 0.80, trailingPE: 23.2, forwardPE: 20.5, returnOnEquity: 0.31, payoutRatio: 0.11, recommendationKey: 'buy', recommendationMean: 1.8, analyst: { strongBuy: 18, buy: 25, hold: 8, sell: 0, strongSell: 0 } },
  AMZN: { name: 'Amazon.com Inc.', price: 198.60, previousClose: 196.40, currency: 'USD', sector: 'Consumer Cyclical', industry: 'Internet Retail', ttmDividend: 0, trailingPE: 23.7, forwardPE: 21.2, returnOnEquity: 0.22, payoutRatio: 0, recommendationKey: 'strong_buy', recommendationMean: 1.7, analyst: { strongBuy: 22, buy: 30, hold: 3, sell: 0, strongSell: 0 } },
  NVDA: { name: 'NVIDIA Corp.', price: 132.80, previousClose: 130.50, currency: 'USD', sector: 'Technology', industry: 'Semiconductors', ttmDividend: 0.04, trailingPE: 35.4, forwardPE: 26.8, returnOnEquity: 0.91, payoutRatio: 0.01, recommendationKey: 'strong_buy', recommendationMean: 1.5, analyst: { strongBuy: 28, buy: 24, hold: 4, sell: 0, strongSell: 0 } },
  META: { name: 'Meta Platforms Inc.', price: 538.20, previousClose: 533.00, currency: 'USD', sector: 'Communication Services', industry: 'Internet Content & Information', ttmDividend: 2.0, trailingPE: 24.1, forwardPE: 21.0, returnOnEquity: 0.35, payoutRatio: 0.09, recommendationKey: 'buy', recommendationMean: 1.8, analyst: { strongBuy: 20, buy: 26, hold: 7, sell: 1, strongSell: 0 } },
  TSLA: { name: 'Tesla Inc.', price: 248.50, previousClose: 245.10, currency: 'USD', sector: 'Consumer Cyclical', industry: 'Auto Manufacturers', ttmDividend: 0, trailingPE: 58.0, forwardPE: 46.5, returnOnEquity: 0.14, payoutRatio: 0, recommendationKey: 'hold', recommendationMean: 2.8, analyst: { strongBuy: 8, buy: 12, hold: 16, sell: 8, strongSell: 4 } },
  VFINX: { name: 'Vanguard 500 Index Investor', price: 498.40, previousClose: 495.10, currency: 'USD', sector: 'Diversified Fund', industry: 'Index Fund', ttmDividend: 6.45, trailingPE: 24.0, forwardPE: 21.5, returnOnEquity: 0.25, payoutRatio: 0.30 },
  SPY: { name: 'SPDR S&P 500 ETF Trust', price: 582.40, previousClose: 580.00, currency: 'USD', sector: 'Diversified Fund', industry: 'Exchange Traded Fund', ttmDividend: 7.12, trailingPE: 24.2, forwardPE: 21.6, returnOnEquity: 0.25, payoutRatio: 0.30 },
  'BTC-USD': { name: 'Bitcoin USD', price: 67850.00, previousClose: 66920.00, currency: 'USD', sector: 'Crypto', industry: 'Digital Assets', ttmDividend: 0 },
  'ETH-USD': { name: 'Ethereum USD', price: 3420.00, previousClose: 3380.00, currency: 'USD', sector: 'Crypto', industry: 'Digital Assets', ttmDividend: 0 },
};

const FX_RATES_TO_USD = {
  USD: 1.0,
  KWD: 3.2573, // 1 KWD = 3.2573 USD (1 USD = 0.307 KWD)
  EUR: 1.085,
  GBP: 1.272,
  SAR: 0.2666,
  AED: 0.2723,
};

export function getFallbackQuote(symbol) {
  const sym = String(symbol || '').trim().toUpperCase();
  if (!sym) return null;

  if (sym.endsWith('=X') && sym.length === 8) {
    const from = sym.slice(0, 3);
    const to = sym.slice(3, 6);
    if (FX_RATES_TO_USD[from] && FX_RATES_TO_USD[to]) {
      const rate = Number(((FX_RATES_TO_USD[from] / FX_RATES_TO_USD[to])).toFixed(6));
      return {
        symbol: sym,
        name: `${from}/${to}`,
        price: rate,
        currency: to,
        previousClose: rate,
        changePercent: 0,
        marketState: 'CLOSED',
        historicalFallback: true,
      };
    }
  }

  const item = CURATED_STOCK_CATALOG[sym];
  if (!item) return null;
  const changePercent = item.previousClose
    ? Number((((item.price - item.previousClose) / item.previousClose) * 100).toFixed(4))
    : 0;
  return {
    symbol: sym,
    name: item.name,
    price: item.price,
    currency: item.currency,
    previousClose: item.previousClose,
    changePercent,
    marketState: 'CLOSED',
    historicalFallback: true,
  };
}

export function getFallbackFundamentals(symbol) {
  const sym = String(symbol || '').trim().toUpperCase();
  const item = CURATED_STOCK_CATALOG[sym];
  if (!item) return null;
  const ttmDividend = item.ttmDividend ?? 0;
  const dividendYieldPct = item.price && ttmDividend > 0
    ? Number(((ttmDividend / item.price) * 100).toFixed(4))
    : 0;
  const nowMs = Date.now();
  const quarterMs = 90 * 24 * 60 * 60 * 1000;
  const dividends = ttmDividend > 0
    ? [3, 2, 1, 0].map((q) => ({
        amount: Number((ttmDividend / 4).toFixed(6)),
        date: nowMs - q * quarterMs,
      }))
    : [];
  return {
    symbol: sym,
    price: item.price,
    currency: item.currency,
    sector: item.sector || null,
    industry: item.industry || null,
    dividends,
    ttmDividend,
    dividendYieldPct,
    dividendRate: ttmDividend,
    dividendYield: dividendYieldPct / 100,
    frequency: ttmDividend > 0 ? 4 : 0,
    trailingPE: item.trailingPE ?? null,
    forwardPE: item.forwardPE ?? null,
    returnOnEquity: item.returnOnEquity ?? null,
    payoutRatio: item.payoutRatio ?? null,
    recommendationKey: item.recommendationKey ?? null,
    recommendationMean: item.recommendationMean ?? null,
    analyst: item.analyst ?? null,
    historicalFallback: true,
  };
}

export function normalizeTicker(raw) {
  let s = raw.trim().toUpperCase();
  if (!s) return s;
  if (KW_BASE_SET.has(s)) return `${s}.KW`;          // KFH → KFH.KW
  if (s.endsWith('.KW')) return s;                    // already suffixed
  const resolved = resolveKuwaitiQuery(raw);          // "بيتك" → KFH.KW
  if (resolved) return resolved;
  return s;                                           // global tickers / FX pass through
}

export function parseSymbolsParam(param) {
  const joined = Array.isArray(param) ? param.join(',') : (param ?? '');
  const parts = joined.split(',').map(p => p.trim()).filter(Boolean);
  const expandIndex = parts.some(p => KW_INDEX_ALIASES.has(p.toUpperCase()));
  const maxUserSymbols = expandIndex ? Math.max(0, 30 - KW_INDEX_BASKET.length) : 30;
  const symbols = [...new Set(
    parts.map(normalizeTicker)
      .filter(s => s && !KW_INDEX_ALIASES.has(s) && !DEAD_KW_SYMBOLS.has(s))
  )].slice(0, maxUserSymbols);
  if (expandIndex) {
    for (const b of KW_INDEX_BASKET) {
      if (!symbols.includes(b)) symbols.push(b);
    }
  }
  return { symbols: symbols.slice(0, 30), expandIndex };
}
