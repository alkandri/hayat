import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect, useRef } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Scale, BarChart3, ShieldCheck, Rocket, Globe, RefreshCw, Trash2, HelpCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import ProPaywall from '@/shared/ui/ProPaywall';
import { fetchQuote } from '../../../features/portfolios/services/quoteService';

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

const STOCK_DATABASE = {
  // Global Tech / Growth
  'AAPL': { name: 'Apple Inc.', divYield: 0.5, pb: 45.2, peTrail: 28.5, peFwd: 26.1, growth: 8.5 },
  'MSFT': { name: 'Microsoft Corp.', divYield: 0.8, pb: 12.4, peTrail: 35.2, peFwd: 31.0, growth: 12.0 },
  'GOOGL': { name: 'Alphabet Inc.', divYield: 0.0, pb: 6.8, peTrail: 25.1, peFwd: 21.5, growth: 15.2 },
  'GOOG': { name: 'Alphabet Inc.', divYield: 0.0, pb: 6.8, peTrail: 25.1, peFwd: 21.5, growth: 15.2 },
  'AMZN': { name: 'Amazon.com Inc.', divYield: 0.0, pb: 8.5, peTrail: 60.5, peFwd: 42.1, growth: 20.5 },
  'TSLA': { name: 'Tesla Inc.', divYield: 0.0, pb: 14.2, peTrail: 45.8, peFwd: 38.5, growth: 25.0 },
  'NVDA': { name: 'NVIDIA Corp.', divYield: 0.02, pb: 55.4, peTrail: 75.3, peFwd: 35.8, growth: 45.0 },
  'META': { name: 'Meta Platforms', divYield: 0.0, pb: 7.2, peTrail: 25.4, peFwd: 22.1, growth: 14.5 },
  
  // Global Value / Dividend
  'BRK.B': { name: 'Berkshire Hathaway', divYield: 0.0, pb: 1.5, peTrail: 10.5, peFwd: 12.1, growth: 8.0 },
  'V': { name: 'Visa Inc.', divYield: 0.7, pb: 14.5, peTrail: 30.2, peFwd: 26.5, growth: 12.5 },
  'JNJ': { name: 'Johnson & Johnson', divYield: 2.9, pb: 5.2, peTrail: 15.4, peFwd: 14.2, growth: 5.5 },
  'WMT': { name: 'Walmart Inc.', divYield: 1.4, pb: 5.8, peTrail: 25.4, peFwd: 22.1, growth: 6.5 },
  'PG': { name: 'Procter & Gamble', divYield: 2.4, pb: 7.5, peTrail: 24.1, peFwd: 21.5, growth: 5.0 },
  'JPM': { name: 'JPMorgan Chase', divYield: 2.6, pb: 1.6, peTrail: 10.5, peFwd: 10.2, growth: 4.5 },
  'KO': { name: 'Coca-Cola Co.', divYield: 3.1, pb: 10.2, peTrail: 24.5, peFwd: 21.2, growth: 5.5 },
  'PEP': { name: 'PepsiCo Inc.', divYield: 2.8, pb: 12.5, peTrail: 25.2, peFwd: 21.5, growth: 6.0 },
  'MCD': { name: 'McDonald\'s', divYield: 2.2, pb: -15.2, peTrail: 25.8, peFwd: 22.5, growth: 8.0 },
  'NKE': { name: 'NIKE Inc.', divYield: 1.5, pb: 10.5, peTrail: 28.5, peFwd: 25.1, growth: 10.0 },
  'DIS': { name: 'Walt Disney Co.', divYield: 1.2, pb: 1.8, peTrail: 22.5, peFwd: 18.5, growth: 12.0 },
  'INTC': { name: 'Intel Corp.', divYield: 1.5, pb: 1.1, peTrail: -15.5, peFwd: 25.5, growth: 5.0 },
  'AMD': { name: 'Advanced Micro Devices', divYield: 0.0, pb: 4.5, peTrail: 120.5, peFwd: 45.2, growth: 30.0 },

  // GCC / Local
  'KFH': { name: 'Kuwait Finance House', divYield: 2.5, pb: 2.1, peTrail: 18.5, peFwd: 16.5, growth: 10.5 },
  'NBK': { name: 'National Bank of Kuwait', divYield: 3.2, pb: 1.5, peTrail: 14.5, peFwd: 13.5, growth: 8.0 },
  'ZAIN': { name: 'Zain Group', divYield: 6.5, pb: 1.8, peTrail: 12.5, peFwd: 11.5, growth: 4.0 },
  'AGLTY': { name: 'Agility', divYield: 1.5, pb: 1.2, peTrail: 15.5, peFwd: 13.5, growth: 6.0 },
  '2222': { name: 'Saudi Aramco', divYield: 4.5, pb: 2.5, peTrail: 15.5, peFwd: 14.5, growth: 5.0 },
  '1120': { name: 'Al Rajhi Bank', divYield: 3.5, pb: 3.5, peTrail: 18.5, peFwd: 16.5, growth: 12.0 },
  '2010': { name: 'SABIC', divYield: 4.2, pb: 1.5, peTrail: 22.5, peFwd: 18.5, growth: 6.0 },
  'STC': { name: 'STC', divYield: 5.5, pb: 2.2, peTrail: 14.5, peFwd: 13.5, growth: 5.0 }
};

const createBlankStockRow = (id) => ({
  id,
  ticker: '',
  name: '',
  price: '',
  divYield: '',
  pb: '',
  peTrail: '',
  peFwd: '',
  growth: '',
});

const normalizeStockValuationState = (raw) => {
  const valueStocks = Array.isArray(raw?.valueStocks) && raw.valueStocks.length > 0
    ? raw.valueStocks
    : [createBlankStockRow(1)];
  const growthStocks = Array.isArray(raw?.growthStocks) && raw.growthStocks.length > 0
    ? raw.growthStocks
    : [createBlankStockRow(2)];
  return { valueStocks, growthStocks };
};

export default function StockValuations() {
  const { financialData, isDataLoading, updateExerciseData } = useFinanceData();
  const { currentUser } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  const activeUserKey = currentUser?.id || currentUser?.name || '';

  const [state, setState] = useState(() => normalizeStockValuationState(financialData?.stockValuations));
  const [showSuffixHelp, setShowSuffixHelp] = useState(false);
  const [loadingStocks, setLoadingStocks] = useState({});
  const hasUserEditedRef = useRef(false);
  const ownerKeyRef = useRef(activeUserKey);

  useEffect(() => {
    if (ownerKeyRef.current !== activeUserKey) {
      ownerKeyRef.current = activeUserKey;
      hasUserEditedRef.current = false;
    }
    if (isDataLoading || hasUserEditedRef.current) return;
    setState(normalizeStockValuationState(financialData?.stockValuations));
  }, [isDataLoading, financialData?.stockValuations, activeUserKey]);

  useEffect(() => {
    if (isDataLoading || !hasUserEditedRef.current) return;
    if (ownerKeyRef.current !== activeUserKey) return;
    if (typeof window !== 'undefined' && window.isSwitchingUser) return;
    updateExerciseData('stockValuations', state);
  }, [state, isDataLoading, activeUserKey, updateExerciseData]);

  const handleChange = (type, id, field, value) => {
    hasUserEditedRef.current = true;
    setState(prev => {
      const newState = { ...prev };
      newState[type] = prev[type].map(stock => {
        if (stock.id === id) {
          return { ...stock, [field]: value };
        }
        return stock;
      });
      return newState;
    });
  };

  const lookupStock = (tickerValue) => {
    if (!tickerValue) return null;
    const ticker = tickerValue.toUpperCase().trim();
    if (STOCK_DATABASE[ticker]) return { ticker, data: STOCK_DATABASE[ticker] };
    
    const suffixes = ['.KW', '.SR', '.DU', '.L', '.HK', '.AX', '.DE'];
    for (const suffix of suffixes) {
      if (ticker.endsWith(suffix)) {
        const stripped = ticker.slice(0, -suffix.length);
        if (STOCK_DATABASE[stripped]) {
          return { ticker, data: STOCK_DATABASE[stripped] };
        }
      }
    }
    
    if (ticker === '7010.SR' || ticker === '7010') {
      return { ticker: '7010.SR', data: STOCK_DATABASE['STC'] };
    }
    
    return null;
  };

  const generateDefaultGrowth = (ticker) => {
    const cleanTicker = ticker.toUpperCase().trim();
    if (STOCK_DATABASE[cleanTicker] && STOCK_DATABASE[cleanTicker].growth !== undefined) {
      return STOCK_DATABASE[cleanTicker].growth;
    }
    const stripped = cleanTicker.split('.')[0];
    if (STOCK_DATABASE[stripped] && STOCK_DATABASE[stripped].growth !== undefined) {
      return STOCK_DATABASE[stripped].growth;
    }
    const hash = cleanTicker.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
    return Number((5 + Math.abs(hash % 20)).toFixed(2));
  };

  const generateSimulatedData = (tickerValue, type) => {
    const ticker = tickerValue.toUpperCase().trim();
    const localResult = lookupStock(ticker);
    if (localResult) {
      return {
        name: localResult.data.name,
        peTrail: localResult.data.peTrail,
        peFwd: localResult.data.peFwd,
        pb: localResult.data.pb,
        divYield: localResult.data.divYield,
        growth: localResult.data.growth,
        price: type === 'valueStocks' ? 1.250 : 250.00,
        isRealData: false
      };
    }

    const hash = ticker.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
    const isKwd = ticker.endsWith('.KW');
    const isValue = type === 'valueStocks';

    const simulatedName = `${ticker} Corp.`;
    const pb = isValue 
      ? Number((0.8 + Math.abs(hash % 15) / 10).toFixed(2)) 
      : Number((3.5 + Math.abs(hash % 100) / 10).toFixed(2));
      
    const peTrail = isValue
      ? Number((8 + Math.abs(hash % 100) / 10).toFixed(2))
      : Number((25 + Math.abs(hash % 300) / 10).toFixed(2));
      
    const peFwd = Number((peTrail * (0.85 + (hash % 10) / 100)).toFixed(2));
    
    const divYield = isValue
      ? Number((2.5 + Math.abs(hash % 60) / 10).toFixed(2))
      : Number((Math.abs(hash % 10) < 3 ? (Math.abs(hash % 20) / 10) : 0).toFixed(2));
      
    const growth = isValue
      ? Number((3 + Math.abs(hash % 80) / 10).toFixed(2))
      : Number((12 + Math.abs(hash % 250) / 10).toFixed(2));
      
    const price = isKwd
      ? Number((0.2 + Math.abs(hash % 130) / 100).toFixed(3))
      : Number((10 + Math.abs(hash % 450)).toFixed(2));

    return {
      name: simulatedName,
      peTrail,
      peFwd,
      pb,
      divYield,
      growth,
      price,
      isRealData: false
    };
  };

  const handleFetchData = async (type, id, tickerValue) => {
    if (!tickerValue) return;
    const ticker = tickerValue.toUpperCase().trim();
    
    setLoadingStocks(prev => ({ ...prev, [id]: true }));
    
    try {
      const { quote, error } = await fetchQuote(ticker);
      if (error || !quote) throw new Error('API failed');
      
      if (quote) {
        const data = quote;
        
        let divYield = 0;
        if (data.trailingAnnualDividendYield !== undefined) {
          divYield = data.trailingAnnualDividendYield * 100;
        } else if (data.dividendYield !== undefined) {
          divYield = data.dividendYield * 100;
        } else if (data.trailingAnnualDividendRate !== undefined && data.regularMarketPrice) {
          divYield = (data.trailingAnnualDividendRate / data.regularMarketPrice) * 100;
        }
        
        let growth = 0;
        if (data.earningsGrowth !== undefined) {
          growth = data.earningsGrowth * 100;
        } else if (data.revenueGrowth !== undefined) {
          growth = data.revenueGrowth * 100;
        } else {
          growth = generateDefaultGrowth(ticker);
        }

        const isKwdPrice = ticker.endsWith('.KW') || data.currency === 'KWD' || data.currency === 'KWF';
        const newStockData = {
          ticker,
          name: data.displayName || data.shortName || ticker,
          peTrail: data.trailingPE !== undefined ? Number(data.trailingPE.toFixed(2)) : 0,
          peFwd: data.forwardPE !== undefined ? Number(data.forwardPE.toFixed(2)) : 0,
          pb: data.priceToBook !== undefined ? Number(data.priceToBook.toFixed(2)) : 0,
          divYield: Number(divYield.toFixed(2)),
          growth: Number(growth.toFixed(2)),
          price: data.regularMarketPrice !== undefined ? Number(data.regularMarketPrice.toFixed(isKwdPrice ? 3 : 2)) : ''
        };

        hasUserEditedRef.current = true;
        setState(prev => ({
          ...prev,
          [type]: prev[type].map(stock => {
            if (stock.id === id) {
              return { ...stock, ...newStockData };
            }
            return stock;
          })
        }));
        
        addToast(
          isEn ? `Successfully loaded data for ${ticker}` : `تم جلب بيانات ${ticker} بنجاح`, 
          'success'
        );
      } else {
        throw new Error('No results');
      }
    } catch (e) {
      console.warn('API error, falling back to simulated data for:', ticker, e);
      const fallback = generateSimulatedData(ticker, type);
      hasUserEditedRef.current = true;
      setState(prev => ({
        ...prev,
        [type]: prev[type].map(stock => {
          if (stock.id === id) {
            return { ...stock, ticker, ...fallback };
          }
          return stock;
        })
      }));
      addToast(
        isEn ? `Simulated data loaded for ${ticker}` : `تم تحميل بيانات افتراضية لـ ${ticker}`, 
        'info'
      );
    } finally {
      setLoadingStocks(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleAddStock = (type) => {
    hasUserEditedRef.current = true;
    setState(prev => ({
      ...prev,
      [type]: [
        ...prev[type],
        { id: Date.now(), ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' }
      ]
    }));
  };

  const handleRemoveStock = (type, id) => {
    hasUserEditedRef.current = true;
    setState(prev => ({
      ...prev,
      [type]: prev[type].filter(s => s.id !== id)
    }));
  };

  const calcAvg = (stocks, key) => {
    const valid = stocks.map(s => Number(s[key])).filter(v => !isNaN(v) && v > 0);
    return valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '0.00';
  };

  const calculateStockScore = (stock, isGrowthSchool) => {
    const peTrail = Number(stock.peTrail) || 0;
    const peFwd = Number(stock.peFwd) || 0;
    const pb = Number(stock.pb) || 0;
    const divYield = Number(stock.divYield) || 0;
    const growth = Number(stock.growth) || 0;

    if (!stock.ticker) {
      return {
        score: 0,
        decision: { ar: 'بانتظار الرمز', en: 'Awaiting Ticker' },
        color: '#6B7280',
        badgeClass: 'badge-muted',
        reasons: { 
          ar: ['يرجى إدخال الرمز وبدء التحليل.'], 
          en: ['Please enter ticker and start analysis.'] 
        }
      };
    }

    let score = 0;
    const reasonsAr = [];
    const reasonsEn = [];

    if (!isGrowthSchool) {
      // === VALUE SCHOOL SCORING ===
      // 1. Trailing P/E (Max 25)
      if (peTrail <= 0) {
        reasonsAr.push('الشركة خاسرة حالياً (مكرر أرباح سالب) مما يزيد مخاطر الاستثمار.');
        reasonsEn.push('Company is unprofitable (negative PE), which increases investment risk.');
      } else if (peTrail < 12) {
        score += 25;
        reasonsAr.push('مكرر أرباح تاريخي جذاب جداً ومثالي لمستثمري القيمة (أقل من 12).');
        reasonsEn.push('Extremely attractive trailing P/E (under 12).');
      } else if (peTrail <= 18) {
        score += 18;
        reasonsAr.push('مكرر أرباح تاريخي معتدل وآمن استثمارياً (12 - 18).');
        reasonsEn.push('Moderate and safe trailing P/E (12 - 18).');
      } else if (peTrail <= 25) {
        score += 10;
        reasonsAr.push('مكرر أرباح تاريخي مرتفع نسبياً لأسهم القيمة (18 - 25).');
        reasonsEn.push('Slightly high trailing P/E for a value stock (18 - 25).');
      } else {
        score += 2;
        reasonsAr.push('مكرر أرباح متضخم (فوق 25)، السهم يباع بعلاوة سعرية عالية.');
        reasonsEn.push('Inflated trailing P/E (over 25); premium price.');
      }

      // 2. Forward P/E (Max 20)
      if (peFwd <= 0) {
        reasonsAr.push('توقعات باستمرار الخسائر أو تراجع الأرباح المستقبلية.');
        reasonsEn.push('Negative forward P/E; expected earnings decline.');
      } else if (peFwd < 10) {
        score += 20;
        reasonsAr.push('مكرر أرباح مستقبلية واعد وممتاز جداً (أقل من 10).');
        reasonsEn.push('Outstanding forward P/E (under 10).');
      } else if (peFwd <= 15) {
        score += 15;
        reasonsAr.push('مكرر أرباح مستقبلي جيد ومقبول.');
        reasonsEn.push('Good forward P/E in acceptable range.');
      } else if (peFwd <= 22) {
        score += 8;
        reasonsAr.push('مكرر أرباح مستقبلي مرتفع نسبياً.');
        reasonsEn.push('Relatively high forward P/E.');
      } else {
        score += 1;
        reasonsAr.push('مكرر الأرباح المستقبلي مرتفع جداً وغير مغرٍ للقيمة.');
        reasonsEn.push('Very high forward P/E, not attractive for value.');
      }

      // 3. Price-to-Book (Max 20)
      if (pb <= 0) {
        reasonsAr.push('قيمة دفترية سالبة (الديون تتخطى الأصول).');
        reasonsEn.push('Negative book value (debts exceed assets).');
      } else if (pb < 1.2) {
        score += 20;
        reasonsAr.push('مكرر دفترية ممتاز (أقل من 1.2) يعني شراء أصول الشركة بأقل من قيمتها.');
        reasonsEn.push('Excellent P/B (under 1.2), buying assets below book value.');
      } else if (pb <= 2.0) {
        score += 15;
        reasonsAr.push('مكرر قيمة دفترية آمن وفي النطاق الطبيعي (1.2 - 2.0).');
        reasonsEn.push('Healthy and safe P/B ratio (1.2 - 2.0).');
      } else if (pb <= 3.5) {
        score += 8;
        reasonsAr.push('مكرر قيمة دفترية متوسط (2.0 - 3.5) يعكس تقييم أصول مرتفع.');
        reasonsEn.push('Moderate P/B ratio (2.0 - 3.5).');
      } else {
        score += 1;
        reasonsAr.push('مكرر قيمة دفترية متضخم لأسهم القيمة (أكثر من 3.5).');
        reasonsEn.push('High P/B ratio for value standards (over 3.5).');
      }

      // 4. Dividend Yield (Max 20)
      if (divYield >= 4.5) {
        score += 20;
        reasonsAr.push('عائد توزيعات أرباح سخي جداً وممتاز للدخل المستمر (فوق 4.5%).');
        reasonsEn.push('Generous and excellent dividend yield (above 4.5%).');
      } else if (divYield >= 3.0) {
        score += 15;
        reasonsAr.push('عائد توزيعات أرباح جيد ومستقر (3% - 4.5%).');
        reasonsEn.push('Good and stable dividend yield (3% - 4.5%).');
      } else if (divYield >= 1.5) {
        score += 8;
        reasonsAr.push('عائد توزيعات مقبول ولكنه دون طموح مستثمري الدخل.');
        reasonsEn.push('Acceptable but moderate dividend yield.');
      } else if (divYield > 0) {
        score += 3;
        reasonsAr.push('توزيعات أرباح ضئيلة جداً.');
        reasonsEn.push('Very small dividend yield.');
      } else {
        reasonsAr.push('الشركة لا توزع أرباحاً حالياً، وهو عيب واضح لأسهم القيمة.');
        reasonsEn.push('Company pays no dividends; disadvantage for value.');
      }

      // 5. Expected Growth (Max 15)
      if (growth >= 10) {
        score += 15;
        reasonsAr.push('نمو متوقع قوي لشركة قيمة (أعلى من 10%).');
        reasonsEn.push('Strong expected growth for a value stock (above 10%).');
      } else if (growth >= 6) {
        score += 10;
        reasonsAr.push('معدل نمو متوقع مستقر ومعتدل (6% - 10%).');
        reasonsEn.push('Moderate and stable expected growth (6% - 10%).');
      } else if (growth >= 2) {
        score += 5;
        reasonsAr.push('نمو بطيء جداً (2% - 6%).');
        reasonsEn.push('Very slow expected growth (2% - 6%).');
      } else {
        reasonsAr.push('نمو راكد أو سالب، خطر الوقوع في فخ القيمة المضلل.');
        reasonsEn.push('Stagnant growth, high risk of a value trap.');
      }

    } else {
      // === GROWTH SCHOOL SCORING ===
      // 1. PEG Ratio (Max 30)
      if (peTrail > 0 && growth > 0) {
        const peg = peTrail / growth;
        if (peg < 1.0) {
          score += 30;
          reasonsAr.push(`مكرر PEG ممتاز وثوري (${peg.toFixed(2)})؛ النمو يتخطى التقييم السعري.`);
          reasonsEn.push(`Ideal PEG ratio (${peg.toFixed(2)}); growth outstrips the valuation.`);
        } else if (peg <= 1.5) {
          score += 22;
          reasonsAr.push(`مكرر PEG جيد (${peg.toFixed(2)})؛ سعر السهم عادل مقارنة بالنمو.`);
          reasonsEn.push(`Good PEG ratio (${peg.toFixed(2)}); fairly priced for growth.`);
        } else if (peg <= 2.2) {
          score += 12;
          reasonsAr.push(`مكرر PEG مرتفع قليلاً (${peg.toFixed(2)})؛ السهم يعكس توقعات نمو متفائلة.`);
          reasonsEn.push(`Slightly high PEG ratio (${peg.toFixed(2)}).`);
        } else {
          score += 2;
          reasonsAr.push(`مكرر PEG متضخم (${peg.toFixed(2)})؛ النمو المتوقع لا يبرر سعر السهم حالياً.`);
          reasonsEn.push(`Overpriced PEG ratio (${peg.toFixed(2)}); growth doesn't justify price.`);
        }
      } else {
        reasonsAr.push('عجز في احتساب PEG لعدم وجود أرباح إيجابية أو نمو.');
        reasonsEn.push('Cannot compute PEG; negative earnings/growth.');
      }

      // 2. Expected Growth (Max 30)
      if (growth >= 20) {
        score += 30;
        reasonsAr.push('معدل نمو متوقع هائل واستثنائي لأسهم النمو (فوق 20%).');
        reasonsEn.push('Exceptional expected growth (above 20%).');
      } else if (growth >= 15) {
        score += 22;
        reasonsAr.push('معدل نمو متوقع قوي جداً ومناسب للنمو (15% - 20%).');
        reasonsEn.push('Very strong expected growth (15% - 20%).');
      } else if (growth >= 8) {
        score += 12;
        reasonsAr.push('نمو مقبول ومعتدل لأسهم النمو الكبيرة (8% - 15%).');
        reasonsEn.push('Acceptable growth for large caps (8% - 15%).');
      } else {
        score += 2;
        reasonsAr.push('نمو بطيء (دون 8%) يخرجه من تصنيف أسهم النمو الجريئة.');
        reasonsEn.push('Slow growth (under 8%), unsuited for growth investing.');
      }

      // 3. EPS Trailing vs Forward (Max 15)
      if (peTrail > 0 && peFwd > 0) {
        const peDiff = ((peTrail - peFwd) / peTrail) * 100;
        if (peDiff >= 10) {
          score += 15;
          reasonsAr.push(`تحسن قوي متوقع في الأرباح المستقبلية يخفض المكرر بـ ${peDiff.toFixed(0)}%.`);
          reasonsEn.push(`Strong earnings expansion lowering forward P/E by ${peDiff.toFixed(0)}%.`);
        } else if (peDiff > 0) {
          score += 8;
          reasonsAr.push('تحسن طفيف متوقع في الأرباح للعام القادم.');
          reasonsEn.push('Slight improvement in next year earnings.');
        } else {
          score += 2;
          reasonsAr.push('المكرر المستقبلي مساوٍ أو أسوأ، تراجع أو ثبات متوقع للربحية.');
          reasonsEn.push('Forward P/E is equal or worse; flat earnings expected.');
        }
      } else {
        score += 2;
        reasonsAr.push('توقعات أرباح سالبة أو غير متوفرة.');
        reasonsEn.push('Negative or unavailable multiples.');
      }

      // 4. Price-to-Book (Max 15)
      if (pb <= 0) {
        reasonsAr.push('قيمة دفترية سالبة تفوق رأس المال.');
        reasonsEn.push('Negative book value.');
      } else if (pb < 4.0) {
        score += 15;
        reasonsAr.push('مكرر قيمة دفترية منخفض وممتاز جداً لسهم نمو (أقل من 4).');
        reasonsEn.push('Very low and excellent P/B for a growth stock (under 4).');
      } else if (pb <= 8.0) {
        score += 10;
        reasonsAr.push('مكرر قيمة دفترية معتدل لقطاع النمو والتكنولوجيا (4 - 8).');
        reasonsEn.push('Moderate P/B ratio for tech/growth (4 - 8).');
      } else if (pb <= 15.0) {
        score += 5;
        reasonsAr.push('مكرر قيمة دفترية مرتفع (8 - 15) يعكس علاوة سعرية عالية.');
        reasonsEn.push('High P/B ratio (8 - 15) reflecting a large premium.');
      } else {
        score += 1;
        reasonsAr.push('مكرر قيمة دفترية متضخم وفلكي (فوق 15).');
        reasonsEn.push('Astronomical P/B ratio (over 15).');
      }

      // 5. Dividend Yield (Max 10)
      if (divYield > 0) {
        score += 10;
        reasonsAr.push('عائد توزيعات إضافي بجانب النمو المتسارع (ميزة إضافية).');
        reasonsEn.push('Bonus: The stock provides a dividend yield alongside growth.');
      } else {
        score += 8;
        reasonsAr.push('عدم توزيع أرباح أمر طبيعي لأسهم النمو لإعادة استثمار الكاش للتوسع.');
        reasonsEn.push('No dividends; typical for growth stocks reinvesting cash.');
      }
    }

    let decision = { ar: '', en: '' };
    let color = '';
    
    if (score >= 80) {
      decision = { ar: 'فرصة دخول ممتازة', en: 'Excellent Entry' };
      color = '#10B981'; // Emerald Green
    } else if (score >= 60) {
      decision = { ar: 'دخول مناسب / قيمة جيدة', en: 'Good Entry' };
      color = '#3B82F6'; // Blue
    } else if (score >= 40) {
      decision = { ar: 'قيمة عادلة / احتفاظ', en: 'Fair Value / Hold' };
      color = '#F59E0B'; // Amber
    } else {
      decision = { ar: 'مقوم بأكثر من قيمته', en: 'Overvalued / Avoid' };
      color = '#EF4444'; // Red
    }

    let decisionStatus = { tag: { ar: '', en: '' }, color: '', why: { ar: '', en: '' } };
    
    // Decision Status Scoring Logic
    const peTrailVal = Number(stock.peTrail) || 0;
    const peFwdVal = Number(stock.peFwd) || 0;
    const pbVal = Number(stock.pb) || 0;
    const growthVal = Number(stock.growth) || 0;

    if (score >= 80) {
      decisionStatus = {
        tag: { ar: 'شراء قوي (قيمة عميقة)', en: 'Strong Buy (Deep Value)' },
        color: '#10B981', // Bright Green
        why: {
          ar: 'الشركة تملك مؤشرات مالية قوية جداً (نقاط التقييم فوق 80) مع مكررات منخفضة أو نمو يبرر السعر الحالي.',
          en: 'Very strong financial metrics (score above 80) with low valuation multiples or high growth justifying the price.'
        }
      };
    } else if (peTrailVal <= 0 || pbVal <= 0 || score < 45) {
      decisionStatus = {
        tag: { ar: 'تجنب / أعد التقييم', en: 'Avoid / Re-evaluate' },
        color: '#EF4444', // Red
        why: {
          ar: 'مخاطر استثمارية عالية بسبب نقاط تقييم منخفضة (دون 45) أو تكبد الشركة لخسائر أو قيمة دفترية سالبة.',
          en: 'High investment risk due to a low overall score (below 45), negative earnings (unprofitable), or negative book value.'
        }
      };
    } else if (isGrowthSchool && growthVal >= 20 && (peTrailVal >= 35 || peFwdVal >= 30)) {
      decisionStatus = {
        tag: { ar: 'صفقة مضاربية', en: 'Speculative Trade' },
        color: '#3B82F6', // Blue
        why: {
          ar: 'سهم ذو نمو متوقع صاروخي (فوق 20%) وتذبذب مرتفع مع مكررات أرباح فلكية؛ مناسب للمضاربة وليس للاستثمار طويل الأجل.',
          en: 'High-growth/high-volatility stock with premium valuation; suitable for short-term gains rather than long-term holds.'
        }
      };
    } else if (score >= 60 && (peTrailVal > 20 || peFwdVal > 18 || pbVal > 3)) {
      decisionStatus = {
        tag: { ar: 'انتظر وراقب', en: 'Wait & Watch' },
        color: '#F59E0B', // Amber/Yellow
        why: {
          ar: 'الشركة ذات أساسيات جيدة، لكن مكرر الأرباح الحالي مرتفع؛ يفضل الانتظار لتراجع السعر للحصول على نقطة دخول أفضل.',
          en: 'Excellent company fundamentals, but the current price is premium; wait for a price pullback for a better entry.'
        }
      };
    } else {
      decisionStatus = {
        tag: { ar: 'احتفاظ / حيادي', en: 'Hold / Neutral' },
        color: '#6B7280', // Gray/Slate
        why: {
          ar: 'أداء السهم ومتوسط مكرراته المالية يتماشى مع اتجاهات السوق العامة حالياً دون مؤشرات خطر أو فرص نمو استثنائية.',
          en: 'Average stock performance and financial multiples in line with current market trends, showing no major risks or catalysts.'
        }
      };
    }

    return {
      score,
      decision,
      color,
      reasons: { ar: reasonsAr.slice(0, 3), en: reasonsEn.slice(0, 3) },
      decisionStatus
    };
  };

  const metricsList = [
    { key: 'divYield', label: isEn ? 'Div Yield (%)' : 'العائد الموزع (%)', desc: isEn ? 'Annual dividend payments divided by stock price.' : 'يمثّل التوزيعات النقدية السنوية مقارنة بسعر السهم.' },
    { key: 'pb', label: isEn ? 'P/B Ratio' : 'مكرر الدفترية P/B', desc: isEn ? 'Price-to-Book ratio comparing stock price to book value.' : 'مكرر القيمة الدفترية يقارن السعر السوقي بالقيمة المحاسبية.' },
    { key: 'peTrail', label: isEn ? 'Trailing P/E' : 'Trailing P/E', desc: isEn ? 'Price-to-Earnings ratio based on past 12-month earnings.' : 'مكرر الأرباح لآخر 12 شهراً.' },
    { key: 'peFwd', label: isEn ? 'Forward P/E' : 'Forward P/E', desc: isEn ? 'Price-to-Earnings ratio based on forecast earnings next year.' : 'مكرر الأرباح المتوقعة للـ 12 شهراً القادمة.' },
    { key: 'growth', label: isEn ? 'Expected Growth (%)' : 'النمو المتوقع (%)', desc: isEn ? 'Expected annual earnings growth rate.' : 'معدل النمو السنوي المتوقع لأرباح الشركة.' }
  ];

  return (
    <ProPaywall featureName="Live Stock Valuations" featureNameAr="التقييم الحي للأسهم">
      <div className="center-content" style={{ paddingBottom: '4rem' }}>
        <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1200px', textAlign: isEn ? 'left' : 'right' }}>
          
          <header style={{ marginBottom: '3rem', textAlign: 'center', position: 'relative' }}>
             <div style={{ display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', marginBottom: '1.5rem' }}>
               <button onClick={() => setShowSuffixHelp(true)} className="btn-secondary" style={{ padding: '0.6rem 1.2rem', borderRadius: '50px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                 <Globe size={16} /> {isEn ? 'Exchange Suffixes' : 'ملحقات البورصة'}
               </button>
             </div>
             <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                <Scale size={36} /> {isEn ? 'Stock Valuation (Value vs Growth)' : 'تقييم الأسهم (القيمة مقابل النمو)'}
             </h2>
             <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
               {isEn 
                 ? 'Evaluate stocks before investing. Enter a ticker to fetch real-time financial metrics, compare schools, and receive dynamic value-growth investment scores.' 
                 : 'قيم الأسهم بذكاء قبل اتخاذ القرار الاستثماري. أدخل رمز السهم لجلب البيانات المالية الفورية، وقارن متوسطات المدرستين مع احتساب نقاط التقييم الديناميكية.'}
             </p>
          </header>

          {/* AVERAGES DASHBOARD - THE VS BATTLE */}
          <div className="glass-panel" style={{ padding: '2rem', marginBottom: '3rem', position: 'relative', overflow: 'hidden' }}>
             <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '4px', background: 'linear-gradient(90deg, var(--accent-green) 0%, var(--accent-blue) 100%)' }}></div>
             <h3 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <BarChart3 size={24} /> {isEn ? 'Investment Schools Averages Comparison' : 'مقارنة متوسطات المدارس الاستثمارية'}
             </h3>
             
             <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1.5rem', width: '100%' }}>
                {metricsList.map(m => {
                   const avgValue = calcAvg(state.valueStocks, m.key);
                   const avgGrowth = calcAvg(state.growthStocks, m.key);
                   
                   return (
                     <div key={m.key} className="hover-glow" style={{ background: 'var(--bg-card)', flex: '1 1 200px', maxWidth: '280px', padding: '1.5rem 1rem', borderRadius: '16px', textAlign: 'center', border: '1px solid var(--glass-border)', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '1.5rem', minHeight: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                           <span className="tooltip-container">
                             {m.label}
                             <span className="tooltip-text">{m.desc}</span>
                           </span>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '0.5rem', borderRadius: '12px' }}>
                           <div style={{ flex: 1, color: 'var(--accent-green)', minWidth: 0 }}>
                              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.8, marginBottom: '0.2rem' }}>{isEn ? 'Value' : 'القيمة'}</div>
                              <div style={{ fontWeight: '900', fontSize: '1.4rem', wordBreak: 'break-word' }}>{avgValue}</div>
                           </div>
                           <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', background: 'var(--bg-input)', padding: '4px 6px', borderRadius: '8px', margin: '0 5px', flexShrink: 0 }}>VS</div>
                           <div style={{ flex: 1, color: 'var(--accent-blue)', minWidth: 0 }}>
                              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.8, marginBottom: '0.2rem' }}>{isEn ? 'Growth' : 'النمو'}</div>
                              <div style={{ fontWeight: '900', fontSize: '1.4rem', wordBreak: 'break-word' }}>{avgGrowth}</div>
                           </div>
                        </div>
                     </div>
                   )
                })}
             </div>
          </div>

          {/* GRIDS */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2.5rem' }}>
             
             {/* VALUE STOCKS */}
             <div>
                <div style={{ paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                   <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                      <h3 style={{ margin: 0, color: 'var(--accent-green)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', borderBottom: '3px solid var(--accent-green)', paddingBottom: '0.25rem' }}>
                        <ShieldCheck size={24} /> {isEn ? 'Value Investing' : 'مدرسة القيمة (Value Investing)'}
                      </h3>
                      <p style={{ margin: 0, marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {isEn ? 'Cheap stocks, low multiples, steady dividends.' : 'أسهم رخيصة، مكررات منخفضة، وتوزيعات أرباح ثابتة.'}
                      </p>
                   </div>
                   <button className="btn" onClick={() => handleAddStock('valueStocks')} style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-green)', border: '1px solid var(--accent-green)', padding: '0.4rem 1rem', borderRadius: '8px', fontSize: '0.85rem' }}>
                      {isEn ? '+ Add Stock' : '+ إضافة سهم'}
                   </button>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                   {state.valueStocks.map((stock) => {
                      const analysis = calculateStockScore(stock, false);
                      const isLoading = loadingStocks[stock.id];

                      return (
                        <div key={stock.id} className="glass-panel hover-glow accent-green" style={{ padding: '1.5rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                           {state.valueStocks.length > 1 && (
                             <button aria-label={isEn ? "Remove stock" : "حذف السهم"} onClick={() => handleRemoveStock('valueStocks', stock.id)} style={{ position: 'absolute', top: '12px', left: isEn ? 'auto' : '12px', right: isEn ? '12px' : 'auto', background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.2rem', transition: 'transform 0.2s' }} onMouseEnter={e => e.target.style.transform = 'scale(1.2)'} onMouseLeave={e => e.target.style.transform = 'scale(1)'}>×</button>
                           )}
                           
                           {/* HEADER SECTION */}
                           <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginTop: '0.5rem' }}>
                              <div style={{ flex: '1', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                                <div style={{ display: 'flex', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                                  <input 
                                    className="input-field" 
                                    placeholder={isEn ? "Ticker" : "الرمز"} 
                                    value={stock.ticker} 
                                    onChange={e => handleChange('valueStocks', stock.id, 'ticker', e.target.value)} 
                                    onBlur={e => handleFetchData('valueStocks', stock.id, e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleFetchData('valueStocks', stock.id, stock.ticker)}
                                    style={{ textTransform: 'uppercase', width: '100%', border: 'none', borderRadius: 0, paddingRight: '0.75rem' }} 
                                  />
                                  <button 
                                    type="button" 
                                    disabled={isLoading}
                                    onClick={() => handleFetchData('valueStocks', stock.id, stock.ticker)}
                                    style={{ background: 'var(--bg-hover)', border: 'none', borderLeft: isEn ? '1px solid var(--border)' : 'none', borderRight: isEn ? 'none' : '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '42px', color: 'var(--accent-green)' }}
                                    title={isEn ? "Fetch Real-Time Metrics" : "جلب البيانات الفورية"}
                                  >
                                    <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} style={{ transition: 'transform 0.3s' }} />
                                  </button>
                                </div>
                                {(() => {
                                  const cleaned = stock.ticker?.toUpperCase().trim();
                                  const correction = REGIONAL_CORRECTIONS[cleaned];
                                  return correction && (
                                    <div 
                                      onClick={() => {
                                        handleChange('valueStocks', stock.id, 'ticker', correction);
                                        handleFetchData('valueStocks', stock.id, correction);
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
                              <input className="input-field" placeholder={isEn ? "Company Name" : "اسم الشركة"} value={stock.name} onChange={e => handleChange('valueStocks', stock.id, 'name', e.target.value)} style={{ flex: '1.5' }} />
                           </div>
                           
                           {/* METRICS NETWORK */}
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                             {metricsList.map(m => (
                               <label key={m.key} style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                  <span className="tooltip-container" style={{ alignSelf: 'flex-start', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {m.label} <HelpCircle size={12} style={{ color: 'var(--text-muted)' }} />
                                    <span className="tooltip-text">{m.desc}</span>
                                  </span>
                                  <FinancialNumberInput formatAs="number" step="any" min="0" className="input-field" style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right', fontSize: '0.9rem' }} value={stock[m.key] === 0 ? '0' : stock[m.key] || ''} onChange={e => handleChange('valueStocks', stock.id, m.key, e.target.value)} />
                               </label>
                             ))}
                           </div>

                           {/* INVESTMENT SCORING & DECISION INDICATOR */}
                           {stock.ticker && (
                             <div style={{ marginTop: '0.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--glass-border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                    {isEn ? 'Investment Rating:' : 'التقييم الاستثماري:'}
                                  </span>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                                    {isEn ? `${analysis.score}/100 Points` : `${analysis.score}/100 نقطة`}
                                  </span>
                                </div>

                                {/* SCORE PROGRESS BAR */}
                                <div style={{ height: '8px', background: 'var(--bg-input)', borderRadius: '10px', overflow: 'hidden', position: 'relative' }}>
                                  <div style={{ height: '100%', width: `${analysis.score}%`, backgroundColor: analysis.color, transition: 'width 0.5s ease-in-out', borderRadius: '10px', boxShadow: `0 0 8px ${analysis.color}80` }}></div>
                                </div>

                                {/* DECISION BADGE */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '0.2rem' }}>
                                  <div style={{
                                    padding: '0.4rem 0.8rem',
                                    borderRadius: '8px',
                                    fontSize: '0.8rem',
                                    fontWeight: 'bold',
                                    color: '#ffffff',
                                    backgroundColor: analysis.color,
                                    boxShadow: `0 3px 10px ${analysis.color}30`,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                  }}>
                                    {analysis.score >= 60 ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                                    {isEn ? analysis.decision.en : analysis.decision.ar}
                                  </div>
                                </div>

                                {/* DECISION STATUS TAG */}
                                <div style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'space-between',
                                  marginTop: '0.25rem',
                                  padding: '0.5rem 0.75rem',
                                  background: 'rgba(255,255,255,0.01)',
                                  borderRadius: '8px',
                                  border: '1px solid var(--glass-border)'
                                }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                      {isEn ? 'Decision Status:' : 'حالة القرار:'}
                                    </span>
                                    <span style={{
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: 'bold',
                                      color: '#ffffff',
                                      backgroundColor: analysis.decisionStatus.color,
                                      boxShadow: `0 2px 8px ${analysis.decisionStatus.color}30`,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      {isEn ? analysis.decisionStatus.tag.en : analysis.decisionStatus.tag.ar}
                                    </span>
                                  </div>
                                  
                                  {/* Why Tooltip */}
                                  <span className="tooltip-container" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', cursor: 'help', position: 'relative', flexShrink: 0 }}>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', textDecoration: 'underline' }}>
                                      {isEn ? 'Why?' : 'لماذا؟'}
                                    </span>
                                    <HelpCircle size={12} style={{ color: 'var(--accent-gold)' }} />
                                    <span className="tooltip-text" style={{ 
                                      width: '240px', 
                                      left: isEn ? 'auto' : '50%', 
                                      right: isEn ? '50%' : 'auto',
                                      transform: isEn ? 'translateX(50%)' : 'translateX(-50%)',
                                      fontSize: '0.72rem',
                                      lineHeight: '1.4',
                                      padding: '0.6rem',
                                      whiteSpace: 'normal',
                                      bottom: '125%'
                                    }}>
                                      {isEn ? analysis.decisionStatus.why.en : analysis.decisionStatus.why.ar}
                                    </span>
                                  </span>
                                </div>

                                {/* ANALYSIS CRITERIA */}
                                <ul style={{ margin: 0, paddingLeft: isEn ? '1.25rem' : 0, paddingRight: isEn ? 0 : '1.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '0.25rem' }}>
                                  {(isEn ? analysis.reasons.en : analysis.reasons.ar).map((reason, idx) => (
                                    <li key={idx} style={{ lineHeight: '1.4' }}>{reason}</li>
                                  ))}
                                </ul>
                             </div>
                           )}
                        </div>
                      );
                   })}
                </div>
             </div>

             {/* GROWTH STOCKS */}
             <div>
                <div style={{ paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                   <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                      <h3 style={{ margin: 0, color: 'var(--accent-blue)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', borderBottom: '3px solid var(--accent-blue)', paddingBottom: '0.25rem' }}>
                        <Rocket size={24} /> {isEn ? 'Growth Investing' : 'مدرسة النمو (Growth Investing)'}
                      </h3>
                      <p style={{ margin: 0, marginTop: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {isEn ? 'High growth, extreme multiples, higher risk.' : 'شركات تنمو بقوة، مكررات عالية جداً، ومخاطرة أعلى.'}
                      </p>
                   </div>
                   <button className="btn" onClick={() => handleAddStock('growthStocks')} style={{ background: 'rgba(99, 179, 237, 0.1)', color: 'var(--accent-blue)', border: '1px solid var(--accent-blue)', padding: '0.4rem 1rem', borderRadius: '8px', fontSize: '0.85rem' }}>
                      {isEn ? '+ Add Stock' : '+ إضافة سهم'}
                   </button>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                   {state.growthStocks.map((stock) => {
                      const analysis = calculateStockScore(stock, true);
                      const isLoading = loadingStocks[stock.id];

                      return (
                        <div key={stock.id} className="glass-panel hover-glow accent-blue" style={{ padding: '1.5rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                           {state.growthStocks.length > 1 && (
                             <button aria-label={isEn ? "Remove stock" : "حذف السهم"} onClick={() => handleRemoveStock('growthStocks', stock.id)} style={{ position: 'absolute', top: '12px', left: isEn ? 'auto' : '12px', right: isEn ? '12px' : 'auto', background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.2rem', transition: 'transform 0.2s' }} onMouseEnter={e => e.target.style.transform = 'scale(1.2)'} onMouseLeave={e => e.target.style.transform = 'scale(1)'}>×</button>
                           )}
                           
                           {/* HEADER SECTION */}
                           <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginTop: '0.5rem' }}>
                              <div style={{ flex: '1', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                                <div style={{ display: 'flex', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                                  <input 
                                    className="input-field" 
                                    placeholder={isEn ? "Ticker" : "الرمز"} 
                                    value={stock.ticker} 
                                    onChange={e => handleChange('growthStocks', stock.id, 'ticker', e.target.value)} 
                                    onBlur={e => handleFetchData('growthStocks', stock.id, e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleFetchData('growthStocks', stock.id, stock.ticker)}
                                    style={{ textTransform: 'uppercase', width: '100%', border: 'none', borderRadius: 0, paddingRight: '0.75rem' }} 
                                  />
                                  <button 
                                    type="button" 
                                    disabled={isLoading}
                                    onClick={() => handleFetchData('growthStocks', stock.id, stock.ticker)}
                                    style={{ background: 'var(--bg-hover)', border: 'none', borderLeft: isEn ? '1px solid var(--border)' : 'none', borderRight: isEn ? 'none' : '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '42px', color: 'var(--accent-blue)' }}
                                    title={isEn ? "Fetch Real-Time Metrics" : "جلب البيانات الفورية"}
                                  >
                                    <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} style={{ transition: 'transform 0.3s' }} />
                                  </button>
                                </div>
                                {(() => {
                                  const cleaned = stock.ticker?.toUpperCase().trim();
                                  const correction = REGIONAL_CORRECTIONS[cleaned];
                                  return correction && (
                                    <div 
                                      onClick={() => {
                                        handleChange('growthStocks', stock.id, 'ticker', correction);
                                        handleFetchData('growthStocks', stock.id, correction);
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
                              <input className="input-field" placeholder={isEn ? "Company Name" : "اسم الشركة"} value={stock.name} onChange={e => handleChange('growthStocks', stock.id, 'name', e.target.value)} style={{ flex: '1.5' }} />
                           </div>
                           
                           {/* METRICS NETWORK */}
                           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                             {metricsList.map(m => (
                               <label key={m.key} style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                  <span className="tooltip-container" style={{ alignSelf: 'flex-start', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    {m.label} <HelpCircle size={12} style={{ color: 'var(--text-muted)' }} />
                                    <span className="tooltip-text">{m.desc}</span>
                                  </span>
                                  <FinancialNumberInput formatAs="number" step="any" min="0" className="input-field" style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right', fontSize: '0.9rem' }} value={stock[m.key] === 0 ? '0' : stock[m.key] || ''} onChange={e => handleChange('growthStocks', stock.id, m.key, e.target.value)} />
                               </label>
                             ))}
                           </div>

                           {/* INVESTMENT SCORING & DECISION INDICATOR */}
                           {stock.ticker && (
                             <div style={{ marginTop: '0.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--glass-border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                    {isEn ? 'Investment Rating:' : 'التقييم الاستثماري:'}
                                  </span>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                                    {isEn ? `${analysis.score}/100 Points` : `${analysis.score}/100 نقطة`}
                                  </span>
                                </div>

                                {/* SCORE PROGRESS BAR */}
                                <div style={{ height: '8px', background: 'var(--bg-input)', borderRadius: '10px', overflow: 'hidden', position: 'relative' }}>
                                  <div style={{ height: '100%', width: `${analysis.score}%`, backgroundColor: analysis.color, transition: 'width 0.5s ease-in-out', borderRadius: '10px', boxShadow: `0 0 8px ${analysis.color}80` }}></div>
                                </div>

                                {/* DECISION BADGE */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '0.2rem' }}>
                                  <div style={{
                                    padding: '0.4rem 0.8rem',
                                    borderRadius: '8px',
                                    fontSize: '0.8rem',
                                    fontWeight: 'bold',
                                    color: '#ffffff',
                                    backgroundColor: analysis.color,
                                    boxShadow: `0 3px 10px ${analysis.color}30`,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                  }}>
                                    {analysis.score >= 60 ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                                    {isEn ? analysis.decision.en : analysis.decision.ar}
                                  </div>
                                </div>

                                {/* DECISION STATUS TAG */}
                                <div style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  justifyContent: 'space-between',
                                  marginTop: '0.25rem',
                                  padding: '0.5rem 0.75rem',
                                  background: 'rgba(255,255,255,0.01)',
                                  borderRadius: '8px',
                                  border: '1px solid var(--glass-border)'
                                }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                      {isEn ? 'Decision Status:' : 'حالة القرار:'}
                                    </span>
                                    <span style={{
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: 'bold',
                                      color: '#ffffff',
                                      backgroundColor: analysis.decisionStatus.color,
                                      boxShadow: `0 2px 8px ${analysis.decisionStatus.color}30`,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}>
                                      {isEn ? analysis.decisionStatus.tag.en : analysis.decisionStatus.tag.ar}
                                    </span>
                                  </div>
                                  
                                  {/* Why Tooltip */}
                                  <span className="tooltip-container" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', cursor: 'help', position: 'relative', flexShrink: 0 }}>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', textDecoration: 'underline' }}>
                                      {isEn ? 'Why?' : 'لماذا؟'}
                                    </span>
                                    <HelpCircle size={12} style={{ color: 'var(--accent-gold)' }} />
                                    <span className="tooltip-text" style={{ 
                                      width: '240px', 
                                      left: isEn ? 'auto' : '50%', 
                                      right: isEn ? '50%' : 'auto',
                                      transform: isEn ? 'translateX(50%)' : 'translateX(-50%)',
                                      fontSize: '0.72rem',
                                      lineHeight: '1.4',
                                      padding: '0.6rem',
                                      whiteSpace: 'normal',
                                      bottom: '125%'
                                    }}>
                                      {isEn ? analysis.decisionStatus.why.en : analysis.decisionStatus.why.ar}
                                    </span>
                                  </span>
                                </div>

                                {/* ANALYSIS CRITERIA */}
                                <ul style={{ margin: 0, paddingLeft: isEn ? '1.25rem' : 0, paddingRight: isEn ? 0 : '1.25rem', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '0.25rem' }}>
                                  {(isEn ? analysis.reasons.en : analysis.reasons.ar).map((reason, idx) => (
                                    <li key={idx} style={{ lineHeight: '1.4' }}>{reason}</li>
                                  ))}
                                </ul>
                             </div>
                           )}
                        </div>
                      );
                   })}
                </div>
             </div>

          </div>

        </div>
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in {
          animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .tooltip-container {
          cursor: help;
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
            <h3 style={{ fontSize: '1.8rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem', justifyContent: isEn ? 'flex-start' : 'flex-end', flexDirection: isEn ? 'row' : 'row-reverse' }}>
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
    </ProPaywall>
  );
}
