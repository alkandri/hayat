import { parseSymbolsParam } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const SUMMARY_URL = (s) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1mo&range=1y&events=div`;

const SUBUNIT = {
  KWF: { factor: 1000, major: 'KWD' },
  GBp: { factor: 100, major: 'GBP' },
  GBX: { factor: 100, major: 'GBP' },
  ZAc: { factor: 100, major: 'ZAR' },
  ILA: { factor: 100, major: 'ILS' },
};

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
      let price = meta?.regularMarketPrice != null ? Number(meta.regularMarketPrice) : null;
      let currency = meta?.currency ?? null;
      const sub = currency && SUBUNIT[currency];
      let scaleFactor = 1;

      if (sub) {
        scaleFactor = sub.factor;
        if (price != null) price = price / sub.factor;
        currency = sub.major;
      } else if (symbol && typeof symbol === 'string') {
        const symUpper = symbol.toUpperCase();
        if (symUpper.endsWith('.KW')) {
          if (price != null && price > 5) {
            price = price / 1000;
            scaleFactor = 1000;
          }
          currency = 'KWD';
        } else if (symUpper.endsWith('.L')) {
          if (price != null && price > 100) {
            price = price / 100;
            scaleFactor = 100;
          }
          currency = 'GBP';
        }
      }

      const dividends = Object.values(divEvents)
        .map(d => {
          let amt = Number(d.amount) || 0;
          if (scaleFactor > 1 && price != null && amt > price) {
            amt = amt / scaleFactor;
          }
          return { amount: amt, date: d.date * 1000 };
        })
        .sort((a, b) => a.date - b.date);
      const ttmDividend = Number(dividends.reduce((s, d) => s + d.amount, 0).toFixed(6));
      return {
        symbol,
        price,
        currency,
        dividends,                                   // → Income Calendar card
        ttmDividend,
        dividendYieldPct: price && ttmDividend ? Number(((ttmDividend / price) * 100).toFixed(4)) : null, // → Dividend Yield card
      };
    } catch (e) {
      return { symbol, error: e?.message ?? 'fetch failed' };
    }
  }));

  const response = NextResponse.json({ fundamentals: results, ts: Date.now() });
  response.headers.set('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  return response;
}
