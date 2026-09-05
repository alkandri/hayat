import { parseSymbolsParam, KW_INDEX_BASKET } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';
import { checkRateLimit } from '../../../src/shared/lib/ratelimit.js';

const CHART_URL = (s) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=5d`;

async function fetchQuote(symbol) {
  try {
    const r = await fetch(CHART_URL(symbol), {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
    });
    if (!r.ok) return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: `upstream ${r.status}` };
    const j = await r.json();
    const meta = j?.chart?.result?.[0]?.meta;
    if (!meta?.regularMarketPrice) {
      return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: 'no data' };
    }
    const prev = meta.chartPreviousClose ?? meta.previousClose ?? null;
    return {
      symbol,
      price: meta.regularMarketPrice,
      currency: meta.currency ?? null,
      previousClose: prev,
      changePercent: prev ? ((meta.regularMarketPrice - prev) / prev) * 100 : null,
      marketState: meta.marketState ?? null,
    };
  } catch (e) {
    return { symbol, price: null, currency: null, previousClose: null, changePercent: null, marketState: null, error: e?.message ?? 'fetch failed' };
  }
}

function buildSyntheticKwIndex(quotes) {
  const basket = quotes.filter(q =>
    KW_INDEX_BASKET.includes(q.symbol) && q.changePercent !== null);
  const avgChange = basket.length
    ? basket.reduce((s, q) => s + q.changePercent, 0) / basket.length
    : null;
  return {
    symbol: '^KWSE', price: null, currency: 'KWD', previousClose: null,
    changePercent: avgChange, marketState: basket[0]?.marketState ?? null,
    synthetic: true,
  };
}

export async function GET(req) {
  const ip = req.ip || req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rateLimit = await checkRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const symbolsQuery = searchParams.get('symbols') || '';
  const { symbols, expandIndex } = parseSymbolsParam(symbolsQuery);
  if (symbols.length === 0) {
    return NextResponse.json({ error: 'symbols query param required' }, { status: 400 });
  }
  const results = await Promise.all(symbols.map(fetchQuote));
  if (expandIndex) {
    results.push(buildSyntheticKwIndex(results));
  }
  
  const response = NextResponse.json({ quotes: results, ts: Date.now() });
  response.headers.set('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  return response;
}
