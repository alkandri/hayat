import { NextResponse } from 'next/server';
import { checkRateLimit } from '../../../src/shared/lib/ratelimit.js';

export async function GET(req) {
  const ip = req.ip || req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rateLimit = await checkRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  
  if (!q) { 
    return NextResponse.json({ error: 'q required' }, { status: 400 }); 
  }
  
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=15&newsCount=0`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' } });
    
    if (!r.ok) { 
      return NextResponse.json({ error: `upstream ${r.status}`, results: [], degraded: true }, { status: 200 }); 
    }
    
    const j = await r.json();
    const results = (j?.quotes ?? []).map((q) => ({
      symbol: q.symbol,
      shortname: q.shortname,
      longname: q.longname,
      exchange: q.exchange,
      typeDisp: q.typeDisp,
    }));
    
    const response = NextResponse.json({ results });
    response.headers.set('Cache-Control', 's-maxage=604800'); // 7 days
    return response;
  } catch (e) {
    return NextResponse.json({ error: e?.message, results: [], degraded: true }, { status: 200 });
  }
}
