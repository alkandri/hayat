import { normalizeTicker } from '../_lib/tickers.js';
import { getStockByTicker } from '@/features/advanced-valuation/lib/stocks';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GENERIC_COMPANY_WORDS = new Set([
  'inc', 'incorporated', 'corp', 'corporation', 'company', 'co',
  'ltd', 'limited', 'plc', 'group', 'holdings', 'holding', 'the', 'and', 'bank'
]);

function extractBrandTokens(symbol) {
  const upper = symbol.toUpperCase();
  const base = upper.split('.')[0];
  const meta = getStockByTicker(upper) || getStockByTicker(base);
  if (!meta?.name) return [];
  return String(meta.name)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF\s]+/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_COMPANY_WORDS.has(w));
}

function scoreNewsRelevance(item, upperSymbol, baseSymbol, brandTokens) {
  let score = 0;
  const titleLower = String(item?.title || '').toLowerCase();
  const tickerRegex = new RegExp(`(^|[^a-z0-9])${baseSymbol.toLowerCase()}([^a-z0-9]|$)`, 'i');
  if (tickerRegex.test(titleLower) || brandTokens.some((tok) => titleLower.includes(tok))) {
    score += 4;
  }
  if (Array.isArray(item?.relatedTickers)) {
    const upperRelated = item.relatedTickers.map((t) => String(t).toUpperCase());
    if (upperRelated.length > 0 && upperRelated.length <= 2) {
      score += 3;
    }
    if (upperRelated[0] === upperSymbol || upperRelated[0] === baseSymbol) {
      score += 2;
    }
  }
  return score;
}

export async function GET(req) {
  const searchParams = req.nextUrl?.searchParams || new URL(req.url, 'http://localhost').searchParams;
  const rawSymbol = searchParams.get('symbol') || '';
  if (/[<>"'`\\;\x00-\x1f]/.test(rawSymbol)) {
    return NextResponse.json({ symbol: '', news: [] }, { status: 200 });
  }
  const symbol = normalizeTicker(rawSymbol);
  
  if (!symbol) { 
    return NextResponse.json({ error: 'symbol required' }, { status: 400 }); 
  }
  
  try {
    const upperSymbol = symbol.toUpperCase();
    const baseSymbol = upperSymbol.split('.')[0];
    const brandTokens = extractBrandTokens(upperSymbol);
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(symbol)}&newsCount=15&quotesCount=0`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
      signal: typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(4000) : undefined,
    });
    
    if (!r.ok) { 
      return NextResponse.json({ symbol, news: [], degraded: true, error: `upstream ${r.status}` }, { status: 200 }); 
    }
    
    const j = await r.json();
    const rawItems = Array.isArray(j?.news) ? j.news : [];
    const anyHasRelated = rawItems.some((n) => Array.isArray(n?.relatedTickers) && n.relatedTickers.length > 0);

    const filteredNews = rawItems
      .filter((n) => {
        if (Array.isArray(n?.relatedTickers) && n.relatedTickers.length > 0) {
          return n.relatedTickers.some((t) => {
            const ut = String(t).toUpperCase();
            return ut === upperSymbol || ut === baseSymbol;
          });
        }
        if (!anyHasRelated) return true;
        return scoreNewsRelevance(n, upperSymbol, baseSymbol, brandTokens) > 0;
      })
      .sort((a, b) => {
        const scoreDiff =
          scoreNewsRelevance(b, upperSymbol, baseSymbol, brandTokens) -
          scoreNewsRelevance(a, upperSymbol, baseSymbol, brandTokens);
        if (scoreDiff !== 0) return scoreDiff;
        return (b?.providerPublishTime ?? 0) - (a?.providerPublishTime ?? 0);
      });

    const news = filteredNews.map((n) => ({
      title: n.title,
      publisher: n.publisher,
      link: typeof n.link === 'string' && /^https?:\/\//i.test(n.link) ? n.link : '',
      publishedAt: (n.providerPublishTime ?? 0) * 1000,
      thumbnail: n.thumbnail?.resolutions?.[0]?.url ?? null,
    }));
    
    const response = NextResponse.json({ symbol, news });
    response.headers.set('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    return response;
  } catch (e) {
    return NextResponse.json({ symbol, news: [], degraded: true, error: e?.message }, { status: 200 });
  }
}
