import { parseSymbolsParam, KW_INDEX_BASKET } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/shared/lib/ratelimit';

export const dynamic = 'force-dynamic';
const CHART_URL = (s) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=5d`;

const SUBUNIT = {
  KWF: { factor: 1000, major: 'KWD' },
  GBp: { factor: 100, major: 'GBP' },
  GBX: { factor: 100, major: 'GBP' },
  ZAc: { factor: 100, major: 'ZAR' },
  ILA: { factor: 100, major: 'ILS' },
};

async function fetchQuote(symbol) {
  try {
    const r = await fetch(CHART_URL(symbol), {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
    });
    if (!r.ok) return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: `upstream ${r.status}` };
    const j = await r.json();
    const meta = j && j.chart && j.chart.result && j.chart.result[0] ? j.chart.result[0].meta : null;
    if (!meta || !meta.regularMarketPrice) {
      return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: 'no data' };
    }
    let price = Number(meta.regularMarketPrice);
    const closes = j?.chart?.result?.[0]?.indicators?.quote?.[0]?.close;
    const validCloses = Array.isArray(closes) ? closes.filter((c) => typeof c === 'number' && !isNaN(c) && c > 0) : [];
    const hasTrailingNull = Array.isArray(closes) && closes.length >= 2 && closes[closes.length - 1] == null;
    let closeDerivedPrev = null;
    if (validCloses.length >= 1) {
      if (hasTrailingNull) {
        closeDerivedPrev = validCloses[validCloses.length - 1];
      } else if (validCloses.length >= 2) {
        const lastClose = validCloses[validCloses.length - 1];
        const isLastCloseToday = Math.abs(lastClose - price) / Math.max(Math.abs(price), 1e-9) < 1e-4;
        closeDerivedPrev = isLastCloseToday ? validCloses[validCloses.length - 2] : lastClose;
      } else if (Math.abs(validCloses[0] - price) / Math.max(Math.abs(price), 1e-9) >= 1e-4) {
        closeDerivedPrev = validCloses[0];
      }
    }
    const rawOfficialPct = meta.regularMarketChangePercent != null && Number.isFinite(Number(meta.regularMarketChangePercent))
      ? Number(meta.regularMarketChangePercent)
      : null;
    const pctDerivedPrev = rawOfficialPct != null && (1 + rawOfficialPct / 100) > 0
      ? price / (1 + rawOfficialPct / 100)
      : null;

    let prev =
      meta.previousClose ??
      meta.regularMarketPreviousClose ??
      closeDerivedPrev ??
      pctDerivedPrev ??
      meta.chartPreviousClose ??
      null;
    if (prev != null) prev = Number(prev);
    let currency = meta.currency ?? null;

    const sub = currency && SUBUNIT[currency];
    if (sub) {
      if (price != null) price = price / sub.factor;
      if (prev != null) prev = prev / sub.factor;
      currency = sub.major;
    } else if (symbol && typeof symbol === 'string') {
      const symUpper = symbol.toUpperCase();
      if (symUpper.endsWith('.KW')) {
        if (price != null && price > 5) price = price / 1000;
        if (prev != null && prev > 5) prev = prev / 1000;
        currency = 'KWD';
      } else if (symUpper.endsWith('.L')) {
        if (price != null && price > 100) price = price / 100;
        if (prev != null && prev > 100) prev = prev / 100;
        currency = 'GBP';
      }
    }

    if (price && prev) {
      const symUpper = symbol && typeof symbol === 'string' ? symbol.toUpperCase() : '';
      if (symUpper.endsWith('.KW') || (currency === 'KWD')) {
        if (prev / price > 5) prev = prev / 1000;
        else if (price / prev > 5) price = price / 1000;
      } else if (symUpper.endsWith('.L') || (currency === 'GBP')) {
        if (prev / price > 5) prev = prev / 100;
        else if (price / prev > 5) price = price / 100;
      } else {
        if (prev / price > 200) prev = prev / 1000;
        else if (price / prev > 200) price = price / 1000;
        else if (prev / price > 20) prev = prev / 100;
        else if (price / prev > 20) price = price / 100;
      }
    }

    const officialPct = rawOfficialPct != null ? Number(rawOfficialPct.toFixed(4)) : null;
    const computedPct = prev && price ? Number((((price - prev) / prev) * 100).toFixed(4)) : null;
    const changePercent = computedPct != null && !isNaN(computedPct) ? computedPct : officialPct;

    return {
      symbol,
      price,
      currency,
      previousClose: prev,
      changePercent,
      marketState: meta.marketState ?? null,
    };
  } catch (e) {
    return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: e && e.message ? e.message : 'fetch failed' };
  }
}

function buildSyntheticKwIndex(quotes) {
  const basket = quotes.filter(q =>
    KW_INDEX_BASKET.includes(q.symbol) && q.changePercent !== null);
  const avgChange = basket.length
    ? Number((basket.reduce((s, q) => s + q.changePercent, 0) / basket.length).toFixed(4))
    : null;
  const basePrev = 7000;
  const synPrev = avgChange != null ? basePrev : null;
  const synPrice = avgChange != null ? Number((basePrev * (1 + avgChange / 100)).toFixed(2)) : null;
  return {
    symbol: '^KWSE', price: synPrice, currency: 'KWD', previousClose: synPrev,
    changePercent: avgChange, marketState: basket[0] && basket[0].marketState ? basket[0].marketState : null,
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
