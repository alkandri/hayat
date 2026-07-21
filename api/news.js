import { normalizeTicker } from './_lib/tickers.js';

export default async function handler(req, res) {
  const symbol = normalizeTicker(String(req.query.symbol ?? ''));
  if (!symbol) { res.status(400).json({ error: 'symbol required' }); return; }
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(symbol)}&newsCount=10&quotesCount=0`;
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' } });
    if (!r.ok) { res.status(502).json({ error: `upstream ${r.status}`, news: [] }); return; }
    const j = await r.json();
    const news = (j?.news ?? []).map((n) => ({
      title: n.title,
      publisher: n.publisher,
      link: n.link,
      publishedAt: (n.providerPublishTime ?? 0) * 1000,
      thumbnail: n.thumbnail?.resolutions?.[0]?.url ?? null,
    }));
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
    res.status(200).json({ symbol, news });
  } catch (e) {
    res.status(500).json({ error: e?.message, news: [] });
  }
}
