import { parseSymbolsParam } from './_lib/tickers.js';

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

export default async function handler(req, res) {
  const symbols = parseSymbolsParam(req.query.symbols);
  if (symbols.length === 0) {
    res.status(400).json({ error: 'symbols query param required' });
    return;
  }
  const results = await Promise.all(symbols.map(fetchQuote));
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  res.status(200).json({ quotes: results, ts: Date.now() });
}
