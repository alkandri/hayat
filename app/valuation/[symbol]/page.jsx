import AdvancedValuation from '../../../src/features/advanced-valuation/components/StockValuationPage';

// Mock function for API call, to be replaced with real backend
async function getQuote(symbol) {
  return { price: '24.50' };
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
