import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Scale, BarChart3, ShieldCheck, Rocket } from 'lucide-react';
import ProPaywall from '../../ui/ProPaywall';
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

export default function StockValuations() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const initialData = financialData?.stockValuations || {
    valueStocks: [
      { id: 1, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' },
      { id: 2, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' },
      { id: 3, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' }
    ],
    growthStocks: [
      { id: 4, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' },
      { id: 5, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' },
      { id: 6, ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' }
    ]
  };

  const [state, setState] = useState(initialData);

  useEffect(() => {
    updateExerciseData('stockValuations', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const handleChange = (type, id, field, value) => {
    setState(prev => {
      const newState = { ...prev };
      newState[type] = prev[type].map(stock => {
        if (stock.id === id) {
          const updatedStock = { ...stock, [field]: value };
          return updatedStock;
        }
        return stock;
      });
      return newState;
    });
  };

  const handleFetchData = (type, id, tickerValue) => {
    if (!tickerValue) return;
    const ticker = tickerValue.toUpperCase().trim();
    if (STOCK_DATABASE[ticker]) {
      setState(prev => ({
        ...prev,
        [type]: prev[type].map(stock => {
           if (stock.id === id) {
             return { ...stock, ticker: ticker, ...STOCK_DATABASE[ticker] };
           }
           return stock;
        })
      }));
    }
  };

  const handleAddStock = (type) => {
    setState(prev => ({
      ...prev,
      [type]: [
        ...prev[type],
        { id: Date.now(), ticker: '', name: '', price: '', divYield: '', pb: '', peTrail: '', peFwd: '', growth: '' }
      ]
    }));
  };

  const handleRemoveStock = (type, id) => {
    setState(prev => ({
      ...prev,
      [type]: prev[type].filter(s => s.id !== id)
    }));
  };

  const calcAvg = (stocks, key) => {
    const valid = stocks.map(s => Number(s[key])).filter(v => !isNaN(v) && v > 0);
    return valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '0.00';
  };

  const metricsList = [
    { key: 'divYield', label: isEn ? 'Dividend Yield (%)' : 'العائد الموزع (%)', desc: isEn ? 'Cash dividends relative to stock price. Represents continuous income (crucial in Value investing).' : 'يمثّل التوزيعات النقدية مقارنة بسعر السهم. يعبر عن الدخل الإضافي المستمر للسهم (مهم جداً في مدرسة القيمة).' },
    { key: 'pb', label: isEn ? 'Price-to-Book (P/B)' : 'مكرر القيمة الدفترية (P/B)', desc: isEn ? 'Market price divided by book value. Under 1 often means undervalued.' : 'السعر السوقي مقسوماً على القيمة المحاسبية (الدفترية). إذا كان أقل من 1 فهذا يعني أن السهم رخيص ومقوم بأقل من قيمته الحقيقية.' },
    { key: 'peTrail', label: isEn ? 'Trailing P/E' : 'مكرر الأرباح التاريخي (Trailing P/E)', desc: isEn ? 'Price divided by earnings over the last 12 months. Lower is generally cheaper.' : 'السعر مقسوماً على أرباح السهم لآخر 12 شهراً. كم سنة تحتاج الشركة لترد للمستثمر أمواله من أرباحها؟ (الأقل أرخص).' },
    { key: 'peFwd', label: isEn ? 'Forward P/E' : 'مكرر الأرباح المستقبلي (Forward P/E)', desc: isEn ? 'Expected P/E based on analyst earnings forecasts for next 12 months.' : 'توقعات المكرر للـ 12 شهراً القادمة بناءً على توقعات المحللين لنمو الأرباح.' },
    { key: 'growth', label: isEn ? 'Expected Growth (%)' : 'نسبة النمو المتوقعة (%)', desc: isEn ? 'Expected annual earnings growth rate. The gold standard metric for Growth investing.' : 'معدل النمو السنوي المتوقع لإيرادات وأرباح الشركة. المقياس الذهبي لمدرسة النمو هو شركات تنمو بأرقام مضاعفة.' }
  ];

  return (
    <ProPaywall featureName="Live Stock Valuations" featureNameAr="التقييم الحي للأسهم">
      <div className="center-content" style={{ paddingBottom: '4rem', direction: isEn ? 'ltr' : 'rtl' }}>
        <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1200px', textAlign: isEn ? 'left' : 'right' }}>
          
          <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
             <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
               <Scale size={36} /> {isEn ? 'Stock Valuation (Value vs Growth)' : 'تقييم الأسهم (القيمة مقابل النمو)'}
             </h2>
             <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
               {isEn 
                 ? 'Do you prefer Warren Buffett\'s rational approach or William O\'Neil\'s adventurous style? Enter 3 value stocks and 3 growth stocks to see the stark difference in metrics between the two schools.' 
                 : 'هل تفضل أسلوب "وارن بافيت" العقلاني أم أسلوب "ويليام أونيل" المغامر؟ ادخل 3 أسهم قيمة و 3 أسهم نمو لتشاهد الفرق الشاسع في الأرقام والمكررات بين المدرستين.'}
             </p>
          </header>

          {/* AVERAGES DASHBOARD - THE VS BATTLE */}
          <div className="glass-panel" style={{ padding: '2rem', marginBottom: '3rem' }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
             
             {/* VALUE STOCKS */}
             <div>
                <div style={{ paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexDirection: isEn ? 'row' : 'row' }}>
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
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                   {state.valueStocks.map((stock, i) => (
                      <div key={stock.id} className="glass-panel hover-glow" style={{ padding: '1.5rem', borderLeft: isEn ? 'none' : '4px solid var(--accent-orange)', borderRight: isEn ? '4px solid var(--accent-orange)' : 'none', position: 'relative' }}>
                         {state.valueStocks.length > 1 && (
                           <button aria-label={isEn ? "Remove stock" : "حذف السهم"} onClick={() => handleRemoveStock('valueStocks', stock.id)} style={{ position: 'absolute', top: '10px', left: isEn ? 'auto' : '10px', right: isEn ? '10px' : 'auto', background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
                         )}
                         <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                            <input className="input-field" placeholder={isEn ? "Ticker (AAPL)" : "الرمز (AAPL)"} value={stock.ticker} onChange={e => handleChange('valueStocks', stock.id, 'ticker', e.target.value)} onBlur={e => handleFetchData('valueStocks', stock.id, e.target.value)} style={{ flex: 1, textTransform: 'uppercase' }} />
                            <input className="input-field" placeholder={isEn ? "Company Name" : "اسم الشركة"} value={stock.name} onChange={e => handleChange('valueStocks', stock.id, 'name', e.target.value)} style={{ flex: 2 }} />
                         </div>
                         
                         <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                           {metricsList.map(m => (
                             <label key={m.key} style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                <span className="tooltip-container" style={{ alignSelf: 'flex-start', marginBottom: '0.3rem' }}>
                                  {m.label}
                                <span className="tooltip-text">{m.desc}</span>
                                </span>
                                <input type="number" min="0" className="input-field" style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} value={stock[m.key] === 0 ? '' : stock[m.key]} onChange={e => handleChange('valueStocks', stock.id, m.key, e.target.value)} />
                             </label>
                           ))}
                         </div>
                      </div>
                   ))}
                </div>
             </div>

             {/* GROWTH STOCKS */}
             <div>
                <div style={{ paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexDirection: isEn ? 'row' : 'row' }}>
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
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                   {state.growthStocks.map((stock, i) => (
                      <div key={stock.id} className="glass-panel hover-glow" style={{ padding: '1.5rem', borderLeft: isEn ? 'none' : '4px solid var(--accent-blue)', borderRight: isEn ? '4px solid var(--accent-blue)' : 'none', position: 'relative' }}>
                         {state.growthStocks.length > 1 && (
                           <button aria-label={isEn ? "Remove stock" : "حذف السهم"} onClick={() => handleRemoveStock('growthStocks', stock.id)} style={{ position: 'absolute', top: '10px', left: isEn ? 'auto' : '10px', right: isEn ? '10px' : 'auto', background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
                         )}
                         <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                            <input className="input-field" placeholder={isEn ? "Ticker (TSLA)" : "الرمز (TSLA)"} value={stock.ticker} onChange={e => handleChange('growthStocks', stock.id, 'ticker', e.target.value)} onBlur={e => handleFetchData('growthStocks', stock.id, e.target.value)} style={{ flex: 1, textTransform: 'uppercase' }} />
                            <input className="input-field" placeholder={isEn ? "Company Name" : "اسم الشركة"} value={stock.name} onChange={e => handleChange('growthStocks', stock.id, 'name', e.target.value)} style={{ flex: 2 }} />
                         </div>
                         
                         <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                           {metricsList.map(m => (
                             <label key={m.key} style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                <span className="tooltip-container" style={{ alignSelf: 'flex-start', marginBottom: '0.3rem' }}>
                                  {m.label}
                                <span className="tooltip-text">{m.desc}</span>
                                </span>
                                <input type="number" min="0" className="input-field" style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} value={stock[m.key] === 0 ? '' : stock[m.key]} onChange={e => handleChange('growthStocks', stock.id, m.key, e.target.value)} />
                             </label>
                           ))}
                         </div>
                      </div>
                   ))}
                </div>
             </div>

          </div>

        </div>
      </div>
    </ProPaywall>
  );
}
