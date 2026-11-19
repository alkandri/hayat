import { parseSymbolsParam, KW_INDEX_BASKET, getFallbackQuote } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/shared/lib/ratelimit';

export const dynamic = 'force-dynamic';
const CHART_URL = (s) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=5d`;
const UPSTREAM_TIMEOUT_MS = 3500;

const SUBUNIT = {
  KWF: { factor: 1000, major: 'KWD' },
  GBp: { factor: 100, major: 'GBP' },
  GBX: { factor: 100, major: 'GBP' },
  ZAc: { factor: 100, major: 'ZAR' },
  ILA: { factor: 100, major: 'ILS' },
};

function scaleSubunitValue(val, rawCurrency, symUpper) {
  if (val == null || isNaN(Number(val))) return null;
  let num = Number(val);
  const sub = rawCurrency && SUBUNIT[rawCurrency];
  if (sub) {
    return num / sub.factor;
  }
  if (symUpper.endsWith('.KW')) {
    return num > 5 ? num / 1000 : num;
  }
  if (symUpper.endsWith('.L')) {
    return num > 100 ? num / 100 : num;
  }
  return num;
}

function formatDateInTz(epochSec, tz) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(epochSec * 1000));
  } catch {
    return new Date(epochSec * 1000).toISOString().slice(0, 10);
  }
}

async function fetchQuote(symbol) {
  try {
    const fetchOpts = {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchOpts.signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
    }
    const r = await fetch(CHART_URL(symbol), fetchOpts);
    if (!r.ok) {
      const fb = getFallbackQuote(symbol);
      if (fb) return fb;
      return { symbol, name: null, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: `upstream ${r.status}` };
    }
    const j = await r.json();
    const chartRes = j && j.chart && j.chart.result && j.chart.result[0] ? j.chart.result[0] : null;
    const meta = chartRes ? chartRes.meta : null;
    if (!meta || !meta.regularMarketPrice) {
      const fb = getFallbackQuote(symbol);
      if (fb) return fb;
      return { symbol, name: null, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: 'no data' };
    }

    const symUpper = symbol && typeof symbol === 'string' ? symbol.toUpperCase() : '';
    const rawCurrency = meta.currency ?? null;
    const sub = rawCurrency && SUBUNIT[rawCurrency];
    let currency = sub ? sub.major : (symUpper.endsWith('.KW') ? 'KWD' : (symUpper.endsWith('.L') ? 'GBP' : rawCurrency));

    let price = scaleSubunitValue(meta.regularMarketPrice, rawCurrency, symUpper);

    const closes = chartRes?.indicators?.quote?.[0]?.close;
    const timestamps = Array.isArray(chartRes?.timestamp) ? chartRes.timestamp : null;
    const validPairs = [];
    if (Array.isArray(closes)) {
      closes.forEach((c, idx) => {
        if (typeof c === 'number' && !isNaN(c) && c > 0) {
          validPairs.push({
            close: scaleSubunitValue(c, rawCurrency, symUpper),
            ts: timestamps && typeof timestamps[idx] === 'number' ? timestamps[idx] : null,
          });
        }
      });
    }

    const hasTrailingNull = Array.isArray(closes) && closes.length >= 2 && closes[closes.length - 1] == null;
    let closeDerivedPrev = null;
    if (validPairs.length >= 1) {
      if (hasTrailingNull) {
        closeDerivedPrev = validPairs[validPairs.length - 1].close;
      } else if (validPairs.length >= 2) {
        const lastPair = validPairs[validPairs.length - 1];
        let isLastCloseToday = false;
        if (lastPair.ts && meta.regularMarketTime) {
          const barDate = formatDateInTz(lastPair.ts, meta.exchangeTimezoneName);
          const mktDate = formatDateInTz(meta.regularMarketTime, meta.exchangeTimezoneName);
          isLastCloseToday = barDate === mktDate;
        } else {
          isLastCloseToday = Math.abs(lastPair.close - price) / Math.max(Math.abs(price), 1e-9) < 1e-4;
        }
        closeDerivedPrev = isLastCloseToday ? validPairs[validPairs.length - 2].close : lastPair.close;
      } else if (Math.abs(validPairs[0].close - price) / Math.max(Math.abs(price), 1e-9) >= 1e-4) {
        closeDerivedPrev = validPairs[0].close;
      }
    }

    const rawOfficialPct = meta.regularMarketChangePercent != null && Number.isFinite(Number(meta.regularMarketChangePercent))
      ? Number(meta.regularMarketChangePercent)
      : null;
    const pctDerivedPrev = rawOfficialPct != null && (1 + rawOfficialPct / 100) > 0
      ? price / (1 + rawOfficialPct / 100)
      : null;

    const scaledMetaPrev = meta.previousClose != null ? scaleSubunitValue(meta.previousClose, rawCurrency, symUpper) : null;
    const scaledRegPrev = meta.regularMarketPreviousClose != null ? scaleSubunitValue(meta.regularMarketPreviousClose, rawCurrency, symUpper) : null;
    const scaledChartPrev = meta.chartPreviousClose != null ? scaleSubunitValue(meta.chartPreviousClose, rawCurrency, symUpper) : null;

    let prev =
      scaledMetaPrev ??
      scaledRegPrev ??
      closeDerivedPrev ??
      pctDerivedPrev ??
      scaledChartPrev ??
      null;

    if (price && prev) {
      if (symUpper.endsWith('.KW') || currency === 'KWD') {
        if (prev / price > 5) prev = prev / 1000;
        else if (price / prev > 5) price = price / 1000;
      } else if (symUpper.endsWith('.L') || currency === 'GBP') {
        if (prev / price > 5) prev = prev / 100;
        else if (price / prev > 5) price = price / 100;
      } else {
        if (prev / price > 200) prev = prev / 1000;
        else if (price / prev > 200) price = price / 1000;
        else if (prev / price > 20) prev = prev / 100;
        else if (price / prev > 20) price = price / 100;
      }
    }

    const officialPct = rawOfficialPct != null && rawOfficialPct > -60 && rawOfficialPct < 100
      ? Number(rawOfficialPct.toFixed(4))
      : null;
    const computedPct = prev && price ? Number((((price - prev) / prev) * 100).toFixed(4)) : null;
    const changePercent = computedPct != null && !isNaN(computedPct) ? computedPct : officialPct;

    const fbMeta = getFallbackQuote(symbol);
    return {
      symbol,
      name: meta.shortName || meta.longName || (fbMeta ? fbMeta.name : null),
      price,
      currency,
      previousClose: prev,
      changePercent,
      marketState: meta.marketState ?? null,
    };
  } catch (e) {
    const fb = getFallbackQuote(symbol);
    if (fb) return fb;
    return { symbol, name: null, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: e && e.message ? e.message : 'fetch failed' };
  }
}

function buildSyntheticKwIndex(quotes) {
  const basket = quotes.filter(q =>
    KW_INDEX_BASKET.includes(q.symbol) && q.changePercent !== null);
  const basePrev = 7000;
  if (basket.length === 0) {
    return {
      symbol: '^KWSE',
      name: 'Boursa Kuwait All-Share Index',
      price: basePrev,
      currency: 'KWD',
      previousClose: basePrev,
      changePercent: 0,
      marketState: 'CLOSED',
      synthetic: true,
    };
  }
  const avgChange = Number((basket.reduce((s, q) => s + q.changePercent, 0) / basket.length).toFixed(4));
  const synPrev = basePrev;
  const synPrice = Number((basePrev * (1 + avgChange / 100)).toFixed(2));
  return {
    symbol: '^KWSE',
    name: 'Boursa Kuwait All-Share Index',
    price: synPrice,
    currency: 'KWD',
    previousClose: synPrev,
    changePercent: avgChange,
    marketState: basket[0] && basket[0].marketState ? basket[0].marketState : 'CLOSED',
    synthetic: true,
  };
}

export async function GET(req) {
  try {
    let rateLimit = { success: true };
    try {
      rateLimit = await checkRateLimit(req.ip || (req.headers && typeof req.headers.get === 'function' ? req.headers.get('x-forwarded-for') : null) || '127.0.0.1');
    } catch (importErr) {
      console.warn("Ratelimit check failed", importErr);
    }

    if (!rateLimit.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    let symbolsQuery = '';
    if (req.nextUrl && req.nextUrl.searchParams) {
      symbolsQuery = req.nextUrl.searchParams.get('symbols') || '';
    } else if (req.url) {
      const urlObj = new URL(req.url, 'http://localhost');
      symbolsQuery = urlObj.searchParams.get('symbols') || '';
    }

    const { symbols, expandIndex } = parseSymbolsParam(symbolsQuery);
    if (symbols.length === 0) {
      return NextResponse.json({ error: 'symbols query param required' }, { status: 400 });
    }
    const results = await Promise.all(symbols.map(fetchQuote));
    if (expandIndex) {
      results.push(buildSyntheticKwIndex(results));
    }
    
    return NextResponse.json({ quotes: results, ts: Date.now() }, {
      status: 200,
      headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' }
    });
  } catch (e) {
    console.error("Quote API Error:", e);
    return NextResponse.json({ 
      error: e && e.message ? e.message : String(e), 
      quotes: [], 
      ts: Date.now(), 
      degraded: true 
    }, { status: 200 });
  }
}
