import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';

export default function PortfolioJournal() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  const settings = financialData?.settings || {};

  const savedData = financialData?.portfolioJournal || {};
  
  const initialData = {
    currencyPref: savedData.currencyPref || 'local',
    holdings: Array.isArray(savedData.holdings) ? savedData.holdings : [
      { id: 1, ticker: 'AAPL', shares: 10, avgPrice: 150.00, currentPrice: 175.50 },
      { id: 2, ticker: 'TSLA', shares: 5, avgPrice: 220.00, currentPrice: 195.20 }
    ],
    watchlist: Array.isArray(savedData.watchlist) ? savedData.watchlist : [
      { id: 3, ticker: 'NVDA', targetPrice: 700.00, currentPrice: 850.10 },
      { id: 4, ticker: 'MSFT', targetPrice: 380.00, currentPrice: 410.00 }
    ]
  };

  const [state, setState] = useState(initialData);

  // Sync to context when state changes
  useEffect(() => {
    updateExerciseData('portfolioJournal', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const currencySymbol = state.currencyPref === 'usd' ? '$' : (settings.currencySymbol || 'د.ك');

  const handleToggleCurrency = () => {
    setState(prev => ({ ...prev, currencyPref: prev.currencyPref === 'usd' ? 'local' : 'usd' }));
  };

  // Live Price Simulator
  useEffect(() => {
    const interval = setInterval(() => {
      setState(prev => {
        const fluctuate = (price) => {
          if (!price || price <= 0) return price;
          // Random fluctuation between -1% and +1%
          const changePct = (Math.random() * 2 - 1) * 0.01;
          const newPrice = price * (1 + changePct);
          return Number(newPrice.toFixed(2));
        };

        return {
          ...prev,
          holdings: prev.holdings.map(h => ({ ...h, currentPrice: fluctuate(h.currentPrice) })),
          watchlist: prev.watchlist.map(w => ({ ...w, currentPrice: fluctuate(w.currentPrice) }))
        };
      });
    }, 4000); // update every 4 seconds

    return () => clearInterval(interval);
  }, []);

  const handleChange = (type, id, field, value) => {
    setState(prev => ({
      ...prev,
      [type]: prev[type].map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const handleAdd = (type) => {
    setState(prev => {
      const newItem = type === 'holdings' 
        ? { id: Date.now(), ticker: '', shares: 0, avgPrice: 0, currentPrice: 100 }
        : { id: Date.now(), ticker: '', targetPrice: 0, currentPrice: 100 };
      return { ...prev, [type]: [...prev[type], newItem] };
    });
    addToast(isEn ? 'Added successfully' : 'تمت الإضافة بنجاح', 'success');
  };

  const handleRemove = (type, id) => {
    setState(prev => ({ ...prev, [type]: prev[type].filter(item => item.id !== id) }));
    addToast(isEn ? 'Removed successfully' : 'تم الحذف بنجاح', 'success');
  };

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { numberingSystem: 'latn', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val || 0);
  
  // Calculate Portfolio Totals
  const totalCost = state.holdings.reduce((sum, h) => sum + (h.shares * h.avgPrice), 0);
  const totalValue = state.holdings.reduce((sum, h) => sum + (h.shares * h.currentPrice), 0);
  const totalUnrealized = totalValue - totalCost;
  const totalUnrealizedPct = totalCost > 0 ? (totalUnrealized / totalCost) * 100 : 0;

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1200px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-make)', display: 'flex', alignItems: 'center', gap: '10px', justifyContent: isEn ? 'flex-start' : 'flex-end' }}>
              📊 {isEn ? 'Portfolio & Radar' : 'المحفظة الاستثمارية والرادار'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
              {isEn ? 'Track your active holdings and watch listed stocks live.' : 'تتبع أرباحك وخسائرك اللحظية، وراقب الأسهم في الرادار قبل الشراء.'}
            </p>
          </div>
          <button onClick={handleToggleCurrency} className="btn-secondary" style={{ padding: '0.6rem 1.2rem', borderRadius: '50px', fontSize: '0.9rem' }}>
            {isEn ? 'Currency: ' : 'عملة العرض: '} <strong style={{ color: 'var(--accent-gold)' }}>{currencySymbol}</strong>
          </button>
        </header>

        {/* Portfolio Summary Hero */}
        <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{isEn ? 'Total Portfolio Value' : 'إجمالي القيمة الحالية'}</div>
            <div style={{ fontSize: '3rem', fontWeight: 'bold', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
               {formatCurrency(totalValue)} <span style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>{currencySymbol}</span>
            </div>
          </div>
          <div style={{ textAlign: isEn ? 'left' : 'right' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{isEn ? 'Unrealized P/L' : 'الأرباح/الخسائر غير المحققة'}</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)', color: totalUnrealized >= 0 ? 'var(--accent-save)' : 'var(--danger)', direction: 'ltr' }}>
               {totalUnrealized >= 0 ? '+' : ''}{formatCurrency(totalUnrealized)} {currencySymbol}
               <span style={{ fontSize: '1.2rem', marginLeft: '10px', background: totalUnrealized >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', padding: '4px 8px', borderRadius: '8px' }}>
                 {totalUnrealized >= 0 ? '▲' : '▼'} {Math.abs(totalUnrealizedPct).toFixed(2)}%
               </span>
            </div>
          </div>
        </div>

        {/* Current Holdings Section */}
        <div style={{ marginBottom: '4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
             <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>💼 {isEn ? 'Current Holdings' : 'أسهم محفظتي الحالية'}</h3>
             {state.holdings.length > 0 && (
               <button onClick={() => handleAdd('holdings')} className="btn" style={{ background: 'rgba(246, 173, 85, 0.1)', color: 'var(--accent-make)', border: '1px dashed var(--accent-make)', padding: '0.5rem 1rem' }}>
                 + {isEn ? 'Add Position' : 'إضافة سهم'}
               </button>
             )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             {state.holdings.length === 0 && (
               <div className="animate-fade-in-up" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-panel)', borderRadius: '24px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                 <div style={{ fontSize: '4rem', opacity: 0.5, filter: 'grayscale(1)' }}>📉</div>
                 <div>
                   <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>{isEn ? 'Your Portfolio is Empty' : 'محفظتك الاستثمارية فارغة حالياً'}</h4>
                   <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>{isEn ? 'Start building your wealth by adding your first stock position. Track performance, unrealized P/L, and monitor your total net worth growth live.' : 'ابدأ ببناء ثروتك وإضافة أول سهم لمحفظتك. راقب أرباحك اللحظية وتتبع نمو استثماراتك في مكان واحد.'}</p>
                 </div>
                 <button onClick={() => handleAdd('holdings')} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'var(--accent-make)', color: '#000' }}>
                   + {isEn ? 'Add First Position' : 'إضافة أول سهم 🚀'}
                 </button>
               </div>
             )}
             
             {state.holdings.map(stock => {
                const positionValue = stock.shares * stock.currentPrice;
                const costBasis = stock.shares * stock.avgPrice;
                const pl = positionValue - costBasis;
                const plPct = costBasis > 0 ? (pl / costBasis) * 100 : 0;
                const isProfit = pl >= 0;

                return (
                  <div key={stock.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', borderRight: isEn ? 'none' : `4px solid ${isProfit ? 'var(--accent-save)' : 'var(--danger)'}`, borderLeft: isEn ? `4px solid ${isProfit ? 'var(--accent-save)' : 'var(--danger)'}` : 'none', position: 'relative', transition: 'all 0.3s ease', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                     <button onClick={() => handleRemove('holdings', stock.id)} style={{ position: 'absolute', top: '10px', right: isEn ? '10px' : 'auto', left: isEn ? 'auto' : '10px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✖</button>
                     
                     <div style={{ flex: '1 1 150px' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Ticker' : 'الرمز'}</label>
                        <input className="input-field" value={stock.ticker} onChange={e => handleChange('holdings', stock.id, 'ticker', e.target.value.toUpperCase())} placeholder="AAPL" style={{ textTransform: 'uppercase', fontSize: '1.2rem', fontWeight: 'bold', padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} />
                     </div>

                     <div style={{ flex: '1 1 100px' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Shares' : 'الأسهم'}</label>
                        <input type="number" min="0" className="input-field" value={stock.shares === 0 ? '' : stock.shares} onChange={e => handleChange('holdings', stock.id, 'shares', Number(e.target.value))} style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} />
                     </div>

                     <div style={{ flex: '1 1 100px' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Avg Price' : 'سعر الشراء'}</label>
                        <input type="number" min="0" className="input-field" value={stock.avgPrice === 0 ? '' : stock.avgPrice} onChange={e => handleChange('holdings', stock.id, 'avgPrice', Number(e.target.value))} style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} />
                     </div>

                     {/* Live Price Block */}
                     <div style={{ flex: '1 1 120px', background: 'rgba(0,0,0,0.2)', padding: '0.8rem', borderRadius: '12px', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.2rem' }}>{isEn ? 'Live Price' : 'السعر المباشر'} <span style={{ color: 'var(--danger)', animation: 'pulse 2s infinite' }}>●</span></div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 'bold', transition: 'color 0.5s ease' }}>{formatCurrency(stock.currentPrice)}</div>
                     </div>

                     {/* P/L Block */}
                     <div style={{ flex: '1 1 150px', textAlign: isEn ? 'right' : 'left', direction: 'ltr' }}>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{isEn ? 'Unrealized P/L' : 'الربح/الخسارة'}</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 'bold', color: isProfit ? 'var(--accent-save)' : 'var(--danger)' }}>
                           {isProfit ? '+' : ''}{formatCurrency(pl)} {currencySymbol}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: isProfit ? 'var(--accent-save)' : 'var(--danger)' }}>
                           {isProfit ? '▲' : '▼'} {Math.abs(plPct).toFixed(2)}%
                        </div>
                     </div>
                  </div>
                );
             })}
          </div>
        </div>

        {/* Radar Watchlist Section */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
             <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>📡 {isEn ? 'Radar Watchlist' : 'رادار المراقبة'}</h3>
             {state.watchlist.length > 0 && (
               <button onClick={() => handleAdd('watchlist')} className="btn" style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)', border: '1px dashed var(--accent-blue)', padding: '0.5rem 1rem' }}>
                 + {isEn ? 'Add to Radar' : 'إضافة للرادار'}
               </button>
             )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
             {state.watchlist.length === 0 && (
               <div className="animate-fade-in-up" style={{ gridColumn: '1 / -1', padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-panel)', borderRadius: '24px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                 <div style={{ fontSize: '4rem', opacity: 0.5, filter: 'grayscale(1)' }}>🎯</div>
                 <div>
                   <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>{isEn ? 'Watchlist is Empty' : 'رادار المراقبة فارغ حالياً'}</h4>
                   <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>{isEn ? 'Add stocks to your radar to monitor their live prices and wait for the perfect entry target.' : 'أضف الأسهم التي تخطط لشرائها مستقبلاً وضع لها سعراً مستهدفاً. سيخبرك الرادار حين يكون السعر مناسباً للشراء.'}</p>
                 </div>
                 <button onClick={() => handleAdd('watchlist')} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'var(--accent-blue)', color: '#000' }}>
                   + {isEn ? 'Add to Watchlist' : 'إضافة سهم للرادار 🎯'}
                 </button>
               </div>
             )}

             {state.watchlist.map(watch => {
                const distance = watch.currentPrice - watch.targetPrice;
                const distancePct = watch.targetPrice > 0 ? (distance / watch.targetPrice) * 100 : 0;
                const isHit = watch.currentPrice <= watch.targetPrice && watch.targetPrice > 0;

                return (
                  <div key={watch.id} className="glass-panel" style={{ padding: '1.5rem', position: 'relative', borderTop: isHit ? '4px solid var(--accent-green)' : '1px solid var(--glass-border)' }}>
                     <button onClick={() => handleRemove('watchlist', watch.id)} style={{ position: 'absolute', top: '10px', right: isEn ? '10px' : 'auto', left: isEn ? 'auto' : '10px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✖</button>
                     
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                        <input className="input-field" value={watch.ticker} onChange={e => handleChange('watchlist', watch.id, 'ticker', e.target.value.toUpperCase())} placeholder="TICKER" style={{ width: '120px', textTransform: 'uppercase', fontSize: '1.2rem', fontWeight: 'bold', padding: '0.5rem', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', textAlign: isEn ? 'left' : 'right' }} />
                        
                        <div style={{ textAlign: 'center', background: 'rgba(0,0,0,0.3)', padding: '0.5rem 1rem', borderRadius: '12px' }}>
                           <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{isEn ? 'Live Price' : 'السعر المباشر'} <span style={{ color: 'var(--danger)', fontSize: '0.5rem', animation: 'pulse 2s infinite' }}>●</span></div>
                           <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', fontSize: '1.1rem' }}>{formatCurrency(watch.currentPrice)}</div>
                        </div>
                     </div>

                     <div style={{ marginBottom: '1.5rem' }}>
                        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem', textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'Target Buy Price' : 'سعر الشراء المستهدف'}</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{currencySymbol}</span>
                          <input type="number" min="0" className="input-field" value={watch.targetPrice === 0 ? '' : watch.targetPrice} onChange={e => handleChange('watchlist', watch.id, 'targetPrice', Number(e.target.value))} style={{ padding: '0.5rem', textAlign: isEn ? 'left' : 'right' }} />
                        </div>
                     </div>

                     {watch.targetPrice > 0 && (
                       <div style={{ direction: 'ltr' }}>
                         <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.5rem' }}>
                           <span style={{ color: isHit ? 'var(--accent-green)' : 'var(--text-secondary)' }}>
                             {isHit ? (isEn ? '🎯 Target Reached!' : '🎯 السعر مناسب للشراء!') : (isEn ? 'Distance to Target' : 'المسافة للهدف')}
                           </span>
                           <span style={{ fontFamily: 'var(--font-mono)', color: isHit ? 'var(--accent-green)' : 'var(--accent-blue)' }}>
                             {isHit ? '0%' : `+${distancePct.toFixed(1)}%`}
                           </span>
                         </div>
                         <div style={{ height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
                           <div style={{ height: '100%', width: isHit ? '100%' : `${Math.max(0, 100 - distancePct)}%`, background: isHit ? 'var(--accent-green)' : 'var(--accent-blue)', transition: 'width 0.5s ease' }}></div>
                         </div>
                       </div>
                     )}
                  </div>
                );
             })}
          </div>
        </div>

      </div>
      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.3; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
