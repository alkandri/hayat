import { parseSymbolsParam } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const SUMMARY_URL = (s) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1mo&range=1y&events=div`;

export async function GET(req) {
  const searchParams = req.nextUrl?.searchParams || new URL(req.url, 'http://localhost').searchParams;
  const symbolsQuery = searchParams.get('symbols') || '';
  const { symbols } = parseSymbolsParam(symbolsQuery);
  
  if (symbols.length === 0) { 
    return NextResponse.json({ error: 'symbols required' }, { status: 400 }); 
  }

  const results = await Promise.all(symbols.map(async (symbol) => {
    try {
      const r = await fetch(SUMMARY_URL(symbol), { headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' } });
      if (!r.ok) return { symbol, error: `upstream ${r.status}` };
      const j = await r.json();
      const result = j?.chart?.result?.[0];
      const meta = result?.meta;
      const divEvents = result?.events?.dividends ?? {};
      const dividends = Object.values(divEvents)
        .map(d => ({ amount: d.amount, date: d.date * 1000 }))
        .sort((a, b) => a.date - b.date);
      const ttmDividend = dividends.reduce((s, d) => s + d.amount, 0);
      const price = meta?.regularMarketPrice ?? null;
      return {
        symbol,
        price,
        currency: meta?.currency ?? null,
        dividends,                                   // → Income Calendar card
        ttmDividend,
        dividendYieldPct: price && ttmDividend ? (ttmDividend / price) * 100 : null, // → Dividend Yield card
      };
    } catch (e) {
      return { symbol, error: e?.message ?? 'fetch failed' };
    }
  }));

  const response = NextResponse.json({ fundamentals: results, ts: Date.now() });
  response.headers.set('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  return response;
}
