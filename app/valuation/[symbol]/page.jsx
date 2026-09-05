import AdvancedValuation from '../../../src/features/advanced-valuation/components/StockValuationPage';

// Mock function for API call, to be replaced with real backend
async function getQuote(symbol) {
  // Simulate fetch
  return { price: '24.50' };
}

export async function generateMetadata({ params }) {
  const s = params.symbol.toUpperCase();
  const q = await getQuote(s); // server fetch
  
  return {
    title: `تقييم سهم ${s}`,
    description: `التقييم المتقدم لسهم ${s}: السعر ${q?.price ?? '-'}، التحليل المالي والقيمة العادلة.`,
    alternates: { canonical: `/valuation/${s.toLowerCase()}` },
    openGraph: { 
      title: `تقييم ${s} | حياة`, 
      images: [`/og/valuation?symbol=${s}`] 
    },
  };
}

export default function Page({ params }) {
  return <AdvancedValuation initialSymbol={params.symbol.toUpperCase()} />;
}
