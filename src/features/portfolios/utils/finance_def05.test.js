import { describe, it, expect, vi, afterEach } from 'vitest';
import { computePortfolio, computeRebalance, convertResultToCurrency, diversificationScore, valuePosition } from './finance';
import { resolvePortfolioQuotes } from '../hooks/useQuotes';
import { clearQuoteCache } from '../services/quoteService';
import { toDisplayPrice } from '@/shared/lib/utils/format';
import { defaultTargets, seedPortfolios, seedTransactions } from '../data/seed';

function mergeTotals(results) {
  const acc = { valueBase: 0, costBase: 0, unrealizedBase: 0, dayChangeBase: 0, annualDividendBase: 0, realizedBase: 0 };
  for (const r of results) for (const k of Object.keys(acc)) acc[k] += r.totals[k];
  const unrealizedPct = acc.costBase > 0 ? (acc.unrealizedBase / acc.costBase) * 100 : 0;
  const prev = acc.valueBase - acc.dayChangeBase;
  const dayChangePct = prev > 0 ? (acc.dayChangeBase / prev) * 100 : 0;
  return {
    valueBase: Math.round(acc.valueBase * 100) / 100,
    costBase: Math.round(acc.costBase * 100) / 100,
    unrealizedBase: Math.round(acc.unrealizedBase * 100) / 100,
    unrealizedPct: Math.round(unrealizedPct * 100) / 100,
    dayChangeBase: Math.round(acc.dayChangeBase * 100) / 100,
    dayChangePct: Math.round(dayChangePct * 100) / 100,
  };
}

describe('DEF-05: Daily Change Math and Subunit Scaling', () => {
  const fxQuotes = {
    'USDKWD=X': { price: 0.3081 },
    'KWDUSD=X': { price: 3.2457 },
  };

  it('toDisplayPrice correctly normalizes Kuwaiti (.KW) fils to KWD even if currency is KWD', () => {
    // 770 fils should be 0.770 KWD
    const res1 = toDisplayPrice(770, 'KWD', 'KFH.KW');
    expect(res1.value).toBeCloseTo(0.770, 3);
    expect(res1.currency).toBe('KWD');

    // KWF subunit currency should convert to KWD
    const res2 = toDisplayPrice(770, 'KWF');
    expect(res2.value).toBeCloseTo(0.770, 3);
    expect(res2.currency).toBe('KWD');

    // UK stock .L in pence
    const res3 = toDisplayPrice(1520, 'GBP', 'VOD.L');
    expect(res3.value).toBeCloseTo(15.20, 2);
    expect(res3.currency).toBe('GBP');
  });

  it('valuePosition handles KFH.KW with raw fils quote without 1000x inflation', () => {
    const position = { ticker: 'KFH.KW', quantity: 2000, costBasisBase: 1440 };
    // Quote where price and previousClose are in fils
    const quote = { symbol: 'KFH.KW', price: 770, currency: 'KWF', previousClose: 769, changePercent: 0.13 };
    const val = valuePosition(position, quote, 1);

    // 2000 * 0.770 = 1540 KWD, NOT 1,540,000 KWD
    expect(val.marketValueBase).toBeCloseTo(1540, 0);
    // Day change should be around ~2 KWD (0.13% of 1540), NOT 2,000 KWD
    expect(val.dayChangeBase).toBeLessThan(10);
    expect(val.dayChangeBase).toBeGreaterThan(0);
    expect(val.dayChangePct).toBeCloseTo(0.13, 1);
  });

  it('prevents ~84x mismatch when safePrev is in fils and safePrice is in KWD', () => {
    // When price is 1.6 KWD and prevClose is 789 fils (ratio 789 / 1.6 = 493.1 <= 500)
    const position = { ticker: 'KFH.KW', quantity: 2000, costBasisBase: 1440 };
    const quote = { symbol: 'KFH.KW', price: 1.6, currency: 'KWD', previousClose: 789, changePercent: null };
    const val = valuePosition(position, quote, 1);

    // safePrev should scale to 0.789, day change per share ~ 0.811 KWD
    expect(val.marketValueBase).toBe(3200);
    // dayChangeBase should NOT be -12,580 or -1,577,729!
    expect(Math.abs(val.dayChangeBase)).toBeLessThan(val.marketValueBase * 1.5);
  });

  it('full portfolio with KFH.KW matches expected totals without inflated day change', () => {
    const quotes = {
      'KFH.KW': { symbol: 'KFH.KW', price: 770, currency: 'KWF', previousClose: 769, changePercent: 0.13 },
      'AAPL': { symbol: 'AAPL', price: 340.97, currency: 'USD', previousClose: 332.89, changePercent: 2.43 },
      'VFINX': { symbol: 'VFINX', price: 720.78, currency: 'USD', previousClose: 717.57, changePercent: 0.45 },
      'MSFT': { symbol: 'MSFT', price: 541.15, currency: 'USD', previousClose: 525.18, changePercent: 3.04 },
      'BTC-USD': { symbol: 'BTC-USD', price: 83159.58, currency: 'USD', previousClose: 82546.32, changePercent: 0.74 }
    };

    const results = seedPortfolios.map((p) => computePortfolio(p, seedTransactions, quotes, fxQuotes));
    const converted = results.map((r) => convertResultToCurrency(r, 'KWD', fxQuotes));
    const totals = mergeTotals(converted);

    // Total portfolio value is ~20,000 KWD
    expect(totals.valueBase).toBeGreaterThan(15000);
    expect(totals.valueBase).toBeLessThan(30000);

    // Day change should be a reasonable value (~200 to 500 KWD, ~1-3%), NOT millions of dinars
    expect(totals.dayChangeBase).toBeGreaterThan(0);
    expect(totals.dayChangeBase).toBeLessThan(1000);
    expect(totals.dayChangePct).toBeGreaterThan(0);
    expect(totals.dayChangePct).toBeLessThan(5);

    // Ratio of day change to total value must be mutually consistent with dayChangePct
    const directRatio = (totals.dayChangeBase / totals.valueBase) * 100;
    // They should be virtually identical (within 0.2% difference due to base denominator vs prev denominator)
    expect(Math.abs(directRatio - totals.dayChangePct)).toBeLessThan(0.2);
  });

  it('P1: empty zero-data portfolio produces 0 breaches, 0 drift, and "-" health grade', () => {
    const reb = computeRebalance([], defaultTargets, 5);
    expect(reb.total).toBe(0);
    expect(reb.breaches).toBe(0);
    expect(reb.rows.every((r) => r.drift === 0 && r.action === 'HOLD')).toBe(true);

    const div = diversificationScore([], []);
    expect(div.score).toBe(0);
    expect(div.grade).toBe('-');
  });

  it('P2: rejects subunit-corrupted changePercent (-99.90%) so daily change never explodes to -1,557,613 KWD', () => {
    const position = { ticker: 'KFH.KW', quantity: 2000, costBasisBase: 1440 };
    // Upstream mixed 0.78 KWD price with 789 fils previousClose -> corrupted changePercent = -99.9011%
    const corruptedQuote = {
      symbol: 'KFH.KW',
      price: 0.78,
      currency: 'KWD',
      previousClose: 789,
      changePercent: -99.9011,
    };
    const val = valuePosition(position, corruptedQuote, 1);

    // 2000 * (0.780 - 0.789) = -18 KWD (-1.14%), NOT -1,557,613 KWD!
    expect(val.marketValueBase).toBe(1560);
    expect(val.dayChangeBase).toBeCloseTo(-18, 1);
    expect(val.dayChangePct).toBeCloseTo(-1.14, 2);
  });

  afterEach(() => {
    clearQuoteCache();
    vi.restoreAllMocks();
  });

  it('Checkpoint 19 Step 4: exact multi-asset quote moves (KFH.KW +0.77%, AAPL -9.94%, VFINX +2.54%, BTC-USD -1.99%) maintain arithmetic consistency', () => {
    const step4Quotes = {
      'KFH.KW': { symbol: 'KFH.KW', price: 785, currency: 'KWF', previousClose: 779, changePercent: 0.77 },
      'AAPL': { symbol: 'AAPL', price: 213.25, currency: 'USD', previousClose: 236.79, changePercent: -9.94 },
      'VFINX': { symbol: 'VFINX', price: 512.70, currency: 'USD', previousClose: 500.00, changePercent: 2.54 },
      'MSFT': { symbol: 'MSFT', price: 468.50, currency: 'USD', previousClose: 460.00, changePercent: 1.85 },
      'BTC-USD': { symbol: 'BTC-USD', price: 65000, currency: 'USD', previousClose: 66320, changePercent: -1.99 },
    };

    const results = seedPortfolios.map((p) => computePortfolio(p, seedTransactions, step4Quotes, fxQuotes));
    const converted = results.map((r) => convertResultToCurrency(r, 'KWD', fxQuotes));
    const totals = mergeTotals(converted);

    expect(Math.abs(totals.dayChangeBase)).toBeLessThan(totals.valueBase);
    const prevValue = totals.valueBase - totals.dayChangeBase;
    const expectedPct = (totals.dayChangeBase / prevValue) * 100;
    expect(totals.dayChangePct).toBeCloseTo(expectedPct, 1);
  });

  it('CP21 Q2: resolvePortfolioQuotes preserves Pass-1 HTTP-200 asset quotes (AAPL -6.5%, MSFT +9.6%, BTC-USD +1.8%) even when Pass-2 FX fails or tickers use lowercase/Kuwaiti shorthand', async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = vi.fn(async (input) => {
        const url = String(input);
        if (url.includes('=X')) {
          return new Response(JSON.stringify({ error: 'FX upstream timeout' }), { status: 500 });
        }
        return new Response(
          JSON.stringify({
            quotes: [
              { symbol: 'KFH.KW', price: 0.81, currency: 'KWD', previousClose: 0.79, changePercent: 2.5316, marketState: 'REGULAR' },
              { symbol: 'AAPL', price: 200.0, currency: 'USD', previousClose: 213.9, changePercent: -6.5, marketState: 'REGULAR' },
              { symbol: 'MSFT', price: 510.0, currency: 'USD', previousClose: 465.33, changePercent: 9.6, marketState: 'REGULAR' },
              { symbol: 'BTC-USD', price: 69000.0, currency: 'USD', previousClose: 67780.0, changePercent: 1.8, marketState: 'REGULAR' },
              { symbol: 'SPY', price: 585.0, currency: 'USD', previousClose: 580.0, changePercent: 0.86, marketState: 'REGULAR' },
            ],
            ts: Date.now(),
          }),
          { status: 200 }
        );
      });

      const portfolios = [
        { id: 'pf_kw', name: 'Kuwait Broker', baseCurrency: 'KWD' },
        { id: 'pf_us', name: 'US Broker', baseCurrency: 'USD' },
      ];
      const transactions = [
        { id: 't1', portfolioId: 'pf_kw', ticker: 'KFH', side: 'BUY', quantity: 1000, purchasePrice: 0.72, currency: 'KWD', fxRate: 1 },
        { id: 't2', portfolioId: 'pf_us', ticker: 'aapl', side: 'BUY', quantity: 10, purchasePrice: 180, currency: 'USD', fxRate: 1 },
        { id: 't3', portfolioId: 'pf_us', ticker: 'msft', side: 'BUY', quantity: 5, purchasePrice: 420, currency: 'USD', fxRate: 1 },
        { id: 't4', portfolioId: 'pf_us', ticker: 'btc-usd', side: 'BUY', quantity: 0.1, purchasePrice: 60000, currency: 'USD', fxRate: 1 },
      ];

      let committedQuotes = null;
      const res = await resolvePortfolioQuotes({
        portfolios,
        transactions,
        force: true,
        onAssetQuotesReady: ({ assetMap }) => {
          committedQuotes = assetMap;
        },
      });

      expect(res.hasRealAssetQuote).toBe(true);
      expect(res.hasLiveNonFallback).toBe(true);
      expect(committedQuotes).not.toBeNull();

      const computed = portfolios.map((p) => computePortfolio(p, transactions, committedQuotes, res.fxMap || {}));
      const allHoldings = computed.flatMap((r) => r.holdings);
      const livePriceCount = allHoldings.filter((h) => h.priceAvailable).length;

      // Every single holding must have live priceAvailable === true (NEVER "0 live prices")
      expect(livePriceCount).toBe(4);
      const converted = computed.map((r) => convertResultToCurrency(r, 'KWD', fxQuotes));
      const totals = mergeTotals(converted);
      expect(totals.dayChangeBase).not.toBe(0);
      expect(totals.dayChangePct).not.toBe(0);
      expect(totals.unrealizedBase).not.toBe(0);
      expect(totals.unrealizedPct).not.toBe(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
