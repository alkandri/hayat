import { normalizeTicker } from '../_lib/tickers.js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const searchParams = req.nextUrl?.searchParams || new URL(req.url, 'http://localhost').searchParams;
  const symbol = normalizeTicker(searchParams.get('symbol') || '');
  
  if (!symbol) { 
    return NextResponse.json({ error: 'symbol required' }, { status: 400 }); 
  }
  
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(symbol)}&newsCount=10&quotesCount=0`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' } });
    
    if (!r.ok) { 
      return NextResponse.json({ symbol, news: [], degraded: true, error: `upstream ${r.status}` }, { status: 200 }); 
    }
    
    const j = await r.json();
    const filteredNews = (j?.news ?? []).filter((n) => 
      !n.relatedTickers || n.relatedTickers.includes(symbol.toUpperCase())
    );
    const news = filteredNews.map((n) => ({
      title: n.title,
      publisher: n.publisher,
      link: n.link,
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
