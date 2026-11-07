import AdvancedValuation from '../../../src/features/advanced-valuation/components/StockValuationPage';

async function getQuote(symbol) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (HayatApp/1.0)' },
      next: { revalidate: 300 },
    });
    if (!res.ok) return { price: null };
    const json = await res.json();
    const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
    return { price: typeof price === 'number' ? price.toFixed(2) : null };
  } catch {
    return { price: null };
  }
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const s = (resolvedParams?.symbol || 'KFH').toUpperCase();
  const q = await getQuote(s);

  return {
    title: `تقييم سهم ${s}`,
    description: `التقييم المتقدم لسهم ${s}: السعر ${q?.price ?? '-'}، التحليل المالي والقيمة العادلة.`,
    alternates: { canonical: `/valuation/${s.toLowerCase()}` },
    openGraph: {
      title: `تقييم ${s} | حياة`,
      images: [`/og/valuation?symbol=${s}`],
    },
  };
}

export default async function Page({ params }) {
  const resolvedParams = await params;
  const s = (resolvedParams?.symbol || 'KFH').toUpperCase();
  return <AdvancedValuation initialSymbol={s} />;
}
