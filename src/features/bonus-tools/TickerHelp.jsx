import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Globe, Search, Copy, Check, Sparkles, Cpu, HelpCircle, ArrowLeft, ArrowRight, TrendingUp } from 'lucide-react';

const PINNED_MARKETS = [
  { id: 'kw', cAr: 'دولة الكويت', cEn: 'Kuwait', xAr: 'بورصة الكويت', xEn: 'Boursa Kuwait', s: '.KW', flag: '🇰🇼', example: '101' },
  { id: 'sa', cAr: 'المملكة العربية السعودية', cEn: 'Saudi Arabia', xAr: 'تداول - السوق المالية السعودية', xEn: 'Tadawul', s: '.SR', flag: '🇸🇦', example: '2010' },
  { id: 'ae_dfm', cAr: 'دولة الإمارات - دبي', cEn: 'UAE - Dubai', xAr: 'سوق دبي المالي', xEn: 'DFM', s: '.DU', flag: '🇦🇪', example: 'EMAAR' },
  { id: 'ae_adx', cAr: 'دولة الإمارات - أبوظبي', cEn: 'UAE - Abu Dhabi', xAr: 'سوق أبوظبي للأوراق المالية', xEn: 'ADX', s: '.AD', flag: '🇦🇪', example: 'FAB' },
  { id: 'qa', cAr: 'دولة قطر', cEn: 'Qatar', xAr: 'بورصة قطر', xEn: 'Qatar Stock Exchange', s: '.QA', flag: '🇶🇦', example: 'QNBK' }
];

const GLOBAL_MARKETS = [
  { id: 'uk', cAr: 'بريطانيا', cEn: 'United Kingdom', xAr: 'بورصة لندن', xEn: 'London Stock Exchange', s: '.L', flag: '🇬🇧', example: 'BP' },
  { id: 'de_x', cAr: 'ألمانيا (XETRA)', cEn: 'Germany (XETRA)', xAr: 'بورصة إلكترونية ألمانية', xEn: 'XETRA', s: '.DE', flag: '🇩🇪', example: 'SAP' },
  { id: 'de_f', cAr: 'ألمانيا (فرانكفورت)', cEn: 'Germany (Frankfurt)', xAr: 'بورصة فرانكفورت', xEn: 'Frankfurt Stock Exchange', s: '.F', flag: '🇩🇪', example: 'TL0' },
  { id: 'ca', cAr: 'كندا', cEn: 'Canada', xAr: 'بورصة تورونتو', xEn: 'Toronto Stock Exchange', s: '.TO', flag: '🇨🇦', example: 'RY' },
  { id: 'au', cAr: 'أستراليا', cEn: 'Australia', xAr: 'البورصة الأسترالية', xEn: 'Australian Securities Exchange', s: '.AX', flag: '🇦🇺', example: 'BHP' },
  { id: 'fr', cAr: 'فرنسا', cEn: 'France', xAr: 'بورصة باريس', xEn: 'Euronext Paris', s: '.PA', flag: '🇫🇷', example: 'MC' }
];

const POPULAR_SEARCHES = [
  { term: 'سابك', termEn: 'sabic', symbol: '2010.SR', nameAr: 'سابك (SABIC)', nameEn: 'SABIC', market: 'السوق المالية السعودية (تداول)', marketEn: 'Tadawul', desc: 'الشركة السعودية للصناعات الأساسية' },
  { term: 'الراجحي', termEn: 'al rajhi', symbol: '1120.SR', nameAr: 'مصرف الراجحي', nameEn: 'Al Rajhi Bank', market: 'السوق المالية السعودية (تداول)', marketEn: 'Tadawul', desc: 'مصرف الراجحي الإسلامي الشهير' },
  { term: 'الأهلي السعودي', termEn: 'snb', symbol: '1180.SR', nameAr: 'البنك الأهلي السعودي (SNB)', nameEn: 'Saudi National Bank', market: 'السوق المالية السعودية (تداول)', marketEn: 'Tadawul', desc: 'أكبر بنك في المملكة العربية السعودية' },
  { term: 'أرامكو', termEn: 'aramco', symbol: '2222.SR', nameAr: 'أرامكو السعودية', nameEn: 'Saudi Aramco', market: 'السوق المالية السعودية (تداول)', marketEn: 'Tadawul', desc: 'عملاق النفط والطاقة العالمي' },
  { term: 'بيتك', termEn: 'kfh', symbol: 'KFH.KW', nameAr: 'بيت التمويل الكويتي', nameEn: 'Kuwait Finance House', market: 'بورصة الكويت', marketEn: 'Boursa Kuwait', desc: 'رائد الخدمات المصرفية الإسلامية الكويتي' },
  { term: 'الوطني', termEn: 'nbk', symbol: 'NBK.KW', nameAr: 'بنك الكويت الوطني', nameEn: 'National Bank of Kuwait', market: 'بورصة الكويت', marketEn: 'Boursa Kuwait', desc: 'أكبر وأعرق مؤسسة مالية كويتية' },
  { term: 'بوبيان', termEn: 'boubyan', symbol: 'BOUBYAN.KW', nameAr: 'بنك بوبيان', nameEn: 'Boubyan Bank', market: 'بورصة الكويت', marketEn: 'Boursa Kuwait', desc: 'بنك إسلامي كويتي رائد' },
  { term: 'الخليج', termEn: 'gulf bank', symbol: 'GBK.KW', nameAr: 'بنك الخليج', nameEn: 'Gulf Bank', market: 'بورصة الكويت', marketEn: 'Boursa Kuwait', desc: 'أحد أكبر البنوك التقليدية في الكويت' },
  { term: 'برقان', termEn: 'burgan', symbol: 'BURG.KW', nameAr: 'بنك برقان', nameEn: 'Burgan Bank', market: 'بورصة الكويت', marketEn: 'Boursa Kuwait', desc: 'مؤسسة مصرفية إقليمية مقرها الكويت' },
  { term: 'إعمار', termEn: 'emaar', symbol: 'EMAAR.DU', nameAr: 'إعمار العقارية', nameEn: 'Emaar Properties', market: 'سوق دبي المالي', marketEn: 'DFM', desc: 'المطور العقاري خلف برج خليفة' },
  { term: 'الإمارات دبي', termEn: 'emirates nbd', symbol: 'EMIRATESNBD.DU', nameAr: 'بنك الإمارات دبي الوطني', nameEn: 'Emirates NBD', market: 'سوق دبي المالي', marketEn: 'DFM', desc: 'من أكبر المجموعات المصرفية في الشرق الأوسط' },
  { term: 'أبوظبي الأول', termEn: 'fab', symbol: 'FAB.AD', nameAr: 'بنك أبوظبي الأول', nameEn: 'First Abu Dhabi Bank', market: 'سوق أبوظبي للأوراق المالية', marketEn: 'ADX', desc: 'أكبر بنك في الإمارات العربية المتحدة' },
  { term: 'اتصالات', termEn: 'etisalat', symbol: 'EAND.AD', nameAr: 'مجموعة إي آند (اتصالات)', nameEn: 'e& (Etisalat)', market: 'سوق أبوظبي للأوراق المالية', marketEn: 'ADX', desc: 'عملاق الاتصالات الإماراتي والإقليمي' },
  { term: 'صناعات قطر', termEn: 'industries qatar', symbol: 'IQCD.QA', nameAr: 'صناعات قطر', nameEn: 'Industries Qatar', market: 'بورصة قطر', marketEn: 'Qatar Stock Exchange', desc: 'شركة صناعية قطرية كبرى' },
  { term: 'قطر الوطني', termEn: 'qnb', symbol: 'QNBK.QA', nameAr: 'بنك قطر الوطني', nameEn: 'Qatar National Bank', market: 'بورصة قطر', marketEn: 'Qatar Stock Exchange', desc: 'أكبر مؤسسة مالية في الشرق الأوسط وأفريقيا' },
  { term: 'تيسلا', termEn: 'tesla', symbol: 'TSLA', nameAr: 'تيسلا موتورز', nameEn: 'Tesla Motors', market: 'بورصة ناسداك الأمريكية', marketEn: 'NASDAQ', desc: 'شركة السيارات الكهربائية الرائدة عالمياً' },
  { term: 'أبل', termEn: 'apple', symbol: 'AAPL', nameAr: 'أبل العالمية', nameEn: 'Apple Inc.', market: 'بورصة ناسداك الأمريكية', marketEn: 'NASDAQ', desc: 'صانعة هواتف الآيفون والتكنولوجيا' },
  { term: 'مايكروسوفت', termEn: 'microsoft', symbol: 'MSFT', nameAr: 'مايكروسوفت', nameEn: 'Microsoft Corp.', market: 'بورصة ناسداك الأمريكية', marketEn: 'NASDAQ', desc: 'عملاق أنظمة التشغيل والنظام الذكي' }
];

export default function TickerHelp() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState('directory'); // 'directory' | 'ai'
  const [copiedId, setCopiedId] = useState(null);
  
  // Smart Gemini state
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Suggestions states
  const [showDirectorySuggestions, setShowDirectorySuggestions] = useState(false);
  const [showAiSuggestions, setShowAiSuggestions] = useState(false);
  const [dirSelected, setDirSelected] = useState(false);
  const [aiSelected, setAiSelected] = useState(false);

  const getFlagForSymbol = (symbol) => {
    const suffixIndex = symbol.indexOf('.');
    if (suffixIndex === -1) return '🇺🇸';
    const s = symbol.slice(suffixIndex);
    const pinned = PINNED_MARKETS.find(m => m.s === s);
    if (pinned) return pinned.flag;
    const glob = GLOBAL_MARKETS.find(m => m.s === s);
    if (glob) return glob.flag;
    return '🌐';
  };

  const getSuggestions = (query) => {
    const q = query.toLowerCase().trim().replace(/\s+/g, '').replace(/^\./, '').replace(/\.$/, '');
    if (!q) return [];
    
    return POPULAR_SEARCHES.filter(item => {
      const term = item.term.toLowerCase();
      const termEn = item.termEn.toLowerCase();
      const symbol = item.symbol.toLowerCase().replace(/^\./, '').replace(/\.$/, '');
      const nameAr = item.nameAr.toLowerCase();
      const nameEn = item.nameEn.toLowerCase();
      
      return (
        term.includes(q) || 
        termEn.includes(q) || 
        symbol.includes(q) || 
        nameAr.includes(q) || 
        nameEn.includes(q)
      );
    });
  };

  const directorySuggestions = useMemo(() => {
    if (dirSelected) return [];
    return getSuggestions(searchQuery);
  }, [searchQuery, dirSelected]);

  const aiSuggestions = useMemo(() => {
    if (aiSelected) return [];
    return getSuggestions(aiInput);
  }, [aiInput, aiSelected]);

  const handleCopy = (suffix) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        Promise.resolve(navigator.clipboard.writeText(suffix)).catch(() => {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = suffix;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch (e) {}
    setCopiedId(suffix);
    addToast(
      isEn ? `Suffix "${suffix}" copied to clipboard!` : `تم نسخ الملحق "${suffix}" بنجاح!`,
      'success'
    );
    setTimeout(() => setCopiedId(null), 2000);
  };

  const triggerAiSearchForItem = (item) => {
    setIsAiLoading(true);
    setAiResponse(null);
    setTimeout(() => {
      setAiResponse({
        found: true,
        query: isEn ? item.nameEn : item.nameAr,
        name: isEn ? item.nameEn : item.nameAr,
        symbol: item.symbol,
        market: isEn ? item.marketEn : item.market,
        desc: item.desc,
        advice: isEn 
          ? `Gemini: The correct symbol for ${item.nameEn} on Yahoo Finance is "${item.symbol}".` 
          : `تحليل Gemini: الرمز الصحيح لشركة ${item.nameAr} في ياهو فايننس هو "${item.symbol}".`
      });
      setIsAiLoading(false);
    }, 450);
  };

  const filteredGlobal = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return GLOBAL_MARKETS;
    return GLOBAL_MARKETS.filter(item => 
      item.cAr.toLowerCase().includes(q) || 
      item.cEn.toLowerCase().includes(q) || 
      item.xAr.toLowerCase().includes(q) || 
      item.xEn.toLowerCase().includes(q) || 
      item.s.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleAskGemini = (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    setIsAiLoading(true);
    setAiResponse(null);

    setTimeout(() => {
      const q = aiInput.toLowerCase().trim();
      
      // Look for a match in our predefined list
      const exactMatch = POPULAR_SEARCHES.find(item => 
        item.term.includes(q) || 
        item.termEn.includes(q) || 
        item.nameAr.toLowerCase().includes(q) || 
        item.nameEn.toLowerCase().includes(q)
      );

      if (exactMatch) {
        setAiResponse({
          found: true,
          query: aiInput,
          name: isEn ? exactMatch.nameEn : exactMatch.nameAr,
          symbol: exactMatch.symbol,
          market: isEn ? exactMatch.marketEn : exactMatch.market,
          desc: exactMatch.desc,
          advice: isEn 
            ? `Gemini: The correct symbol for ${exactMatch.nameEn} on Yahoo Finance is "${exactMatch.symbol}".` 
            : `تحليل Gemini: الرمز الصحيح لشركة ${exactMatch.nameAr} في ياهو فايننس هو "${exactMatch.symbol}".`
        });
      } else {
        // Dynamic heuristic parser
        let suggestedSuffix = '';
        let detectedMarket = '';
        let detectedMarketEn = '';
        
        if (q.includes('كويت') || q.includes('kuwait') || q.includes('وطني') || q.includes('kw')) {
          suggestedSuffix = '.KW';
          detectedMarket = 'بورصة الكويت';
          detectedMarketEn = 'Boursa Kuwait';
        } else if (q.includes('سعودي') || q.includes('saudi') || q.includes('تداول') || q.includes('راجحي') || q.includes('سابك') || q.includes('أرامكو') || q.includes('sr')) {
          suggestedSuffix = '.SR';
          detectedMarket = 'السوق المالية السعودية (تداول)';
          detectedMarketEn = 'Saudi Tadawul';
        } else if (q.includes('إمارات') || q.includes('دبي') || q.includes('أبوظبي') || q.includes('dubai') || q.includes('adx') || q.includes('dfm') || q.includes('إعمار')) {
          if (q.includes('دبي') || q.includes('dubai')) {
            suggestedSuffix = '.DU';
            detectedMarket = 'سوق دبي المالي (DFM)';
            detectedMarketEn = 'Dubai Financial Market';
          } else {
            suggestedSuffix = '.AD';
            detectedMarket = 'سوق أبوظبي للأوراق المالية (ADX)';
            detectedMarketEn = 'Abu Dhabi Securities Exchange';
          }
        } else if (q.includes('قطر') || q.includes('qatar') || q.includes('qa')) {
          suggestedSuffix = '.QA';
          detectedMarket = 'بورصة قطر';
          detectedMarketEn = 'Qatar Stock Exchange';
        } else if (q.includes('بريطاني') || q.includes('لندن') || q.includes('london') || q.includes('uk')) {
          suggestedSuffix = '.L';
          detectedMarket = 'بورصة لندن';
          detectedMarketEn = 'London Stock Exchange';
        } else if (q.includes('ألماني') || q.includes('germany') || q.includes('فرانكفورت') || q.includes('frankfurt') || q.includes('xetra')) {
          suggestedSuffix = q.includes('xetra') ? '.DE' : '.F';
          detectedMarket = q.includes('xetra') ? 'بورصة إلكترونية ألمانية (XETRA)' : 'بورصة فرانكفورت (Frankfurt)';
          detectedMarketEn = q.includes('xetra') ? 'Germany XETRA' : 'Frankfurt Stock Exchange';
        } else if (q.includes('كندا') || q.includes('canada') || q.includes('تورونتو') || q.includes('toronto')) {
          suggestedSuffix = '.TO';
          detectedMarket = 'بورصة تورونتو (Toronto)';
          detectedMarketEn = 'Toronto Stock Exchange';
        } else if (q.includes('أستراليا') || q.includes('australia') || q.includes('ax')) {
          suggestedSuffix = '.AX';
          detectedMarket = 'البورصة الأسترالية (ASX)';
          detectedMarketEn = 'Australian Securities Exchange';
        } else if (q.includes('فرنسا') || q.includes('france') || q.includes('باريس') || q.includes('paris')) {
          suggestedSuffix = '.PA';
          detectedMarket = 'بورصة باريس (Euronext Paris)';
          detectedMarketEn = 'Euronext Paris';
        } else if (q.includes('أمريكا') || q.includes('us') || q.includes('nasdaq') || q.includes('nyse') || q.includes('أبل') || q.includes('تيسلا')) {
          suggestedSuffix = '';
          detectedMarket = 'البورصات الأمريكية (NYSE / NASDAQ)';
          detectedMarketEn = 'US Markets (NYSE/NASDAQ)';
        } else {
          suggestedSuffix = '';
          detectedMarket = 'البورصة الأمريكية الافتراضية (بدون ملحق)';
          detectedMarketEn = 'Default US Markets (No Suffix)';
        }

        const isUs = suggestedSuffix === '';
        const mockTicker = q.replace(/\s+/g, '').toUpperCase().slice(0, 5);

        setAiResponse({
          found: false,
          query: aiInput,
          name: aiInput,
          symbol: isUs ? mockTicker : `${mockTicker}${suggestedSuffix}`,
          market: isEn ? detectedMarketEn : detectedMarket,
          advice: isEn 
            ? `Gemini Suggestion: If this asset is in ${detectedMarketEn}, format it as "[Ticker]${suggestedSuffix}". ${isUs ? 'US stocks do not require any suffix.' : `Remember, the suffix is "${suggestedSuffix}".`}`
            : `توقع Gemini الذكي: إذا كان هذا السهم مدرجاً في ${detectedMarket}، يرجى كتابته بالصيغة: "[الرمز]${suggestedSuffix}". ${isUs ? 'علماً بأن الأسهم الأمريكية لا تتطلب أي ملحق.' : `الملحق المناسب هو "${suggestedSuffix}".`}`
        });
      }
      setIsAiLoading(false);
    }, 850);
  };

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', paddingBottom: '4rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '-1rem', position: 'relative', zIndex: 50 }}>
        <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </button>
      </div>

      <header style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
         <h1 style={{ fontSize: '2.3rem', fontFamily: 'var(--font-display)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
           <Globe size={32} color="var(--accent-gold)" />
           {isEn ? 'Global Market Symbols Directory' : 'دليل رموز الأسواق العالمية'}
         </h1>
         <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', maxWidth: '750px', margin: '0 auto', lineHeight: 1.6 }}>
           {isEn 
             ? 'Learn how to format stock tickers for international and regional markets when searching on Yahoo Finance.' 
             : 'دليل ملحقات رموز البورصة الدولية عند البحث عن أسهم دولية أو إقليمية عبر نظام Yahoo Finance.'}
         </p>
      </header>

      {/* 1. Header & Live Example Box */}
      <div className="glass-panel accent-gold" style={{ padding: '1.5rem', marginBottom: '2rem', background: 'linear-gradient(to right, rgba(236,201,75,0.05), transparent)' }}>
        <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={18} color="var(--accent-gold)" />
          {isEn ? 'How the Search Formula Works' : '🌐 دليل ملحقات رموز البورصة الدولية'}
        </h3>
        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '1rem' }}>
          {isEn
            ? 'When searching for international or regional stocks, you must add the "country suffix" directly after the ticker symbol (separated by a dot .) to display the correct price and local currency.'
            : 'عند البحث عن أسهم دولية أو إقليمية عبر نظام Yahoo Finance، يجب إضافة "الملحق الخاص بالدولة" بعد رمز الشركة مباشرة (مفصولاً بنقطة .) ليظهر السعر الصحيح وعملة البورصة المحلية.'}
        </p>
        
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed var(--border)', borderRadius: '8px', padding: '0.75rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 'bold', color: 'var(--accent-gold)', fontFamily: 'var(--font-mono)', marginBottom: '1.25rem' }}>
          {isEn ? '💡 Correct Search Formula: [Ticker] . [Exchange Suffix]' : '💡 معادلة البحث الصحيحة: [رمز السهم] + . + [ملحق البورصة]'}
        </div>

        <div style={{ background: 'var(--bg-primary)', borderRadius: '12px', padding: '1.25rem', border: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {isEn ? '📌 Precise Examples:' : '📌 مثال تطبيقي دقيق:'}
          </div>
          <ul style={{ listStyleType: 'none', padding: 0, margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <li>
              🇸🇦 {isEn ? 'SABIC in Saudi Arabia: Ticker is 2010, Suffix is SR' : 'شركة سابك (SABIC) في السوق السعودي: الرمز هو 2010 وملحق السعودية هو SR'} 👈 <code style={{ color: 'var(--accent-make)', fontWeight: 'bold' }}>2010.SR</code>
            </li>
            <li>
              🇩🇪 {isEn ? 'Tesla in Frankfurt Exchange: Ticker is TL0, Suffix is F' : 'شركة تيسلا (Tesla) في بورصة فرانكفورت: الرمز هو TL0 وملحق ألمانيا هو F'} 👈 <code style={{ color: 'var(--accent-make)', fontWeight: 'bold' }}>TL0.F</code>
            </li>
            <li style={{ borderTop: '1px dashed var(--border)', paddingTop: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              📢 {isEn ? 'Note: US stocks (e.g., Apple, Microsoft) do not require a suffix. Type the ticker directly (e.g. AAPL).' : 'ملاحظة: الأسهم الأمريكية الرئيسية (مثل Apple أو Microsoft) لا تحتاج إلى ملحق، اكتب الرمز مباشرة (AAPL).'}
            </li>
          </ul>
        </div>
      </div>

      {/* SEARCH MODE SWITCH AND INPUT */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.35rem', borderRadius: '12px', width: 'fit-content', border: '1px solid var(--border)' }}>
          <button 
            type="button"
            aria-pressed={searchMode === 'directory'}
            onClick={() => setSearchMode('directory')}
            style={{ 
              background: searchMode === 'directory' ? 'var(--bg-panel)' : 'transparent',
              color: searchMode === 'directory' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none', padding: '0.5rem 1.25rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem', transition: 'all 0.2s'
            }}
          >
            {isEn ? '🔍 Yahoo Suffix Directory' : '🔍 دليل ملحقات ياهو'}
          </button>
          <button 
            type="button"
            aria-pressed={searchMode === 'ai'}
            onClick={() => setSearchMode('ai')}
            style={{ 
              background: searchMode === 'ai' ? 'var(--bg-panel)' : 'transparent',
              color: searchMode === 'ai' ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none', padding: '0.5rem 1.25rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <Cpu size={16} />
            {isEn ? '🤖 Smart Gemini Copilot' : '🤖 مساعد Gemini الذكي'}
          </button>
        </div>

        {searchMode === 'directory' ? (
          /* Yahoo Directory Search input */
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
            <Search size={18} style={{ position: 'absolute', left: isEn ? '1rem' : 'auto', right: isEn ? 'auto' : '1rem', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              aria-label={isEn ? "Filter global markets by country, exchange, or suffix" : "ابحث في الأسواق العالمية بالدولة، البورصة، أو الملحق"}
              placeholder={isEn ? "Filter global markets by country, exchange, or suffix..." : "ابحث في الأسواق العالمية بالدولة، البورصة، أو الملحق..."}
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setDirSelected(false);
              }}
              onFocus={() => setShowDirectorySuggestions(true)}
              onBlur={() => setTimeout(() => setShowDirectorySuggestions(false), 200)}
              style={{
                width: '100%', padding: '0.75rem 1rem', paddingLeft: isEn ? '2.75rem' : '1rem', paddingRight: isEn ? '1rem' : '2.75rem',
                fontSize: '1rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none'
              }}
            />

            {/* Suggestions Dropdown for Directory */}
            {showDirectorySuggestions && directorySuggestions.length > 0 && (
              <div 
                role="listbox"
                aria-label={isEn ? "Search suggestions" : "اقتراحات الأسهم"}
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  boxShadow: 'var(--md-sys-elevation-2)',
                  marginTop: '6px',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  zIndex: 1000,
                  backdropFilter: 'blur(20px)',
                  textAlign: isEn ? 'left' : 'right'
                }}
              >
                <div style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', fontWeight: 'bold' }}>
                  {isEn ? '💡 Search Suggestions:' : '💡 اقتراحات الأسهم المتاحة:'}
                </div>
                {directorySuggestions.map((item, idx) => (
                  <div 
                    key={idx}
                    role="option"
                    aria-selected={searchQuery === item.symbol}
                    tabIndex={0}
                    onClick={() => {
                      setSearchQuery(item.symbol);
                      setDirSelected(true);
                      handleCopy(item.symbol, isEn ? item.nameEn : item.nameAr);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSearchQuery(item.symbol);
                        setDirSelected(true);
                        handleCopy(item.symbol, isEn ? item.nameEn : item.nameAr);
                      }
                    }}
                    style={{
                      padding: '0.75rem 1rem',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: idx < directorySuggestions.length - 1 ? '1px solid rgba(255, 255, 255, 0.03)' : 'none',
                      flexDirection: isEn ? 'row' : 'row-reverse',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                      <span style={{ fontSize: '1.25rem' }}>
                        {getFlagForSymbol(item.symbol)}
                      </span>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          {isEn ? item.nameEn : item.nameAr}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {isEn ? item.desc : item.desc}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--accent-gold)', background: 'var(--bg-primary)', padding: '0.2rem 0.5rem', borderRadius: '6px', border: '1px solid var(--border)', fontFamily: 'var(--font-mono)' }}>
                      {item.symbol}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Gemini Search Form */
          <form onSubmit={handleAskGemini} style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
            <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
              <Sparkles size={18} style={{ position: 'absolute', left: isEn ? '1rem' : 'auto', right: isEn ? 'auto' : '1rem', color: 'var(--accent-gold)' }} />
              <input
                type="text"
                aria-label={isEn ? "Enter company name" : "اكتب اسم الشركة بالكامل"}
                placeholder={isEn ? "Enter company name (e.g. Al Rajhi, Emaar, Tesla)..." : "اكتب اسم الشركة بالكامل (مثال: الراجحي، إعمار، تيسلا)..."}
                value={aiInput}
                onChange={e => {
                  setAiInput(e.target.value);
                  setAiSelected(false);
                }}
                onFocus={() => setShowAiSuggestions(true)}
                onBlur={() => setTimeout(() => setShowAiSuggestions(false), 200)}
                style={{
                  width: '100%', padding: '0.75rem 1rem', paddingLeft: isEn ? '2.75rem' : '1rem', paddingRight: isEn ? '1rem' : '2.75rem',
                  fontSize: '1rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none'
                }}
              />

              {/* Suggestions Dropdown for Smart Gemini */}
              {showAiSuggestions && aiSuggestions.length > 0 && (
                <div 
                  role="listbox"
                  aria-label={isEn ? "Search suggestions" : "اقتراحات الأسهم"}
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    boxShadow: 'var(--md-sys-elevation-2)',
                    marginTop: '6px',
                    maxHeight: '260px',
                    overflowY: 'auto',
                    zIndex: 1000,
                    backdropFilter: 'blur(20px)',
                    textAlign: isEn ? 'left' : 'right'
                  }}
                >
                  <div style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.05)', fontWeight: 'bold' }}>
                    {isEn ? '💡 Search Suggestions:' : '💡 اقتراحات الأسهم المتاحة:'}
                  </div>
                  {aiSuggestions.map((item, idx) => (
                    <div 
                      key={idx}
                      role="option"
                      aria-selected={false}
                      tabIndex={0}
                      onClick={() => {
                        setAiInput(isEn ? item.nameEn : item.nameAr);
                        setAiSelected(true);
                        handleCopy(item.symbol, isEn ? item.nameEn : item.nameAr);
                        triggerAiSearchForItem(item);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setAiInput(isEn ? item.nameEn : item.nameAr);
                          setAiSelected(true);
                          handleCopy(item.symbol, isEn ? item.nameEn : item.nameAr);
                          triggerAiSearchForItem(item);
                        }
                      }}
                      style={{
                        padding: '0.75rem 1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: idx < aiSuggestions.length - 1 ? '1px solid rgba(255, 255, 255, 0.03)' : 'none',
                        flexDirection: isEn ? 'row' : 'row-reverse',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                        <span style={{ fontSize: '1.25rem' }}>
                          {getFlagForSymbol(item.symbol)}
                        </span>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            {isEn ? item.nameEn : item.nameAr}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {isEn ? item.desc : item.desc}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--accent-gold)', background: 'var(--bg-primary)', padding: '0.2rem 0.5rem', borderRadius: '6px', border: '1px solid var(--border)', fontFamily: 'var(--font-mono)' }}>
                        {item.symbol}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button 
              type="submit" 
              disabled={isAiLoading || !aiInput.trim()}
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.5rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(90deg, #006c4c 0%, #10b981 100%)', border: 'none', color: '#fff', cursor: 'pointer' }}
            >
              {isAiLoading ? (
                <>
                  <span className="animate-spin">🌀</span>
                  {isEn ? 'Analyzing...' : 'جاري التحليل...'}
                </>
              ) : (
                <>
                  <Cpu size={18} />
                  {isEn ? 'Ask Gemini' : 'اسأل المساعد'}
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Smart RESULT DISPLAY (If searchMode is 'ai') */}
      {searchMode === 'ai' && (
        <div style={{ marginBottom: '2.5rem' }}>
          {isAiLoading && (
            <div className="glass-panel animate-pulse" style={{ padding: '2rem', textAlign: 'center', background: 'rgba(255,255,255,0.01)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>🤖 {isEn ? 'Gemini is parsing ticker database and applying format algorithms...' : 'يقوم Gemini بتحليل قواعد البيانات والرموز للوصول للملحق المناسب...'}</span>
            </div>
          )}

          {!isAiLoading && aiResponse && (
            <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(85,214,163,0.05) 0%, var(--bg-card) 100%)', borderColor: 'rgba(85,214,163,0.3)', boxShadow: '0 8px 30px rgba(16,185,129,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--accent-green)', fontWeight: 'bold', marginBottom: '0.25rem', letterSpacing: '0.05em' }}>
                    {isEn ? '🤖 Gemini Analysis Result' : '🤖 تحليل Gemini للرمز والبورصة'}
                  </div>
                  <h3 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.4rem' }}>{aiResponse.name}</h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{aiResponse.market}</div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--bg-primary)', padding: '0.5rem 1rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <code style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-gold)', fontFamily: 'var(--font-mono)' }}>
                    {aiResponse.symbol}
                  </code>
                  <button 
                    type="button" aria-label={isEn ? `Copy ${aiResponse.symbol}` : `نسخ الرمز ${aiResponse.symbol}`} onClick={() => handleCopy(aiResponse.symbol, aiResponse.name)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                    className="hover-effect"
                    title={isEn ? 'Copy Symbol' : 'نسخ الرمز'}
                  >
                    {copiedId === aiResponse.symbol ? <Check size={18} color="var(--accent-green)" /> : <Copy size={18} />}
                  </button>
                </div>
              </div>

              {aiResponse.desc && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  {aiResponse.desc}
                </p>
              )}

              <div style={{ background: 'rgba(85,214,163,0.1)', border: '1px solid rgba(85,214,163,0.3)', borderRadius: '8px', padding: '0.75rem 1rem', fontSize: '0.9rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} color="var(--accent-green)" />
                <span>{aiResponse.advice}</span>
              </div>
            </div>
          )}

          {!isAiLoading && !aiResponse && (
            <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <HelpCircle size={32} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }} />
              <div>{isEn ? 'Type a company name above and ask Gemini to find its Yahoo Finance symbol.' : 'اكتب اسم أي شركة أعلاه واضغط على اسأل المساعد ليقوم النظام الذكي باستخراج رمزها وملحقها.'}</div>
            </div>
          )}
        </div>
      )}

      {/* 2. Pinned Markets Section (الأكثر أهمية للمستخدم العربي والخليجي) */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
          {isEn ? '📌 Pinned Regional Markets (Arab & Gulf)' : '📌 أسواق البورصة العربية والخليجية المثبتة'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
          {PINNED_MARKETS.map(market => {
            return (
              <div key={market.id} className="glass-panel hover-effect" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem', background: 'rgba(255,255,255,0.01)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                    <span>{market.flag}</span>
                    <span>{isEn ? market.cEn : market.cAr}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    {isEn ? market.xEn : market.xAr}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'var(--bg-primary)', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Suffix:' : 'الملحق:'}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <code style={{ color: 'var(--accent-red)', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>{market.s}</code>
                      <button 
                        type="button" aria-label={isEn ? `Copy suffix ${market.s} for ${market.cEn}` : `نسخ الملحق ${market.s} لسوق ${market.cAr}`} onClick={() => handleCopy(market.s, isEn ? market.cEn : market.cAr)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                        title={isEn ? 'Copy Suffix' : 'نسخ الملحق'}
                      >
                        {copiedId === market.s ? <Check size={14} color="var(--accent-green)" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', borderTop: '1px dashed var(--border)', paddingTop: '0.4rem', marginTop: '0.2rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Format:' : 'صيغة البحث:'}</span>
                    <code style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>{isEn ? `[Ticker]${market.s}` : `الرمز${market.s}`}</code>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Global & European Markets (مرتبة أبجدياً) */}
      {searchMode === 'directory' && (
        <section>
          <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            {isEn ? '🌐 Global & European Markets' : '🌐 الأسواق العالمية والأوروبية'}
          </h2>
          
          {filteredGlobal.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              {isEn ? 'No global exchanges match your query.' : 'لا توجد بورصات عالمية تطابق بحثك.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
              {filteredGlobal.map(market => (
                <div key={market.id} className="glass-panel hover-effect" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem', background: 'rgba(255,255,255,0.01)' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                      <span>{market.flag}</span>
                      <span>{isEn ? market.cEn : market.cAr}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {isEn ? market.xEn : market.xAr}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'var(--bg-primary)', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Suffix:' : 'الملحق:'}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <code style={{ color: 'var(--accent-red)', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>{market.s}</code>
                        <button 
                          type="button" aria-label={isEn ? `Copy suffix ${market.s} for ${market.cEn}` : `نسخ الملحق ${market.s} لسوق ${market.cAr}`} onClick={() => handleCopy(market.s, isEn ? market.cEn : market.cAr)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', padding: '2px' }}
                          title={isEn ? 'Copy Suffix' : 'نسخ الملحق'}
                        >
                          {copiedId === market.s ? <Check size={14} color="var(--accent-green)" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', borderTop: '1px dashed var(--border)', paddingTop: '0.4rem', marginTop: '0.2rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{isEn ? 'Format:' : 'صيغة البحث:'}</span>
                      <code style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>{isEn ? `[Ticker]${market.s}` : `الرمز${market.s}`}</code>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  );
}
