import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/shared/lib/ratelimit';

export const dynamic = 'force-dynamic';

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

    let q = '';
    try {
      if (req.nextUrl && typeof req.nextUrl.searchParams?.get === 'function') {
        q = req.nextUrl.searchParams.get('q') || '';
      } else if (req.url) {
        const urlObj = new URL(req.url, 'http://localhost');
        q = urlObj.searchParams.get('q') || '';
      }
    } catch (parseErr) {
      console.warn("q extraction failed", parseErr);
    }
    q = (q || '').trim();

    if (!q) {
      return NextResponse.json({ error: 'q required' }, { status: 400 });
    }

    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=15&newsCount=0`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' } });

    if (!r.ok) {
      return NextResponse.json({ error: `upstream ${r.status}`, results: [], degraded: true }, { status: 200 });
    }

    const j = await r.json();
    const results = (j && j.quotes ? j.quotes : []).map((item) => ({
      symbol: item.symbol || '',
      shortname: item.shortname || '',
      longname: item.longname || '',
      exchange: item.exchange || '',
      typeDisp: item.typeDisp || '',
    }));

    return NextResponse.json({ results }, {
      status: 200
    });
  } catch (e) {
    console.error("Search API Error:", e);
    return NextResponse.json({
      error: e && e.message ? e.message : String(e),
      results: [],
      degraded: true
    }, { status: 200 });
  }
}
