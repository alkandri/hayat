import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect, useRef } from 'react';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { PieChart as PieChartIcon, Briefcase, TrendingDown, Rocket, Radio, Target, Globe } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, Legend, CartesianGrid, LineChart, Line } from 'recharts';
import { MarketSearch } from '@/features/market/components/MarketSearch';
import { fetchQuotes } from '@/features/portfolios/services/quoteService';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';

const REGIONAL_CORRECTIONS = {
  'ZAIN': 'ZAIN.KW',
  'KFH': 'KFH.KW',
  'NBK': 'NBK.KW',
  'AGLTY': 'AGLTY.KW',
  '2222': '2222.SR',
  '1120': '1120.SR',
  '2010': '2010.SR',
  'STC': '7010.SR',
  '7010': '7010.SR',
  'EMAAR': 'EMAAR.DU',
  'BP': 'BP.L',
  '0700': '0700.HK'
};

const TICKER_DATA = [
  { c: "Kuwait", s: ".KW", x: "Kuwait Stock Exchange", e: "ZAIN.KW", cAr: "الكويت", xAr: "بورصة الكويت" },
  { c: "Saudi Arabia", s: ".SR", x: "Saudi Exchange (Tadawul)", e: "2222.SR / 7010.SR", cAr: "السعودية", xAr: "تداول (السوق السعودي)" },
  { c: "Dubai", s: ".DU", x: "Dubai Financial Market", e: "EMAAR.DU", cAr: "دبي", xAr: "سوق دبي المالي" },
  { c: "United Kingdom", s: ".L", x: "London Stock Exchange", e: "BP.L", cAr: "بريطانيا", xAr: "بورصة لندن" },
  { c: "Hong Kong", s: ".HK", x: "Hong Kong Stock Exchange", e: "0700.HK", cAr: "هونغ كونغ", xAr: "بورصة هونغ كونغ" },
  { c: "USA", s: "None", x: "NYSE / NASDAQ", e: "AAPL / MSFT", cAr: "أمريكا", xAr: "نيويورك / ناسداك" },
  { c: "Australia", s: ".AX", x: "Australian Stock Exchange", e: "BHP.AX", cAr: "أستراليا", xAr: "بورصة أستراليا" },
  { c: "Germany", s: ".DE", x: "Frankfurt Stock Exchange", e: "SAP.DE", cAr: "ألمانيا", xAr: "بورصة فرانكفورت" }
];

const SECTORS = [
  { value: 'Technology', labelAr: 'التكنولوجيا', labelEn: 'Technology' },
  { value: 'Financial Services', labelAr: 'الخدمات المالية', labelEn: 'Financial Services' },
  { value: 'Real Estate', labelAr: 'العقارات', labelEn: 'Real Estate' },
  { value: 'Healthcare', labelAr: 'الرعاية الصحية', labelEn: 'Healthcare' },
  { value: 'Energy', labelAr: 'الطاقة', labelEn: 'Energy' },
  { value: 'Basic Materials', labelAr: 'المواد الأساسية', labelEn: 'Basic Materials' },
  { value: 'Consumer Goods', labelAr: 'السلع الاستهلاكية', labelEn: 'Consumer Goods' },
  { value: 'Communication', labelAr: 'الاتصالات', labelEn: 'Communication' },
  { value: 'Industrials', labelAr: 'الصناعة', labelEn: 'Industrials' },
  { value: 'Utilities', labelAr: 'المرافق', labelEn: 'Utilities' }
];

const SECTOR_COLORS = {
  'Technology': '#3B82F6',         // Blue
  'Financial Services': '#F59E0B',  // Amber
  'Real Estate': '#8B5CF6',         // Purple
  'Healthcare': '#10B981',          // Emerald Green
  'Energy': '#EF4444',              // Red
  'Basic Materials': '#14B8A6',     // Teal
  'Consumer Goods': '#F97316',      // Orange
  'Communication': '#EC4899',       // Pink
  'Industrials': '#6366F1',         // Indigo
  'Utilities': '#06B6D4',           // Cyan
  'Other': '#6B7280'                // Gray
};

const EXCHANGE_RATE = 3.25; // 1 KWD = 3.25 USD

const getNativeCurrency = (ticker) => {
  const t = ticker.toUpperCase().trim();
  if (t.endsWith('.KW')) {
    return 'local';
  }
  return 'usd';
};

const getDisplayPrice = (nativeValue, ticker, targetCurrency) => {
  const nativeCurr = getNativeCurrency(ticker);
  if (nativeCurr === targetCurrency) {
    return nativeValue;
  }
  if (nativeCurr === 'local' && targetCurrency === 'usd') {
    return nativeValue * EXCHANGE_RATE;
  }
  if (nativeCurr === 'usd' && targetCurrency === 'local') {
    return nativeValue / EXCHANGE_RATE;
  }
  return nativeValue;
};

const getNativePrice = (enteredValue, ticker, viewingCurrency) => {
  const nativeCurr = getNativeCurrency(ticker);
  if (nativeCurr === viewingCurrency) {
    return enteredValue;
  }
  if (nativeCurr === 'local' && viewingCurrency === 'usd') {
    return enteredValue / EXCHANGE_RATE;
  }
  if (nativeCurr === 'usd' && viewingCurrency === 'local') {
    return enteredValue * EXCHANGE_RATE;
  }
  return enteredValue;
};

const getDefaultSector = (ticker) => {
  const t = ticker.toUpperCase().trim();
  if (t.includes('AAPL') || t.includes('MSFT') || t.includes('NVDA') || t.includes('0700.HK')) return 'Technology';
  if (t.includes('KFH') || t.includes('NBK') || t.includes('1120.SR')) return 'Financial Services';
  if (t.includes('EMAAR')) return 'Real Estate';
  if (t.includes('2222.SR') || t.includes('BP.')) return 'Energy';
  if (t.includes('2010.SR')) return 'Basic Materials';
  if (t.includes('ZAIN') || t.includes('7010.SR') || t.includes('STC')) return 'Communication';
  if (t.includes('AGLTY')) return 'Industrials';
  if (t.includes('TSLA')) return 'Consumer Goods';
  return 'Technology'; // fallback default
};

const getRecommendation = (plPct, beta) => {
  if (plPct > 20 && beta > 1.2) {
    return {
      action: 'sell-profit',
      labelAr: 'جني أرباح / بيع',
      labelEn: 'Take Profit / Sell',
      color: 'var(--accent-save)',
      bg: 'rgba(16, 185, 129, 0.15)'
    };
  }
  if (plPct < -25 && beta >= 1.4) {
    return {
      action: 'sell-cut',
      labelAr: 'وقف خسارة / بيع',
      labelEn: 'Cut Loss / Sell',
      color: 'var(--danger)',
      bg: 'rgba(239, 68, 68, 0.15)'
    };
  }
  if (plPct < -15 && beta < 1.4) {
    return {
      action: 'buy-average',
      labelAr: 'تعزيز شراء',
      labelEn: 'Average Down / Buy',
      color: 'var(--accent-blue)',
      bg: 'rgba(56, 189, 248, 0.15)'
    };
  }
  return {
    action: 'hold',
    labelAr: 'احتفاظ',
    labelEn: 'Hold',
    color: 'var(--text-muted)',
    bg: 'rgba(255, 255, 255, 0.08)'
  };
};

const normalizeJournalState = (savedData = {}) => ({
  currencyPref: savedData?.currencyPref || 'local',
  holdings: Array.isArray(savedData?.holdings)
    ? savedData.holdings.map(h => ({ ...h, sector: h.sector || getDefaultSector(h.ticker || '') }))
    : [],
  watchlist: Array.isArray(savedData?.watchlist) ? savedData.watchlist : [],
});

export default function PortfolioJournal() {
  const { financialData, isDataLoading, updateExerciseData } = useFinanceData();
  const { currentUser } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  const settings = financialData?.settings || {};
  const activeUserKey = currentUser?.id || currentUser?.name || '';

  const [state, setState] = useState(() => normalizeJournalState(financialData?.portfolioJournal));
  const [showSuffixHelp, setShowSuffixHelp] = useState(false);
  const [triggerFetch, setTriggerFetch] = useState(0);
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  const triggerImmediateFetch = () => setTriggerFetch(prev => prev + 1);

  const { updatePortfolio } = useFinanceStore();

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading || hasUserEditedRef.current) return;
    setState(normalizeJournalState(financialData?.portfolioJournal));
  }, [isDataLoading, financialData?.portfolioJournal, activeUserKey]);

  // Sync to context when user edits state
  useEffect(() => {
    if (isDataLoading || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('portfolioJournal', state);
    
    // Sync to global store
    if (state.holdings) {
      updatePortfolio(state.holdings.map(h => {
        const toLocal = (value) => Number(getDisplayPrice(Number(value) || 0, h.ticker || '', 'local')) || 0;
        const avgLocal = toLocal(h.avgPrice);
        const currentLocal = Number(h.currentPrice) > 0 ? toLocal(h.currentPrice) : avgLocal;
        return {
          id: h.id,
          ticker: h.ticker,
          quantity: Number(h.shares ?? h.quantity) || 0,
          avgPrice: avgLocal,
          currentPrice: currentLocal,
          nativeCurrency: getNativeCurrency(h.ticker || '') === 'usd' ? 'USD' : 'KWD',
          priceIsLive: Number(h.currentPrice) > 0
        };
      }));
    }
  }, [state, isDataLoading, activeUserKey, updateExerciseData, updatePortfolio]);

  const currencySymbol = state.currencyPref === 'usd' ? '$' : (settings.currencySymbol || 'د.ك');

  const handleToggleCurrency = () => {
    hasUserEditedRef.current = true;
    setState(prev => ({ ...prev, currencyPref: prev.currencyPref === 'usd' ? 'local' : 'usd' }));
  };

  // API fetcher (Static fallback when live quotes are not manually triggered)
  const fetchMarketData = async (tickers) => {
    try {
      const { quotes } = await fetchQuotes(tickers);
      const result = {};
      for (const ticker of tickers) {
        const upper = String(ticker).toUpperCase();
        const q = quotes[ticker] || quotes[upper] || quotes[`${upper}.KW`];
        const price = Number(q?.price);
        if (!(price > 0)) continue;
        const prev = Number(q?.previousClose);
        result[ticker] = {
          currentPrice: price,
          dailyChange: prev > 0 ? price - prev : 0,
          dailyChangePct: Number.isFinite(Number(q?.changePercent)) ? Number(q.changePercent) : (prev > 0 ? ((price - prev) / prev) * 100 : 0)
        };
      }
      return result;
    } catch (e) {
      return {};
    }
  };

  useEffect(() => {
    if (isDataLoading) return;
    if ((state.holdings || []).some(h => h.ticker) || (state.watchlist || []).some(w => w.ticker)) {
      setTriggerFetch(prev => (prev === 0 ? 1 : prev));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDataLoading]);

  useEffect(() => {
    if (triggerFetch === 0) return;
    const allTickers = [
      ...state.holdings.map(h => h.ticker),
      ...state.watchlist.map(w => w.ticker)
    ].filter(Boolean);
    if (allTickers.length === 0) return;

    fetchMarketData(allTickers).then(data => {
      if (!data || Object.keys(data).length === 0) return;
      setState(current => ({
        ...current,
        holdings: current.holdings.map(h => {
          const apiData = data[h.ticker];
          return apiData ? { ...h, currentPrice: apiData.currentPrice, beta: apiData.beta ?? h.beta, dailyChange: apiData.dailyChange, dailyChangePct: apiData.dailyChangePct } : h;
        }),
        watchlist: current.watchlist.map(w => {
          const apiData = data[w.ticker];
          return apiData ? { ...w, currentPrice: apiData.currentPrice, beta: apiData.beta ?? w.beta, dailyChange: apiData.dailyChange, dailyChangePct: apiData.dailyChangePct } : w;
        })
      }));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerFetch]);

  const handleChange = (type, id, field, value) => {
    hasUserEditedRef.current = true;
    setState(prev => ({
      ...prev,
      [type]: prev[type].map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const handleTickerChange = (type, id, newTicker) => {
    hasUserEditedRef.current = true;
    const tickerUpper = newTicker.toUpperCase();
    setState(prev => ({
      ...prev,
      [type]: prev[type].map(item => {
        if (item.id === id) {
          const updated = { ...item, ticker: tickerUpper };
          if (type === 'holdings') {
            updated.sector = getDefaultSector(tickerUpper);
          }
          return updated;
        }
        return item;
      })
    }));
  };

  const handleAdd = (type) => {
    hasUserEditedRef.current = true;
    if (
      type === 'watchlist' &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default' &&
      settings.enablePushNotifications !== false
    ) {
      try {
        Notification.requestPermission();
      } catch {}
    }
    setState(prev => {
      const newItem = type === 'holdings' 
        ? { id: Date.now(), ticker: '', shares: 0, avgPrice: 0, currentPrice: 0, beta: 1.0, sector: 'Technology' }
        : { id: Date.now(), ticker: '', targetPrice: 0, currentPrice: 0, beta: 1.0 };
      return { ...prev, [type]: [...prev[type], newItem] };
    });
    addToast(isEn ? 'Added successfully' : 'تمت الإضافة بنجاح', 'success');
  };

  const handleRemove = (type, id) => {
    hasUserEditedRef.current = true;
    setState(prev => ({ ...prev, [type]: prev[type].filter(item => item.id !== id) }));
    addToast(isEn ? 'Removed successfully' : 'تم الحذف بنجاح', 'success');
  };

  const formatCurrencyVal = (val) => {
    const decimals = state.currencyPref === 'usd' ? 2 : 3;
    return new Intl.NumberFormat('en-US', { numberingSystem: 'latn', minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(val || 0);
  };

  // Price Alert Logic
  useEffect(() => {
    state.watchlist.forEach(watch => {
      if (!watch.ticker || watch.targetPrice <= 0 || watch.currentPrice === 100) return; // 100 is the default fake price
      
      const isHit = watch.currentPrice <= watch.targetPrice;
      
      if (isHit && !watch.alertSent) {
        const displayTarget = getDisplayPrice(watch.targetPrice, watch.ticker, state.currencyPref);
        const formattedTarget = formatCurrencyVal(displayTarget);
        const msg = isEn 
          ? `Alert: ${watch.ticker} reached your target price of ${formattedTarget}${currencySymbol}!` 
          : `تنبيه: سهم ${watch.ticker} وصل للسعر المستهدف ${formattedTarget}${currencySymbol}!`;
        addToast(msg, 'success');
        
        // Push Notification
        if ('Notification' in window && Notification.permission === 'granted' && settings.enablePushNotifications !== false) {
          try {
            new Notification(isEn ? 'Target Price Reached' : 'تم الوصول للسعر المستهدف', {
              body: msg,
              icon: '/favicon.ico'
            });
          } catch (e) {
            console.error('Failed to send push notification', e);
          }
        }
        
        handleChange('watchlist', watch.id, 'alertSent', true);
      } else if (!isHit && watch.alertSent) {
        handleChange('watchlist', watch.id, 'alertSent', false);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.watchlist]);

  // Process holdings and convert currencies for display
  const processedHoldings = state.holdings.map(h => {
    const displayAvgPrice = getDisplayPrice(h.avgPrice, h.ticker, state.currencyPref);
    
    const isLivePriceAvailable = h.currentPrice && h.currentPrice > 0;
    const rawCurrentPrice = isLivePriceAvailable ? h.currentPrice : h.avgPrice;
    const displayCurrentPrice = getDisplayPrice(rawCurrentPrice, h.ticker, state.currencyPref);
    
    const positionValue = h.shares * displayCurrentPrice;
    const costBasis = h.shares * displayAvgPrice;
    const pl = positionValue - costBasis;
    const plPct = costBasis > 0 ? (pl / costBasis) * 100 : 0;
    const recommendation = getRecommendation(plPct, h.beta || 1.0);
    
    return {
      ...h,
      displayAvgPrice,
      displayCurrentPrice,
      isLivePriceAvailable,
      positionValue,
      costBasis,
      pl,
      plPct,
      recommendation
    };
  });

  // Calculate Portfolio Totals
  const totalCost = processedHoldings.reduce((sum, h) => sum + h.costBasis, 0);
  const totalValue = processedHoldings.reduce((sum, h) => sum + h.positionValue, 0);
  const totalGainLoss = totalValue - totalCost;
  const totalGainLossPct = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;
  
  // Weighted beta calculation
  const weightedBetaSum = processedHoldings.reduce((sum, h) => sum + ((h.beta || 1.0) * h.positionValue), 0);
  const weightedBeta = totalValue > 0 ? weightedBetaSum / totalValue : 0;

  // Aggregate sectors for Pie Chart
  const sectorDataMap = {};
  processedHoldings.forEach(h => {
    if (h.shares <= 0) return;
    const sec = h.sector || 'Other';
    if (!sectorDataMap[sec]) {
      sectorDataMap[sec] = 0;
    }
    sectorDataMap[sec] += h.positionValue;
  });

  const sectorChartData = Object.keys(sectorDataMap).map(sec => {
    const sectorObj = SECTORS.find(s => s.value === sec) || { labelAr: sec, labelEn: sec };
    return {
      name: isEn ? sectorObj.labelEn : sectorObj.labelAr,
      value: sectorDataMap[sec]
    };
  });

  // Recharts Custom Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const val = payload[0].value;
      const pct = totalValue > 0 ? ((val / totalValue) * 100).toFixed(1) : 0;
      return (
        <div style={{
          background: 'rgba(20, 20, 20, 0.95)',
          backdropFilter: 'blur(12px)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '0.75rem 1rem',
          boxShadow: 'var(--md-sys-elevation-2)',
          color: '#fff',
          textAlign: 'center'
        }}>
          <div style={{ fontWeight: 'bold', fontSize: '0.95rem', marginBottom: '0.25rem' }}>{data.name}</div>
          <div style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}>
            {formatCurrencyVal(val)} {currencySymbol} ({pct}%)
          </div>
        </div>
      );
    }
    return null;
  };



  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1200px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: 'row' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-make)', display: 'flex', alignItems: 'center', gap: '10px', justifyContent: isEn ? 'flex-start' : 'flex-end' }}>
              <PieChartIcon size={32} /> {isEn ? 'Portfolio & Radar' : 'المحفظة الاستثمارية والرادار'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
              {isEn ? 'Track your active holdings and watch listed stocks live.' : 'تتبع أرباحك وخسائرك اللحظية، وراقب الأسهم في الرادار قبل الشراء.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexDirection: 'row' }}>
            <button onClick={() => setShowSuffixHelp(true)} className="btn-secondary" style={{ padding: '0.6rem 1.2rem', borderRadius: '50px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Globe size={16} /> {isEn ? 'Exchange Suffixes' : 'ملحقات البورصة'}
            </button>
            <button onClick={handleToggleCurrency} className="btn-secondary" style={{ padding: '0.6rem 1.2rem', borderRadius: '50px', fontSize: '0.9rem' }}>
              {isEn ? 'Currency: ' : 'عملة العرض: '} <strong style={{ color: 'var(--accent-gold)' }}>{currencySymbol}</strong>
            </button>
          </div>
        </header>

        {/* Portfolio Summary Hero */}
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem', flexDirection: 'row' }}>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{isEn ? 'Total Portfolio Value' : 'إجمالي القيمة الحالية'}</div>
            <div style={{ fontSize: '3rem', fontWeight: 'bold', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
               {formatCurrencyVal(totalValue)} <span style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>{currencySymbol}</span>
            </div>
          </div>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{isEn ? 'Unrealized P/L' : 'الأرباح/الخسائر غير المحققة'}</div>
            <div className={FINANCE_TONE_CLASSES[toneForAmount(totalGainLoss, { zeroIsNeutral: true })]} style={{ fontSize: '2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', direction: 'ltr' }}>
               {totalGainLoss > 0 ? '+' : ''}{formatCurrencyVal(totalGainLoss)} {currencySymbol}
               <span style={{ fontSize: '1.2rem', marginLeft: '10px', background: totalGainLoss > 0 ? 'rgba(16, 185, 129, 0.1)' : totalGainLoss < 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(148, 163, 184, 0.1)', padding: '4px 8px', borderRadius: '8px' }}>
                 {totalGainLoss > 0 ? '▲' : totalGainLoss < 0 ? '▼' : '•'} {Math.abs(totalGainLossPct).toFixed(2)}%
               </span>
            </div>
          </div>
        </div>

        {/* Current Holdings Section */}
        <div style={{ marginBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexDirection: 'row' }}>
             <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Briefcase size={24} /> {isEn ? 'Current Holdings' : 'أسهم محفظتي الحالية'}</h3>
             {state.holdings.length > 0 && (
                <button onClick={() => handleAdd('holdings')} className="btn" style={{ background: 'rgba(246, 173, 85, 0.1)', color: 'var(--accent-make)', border: '1px dashed var(--accent-make)', padding: '0.5rem 1rem' }}>
                  + {isEn ? 'Add Position' : 'إضافة سهم'}
                </button>
             )}
          </div>

          {state.holdings.length === 0 ? (
             <div className="animate-fade-in-up" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-panel)', borderRadius: '24px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
               <div style={{ opacity: 0.5, display: 'flex', alignItems: 'center' }}><TrendingDown size={64} /></div>
               <div>
                 <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>{isEn ? 'Your Portfolio is Empty' : 'محفظتك الاستثمارية فارغة حالياً'}</h4>
                 <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>{isEn ? 'Start building your wealth by adding your first stock position. Track performance, unrealized P/L, and monitor your total net worth growth live.' : 'ابدأ ببناء ثروتك وإضافة أول سهم لمحفظتك. راقب أرباحك اللحظية وتتبع نمو استثماراتك في مكان واحد.'}</p>
               </div>
               <button onClick={() => handleAdd('holdings')} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'var(--accent-make)', color: 'var(--text-on-make)' }}>
                 <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>+ {isEn ? 'Add First Position' : 'إضافة أول سهم'} <Rocket size={18} /></span>
               </button>
             </div>
          ) : (
             <div className="table-responsive glass-panel" style={{ padding: '1rem', overflowX: 'auto' }}>
               <table className="portfolio-table">
                 <thead>
                   <tr>
                     <th>{isEn ? 'Symbol' : 'الرمز'}</th>
                     <th>{isEn ? 'Sector' : 'القطاع'}</th>
                     <th>{isEn ? 'Purchase Price' : 'سعر الشراء'}</th>
                     <th>{isEn ? 'Current Price' : 'سعر السوق الحالي'}</th>
                     <th>{isEn ? 'Quantity' : 'الكمية'}</th>
                     <th>{isEn ? 'Current Value' : 'القيمة الحالية'}</th>
                     <th>{isEn ? 'Gain/Loss' : 'الربح/الخسارة'}</th>
                     <th>{isEn ? '% Gain/Loss' : '% الربح/الخسارة'}</th>
                     <th>{isEn ? 'Beta' : 'البيتا'}</th>
                     <th>{isEn ? 'Recommendation' : 'التوصية'}</th>
                     <th></th>
                   </tr>
                 </thead>
                 <tbody>
                   {processedHoldings.map(stock => {
                      const isProfit = stock.pl > 0;
                      const plToneClass = FINANCE_TONE_CLASSES[toneForAmount(stock.pl, { zeroIsNeutral: true })];
                      return (
                        <tr key={stock.id}>
                          {/* Symbol */}
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center' }}>
                              <input 
                                className="input-field" 
                                value={stock.ticker} 
                                onChange={e => handleTickerChange('holdings', stock.id, e.target.value)} 
                                onBlur={() => triggerImmediateFetch()} 
                                placeholder="AAPL" 
                                style={{ 
                                  textTransform: 'uppercase', 
                                  fontSize: '0.9rem', 
                                  fontWeight: 'bold', 
                                  padding: '0.4rem', 
                                  textAlign: 'center', 
                                  width: '95px',
                                  background: 'var(--bg-input)'
                                }} 
                              />
                              {(() => {
                                 const cleaned = stock.ticker?.toUpperCase().trim();
                                 const correction = REGIONAL_CORRECTIONS[cleaned];
                                 return correction && (
                                   <div 
                                     onClick={() => {
                                       handleTickerChange('holdings', stock.id, correction);
                                       setTimeout(() => triggerImmediateFetch(), 50);
                                     }}
                                     style={{ 
                                       fontSize: '0.65rem', 
                                       color: 'var(--accent-gold)', 
                                       cursor: 'pointer',
                                       textDecoration: 'underline',
                                       whiteSpace: 'nowrap'
                                     }}
                                   >
                                     {isEn ? `Did you mean ${correction}?` : `هل تقصد ${correction}؟`}
                                   </div>
                                 );
                              })()}
                            </div>
                          </td>

                          {/* Sector */}
                          <td>
                            <select 
                              className="input-field" 
                              value={stock.sector || ''} 
                              onChange={e => handleChange('holdings', stock.id, 'sector', e.target.value)}
                              style={{ 
                                padding: '0.4rem', 
                                fontSize: '0.9rem', 
                                width: '135px', 
                                background: 'var(--bg-input)', 
                                textAlign: 'center' 
                              }}
                            >
                              <option value="" disabled>{isEn ? 'Sector' : 'القطاع'}</option>
                              {SECTORS.map(sec => (
                                <option key={sec.value} value={sec.value}>
                                  {isEn ? sec.labelEn : sec.labelAr}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Purchase Price */}
                          <td>
                            <FinancialNumberInput 
                              step="any" 
                              className="input-field" 
                              value={stock.avgPrice === 0 ? '' : Number(getDisplayPrice(stock.avgPrice, stock.ticker, state.currencyPref).toFixed(state.currencyPref === 'usd' ? 2 : 3))} 
                              onChange={e => {
                                const val = Number(e.target.value);
                                const nativeVal = getNativePrice(val, stock.ticker, state.currencyPref);
                                handleChange('holdings', stock.id, 'avgPrice', nativeVal);
                              }} 
                              style={{ 
                                padding: '0.4rem', 
                                textAlign: 'center', 
                                width: '100px', 
                                fontSize: '0.9rem',
                                fontFamily: 'var(--font-mono)',
                                background: 'var(--bg-input)'
                              }} 
                            />
                          </td>

                          {/* Current Price */}
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }} title={!stock.isLivePriceAvailable ? (isEn ? 'Market price unavailable. Showing purchase price.' : 'سعر السوق غير متوفر. يعرض تكلفة الشراء.') : ''}>
                            <span style={{ color: !stock.isLivePriceAvailable ? 'var(--text-muted)' : 'inherit' }}>
                              {formatCurrencyVal(stock.displayCurrentPrice)}
                            </span>
                            {!stock.isLivePriceAvailable && (
                              <span style={{ marginLeft: '4px', fontSize: '0.75rem', color: 'var(--warning-400)' }}>ⓘ</span>
                            )}
                          </td>

                          {/* Quantity */}
                          <td>
                            <FinancialNumberInput 
                              className="input-field" 
                              value={stock.shares === 0 ? '' : stock.shares} 
                              onChange={e => handleChange('holdings', stock.id, 'shares', Number(e.target.value))} 
                              style={{ 
                                padding: '0.4rem', 
                                textAlign: 'center', 
                                width: '80px', 
                                fontSize: '0.9rem',
                                fontFamily: 'var(--font-mono)',
                                background: 'var(--bg-input)'
                              }} 
                            />
                          </td>

                          {/* Current Value */}
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                            {formatCurrencyVal(stock.positionValue)}
                          </td>

                          {/* Gain/Loss */}
                          <td className={plToneClass} style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                            {isProfit ? '+' : ''}{formatCurrencyVal(stock.pl)}
                          </td>

                          {/* % Gain/Loss */}
                          <td className={plToneClass} style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                            {isProfit ? '+' : ''}{stock.plPct.toFixed(2)}%
                          </td>

                          {/* Beta */}
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: '500' }}>
                            {stock.beta !== undefined ? stock.beta.toFixed(2) : '1.00'}
                          </td>

                          {/* Recommendation */}
                          <td>
                            <span style={{ 
                              padding: '4px 10px', 
                              borderRadius: '20px', 
                              fontSize: '0.8rem', 
                              fontWeight: '600',
                              color: stock.recommendation.color, 
                              background: stock.recommendation.bg,
                              whiteSpace: 'nowrap'
                            }}>
                              {isEn ? stock.recommendation.labelEn : stock.recommendation.labelAr}
                            </span>
                          </td>

                          {/* Delete Button */}
                          <td>
                            <button 
                              aria-label={isEn ? "Remove position" : "حذف"} 
                              onClick={() => handleRemove('holdings', stock.id)} 
                              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem' }}
                              onMouseEnter={e => e.target.style.color = 'var(--danger)'}
                              onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
                            >
                              ✖
                            </button>
                          </td>
                        </tr>
                      );
                   })}
                   
                   {/* Summary / Total Row */}
                   {processedHoldings.length > 0 && (
                     <tr className="portfolio-table-total">
                       <td colSpan={2} style={{ textAlign: isEn ? 'left' : 'right', paddingLeft: '24px', paddingRight: '24px' }}>
                         {isEn ? 'Total Portfolio' : 'إجمالي المحفظة'}
                       </td>
                       <td></td> {/* Purchase Price blank */}
                       <td></td> {/* Current Price blank */}
                       <td></td> {/* Quantity blank */}
                       <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                         {formatCurrencyVal(totalValue)}
                       </td>
                       <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: totalGainLoss >= 0 ? 'var(--accent-save)' : 'var(--danger)' }}>
                         {totalGainLoss >= 0 ? '+' : ''}{formatCurrencyVal(totalGainLoss)}
                       </td>
                       <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: totalGainLoss >= 0 ? 'var(--accent-save)' : 'var(--danger)' }}>
                         {totalGainLoss >= 0 ? '+' : ''}{totalGainLossPct.toFixed(2)}%
                       </td>
                       <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                         {weightedBeta.toFixed(2)}
                       </td>
                       <td></td> {/* Recommendation blank */}
                       <td></td> {/* Delete blank */}
                     </tr>
                   )}
                 </tbody>
               </table>
             </div>
          )}
        </div>

        {/* Sector Allocation Chart */}
        {processedHoldings.length > 0 && sectorChartData.length > 0 && (
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', marginBottom: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
              <PieChartIcon size={24} /> {isEn ? 'Sector Allocation' : 'توزيع قطاعات المحفظة'}
            </h3>
            <div style={{ width: '100%', height: '350px', direction: 'ltr' }}>
              <div className="min-w-0 w-full" style={{ width: '100%', height: 350, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height={350} minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 350 }}>
                <PieChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                  <Pie
                    data={sectorChartData}
                    cx="50%"
                    cy="45%"
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {sectorChartData.map((entry, index) => {
                      const sectorObj = SECTORS.find(s => s.labelEn === entry.name || s.labelAr === entry.name) || { value: 'Other' };
                      const color = SECTOR_COLORS[sectorObj.value] || SECTOR_COLORS.Other;
                      return <Cell key={`cell-${index}`} fill={color} stroke="var(--bg-panel)" strokeWidth={2} />;
                    })}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                   <Legend 
                     verticalAlign="bottom" 
                     height={36} 
                     iconType="circle"
                     formatter={(value, entry) => {
                       const val = entry.payload.value;
                       const pct = totalValue > 0 ? ((val / totalValue) * 100).toFixed(1) : 0;
                       return <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{value} ({pct}%)</span>;
                     }}
                   />
                </PieChart>
              </ResponsiveContainer>
</div>
            </div>
          </div>
        )}

        {/* Radar Watchlist Section */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexDirection: 'row' }}>
             <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Radio size={24} /> {isEn ? 'Radar Watchlist' : 'رادار المراقبة'}</h3>
             {state.watchlist.length > 0 && (
               <button onClick={() => handleAdd('watchlist')} className="btn" style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)', border: '1px dashed var(--accent-blue)', padding: '0.5rem 1rem' }}>
                 + {isEn ? 'Add to Radar' : 'إضافة للرادار'}
               </button>
             )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.5rem' }}>
             {state.watchlist.length === 0 ? (
               <div className="animate-fade-in-up" style={{ gridColumn: '1 / -1', padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-panel)', borderRadius: '24px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                 <div style={{ opacity: 0.5, display: 'flex', alignItems: 'center' }}><Target size={64} /></div>
                 <div>
                   <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>{isEn ? 'Watchlist is Empty' : 'رادار المراقبة فارغ حالياً'}</h4>
                   <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>{isEn ? 'Add stocks to your radar to monitor their live prices and wait for the perfect entry target.' : 'أضف الأسهم التي تخطط لشرائها مستقبلاً وضع لها سعراً مستهدفاً. سيخبرك الرادار حين يكون السعر مناسباً للشراء.'}</p>
                 </div>
                 <button onClick={() => handleAdd('watchlist')} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'var(--accent-blue)', color: 'var(--text-on-blue)' }}>
                   <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>+ {isEn ? 'Add to Watchlist' : 'إضافة سهم للرادار'} <Target size={18} /></span>
                 </button>
               </div>
             ) : (
               state.watchlist.map(watch => {
                 const displayCurrent = getDisplayPrice(watch.currentPrice, watch.ticker, state.currencyPref);
                 const displayTarget = getDisplayPrice(watch.targetPrice, watch.ticker, state.currencyPref);
                 const distance = displayCurrent - displayTarget;
                 const distancePct = displayTarget > 0 ? (distance / displayTarget) * 100 : 0;
                 const isHit = displayCurrent <= displayTarget && displayTarget > 0;

                 return (
                   <div key={watch.id} className="glass-panel animate-fade-in-up" style={{ padding: '1.5rem', position: 'relative', borderTop: isHit ? '4px solid var(--accent-green)' : '1px solid var(--glass-border)', flex: '1 1 300px', maxWidth: '400px', minWidth: '300px' }}>
                      <button aria-label={isEn ? "Remove from watchlist" : "حذف من الرادار"} onClick={() => handleRemove('watchlist', watch.id)} style={{ position: 'absolute', top: '10px', right: isEn ? '10px' : 'auto', left: isEn ? 'auto' : '10px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✖</button>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexDirection: 'row' }}>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <MarketSearch 
                              className="input-field" 
                              value={watch.ticker} 
                              onChange={e => handleTickerChange('watchlist', watch.id, e.target.value)} 
                              onBlur={() => triggerImmediateFetch()} 
                              placeholder="TICKER" 
                              style={{ width: '120px', textTransform: 'uppercase', fontSize: '1.2rem', fontWeight: 'bold', padding: '0.5rem', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', textAlign: isEn ? 'left' : 'right' }} 
                            />
                            {(() => {
                              const cleaned = watch.ticker?.toUpperCase().trim();
                              const correction = REGIONAL_CORRECTIONS[cleaned];
                              return correction && (
                                <div 
                                  onClick={() => {
                                    handleTickerChange('watchlist', watch.id, correction);
                                    setTimeout(() => triggerImmediateFetch(), 50);
                                  }}
                                  style={{ 
                                    fontSize: '0.65rem', 
                                    color: 'var(--accent-gold)', 
                                    marginTop: '0.2rem', 
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    whiteSpace: 'nowrap',
                                    textAlign: isEn ? 'left' : 'right'
                                  }}
                                >
                                  {isEn ? `Did you mean ${correction}?` : `هل تقصد ${correction}؟`}
                                </div>
                              );
                            })()}
                          </div>
                         
                          <div style={{ textAlign: 'center', background: 'rgba(0,0,0,0.3)', padding: '0.5rem 1rem', borderRadius: '12px' }}>
                             <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{isEn ? 'Current Price' : 'السعر الحالي'}</div>
                             <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', fontSize: '1.1rem' }}>{formatCurrencyVal(displayCurrent)}</div>
                          </div>
                      </div>

                      <div style={{ marginBottom: '1.5rem' }}>
                         <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Target Buy Price' : 'سعر الشراء المستهدف'}</label>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: 'row' }}>
                           <span style={{ color: 'var(--text-muted)' }}>{currencySymbol}</span>
                           <FinancialNumberInput 
                             step="any" 
                             className="input-field" 
                             value={watch.targetPrice === 0 ? '' : Number(getDisplayPrice(watch.targetPrice, watch.ticker, state.currencyPref).toFixed(state.currencyPref === 'usd' ? 2 : 3))} 
                             onChange={e => {
                               const val = Number(e.target.value);
                               const nativeVal = getNativePrice(val, watch.ticker, state.currencyPref);
                               handleChange('watchlist', watch.id, 'targetPrice', nativeVal);
                             }} 
                             style={{ padding: '0.5rem', textAlign: 'center', fontFamily: 'var(--font-mono)' }} 
                           />
                         </div>
                      </div>

                      {watch.targetPrice > 0 && (
                        <div className="tooltip-container" style={{ width: '100%', direction: 'ltr', display: 'flex', flexDirection: 'column' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.5rem', width: '100%' }}>
                            <span style={{ color: isHit ? 'var(--accent-save)' : 'var(--text-secondary)', fontWeight: isHit ? 'bold' : 'normal', display: 'flex', alignItems: 'center' }}>
                              {isHit ? <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Target size={16} /> {isEn ? 'Target Reached!' : 'السعر مناسب للشراء!'}</span> : (isEn ? 'Distance to Target' : 'المسافة للهدف')}
                            </span>
                            <span style={{ fontFamily: 'var(--font-mono)', color: isHit ? 'var(--accent-save)' : 'var(--text-primary)', fontWeight: 'bold' }}>
                              {isHit ? '0%' : `${distancePct.toFixed(1)}%`}
                            </span>
                          </div>
                          <div style={{ width: '100%', height: '8px', background: 'var(--bg-input)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: isHit ? '100%' : `${Math.max(0, 100 - distancePct)}%`, background: isHit ? 'var(--accent-save)' : 'linear-gradient(90deg, var(--accent-blue), var(--accent-make))', transition: 'width 0.5s ease' }}></div>
                          </div>
                          {!isHit && (
                            <div className="tooltip-text" style={{ bottom: '120%' }}>
                              {isEn ? `Needs to drop ${formatCurrencyVal(distance)} ${currencySymbol} to reach your target.` : `يحتاج السهم للنزول بمقدار ${formatCurrencyVal(distance)} ${currencySymbol} للوصول لهدفك.`}
                            </div>
                          )}
                        </div>
                      )}
                   </div>
                 );
               })
             )}
          </div>
        </div>

      </div>
      
      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.3; }
          100% { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in {
          animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .portfolio-table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .portfolio-table th {
          padding: 14px 10px;
          color: var(--text-secondary);
          font-size: 0.85rem;
          font-weight: 700;
          border-bottom: 2px solid var(--border);
          text-align: center;
          white-space: nowrap;
        }
        .portfolio-table td {
          padding: 14px 10px;
          vertical-align: middle;
          border-bottom: 1px solid var(--border);
          text-align: center;
        }
        .portfolio-table tr:hover {
          background-color: var(--bg-hover);
        }
        .portfolio-table-total {
          background-color: rgba(255, 255, 255, 0.02);
          font-weight: bold;
        }
        .portfolio-table-total td {
          border-top: 2px solid var(--border) !important;
          border-bottom: 2px solid var(--border) !important;
          color: var(--text-primary);
        }
      `}</style>

      {showSuffixHelp && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
          padding: '1rem', boxSizing: 'border-box'
        }}>
          <div className="glass-panel animate-scale-in" style={{
            maxWidth: '650px', width: '100%', padding: '2rem',
            position: 'relative', overflowY: 'auto', maxHeight: '90vh',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)', border: '1px solid var(--glass-border)',
            textAlign: isEn ? 'left' : 'right'
          }}>
            <button 
              onClick={() => setShowSuffixHelp(false)} 
              style={{
                position: 'absolute', top: '15px', right: isEn ? '15px' : 'auto', left: isEn ? 'auto' : '15px',
                background: 'transparent', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer', fontSize: '1.2rem', transition: 'color 0.2s', zIndex: 10
              }}
              onMouseEnter={e => e.target.style.color = 'var(--text-primary)'}
              onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}
            >
              ✖
            </button>
            <h3 style={{ fontSize: '1.8rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem', flexDirection: 'row' }}>
              <Globe size={28} /> {isEn ? 'Exchange Suffix Reference' : 'دليل ملحقات البورصات العالمية'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem', lineHeight: '1.6' }}>
              {isEn 
                ? 'To retrieve live data for international and regional stocks, add the appropriate suffix to your ticker symbol.'
                : 'لجلب البيانات الفورية للأسهم المحلية والعالمية، يجب كتابة الرمز متبوعاً بالملحق المناسب للدولة.'}
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: isEn ? 'left' : 'right', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-primary)' }}>
                    <th style={{ padding: '0.75rem 0.5rem' }}>{isEn ? 'Country / Exchange' : 'الدولة / البورصة'}</th>
                    <th style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>{isEn ? 'Suffix' : 'الملحق'}</th>
                    <th style={{ padding: '0.75rem 0.5rem' }}>{isEn ? 'Example Ticker' : 'مثال للرمز'}</th>
                  </tr>
                </thead>
                <tbody>
                  {TICKER_DATA.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', fontWeight: 'bold' }}>
                        {isEn ? item.c : item.cAr} 
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', fontWeight: 'normal' }}>
                          {isEn ? item.x : item.xAr}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                        <code style={{ background: 'var(--bg-input)', color: 'var(--accent-gold)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>
                          {item.s}
                        </code>
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', fontFamily: 'var(--font-mono)', direction: 'ltr' }}>
                        {item.e}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '1.5rem', textAlign: isEn ? 'right' : 'left' }}>
              <button onClick={() => setShowSuffixHelp(false)} className="btn btn-primary" style={{ padding: '0.6rem 1.5rem', borderRadius: '8px' }}>
                {isEn ? 'Close' : 'إغلاق'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
