// Stock database — corrected tickers (Tadawul / Boursa Kuwait / UAE / US)

export interface Stock {
  ticker: string;
  name: string;
  nameAr: string;
  price: number;
  eps: number;
  sector: string;
  industry?: string;
  marketCap?: number;
  currency: string;
  exchange: string;
}

export const stocks: Stock[] = [
  // ===== US Stocks =====
  // EPS values updated 2026-06-13 via Finnhub epsInclExtraItemsTTM
  { ticker: 'AAPL', name: 'Apple Inc.', nameAr: 'أبل', price: 213.25, eps: 8.27, sector: 'Technology', industry: 'Consumer Electronics', marketCap: 3200000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'MSFT', name: 'Microsoft Corp.', nameAr: 'مايكروسوفت', price: 468.50, eps: 16.79, sector: 'Technology', industry: 'Software', marketCap: 3100000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'GOOGL', name: 'Alphabet Inc.', nameAr: 'ألفابت', price: 178.30, eps: 13.11, sector: 'Technology', industry: 'Internet', marketCap: 2200000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.', nameAr: 'أمازون', price: 198.60, eps: 8.37, sector: 'Consumer', industry: 'E-Commerce', marketCap: 2080000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.', nameAr: 'إنفيديا', price: 132.80, eps: 6.53, sector: 'Technology', industry: 'Semiconductors', marketCap: 3250000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'META', name: 'Meta Platforms', nameAr: 'ميتا', price: 538.20, eps: 27.52, sector: 'Technology', industry: 'Social Media', marketCap: 1370000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'TSLA', name: 'Tesla Inc.', nameAr: 'تيسلا', price: 348.90, eps: 1.09, sector: 'Automotive', industry: 'Electric Vehicles', marketCap: 1100000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'JPM', name: 'JPMorgan Chase', nameAr: 'جي بي مورغان', price: 245.60, eps: 21.38, sector: 'Finance', industry: 'Banking', marketCap: 700000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'V', name: 'Visa Inc.', nameAr: 'فيزا', price: 292.40, eps: 11.48, sector: 'Finance', industry: 'Payments', marketCap: 580000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'JNJ', name: 'Johnson & Johnson', nameAr: 'جونسون آند جونسون', price: 156.80, eps: 6.85, sector: 'Healthcare', industry: 'Pharmaceuticals', marketCap: 376000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'NFLX', name: 'Netflix Inc.', nameAr: 'نتفلكس', price: 685.40, eps: 3.09, sector: 'Entertainment', industry: 'Streaming', marketCap: 295000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'WMT', name: 'Walmart Inc.', nameAr: 'وول مارت', price: 86.50, eps: 2.38, sector: 'Consumer', industry: 'Retail', marketCap: 690000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'PG', name: 'Procter & Gamble', nameAr: 'بروكتر آند غامبل', price: 168.30, eps: 6.12, sector: 'Consumer', industry: 'Household', marketCap: 396000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'XOM', name: 'Exxon Mobil', nameAr: 'إكسون موبيل', price: 112.40, eps: 8.55, sector: 'Energy', industry: 'Oil & Gas', marketCap: 470000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'DIS', name: 'Walt Disney Co.', nameAr: 'ديزني', price: 112.80, eps: 4.55, sector: 'Entertainment', industry: 'Media', marketCap: 205000000000, currency: 'USD', exchange: 'NYSE' },
  { ticker: 'PYPL', name: 'PayPal Holdings', nameAr: 'باي بال', price: 72.50, eps: 3.82, sector: 'Finance', industry: 'Payments', marketCap: 78000000000, currency: 'USD', exchange: 'NASDAQ' },
  { ticker: 'INTC', name: 'Intel Corp.', nameAr: 'إنتل', price: 21.30, eps: 0.12, sector: 'Technology', industry: 'Semiconductors', marketCap: 90000000000, currency: 'USD', exchange: 'NASDAQ' },

  // ===== Saudi Stocks (Tadawul) — CORRECTED =====
  { ticker: '2222.SR', name: 'Saudi Arabian Oil Co.', nameAr: 'أرامكو السعودية', price: 27.18, eps: 1.54, sector: 'Energy', industry: 'Oil & Gas', marketCap: 1780000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '1120.SR', name: 'Al Rajhi Bank', nameAr: 'مصرف الراجحي', price: 82.40, eps: 7.08, sector: 'Finance', industry: 'Banking', marketCap: 650000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '2010.SR', name: 'SABIC', nameAr: 'سابك', price: 95.60, eps: 5.90, sector: 'Materials', industry: 'Chemicals', marketCap: 280000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '1180.SR', name: 'Alinma Bank', nameAr: 'بنك الإنماء', price: 30.20, eps: 1.92, sector: 'Finance', industry: 'Banking', marketCap: 108000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '7010.SR', name: 'Saudi Telecom Co.', nameAr: 'الاتصالات السعودية', price: 42.80, eps: 3.15, sector: 'Telecom', industry: 'Telecom', marketCap: 213000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '2280.SR', name: 'Almarai', nameAr: 'المراعي', price: 64.90, eps: 3.10, sector: 'Consumer', industry: 'Food', marketCap: 65000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '2290.SR', name: 'Yansab', nameAr: 'ينساب', price: 50.30, eps: 3.55, sector: 'Materials', industry: 'Chemicals', marketCap: 38000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '2330.SR', name: 'Riyad Bank', nameAr: 'بنك الرياض', price: 34.50, eps: 2.60, sector: 'Finance', industry: 'Banking', marketCap: 103000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '1301.SR', name: 'Savola Group', nameAr: 'مجموعة سافولا', price: 38.60, eps: 2.45, sector: 'Consumer', industry: 'Food', marketCap: 46000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '4002.SR', name: 'Al Baha Investment', nameAr: 'البهاء للاستثمار', price: 18.90, eps: 1.20, sector: 'Finance', industry: 'Investment', marketCap: 18000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '1830.SR', name: 'Arab National Bank', nameAr: 'البنك العربي الوطني', price: 26.50, eps: 2.10, sector: 'Finance', industry: 'Banking', marketCap: 62000000000, currency: 'SAR', exchange: 'Tadawul' },
  { ticker: '1210.SR', name: 'Banque Saudi Fransi', nameAr: 'البنك السعودي الفرنسي', price: 42.10, eps: 3.80, sector: 'Finance', industry: 'Banking', marketCap: 52000000000, currency: 'SAR', exchange: 'Tadawul' },

  // ===== Kuwait Stocks (Boursa Kuwait) =====
  { ticker: 'NBK.KW', name: 'National Bank of Kuwait', nameAr: 'بنك الكويت الوطني', price: 1.280, eps: 0.072, sector: 'Finance', industry: 'Banking', marketCap: 4300000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'KFIN.KW', name: 'Kuwait Finance House', nameAr: 'بيت التمويل الكويتي', price: 0.980, eps: 0.058, sector: 'Finance', industry: 'Islamic Banking', marketCap: 6800000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'ZAIN.KW', name: 'Zain Kuwait', nameAr: 'زين الكويت', price: 0.820, eps: 0.042, sector: 'Telecom', industry: 'Telecom', marketCap: 3200000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'OOREDOO.KW', name: 'Ooredoo Kuwait', nameAr: 'أوريدو الكويت', price: 0.760, eps: 0.038, sector: 'Telecom', industry: 'Telecom', marketCap: 1800000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'MABANEE.KW', name: 'Mabanee Company', nameAr: 'شركة المباني', price: 0.540, eps: 0.028, sector: 'Real Estate', industry: 'Real Estate', marketCap: 900000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'BOUBYAN.KW', name: 'Boubyan Bank', nameAr: 'بنك بوبيان', price: 0.680, eps: 0.035, sector: 'Finance', industry: 'Islamic Banking', marketCap: 2200000000, currency: 'KWD', exchange: 'Boursa Kuwait' },
  { ticker: 'AGILITY.KW', name: 'Agility', nameAr: 'أجيليتي', price: 1.850, eps: 0.095, sector: 'Logistics', industry: 'Logistics', marketCap: 3400000000, currency: 'KWD', exchange: 'Boursa Kuwait' },

  // ===== UAE Stocks =====
  { ticker: 'EMIRATES.AE', name: 'Emirates NBD', nameAr: 'الإمارات دبي الوطني', price: 18.50, eps: 1.20, sector: 'Finance', industry: 'Banking', marketCap: 115000000000, currency: 'AED', exchange: 'DFM' },
  { ticker: 'ETISALAT.AE', name: 'Etisalat', nameAr: 'الاتصالات', price: 32.80, eps: 0.85, sector: 'Telecom', industry: 'Telecom', marketCap: 260000000000, currency: 'AED', exchange: 'ADX' },
  { ticker: 'ADNOC.AE', name: 'ADNOC Distribution', nameAr: 'أدنوك للتوزيع', price: 5.20, eps: 0.32, sector: 'Energy', industry: 'Oil & Gas', marketCap: 62000000000, currency: 'AED', exchange: 'ADX' },
];

/**
 * Client-side search: matches ticker + name + nameAr (+ sector),
 * all case-insensitive. Arabic queries match nameAr directly.
 */
export function searchStocks(query: string): Stock[] {
  const raw = query.trim();
  const q = raw.toLowerCase();
  if (!q) return [];
  return stocks.filter(
    (s: any) =>
      s.ticker.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.nameAr.includes(raw) ||
      s.sector.toLowerCase().includes(q)
  );
}

export function getStockByTicker(ticker: string): Stock | undefined {
  return stocks.find((s: any) => s.ticker.toLowerCase() === ticker.toLowerCase());
}
