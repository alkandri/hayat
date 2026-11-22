import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/shared/lib/ratelimit';
import { searchStocks } from '@/features/advanced-valuation/lib/stocks';

export const dynamic = 'force-dynamic';

function buildLocalFallbackResults(q) {
  try {
    return (searchStocks(q) || []).slice(0, 15).map((s) => ({
      symbol: s.ticker || '',
      shortname: s.name || '',
      longname: s.name || '',
      exchange: s.exchange || '',
      typeDisp: 'Equity',
    }));
  } catch {
    return [];
  }
}

export async function GET(req) {
  let q = '';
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

    if (q.length > 80 || /[<>"'`\\;\x00-\x1f]/.test(q)) {
      return NextResponse.json({ results: [], degraded: false }, { status: 200 });
    }

    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=15&newsCount=0`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
      signal: typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(4000) : undefined,
    });

    if (!r.ok) {
      const fallbackResults = buildLocalFallbackResults(q);
      return NextResponse.json({
        error: fallbackResults.length === 0 ? `upstream ${r.status}` : undefined,
        results: fallbackResults,
        degraded: fallbackResults.length === 0,
      }, { status: 200 });
    }

    const j = await r.json();
    const results = (j && j.quotes ? j.quotes : []).map((item) => ({
      symbol: item.symbol || '',
      shortname: item.shortname || '',
      longname: item.longname || '',
      exchange: item.exchange || '',
      typeDisp: item.typeDisp || '',
    }));

    return NextResponse.json({ results: results.length > 0 ? results : buildLocalFallbackResults(q) }, {
      status: 200
    });
  } catch (e) {
    console.error("Search API Error:", e);
    const fallbackResults = q ? buildLocalFallbackResults(q) : [];
    return NextResponse.json({
      error: fallbackResults.length === 0 ? (e && e.message ? e.message : String(e)) : undefined,
      results: fallbackResults,
      degraded: fallbackResults.length === 0,
    }, { status: 200 });
  }
}
