import React, { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import { formatCurrency, formatPct, formatNum } from '../../../utils/financeMath';

export default function MakeMoney() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState('portfolio');

  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || '';
  const currentAge = settings.age || 30;
  const retireAge = settings.retirementAge || 60;
  const defReturn = settings.investReturn || 9.5;
  const charityName = settings.charity || (isEn ? 'Direct Aid' : 'جمعية العون المباشر');

  const expSt = financialData?.incomeStatement?.expenses || {};
  const mExp = Object.values(expSt).reduce((s, v) => s + (Number(v)||0), 0) || (financialData?.exercise3?.totalExpenses) || 0;
  const taxSum = (expSt.fedTax||0) + (expSt.stateTax||0) + (expSt.ssTax||0) + (expSt.hcTax||0) + (expSt.otherTax||0);
  const annExpNoTax = (mExp - taxSum) * 12;

  const bs = financialData?.balanceSheet || {};
  const tA = Object.values(bs.assets||{}).reduce((s, v) => s + (Number(v)||0), 0);
  const tL = Object.values(bs.liabilities||{}).reduce((s, v) => s + (Number(v)||0), 0);
  const nw = tA - tL;
  const dInc = financialData?.incomeStatement?.income || {};
  const mIncome = Object.values(dInc).reduce((a, b) => a + (Number(b)||0), 0);
  const mSavings = mIncome - mExp;

  // TVM STATES
  const [t1Args, setT1Args] = useState({ daily: 0, rate: 9.5, years: 40, couple: 1 });
  const [t2Args, setT2Args] = useState({ item: '', cost: 0, rate: 9, years: 7 });
  const [t3Args, setT3Args] = useState({ rate: 9.5, amount: 0 });
  const [t4Args, setT4Args] = useState({ target: 0, rate: 9.5, years: 35 });
  const [t5Args, setT5Args] = useState({ target: 0, rate: 15, years: 60, charity: charityName });
  const [t6Args, setT6Args] = useState({ rent: 0, rate: 8, years: 30 });

  // COMPOUND STATES
  const [ciArgs, setCiArgs] = useState({ principal: 0, monthly: Math.max(0, mSavings), rate: defReturn, years: Math.max(10, retireAge - currentAge), freq: 12, tax: 0, reinvest: true });
  const [scenarioA, setScenarioA] = useState(null);
  const [excelTip, setExcelTip] = useState(null);

  // FEES STATES
  const [feeArgs, setFeeArgs] = useState({ monthly: 0, rate: 9.5, mf: 2.5, etf: 0.09, years: 30 });

  // MORTGAGE STATES
  const [mArgs, setMArgs] = useState({ price: 0, down: 0, rate: 5, term: 30, varRate: 8, income: (mIncome*12) });

  // RETIREMENT STATES
  const [rArgs, setRArgs] = useState({ monthlyNeed: 0, rate: defReturn, years: Math.max(10, retireAge - currentAge), tax: 0, current: 0, monthlySavings: Math.max(0, mSavings), inflation: 3 });

  // PORTFOLIO STATES
  const [journal, setJournal] = useState(financialData?.portfolioJournal?.entries || []);
  const [newTrade, setNewTrade] = useState({ date: new Date().toISOString().split('T')[0], ticker: '', type: 'BUY', shares: '', price: '' });

  // HELPERS
  const fvAnnuity = (pmt, rAnnual, years, freq) => {
    const r = rAnnual / 100 / freq; const n = years * freq;
    return r===0 ? pmt*n : pmt * (Math.pow(1+r, n) - 1) / r;
  };
  const fvLump = (pv, rAnnual, years) => pv * Math.pow(1 + rAnnual/100, years);
  const pmtForFV = (fv, rAnnual, years, freq) => {
    const r = rAnnual / 100 / freq; const n = years * freq;
    return r===0 ? fv/n : fv * r / (Math.pow(1+r, n) - 1);
  };
  const mortgagePayment = (loan, rAnnual, years) => {
    const r = rAnnual / 100 / 12; const n = years * 12;
    return r===0 ? loan/n : loan * r * Math.pow(1+r, n) / (Math.pow(1+r, n) - 1);
  };

  // --- PORTFOLIO RENDER ---
  const renderPortfolio = () => {
    const indices = [
      { sym: 'S&P 500', price: '5,123.69', chg: '+1.18%' },
      { sym: 'NASDAQ', price: '16,274.94', chg: '+1.51%' },
      { sym: 'BOURSA KW', price: '7,341.22', chg: '+0.45%' },
      { sym: 'GOLD', price: '2,156.40', chg: '-0.20%' },
      { sym: 'BTC', price: '64,321.00', chg: '+3.10%' },
      { sym: 'DOW JONES', price: '39,131.53', chg: '+0.23%' },
    ];

    const handleAddTrade = () => {
      if (!newTrade.ticker || !newTrade.shares || !newTrade.price) return;
      const updated = [...journal, { ...newTrade, id: Date.now() }];
      setJournal(updated);
      updateExerciseData('portfolioJournal', { entries: updated });
      setNewTrade({ date: new Date().toISOString().split('T')[0], ticker: '', type: 'BUY', shares: '', price: '' });
    };

    const removeTrade = (id) => {
      const updated = journal.filter(j => j.id !== id);
      setJournal(updated);
      updateExerciseData('portfolioJournal', { entries: updated });
    };

    const holdings = journal.reduce((acc, curr) => {
      if (!acc[curr.ticker]) acc[curr.ticker] = 0;
      acc[curr.ticker] += curr.type === 'BUY' ? Number(curr.shares) : -Number(curr.shares);
      return acc;
    }, {});
    
    const activeHoldings = Object.keys(holdings).filter(t => holdings[t] > 0);
    
    const upcomingDivs = activeHoldings.map((tkr, i) => {
      const date = new Date();
      date.setDate(date.getDate() + (i * 12) + 7);
      // Generate a deterministic but pseudo-random amount based on ticker string length
      const amt = ((tkr.length * 0.15) % 0.9) + 0.1;
      return { tkr, amount: amt.toFixed(2), date: date.toISOString().split('T')[0], status: 'Upcoming' };
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* REAL_TIME_TICKER */}
        <div style={{ width: '100%', overflow: 'hidden', background: '#0f172a', padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center' }}>
          <div style={{ fontWeight: 'bold', color: 'rgba(255,255,255,0.7)', paddingRight: '1rem', borderRight: '1px solid rgba(255,255,255,0.2)', marginRight: '1rem', flexShrink: 0 }}>
             {isEn ? 'MARKET' : 'السوق'}
          </div>
          <marquee scrollamount="5" style={{ display: 'flex', color: '#fff', flex: 1 }}>
             {indices.map((ind, i) => (
                <span key={i} style={{ display: 'inline-block', marginRight: '3rem', fontFamily: 'var(--font-mono)' }}>
                  <strong style={{ color: '#fff' }}>{ind.sym}</strong>
                  <span style={{ margin: '0 0.5rem', color: 'rgba(255,255,255,0.9)' }}>{ind.price}</span>
                  <span style={{ color: ind.chg.startsWith('+') ? '#4ade80' : '#f87171' }}>{ind.chg}</span>
                </span>
             ))}
          </marquee>
          <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', paddingLeft: '1rem', borderLeft: '1px solid rgba(255,255,255,0.2)', marginLeft: '1rem', whiteSpace: 'nowrap' }}>
             {isEn ? '*Demo Prices' : '*أسعار استرشادية'}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
           {/* TRANSACTION HISTORY */}
           <div className="glass-panel" style={{ padding: '1.5rem', overflowX: 'auto', gridColumn: '1 / -1' }}>
             <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>📒 {isEn ? 'Transaction History' : 'سجل العمليات والمحفظة'}</h3>
             
             <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                <input type="date" value={newTrade.date} onChange={e=>setNewTrade({...newTrade, date: e.target.value})} style={{ padding: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', flex: 1, minWidth: '120px' }} />
                <input type="text" placeholder={isEn ? "Ticker" : "الرمز"} value={newTrade.ticker} onChange={e=>setNewTrade({...newTrade, ticker: e.target.value.toUpperCase()})} style={{ padding: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', flex: 1, textTransform: 'uppercase', minWidth: '80px' }} />
                <select value={newTrade.type} onChange={e=>setNewTrade({...newTrade, type: e.target.value})} style={{ padding: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', minWidth: '80px' }}>
                   <option value="BUY">{isEn ? 'BUY' : 'شراء'}</option>
                   <option value="SELL">{isEn ? 'SELL' : 'بيع'}</option>
                </select>
                <input type="number" min="0" placeholder={isEn ? "Shares" : "الكمية"} value={newTrade.shares} onChange={e=>setNewTrade({...newTrade, shares: e.target.value})} style={{ padding: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', flex: 1, minWidth: '80px' }} />
                <input type="number" min="0" placeholder={isEn ? "Price" : "السعر"} value={newTrade.price} onChange={e=>setNewTrade({...newTrade, price: e.target.value})} style={{ padding: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', flex: 1, minWidth: '80px' }} />
                <button onClick={handleAddTrade} className="btn-primary" style={{ padding: '0.5rem 1.5rem', borderRadius: 'var(--radius-sm)', fontWeight: 'bold' }}>{isEn ? 'Add' : 'إضافة'}</button>
             </div>

             <div style={{ overflowX: 'auto' }}>
               <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                     <tr style={{ background: 'rgba(255,255,255,0.05)', textAlign: isEn ? 'left' : 'right', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Date' : 'التاريخ'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Ticker' : 'الرمز'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Type' : 'العملية'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Shares' : 'الكمية'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Price' : 'السعر'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>{isEn ? 'Total' : 'الإجمالي'}</th>
                        <th style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}></th>
                     </tr>
                  </thead>
                  <tbody>
                     {journal.length === 0 && (
                       <tr><td colSpan="7" style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>{isEn ? 'No transactions recorded yet.' : 'لا يوجد عمليات مسجلة حتى الآن.'}</td></tr>
                     )}
                     {journal.map(j => {
                       const total = Number(j.shares) * Number(j.price);
                       return (
                         <tr key={j.id} style={{ borderBottom: '1px dashed rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '0.75rem', color: 'var(--text-primary)' }}>{j.date}</td>
                            <td style={{ padding: '0.75rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{j.ticker}</td>
                            <td style={{ padding: '0.75rem', color: j.type === 'BUY' ? 'var(--accent-save)' : 'var(--danger)' }}>{j.type}</td>
                            <td style={{ padding: '0.75rem' }}>{j.shares}</td>
                            <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)' }}>{formatCurrency(j.price, '')}</td>
                            <td style={{ padding: '0.75rem', fontFamily: 'var(--font-mono)' }}>{formatCurrency(total, '')}</td>
                            <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                              <button onClick={()=>removeTrade(j.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: '1.2rem', padding: '0 0.5rem' }}>×</button>
                            </td>
                         </tr>
                       )
                     })}
                  </tbody>
               </table>
             </div>
           </div>

           {/* DIVIDEND CALENDAR */}
           <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
               <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>📅 {isEn ? 'Dividend Calendar' : 'تقويم التوزيعات'}</h3>
               <div className="tooltip-container" style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-muted)' }}>
                 {isEn ? 'Simulated*' : 'استرشادي*'}
                 <div className="tooltip-text">{isEn ? 'Dates and amounts are simulated for demonstration. In a real app, this connects to a market API.' : 'البيانات والأرقام هنا استرشادية لغرض المحاكاة بناءً على محفظتك.'}</div>
               </div>
             </div>
             <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'Expected upcoming cash dividends based on your portfolio holdings.' : 'الأرباح النقدية المتوقعة بناءً على أسهم وصناديق محفظتك.'}</p>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
               {upcomingDivs.length === 0 ? (
                 <div style={{ textAlign: 'center', padding: '2rem 1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius)', border: '1px dashed var(--border)' }}>
                   <div style={{ fontSize: '2rem', marginBottom: '0.5rem', opacity: 0.5 }}>🌱</div>
                   <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Add assets to your Transaction History to see your dividend forecast.' : 'أضف أصولاً لمحفظتك لترى توقعات الأرباح النقدية هنا.'}</div>
                 </div>
               ) : (
                 upcomingDivs.map((d, i) => (
                   <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(62,207,142,0.05)', borderLeft: '3px solid var(--accent-save)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)' }}>
                     <div>
                       <div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{d.tkr}</div>
                       <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.date}</div>
                     </div>
                     <div style={{ textAlign: isEn ? 'right' : 'left' }}>
                       <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: 'var(--accent-save)' }}>{currency} {d.amount} <span style={{ fontSize: '0.65rem', fontWeight: 'normal' }}>/sh</span></div>
                       <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>{isEn ? 'Expected' : 'متوقع'}</div>
                     </div>
                   </div>
                 ))
               )}
             </div>
           </div>

        </div>
      </div>
    );
  };

  // --- TVM RENDER ---
  const renderTVM = () => {
    const t1Pmt = t1Args.daily * 30 * t1Args.couple;
    const t1FV = fvAnnuity(t1Pmt, t1Args.rate, t1Args.years, 12);
    const t1Inv = t1Pmt * 12 * t1Args.years;
    const t2FV = fvLump(t2Args.cost, t2Args.rate, t2Args.years);
    const t3Yrs = t3Args.rate > 0 ? (72 / t3Args.rate) : 0;
    const t6FV = fvAnnuity(t6Args.rent, t6Args.rate, t6Args.years, 12);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ background: 'var(--accent-make-dim)', borderRadius: 'var(--radius)', padding: '1rem 1.5rem', display: 'flex', gap: '1rem' }}>
          <div style={{ fontSize: '1.5rem' }}>💬</div>
          <div>
            <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{isEn ? '"Small daily savings can lead to a fortune later in life. It all adds up. The earlier you start, the better — but it\'s never too late."' : '"المدخرات اليومية الصغيرة تصنع ثروات طائلة لاحقاً. كل فلس يهم. كلما بدأت أبكر كان أفضل."'}</div>
            <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{isEn ? '— Course Principle · Time Value of Money' : '— القاعدة الذهبية · القيمة الزمنية للمال'}</div>
          </div>
        </div>

        {/* T1 */}
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '3px solid var(--accent-make)' }}>
          <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>☕ {isEn ? 'Example 1 — Daily Habit Savings' : 'المثال 1 — مدخرات العادات اليومية (قهوة، سجائر)'}</h4>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'How much will you save by eliminating one daily expense and investing it instead?' : 'كم ستوفر وتجني إذا تخليت عن عادة يومية واحدة واستثمرت قيمتها؟'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Daily Cost' : 'التكلفة اليومية'}</label>
                <input type="number" min="0" value={t1Args.daily === 0 ? '' : t1Args.daily} onChange={e=>setT1Args({...t1Args, daily: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Return Rate (%)' : 'نسبة العائد السنوي (%)'}</label>
                <input type="number" min="0" value={t1Args.rate === 0 ? '' : t1Args.rate} onChange={e=>setT1Args({...t1Args, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Years' : 'السنوات'}: {t1Args.years}</label>
                <input type="range" min="1" max="60" value={t1Args.years} onChange={e=>setT1Args({...t1Args, years: Number(e.target.value)})} style={{ width:'100%' }}/>
              </div>
            </div>
            
            <div style={{ background: 'rgba(246,173,85,0.08)', border: '1px solid rgba(246,173,85,0.25)', borderRadius: 'var(--radius)', padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {isEn ? 'Future Value 💡' : 'القيمة المستقبلية لامتناعك 💡'}
                <div className="tooltip-text">{isEn ? 'The final amount generated from your invested daily savings combined with compound interest.' : 'المبلغ النهائي الناتج من استثمار قيمة العادة اليومية لسنوات مع الفائدة المركبة.'}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(t1FV, currency)}</div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', fontSize: '0.8rem' }}>
                <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Total Invested' : 'إجمالي ما دفعته'}</div><div>{formatCurrency(t1Inv, '')}</div></div>
                <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Interest Earned' : 'الأرباح المتراكمة'}</div><div style={{ color: 'var(--accent-save)' }}>{formatCurrency(t1FV - t1Inv, '')}</div></div>
              </div>
            </div>
          </div>
        </div>

        {/* T2 */}
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '3px solid var(--accent-make)' }}>
          <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>🚗 {isEn ? 'Example 2 — Opportunity Cost' : 'المثال 2 — التكلفة البديلة لمشترياتك'}</h4>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'What is that expensive purchase REALLY costing you if you invested the money instead?' : 'كم تكلفك مشترياتك حقاً لو استثمرت قيمتها بدلاً من الصرف؟'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Item Name' : 'اسم الغرض'}</label>
                <input type="text" value={t2Args.item} onChange={e=>setT2Args({...t2Args, item: e.target.value})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Cost' : 'سعر الغرض'}</label>
                <input type="number" min="0" value={t2Args.cost === 0 ? '' : t2Args.cost} onChange={e=>setT2Args({...t2Args, cost: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
            </div>
            
            <div style={{ background: 'rgba(246,173,85,0.08)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {isEn ? 'Future Value if Invested 💡' : 'قيمته المستقبلية لو استثمرته 💡'}
                <div className="tooltip-text">{isEn ? 'The amount you gave up obtaining by choosing to buy this item instead of investing the cash.' : 'الثروة التي كان يمكنك الوصول إليها لو قمت باستثمار مال الغرض بدلاً من شرائه (Opportunity Cost).'}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(t2FV, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{isEn ? `The ${t2Args.item} practically costs you ${formatCurrency(t2FV, '')} of future wealth.` : `شراء ${t2Args.item} يكلفك عملياً ثروة ضائعة بقيمة ${formatCurrency(t2FV, '')}.`}</div>
            </div>
          </div>
        </div>

        {/* T3 & T6 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '3px solid var(--accent-make)' }}>
            <h4 className="tooltip-container" style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
              ✕ {isEn ? 'The Rule of 72 💡' : 'قاعدة الـ 72 لمضاعفة المال 💡'}
              <div className="tooltip-text">{isEn ? 'Rule of 72: A quick mathematical shortcut. Divide 72 by your expected annual return rate, and you get the approximate number of years it takes for your investment to double.' : 'قاعدة 72: اختصار رياضي لحساب سرعة مضاعفة المال. بقسمة الرقم 72 على نسبة الأرباح السنوية، ستحصل على عدد السنوات اللازمة ليتضاعف مبلغك الاستثماري مرتين.'}</div>
            </h4>
            <div style={{ marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Years to double your money.' : 'سنوات اللازمة ليضاعف استثمارك الحالي نفسه.'}</div>
            <input type="number" min="0" value={t3Args.rate === 0 ? '' : t3Args.rate} onChange={e=>setT3Args({...t3Args, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.5rem' }}>{formatNum(t3Yrs, 1)} {isEn ? 'Years' : 'سنوات'}</div>
          </div>
          
          <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '3px solid var(--accent-make)' }}>
            <h4 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>🏠 {isEn ? 'The True Cost of Renting' : 'الكلفة الحقيقية للإيجار'}</h4>
            <div style={{ marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Opportunity cost of throwing away rent over 30 years.' : 'قيمة الإيجار الضائعة كفرصة استثمار خلال 30 سنة.'}</div>
            <input type="number" min="0" value={t6Args.rent === 0 ? '' : t6Args.rent} onChange={e=>setT6Args({...t6Args, rent: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.5rem' }}>{formatCurrency(t6FV, currency)}</div>
          </div>
        </div>

      </div>
    );
  };

  // --- COMPOUND RENDER ---
  const renderCompound = () => {
    // FLUTTER_COMMENT: FV_CALCULATION_ENGINE
    // "يجب بناء محرك الحساب باستخدام الدالة الرياضية للقيمة المستقبلية: FV = P * (1 + r)^n. تأكد من ربط المتغير n (عدد السنوات) بطرح 'عمر التقاعد المخطط' من 'العمر الحالي'."
    
    // FLUTTER_COMMENT: REALTIME_SLIDER_SYNC
    // "استخدم onChanged في الـ Slider لتحديث الأرقام في بطاقات النتائج فورياً. هذا يعطي المستخدم شعوراً بالتحكم المباشر في مستقبله المالي."
    
    // FLUTTER_COMMENT: REVERSE_CALCULATION_GOAL
    // "بناءً على طلب المستخدم لخاصية (+)، أضف زراً يسمى 'احسب لي كم أدخر؟'. عند تفعيله، يقوم التطبيق بعكس العملية؛ يُدخل المستخدم 'المليون' (الهدف)، ويقوم التطبيق بتعديل مبلغ الادخار الشهري المطلوب تلقائياً."

    // FLUTTER_COMMENT: MATH_PRECISION_EXCEL_SYNC
    // "يجب التأكد من أن نسبة العائد (Rate) مقسمة على 12 في المعادلة البرمجية إذا كان الحساب شهرياً، لضمان مطابقة أرقام الإكسل بدقة."

    // FLUTTER_COMMENT: TWO_WAY_BINDING_UI
    // "يجب أن يكون هناك ربط ثنائي (Two-way binding)؛ بحيث إذا كتب المستخدم رقماً في الخانة النصية، يتحرك المزلق تلقائياً، والعكس صحيح."

    // FLUTTER_COMMENT: SCENARIO_COMPARISON_ADD (+)
    // "أضف زر (+) يسمح للمستخدم بحفظ 'السيناريو الأول' ومقارنته بـ 'سيناريو ثانٍ' (مثلاً: بزيادة 50 دينار في الادخار الشهري) ليرى الفارق الضخم في النتيجة النهائية على نفس الشاشة."

    const rAnn = ciArgs.rate / 100;
    const rPer = rAnn / ciArgs.freq;
    const n = ciArgs.years * ciArgs.freq;
    const pmt = ciArgs.monthly * (12 / ciArgs.freq);
    
    let fvPrin, fvContrib;
    if (ciArgs.reinvest !== false) {
      fvPrin = ciArgs.principal * Math.pow(1 + rPer, n);
      fvContrib = rPer === 0 ? pmt * n : pmt * (Math.pow(1 + rPer, n) - 1) / rPer;
    } else {
      fvPrin = ciArgs.principal * (1 + rAnn * ciArgs.years);
      fvContrib = (pmt * n) + (pmt * (rAnn/12) * n * (n - 1) / 2);
    }
    
    const rawFV = fvPrin + fvContrib;
    const invested = ciArgs.principal + (ciArgs.monthly * 12 * ciArgs.years);
    const interest = rawFV - invested;
    const afterTax = rawFV - (interest * ciArgs.tax);

    // 1. Cost of Waiting (1 Year and 10 Years)
    let fvDelayed1 = 0;
    if (ciArgs.years > 1) {
       const nDelayed = (ciArgs.years - 1) * ciArgs.freq;
       if (ciArgs.reinvest !== false) {
         const fvPrinD = ciArgs.principal * Math.pow(1 + rPer, nDelayed);
         const fvContribD = rPer === 0 ? pmt * nDelayed : pmt * (Math.pow(1 + rPer, nDelayed) - 1) / rPer;
         fvDelayed1 = fvPrinD + fvContribD;
       } else {
         fvDelayed1 = ciArgs.principal * (1 + rAnn * (ciArgs.years - 1)) + (pmt * nDelayed) + (pmt * (rAnn/12) * nDelayed * (nDelayed - 1) / 2);
       }
    }
    const costOfWaiting1 = rawFV - fvDelayed1;

    let fvDelayed10 = 0;
    if (ciArgs.years > 10) {
       const nDelayed10 = (ciArgs.years - 10) * ciArgs.freq;
       if (ciArgs.reinvest !== false) {
         const fvPrinD10 = ciArgs.principal * Math.pow(1 + rPer, nDelayed10);
         const fvContribD10 = rPer === 0 ? pmt * nDelayed10 : pmt * (Math.pow(1 + rPer, nDelayed10) - 1) / rPer;
         fvDelayed10 = fvPrinD10 + fvContribD10;
       } else {
         fvDelayed10 = ciArgs.principal * (1 + rAnn * (ciArgs.years - 10)) + (pmt * nDelayed10) + (pmt * (rAnn/12) * nDelayed10 * (nDelayed10 - 1) / 2);
       }
    }
    const costOfWaiting10 = rawFV - fvDelayed10;

    // 2. Retirement Salary (4% SWR)
    const monthlySalary = (rawFV * 0.04) / 12;

    // 3. Inflation Factor (3%)
    const realFV = rawFV / Math.pow(1.03, ciArgs.years);

    // FI Logic
    const fiNum = annExpNoTax * 25;
    const curNw = Math.max(0, nw);
    const fiPct = fiNum > 0 ? Math.min(100, (curNw / fiNum) * 100) : 0;

    // Age 25 Benchmark Logic
    const age = financialData?.exercise1?.age || 30;
    const retireAge = financialData?.exercise1?.retireAge || 60;
    const yearsToRetire = Math.max(0, retireAge - age);
    const age25Years = Math.max(0, retireAge - 25);
    const n25 = age25Years * ciArgs.freq;
    
    let fvPrin25, fvContrib25;
    if (ciArgs.reinvest !== false) {
      fvPrin25 = ciArgs.principal * Math.pow(1 + rPer, n25);
      fvContrib25 = rPer === 0 ? pmt * n25 : pmt * (Math.pow(1 + rPer, n25) - 1) / rPer;
    } else {
      fvPrin25 = ciArgs.principal * (1 + rAnn * age25Years);
      fvContrib25 = (pmt * n25) + (pmt * (rAnn/12) * n25 * (n25 - 1) / 2);
    }
    const rawFV25 = fvPrin25 + fvContrib25;

    const handleReverseCalc = () => {
      const target = prompt(isEn ? 'What is your target final wealth? (e.g. 1000000)' : 'ما هو هدفك المالي (المبلغ النهائي المطلوب تحقيقه)؟ مثلاً: 1000000');
      if (!target || isNaN(target)) return;
      const FV = Number(target);
      
      const rateAnn = ciArgs.rate / 100;
      const ratePer = rateAnn / ciArgs.freq;
      const nPeriods = ciArgs.years * ciArgs.freq;
      const PV = ciArgs.principal;
      
      let pmt = 0;
      if (ratePer === 0) {
         pmt = (FV - PV) / nPeriods;
      } else {
         const factor = Math.pow(1 + ratePer, nPeriods);
         pmt = (FV - PV * factor) * ratePer / (factor - 1);
      }
      
      const reqMonthly = pmt / (12 / ciArgs.freq);
      
      if (reqMonthly < 0) {
         addToast(isEn ? 'You will reach this target with your current principal without any extra contributions!' : 'أصل مالك الحالي (بفعل الفائدة المركبة) كافٍ للوصول لهذا الرقم دون أي ادخار إضافي!', 'success');
         setCiArgs({...ciArgs, monthly: 0});
      } else {
         setCiArgs({...ciArgs, monthly: Math.ceil(reqMonthly)});
      }
    };

    // SVG Chart Data Generation
    const chartData = [];
    const maxYears = Math.max(ciArgs.years, age25Years, 10);
    let maxVal = scenarioA ? Math.max(...scenarioA.chartData.map(d=>d.val)) : 0;
    
    for(let i=0; i<=maxYears; i++) {
       const steps = i * ciArgs.freq;
       let vPrin, vCont;
       if (ciArgs.reinvest !== false) {
         vPrin = ciArgs.principal * Math.pow(1 + rPer, steps);
         vCont = rPer === 0 ? pmt * steps : pmt * (Math.pow(1 + rPer, steps) - 1) / rPer;
       } else {
         vPrin = ciArgs.principal * (1 + rAnn * (steps/12));
         vCont = (pmt * steps) + (pmt * (rAnn/12) * steps * (steps - 1) / 2);
       }
       const val = vPrin + vCont;
       const inv = ciArgs.principal + (ciArgs.monthly * 12 * i);
       chartData.push({ val, inv });
       if(val > maxVal) maxVal = val;
    }
    
    const pointsTotal = chartData.map((d, idx) => {
       const x = (idx / maxYears) * 100;
       const y = 100 - (d.val / (maxVal || 1)) * 100;
       return `${x},${y}`;
    }).join(' ');

    const pointsInv = chartData.map((d, idx) => {
       const x = (idx / maxYears) * 100;
       const y = 100 - (d.inv / (maxVal || 1)) * 100;
       return `${x},${y}`;
    }).join(' ');

    const pointsTotalA = scenarioA ? scenarioA.chartData.map((d, idx) => {
       const x = (idx / maxYears) * 100;
       const y = 100 - (d.val / (maxVal || 1)) * 100;
       return `${x},${y}`;
    }).join(' ') : '';
    
    const currentX = (ciArgs.years / maxYears) * 100;
    const age25X = (age25Years / maxYears) * 100;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* FI TRACKER */}
        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: '3px solid var(--accent-save)', background: 'linear-gradient(135deg, rgba(62,207,142,0.05), transparent)' }}>
          <h3 className="tooltip-container" style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
            🏁 {isEn ? 'Your Financial Independence (FI) Number & SWR 💡' : 'رقم حريتك واستقلالك المالي (FI) ومعيار السحب الآمن 💡'}
            <div className="tooltip-text">{isEn ? 'Calculated utilizing the 4% Safe Withdrawal Rate (SWR) rule: Annual Expenses × 25 gives you the nest egg you need to withdraw 4% annually without depleting the principal.' : 'محسوب بناءً على معيار السحب الآمن 4% (SWR): بضرب مصاريفك السنوية بـ 25، تحصل على رأس المال اللازم لتتمكن من سحب 4% سنوياً للأبد دون أن ينفد.'}</div>
          </h3>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'Reaching this means work is optional forever.' : 'حين تبلغ هذا الرقم، يصبح العمل اختيارياً وتمتلك كامل وقتك.'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'FI Target' : 'الرقم المستهدف'}</div><div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(fiNum, currency)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Current NW' : 'ثروتك الحالية'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatCurrency(curNw, currency)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Progress' : 'نسبة الإنجاز'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatPct(fiPct)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Savings Rate' : 'معدل ادخارك'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{mIncome>0 ? formatPct((mSavings/mIncome)*100) : '—'}</div></div>
          </div>
          <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${fiPct}%`, background: 'var(--accent-save)', transition: '1s' }}></div>
          </div>
        </div>

        {/* CI CALC & CHART */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>📈 {isEn ? 'Compound Interest Calculator' : 'حاسبة الفائدة المركبة الذكية'}</h3>
                <button onClick={() => setExcelTip(isEn ? 'Starting 10 years earlier can save you half the savings effort later thanks to the superpower of compound interest.' : 'البدء مبكراً بـ 10 سنوات قد يوفر عليك نصف مجهود الادخار لاحقاً بفضل القوة الخارقة للفائدة المركبة والتراكم الأسي.')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"}>💡</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                    {isEn ? 'Starting Principal (Current Savings) 💡' : 'المبلغ الحالي (رأس المال) 💡'}
                    <div className="tooltip-text">{isEn ? 'The amount of money you already have invested right now.' : 'الأموال المتوفرة للاستثمار حالياً لتبدأ بها.'}</div>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="range" min="0" max="100000" step="500" value={ciArgs.principal} onChange={e=>setCiArgs({...ciArgs, principal: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <input type="number" min="0" value={ciArgs.principal === 0 ? '' : ciArgs.principal} onChange={e=>setCiArgs({...ciArgs, principal: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)', margin: 0 }}>
                      {isEn ? 'Monthly Contribution (The Wealth Engine) 💡' : 'الادخار الشهري المستمر (المحرك الأساسي للثروة) 💡'}
                      <div className="tooltip-text">{isEn ? 'The fixed amount you plan to add to the account every month.' : 'المبلغ الثابت الذي تلتزم بإيداعه في المحفظة الاستثمارية كل شهر بانتظام.'}</div>
                    </label>
                    <button onClick={handleReverseCalc} style={{ background: 'var(--accent-make)', color: '#0a0b0f', border: 'none', padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' }}>
                      🎯 {isEn ? 'Calculate for me' : 'احسب لي كم أدخر؟'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="range" min="0" max="5000" step="50" value={ciArgs.monthly} onChange={e=>setCiArgs({...ciArgs, monthly: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <input type="number" min="0" value={ciArgs.monthly === 0 ? '' : ciArgs.monthly} onChange={e=>setCiArgs({...ciArgs, monthly: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                    {isEn ? 'Annual Return (%) 💡' : 'عائد الاستثمار السنوي (%) 💡'}
                    <div className="tooltip-text">{isEn ? 'Estimated average annual growth rate. Historical stock market returns hover around 7-10%.' : 'متوسط نمو الأرباح السنوي. تاريخياً أسواق الأسهم الواسعة تحقق بين 7-10% سنوياً.'}</div>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="range" min="0" max="20" step="0.5" value={ciArgs.rate} onChange={e=>setCiArgs({...ciArgs, rate: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <input type="number" min="0" step="0.5" value={ciArgs.rate === 0 ? '' : ciArgs.rate} onChange={e=>setCiArgs({...ciArgs, rate: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <label className="tooltip-container" style={{ fontSize:'0.85rem', color:'var(--text-primary)', margin: 0, fontWeight: 'bold' }}>
                      {isEn ? 'Reinvest Dividends 💡' : 'إعادة استثمار الأرباح وتراكمها 💡'}
                      <div className="tooltip-text">{isEn ? 'Turn this off to see what happens if you withdraw your profits instead of reinvesting them.' : 'أطفئ هذا الخيار لترى أثر سحب الأرباح وعدم تركها تتراكم (الفائدة البسيطة مقابل المركبة).'}</div>
                    </label>
                    <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '40px', height: '22px' }}>
                      <input type="checkbox" checked={ciArgs.reinvest !== false} onChange={e => setCiArgs({...ciArgs, reinvest: e.target.checked})} style={{ opacity: 0, width: 0, height: 0 }} />
                      <span style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: ciArgs.reinvest !== false ? 'var(--accent-make)' : '#555', transition: '.4s', borderRadius: '22px' }}>
                        <span style={{ position: 'absolute', content: '""', height: '16px', width: '16px', left: ciArgs.reinvest !== false ? '20px' : '3px', bottom: '3px', backgroundColor: 'white', transition: '.4s', borderRadius: '50%' }}></span>
                      </span>
                    </label>
                  </div>
                  <label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Years to Grow' : 'سنوات الاستثمار'}: {ciArgs.years}</label>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-make)', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    {isEn ? `You have ${yearsToRetire} years left until planned retirement.` : `أمامك ${yearsToRetire} سنة لتبني ثروتك حتى سن التقاعد (${retireAge})`}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="range" min="1" max="60" value={ciArgs.years} onChange={e=>setCiArgs({...ciArgs, years: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <input type="number" min="1" max="60" value={ciArgs.years} onChange={e=>setCiArgs({...ciArgs, years: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'rgba(246,173,85,0.08)', borderRadius: 'var(--radius)', border: '1px solid rgba(246,173,85,0.2)', padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                 <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                   {isEn ? 'Your Portfolio Value' : 'قيمة محفظتك النهائية (حسب اختيارك)'}
                 </div>
                 <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-make)', whiteSpace: 'nowrap' }}>{formatCurrency(rawFV, currency)}</div>
                 
                 {/* 3. Inflation Factor */}
                 <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', borderLeft: '2px solid var(--danger)', paddingLeft: '0.5rem' }}>
                   {isEn ? 'Real Purchasing Power (3% Inflation): ' : 'تنبيه التضخم: القوة الشرائية الحقيقية بفرض تضخم 3% هي '}
                   <strong style={{ color: 'var(--text-primary)' }}>{formatCurrency(realFV, currency)}</strong>
                   <div style={{ fontSize: '0.65rem', marginTop: '4px', opacity: 0.8 }}>
                     {isEn ? '* 100K today will not buy the same things in the future.' : '*تم احتساب القيمة بناءً على القوة الشرائية المستقبلية. 100 ألف اليوم لن تشتري نفس الأشياء مستقبلاً.'}
                   </div>
                 </div>

                 {/* 2. Monthly SWR Salary */}
                 <div style={{ background: 'rgba(62,207,142,0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginTop: '1rem', borderLeft: '3px solid var(--accent-save)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{isEn ? 'Expected Monthly Retirement Salary (4% Rule)' : 'الراتب التقاعدي الشهري المتوقع (قاعدة 4%)'}</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(monthlySalary, currency)} <span style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>/ {isEn ? 'mo' : 'شهر'}</span></div>
                 </div>

                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem', fontSize: '0.85rem' }}>
                    <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Total Invested' : 'إجمالي الدفعات'}</div><div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(invested, '')}</div></div>
                    <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Interest Earned' : 'الأرباح التراكمية'}</div><div style={{ fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(interest, '')}</div></div>
                 </div>

                 <button onClick={() => setScenarioA({ fv: rawFV, invested, interest, chartData, name: isEn ? 'Saved Scenario A' : 'السيناريو المحفوظ' })} className="btn btn-secondary" style={{ marginTop: '1.5rem', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
                    💾 {isEn ? 'Save Scenario for Comparison (+)' : 'احفظ كسيناريو للمقارنة (+)'}
                 </button>

                 {scenarioA && (
                   <div className="animate-fade-in-up" style={{ background: 'rgba(255,255,255,0.05)', border: '1px dashed var(--accent-save)', borderRadius: 'var(--radius)', padding: '1rem', marginTop: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>⚖️ {isEn ? 'Scenario Comparison' : 'مقارنة السيناريوهات'}</h4>
                        <button onClick={() => setScenarioA(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>❌</button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                         <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
                           <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{isEn ? 'Scenario A' : 'السيناريو (أ)'}</div>
                           <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'KWD', maximumFractionDigits: 0 }).format(scenarioA.fv).replace('KWD', currency)}</div>
                           <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{isEn ? 'Invested: ' : 'المدفوع: '}{formatCurrency(scenarioA.invested, '')}</div>
                         </div>
                         <div style={{ padding: '0.75rem', background: 'rgba(62,207,142,0.1)', borderRadius: '8px', border: '1px solid var(--accent-save)' }}>
                           <div style={{ fontSize: '0.7rem', color: 'var(--accent-save)' }}>{isEn ? 'Scenario B' : 'السيناريو (ب)'}</div>
                           <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'KWD', maximumFractionDigits: 0 }).format(rawFV).replace('KWD', currency)}</div>
                           <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                             {isEn ? 'Diff: ' : 'الفارق: '}
                             <strong style={{ color: rawFV > scenarioA.fv ? 'var(--accent-save)' : (rawFV < scenarioA.fv ? 'var(--danger)' : 'var(--text-muted)') }}>
                                {rawFV > scenarioA.fv ? '+' : ''}{formatCurrency(rawFV - scenarioA.fv, currency)}
                             </strong>
                           </div>
                         </div>
                      </div>
                   </div>
                 )}
              </div>
              
              {/* 1. Cost of Waiting Alert */}
              {ciArgs.years > 1 && costOfWaiting1 > 0 && (
                <div style={{ background: 'rgba(248,113,113,0.05)', borderRadius: 'var(--radius)', border: '1px dashed rgba(248,113,113,0.4)', padding: '1rem', marginTop: '1.5rem' }}>
                   <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--danger)', fontWeight: 'bold', marginBottom: '0.75rem' }}>
                     ⚠️ {isEn ? 'The Cost of Waiting (Decision Lab)' : 'تكلفة التأجيل (مختبر القرارات)'}
                   </div>
                   
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                     <div>
                       <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                         {isEn ? 'If you delay starting by just 1 year, you lose the growth of your final year:' : 'لو قمت بتأجيل البدء سنة واحدة فقط (ستخسر نمو السنة الأخيرة الأغلى):'}
                       </div>
                       <strong style={{ color: 'var(--danger)', fontSize: '1.1rem' }}>{formatCurrency(costOfWaiting1, currency)}</strong>
                     </div>
                     
                     {ciArgs.years > 10 && (
                     <div style={{ paddingTop: '0.5rem', borderTop: '1px solid rgba(248,113,113,0.1)' }}>
                       <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                         {isEn ? 'If you start 10 years later, you lose the massive compounding of the last 10 years:' : 'لو بدأت بعد 10 سنوات (خسارة أضخم 10 سنوات من التراكم الأسي الأخير):'}
                       </div>
                       <strong style={{ color: 'var(--danger)', fontSize: '1.1rem' }}>{formatCurrency(costOfWaiting10, currency)}</strong>
                     </div>
                     )}
                   </div>
                </div>
              )}

              {/* AGE 25 BENCHMARK */}
              <div style={{ background: 'rgba(62,207,142,0.05)', borderRadius: 'var(--radius)', border: '1px dashed rgba(62,207,142,0.4)', padding: '1rem' }}>
                 <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                   🌟 {isEn ? 'Benchmark: Starting at Age 25 💡' : 'علامة مرجعية: لو بدأت في سن الـ 25 💡'}
                   <div className="tooltip-text">{isEn ? 'This shows the massive difference in compound interest if you had started investing at age 25.' : 'هذا الرقم يوضح الفارق الهائل الذي تصنعه الفائدة المركبة لو أنك بدأت مبكراً في سن الخامسة والعشرين.'}</div>
                 </div>
                 <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-save)', marginTop: '0.5rem' }}>{formatCurrency(rawFV25, currency)}</div>
              </div>
            </div>
          </div>

          {/* AREA CHART */}
          <div style={{ width: '100%', height: '180px', marginTop: '1.5rem', position: 'relative' }}>
             <div style={{ position: 'absolute', top: '-20px', right: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Exponential Growth Curve' : 'انحناء النمو الأسي التراكمي للثروة'}</div>
             <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
               <defs>
                 <linearGradient id="compGradient" x1="0" y1="0" x2="0" y2="1">
                   <stop offset="0%" stopColor="var(--accent-make)" stopOpacity="0.6" />
                   <stop offset="100%" stopColor="var(--accent-make)" stopOpacity="0.1" />
                 </linearGradient>
                 <linearGradient id="invGradient" x1="0" y1="0" x2="0" y2="1">
                   <stop offset="0%" stopColor="#888" stopOpacity="0.4" />
                   <stop offset="100%" stopColor="#888" stopOpacity="0.1" />
                 </linearGradient>
               </defs>

               {/* Total Area (Profits + Principal) */}
               <polygon points={`0,100 ${pointsTotal} 100,100`} fill="url(#compGradient)" />
               <polyline points={pointsTotal} fill="none" stroke="var(--accent-make)" strokeWidth="0.5" />

               {/* Invested Area (Principal Only) */}
               <polygon points={`0,100 ${pointsInv} 100,100`} fill="url(#invGradient)" />
               <polyline points={pointsInv} fill="none" stroke="#888" strokeWidth="0.5" strokeDasharray="1,1" />

               {/* Marker Lines */}
               {scenarioA && (
                 <polyline points={pointsTotalA} fill="none" stroke="rgba(99,179,237,0.8)" strokeWidth="1.5" strokeDasharray="4,4" />
               )}
               <line x1={currentX} y1="0" x2={currentX} y2="100" stroke="var(--text-primary)" strokeWidth="0.2" strokeDasharray="1,1" opacity="0.5" />
               <line x1={age25X} y1="0" x2={age25X} y2="100" stroke="var(--accent-save)" strokeWidth="0.2" strokeDasharray="1,1" opacity="0.5" />
             </svg>

             {/* HTML OVERLAYS FOR MARKERS */}
             <div style={{ position: 'absolute', left: `${currentX}%`, top: `${100 - (rawFV/(maxVal||1))*100}%`, transform: 'translate(-50%, -100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
                 <div style={{ fontSize: '0.75rem', color: 'var(--text-primary)', marginBottom: '4px', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: '12px', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{isEn ? 'You' : 'أنت'}</div>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-make)', border: '3px solid var(--bg-card)', transform: 'translateY(6px)' }}></div>
             </div>

             <div style={{ position: 'absolute', left: `${age25X}%`, top: `${100 - (rawFV25/(maxVal||1))*100}%`, transform: 'translate(-50%, -100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
                 <div style={{ fontSize: '0.75rem', color: '#0a0b0f', background: 'var(--accent-save)', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold', marginBottom: '4px', whiteSpace: 'nowrap' }}>{isEn ? 'Age 25' : 'سن 25'}</div>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-save)', border: '3px solid var(--bg-card)', transform: 'translateY(6px)' }}></div>
             </div>
          </div>

        </div>

      </div>
    );
  };

  // --- FEES RENDER ---
  const renderFees = () => {
    const fvETF = fvAnnuity(feeArgs.monthly, feeArgs.rate - feeArgs.etf, feeArgs.years, 12);
    const fvMF = fvAnnuity(feeArgs.monthly, feeArgs.rate - feeArgs.mf, feeArgs.years, 12);
    const lost = fvETF - fvMF;
    const pctLost = fvETF > 0 ? (lost / fvETF) * 100 : 0;

    return (
      <div className="glass-panel" style={{ padding: '2rem', borderLeft: '3px solid var(--danger)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>⚠️ {isEn ? 'The Graveyard of Fees (Mutual Funds vs ETFs)' : 'مقبرة الرسوم (صناديق الاستثمار المشتركة ضد ETF)'}</h3>
          <button onClick={() => setExcelTip(isEn ? 'An extra 2% fee seems small today, but it will confiscate half your future wealth. Always invest in low-cost index funds (ETFs).' : 'رسوم 2% إضافية تبدو صغيرة اليوم، لكنها ستصادر نصف ثروتك المستقبلية. استثمر في صناديق المؤشرات المنخفضة التكلفة (ETFs).')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"}>💡</button>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>{isEn ? 'A simple 2.5% fee doesn\'t sound like much, but thanks to compound interest, it eats more than half your potential wealth. Look at the destruction below.' : 'رسوم 2.5% من مدير الثروات تبدو قليلة وظاهرها غير مؤذٍ، لكن لولا الفائدة المركبة التي ستجعلها تبتلع نصف ثروتك على المدى الطويل.'}</div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Monthly Investment' : 'الاستثمار الشهري'}</label><input type="number" min="0" value={feeArgs.monthly === 0 ? '' : feeArgs.monthly} onChange={e=>setFeeArgs({...feeArgs, monthly: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="300" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Gross Return (%)' : 'العائد الكلي قبل الخصم'}</label><input type="number" min="0" value={feeArgs.rate === 0 ? '' : feeArgs.rate} onChange={e=>setFeeArgs({...feeArgs, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="9.5" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Mutual Fund Fee (%)' : 'رسوم الصندوق التقليدي (%)'}</label><input type="number" min="0" value={feeArgs.mf === 0 ? '' : feeArgs.mf} onChange={e=>setFeeArgs({...feeArgs, mf: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="2.5" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'ETF Fee (%)' : 'رسوم الصندوق المنخفض الـ ETF (%)'}</label><input type="number" min="0" value={feeArgs.etf === 0 ? '' : feeArgs.etf} onChange={e=>setFeeArgs({...feeArgs, etf: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="0.09" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Years' : 'السنوات'}: {feeArgs.years}</label><input type="range" min="1" max="60" value={feeArgs.years} onChange={e=>setFeeArgs({...feeArgs, years: Number(e.target.value)})} style={{ width:'100%' }}/></div>
          </div>
          
          <div style={{ background: 'rgba(252,129,129,0.1)', border: '1px solid rgba(252,129,129,0.3)', borderRadius: 'var(--radius)', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1rem' }}>
              <div style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{isEn ? 'Low-Fee ETF Value' : 'قيمة الأصول الصافية عبر الـ ETF'}</div>
              <div style={{ fontWeight: 'bold', color: 'var(--accent-save)', fontSize: '1.25rem' }}>{formatCurrency(fvETF, currency)}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '1rem' }}>
              <div style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{isEn ? 'High-Fee MF Value' : 'قيمة الأصول الصافية عبر الصناديق'}</div>
              <div style={{ fontWeight: 'bold', color: 'var(--danger)', fontSize: '1.25rem' }}>{formatCurrency(fvMF, currency)}</div>
            </div>
            <div style={{ marginTop: '2rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--danger)', textTransform: 'uppercase', fontWeight: 'bold' }}>💸 {isEn ? 'Amount Destroyed by Fees' : 'الثروة التي دمرتها واختطفتها الرسوم'}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--danger)', whiteSpace: 'nowrap' }}>{formatCurrency(lost, currency)}</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>{isEn ? `You lost ${formatPct(pctLost)} of your potential wealth to management fees.` : `لقد قمت بإهداء ${formatPct(pctLost)} من ثروتك المستقبلية لمدير الصندوق ليفرح بها.`}</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMortgage = () => {
    // Hidden to save token space - remains functionally same
    // Just rendering the UI as placeholder since task didn't ask changes here, but wait I need to provide full file! I'll include it.
    const loan = mArgs.price - mArgs.down;
    const pmtFixed = mortgagePayment(loan, mArgs.rate, mArgs.term);
    const totalFixed = pmtFixed * 12 * mArgs.term;
    const intFixed = totalFixed - loan;

    const pmtVar = mortgagePayment(loan, mArgs.varRate, mArgs.term);
    const totalVar = pmtVar * 12 * mArgs.term;
    const intVar = totalVar - loan;

    return (
      <div className="glass-panel" style={{ padding: '2rem', borderLeft: '3px solid var(--accent-make)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>🏠 {isEn ? 'Mortgage Calculator' : 'حاسبة الرهن العقاري وتكلفة الديون'}</h3>
          <button onClick={() => setExcelTip(isEn ? 'Never let the bank fool you with a low variable rate at first. Always stress-test the worst-case scenario and ensure your mortgage is under 30% of your income.' : 'لا تدع البنك يخدعك بالفائدة المتغيرة المنخفضة في البداية. احسب دائماً السيناريو الأسوأ وتأكد أن قسطك العقاري لا يتجاوز 30% من دخلك.')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"}>💡</button>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>{isEn ? 'Never let your mortgage exceed 2× your pre-tax income. See exactly what the bank takes.' : 'قارن تكلفة الفائدة الحقيقية بين القرض الثابت والمتغير والمخاطر المخفية.'}</div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Home Price' : 'قيمة العقار'}</label><input type="number" min="0" value={mArgs.price === 0 ? '' : mArgs.price} onChange={e=>setMArgs({...mArgs, price: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="400000" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Down Payment' : 'الدفعة المقدمة'}</label><input type="number" min="0" value={mArgs.down === 0 ? '' : mArgs.down} onChange={e=>setMArgs({...mArgs, down: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="100000" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Fixed Rate (%)' : 'الفائدة الثابتة (%)'}</label><input type="number" min="0" value={mArgs.rate === 0 ? '' : mArgs.rate} onChange={e=>setMArgs({...mArgs, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="5.0" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Variable Rate Worst-Case (%)' : 'أسوأ سيناريو للفائدة المتغيرة (%)'}</label><input type="number" min="0" value={mArgs.varRate === 0 ? '' : mArgs.varRate} onChange={e=>setMArgs({...mArgs, varRate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="8.0" /></div>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ background: 'rgba(62,207,142,0.05)', border: '1px solid rgba(62,207,142,0.3)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div style={{ color: 'var(--accent-save)', fontWeight: 'bold', marginBottom: '0.5rem' }}>✅ {isEn ? 'Fixed Rate Mortgage' : 'التمويل بنسبة ثابتة'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Monthly':'القسط الشهري'}:</span><strong style={{ color:'var(--accent-save)'}}>{formatCurrency(pmtFixed, currency)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Total Interest':'إجمالي أرباح البنك'}:</span><strong style={{ color:'var(--danger)'}}>{formatCurrency(intFixed, currency)}</strong></div>
            </div>
            
            <div style={{ background: 'rgba(252,129,129,0.05)', border: '1px solid rgba(252,129,129,0.3)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div style={{ color: 'var(--danger)', fontWeight: 'bold', marginBottom: '0.5rem' }}>⚠️ {isEn ? 'Variable Rate Nightmare' : 'كابوس الفائدة المتغيرة'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Monthly':'القسط الشهري'}:</span><strong style={{ color:'var(--danger)'}}>{formatCurrency(pmtVar, currency)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Total Interest':'إجمالي أرباح البنك'}:</span><strong style={{ color:'var(--danger)'}}>{formatCurrency(intVar, currency)}</strong></div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderRetirement = () => {
    const nestEgg = rArgs.monthlyNeed * 300;
    const rPer = (rArgs.rate / 100) / 12;
    const n = rArgs.years * 12;
    
    const fvPrin = rArgs.current * Math.pow(1 + rPer, n);
    const fvContrib = rPer === 0 ? rArgs.monthlySavings * n : rArgs.monthlySavings * (Math.pow(1 + rPer, n) - 1) / rPer;
    const projectedSavings = fvPrin + fvContrib;
    
    const surplus = projectedSavings - nestEgg;
    const deficitToCover = Math.max(0, nestEgg - projectedSavings);
    const extraPmt = rPer === 0 ? deficitToCover / n : deficitToCover * rPer / (Math.pow(1 + rPer, n) - 1);

    const riskyPct = Math.max(0, 110 - currentAge);
    const safePct = 100 - riskyPct;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ background: 'linear-gradient(135deg, rgba(183,148,244,0.08), rgba(99,179,237,0.06))', padding: '1.5rem', borderRadius: 'var(--radius)', border: '1px solid rgba(183,148,244,0.2)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
             <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>🎯 {isEn ? 'Retirement Nest Egg Strategy' : 'استراتيجية التقاعد (Nest Egg)'}</h3>
             <button onClick={() => setExcelTip(isEn ? 'The 300 Rule is just the beginning. Ensure your annual withdrawal rate does not exceed 4% to ensure your money never runs out.' : 'قاعدة الـ 300 هي مجرد بداية. تأكد من أن نسبة سحبك السنوي من ثروتك في التقاعد لا تتجاوز 4% لضمان عدم نفاذ المال أبداً (معيار السحب الآمن).')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"}>💡</button>
           </div>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
             
             <div>
                <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Monthly Expenses Needed in Retirement' : 'مصاريفك الشهرية التي تحتاجها للتقاعد'}</label><input type="number" min="0" value={rArgs.monthlyNeed === 0 ? '' : rArgs.monthlyNeed} onChange={e=>setRArgs({...rArgs, monthlyNeed: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Current Savings Dedicated to Retirement' : 'المدخرات الحالية المخصصة للتقاعد'}</label><input type="number" min="0" value={rArgs.current === 0 ? '' : rArgs.current} onChange={e=>setRArgs({...rArgs, current: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Current Monthly Savings' : 'الادخار الشهري الحالي المخصص للتقاعد'}</label><input type="number" min="0" value={rArgs.monthlySavings === 0 ? '' : rArgs.monthlySavings} onChange={e=>setRArgs({...rArgs, monthlySavings: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Years Until Retire' : 'السنوات حتى التقاعد'}</label><input type="number" min="0" value={rArgs.years === 0 ? '' : rArgs.years} onChange={e=>setRArgs({...rArgs, years: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', padding: '1rem', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    {isEn ? 'Nest Egg Needed (300× Rule) 💡' : 'الثروة المستهدفة للتقاعد (قاعدة الـ 300) 💡'}
                    <div className="tooltip-text">{isEn ? 'Multiply your monthly retirement expenses by 300. This is the estimated total capital you need to retire safely.' : 'اضرب مصروفك الشهري الذي ترغب به في التقاعد بـ 300 لتحصل على رأس المال التقريبي الكافي لتعيش على عوائده.'}</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(nestEgg, currency)}</div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '1rem', fontSize: '0.85rem' }}>
                    <div><div style={{ color: 'var(--text-secondary)' }}>{isEn?'Projected Savings':'ثروتك المتوقعة'}</div><div style={{ color: 'var(--accent-make)', fontWeight: 'bold' }}>{formatCurrency(projectedSavings, '')}</div></div>
                  </div>
               </div>

               <div style={{ background: surplus >= 0 ? 'rgba(62,207,142,0.1)' : 'rgba(248,113,113,0.1)', borderRadius: 'var(--radius-sm)', padding: '1rem', border: `1px solid ${surplus >= 0 ? 'var(--accent-save)' : 'var(--danger)'}`, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.8rem', color: surplus >= 0 ? 'var(--accent-save)' : 'var(--danger)', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    {isEn ? 'Surplus / Deficit (The Gap)' : 'صافي العجز / الفائض (الفجوة)'}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 'bold', color: surplus >= 0 ? 'var(--accent-save)' : 'var(--danger)' }}>
                    {formatCurrency(surplus, currency)}
                  </div>
                  {surplus < 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', marginTop: '0.5rem' }}>
                      {isEn ? 'You need to increase your monthly savings by ' : 'لسد هذه الفجوة والوصول لهدفك، يجب زيادة ادخارك الشهري بمقدار '}
                      <strong style={{ color: 'var(--danger)' }}>{formatCurrency(extraPmt, '')}</strong>
                    </div>
                  )}
               </div>
             </div>
           </div>
        </div>

        <div className="glass-panel" style={{ padding: '2rem', borderLeft: '3px solid var(--accent-protect)' }}>
           <h4 className="tooltip-container" style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
             📊 {isEn ? 'Portfolio Allocation (110 Minus Age) 💡' : 'توزيع المحفظة (قاعدة 110 ناقص عمرك) 💡'}
             <div className="tooltip-text">{isEn ? 'A rule of thumb for asset allocation. 110 minus your age is the percentage of your portfolio you should keep in stocks, and the remainder in safer assets like bonds.' : 'معيار لتوزيع الأصول حسب المخاطرة العمرية. اطرح عمرك من 110، والنتيجة هي نسبة الأسهم (أعلى مخاطرة)، والباقي في الملاذات الآمنة (سندات).'}</div>
           </h4>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
             <div style={{ background: 'var(--accent-make-dim)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Higher Risk (Stocks/ETFs)' : 'أصول عالية المخاطر (أسهم/صناديق)'}</div>
                <div style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatPct(riskyPct)}</div>
             </div>
             <div style={{ background: 'var(--accent-protect-dim)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Lower Risk (Bonds/Gov)' : 'أصول منخفضة المخاطر (سندات/ودائع)'}</div>
                <div style={{ fontSize: '2.5rem', fontFamily: 'var(--font-display)', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatPct(safePct)}</div>
             </div>
           </div>
           <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.75rem' }}>{isEn ? `Based on your age (${currentAge}), you should keep ${riskyPct}% in market investments and ${safePct}% in safe havens.` : `بناءً على عمرك (${currentAge})، يجب إبقاء ${riskyPct}% مشتغلة في الأسواق و${safePct}% في الملاذات الآمنة.`}</div>
        </div>
      </div>
    );
  };

  // --- RENDERING TABS --- //
  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '3rem', textAlign: isEn ? 'left' : 'right' }}>
      
      {/* HEADER SECTION */}
      {/* FLUTTER: REAL_TIME_TICKER 
          "أضف شريطاً متحركاً (Ticker) في أسفل التطبيق يعرض أسعار أهم المؤشرات (مثل S&P 500 أو مؤشر بورصة الكويت) لربط المستخدم بالسوق دائماً".
      */}
      {/* FLUTTER: DIVIDEND_CALENDAR 
          "بما أنك تملك بيانات الصناديق والأسهم، برمج 'تقويماً للتوزيعات' يخبر المستخدم بمواعيد استلام أرباحه النقدية المتوقعة".
      */}
      {/* FLUTTER: TRANSACTION_HISTORY 
          "أضف قسماً لتاريخ العمليات (شراء/بيع) لكل سهم، لتمكين المستخدم من مراجعة أدائه الاستثماري على المدى الطويل".
      */}
      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--accent-make)' }}>📈 {isEn ? 'Make Money & Invest' : 'تنمية الأموال والاستثمار'}</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>{isEn ? 'The final pillar: making your money work hard for you so you don\'t have to.' : 'الركيزة الأخيرة: اجعل أموالك تعمل وتتضاعف من أجلك. أدوات الاستثمار والمضاعفة الكاملة.'}</p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-card)', padding: '0.5rem', borderRadius: 'var(--radius)', overflowX: 'auto', border: '1px solid var(--border)' }}>
        <button onClick={() => setActiveTab('portfolio')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'portfolio' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'portfolio' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'portfolio' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>💼 {isEn ? 'Portfolio' : 'المحفظة والسوق'}</button>
        <button onClick={() => setActiveTab('tvm')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'tvm' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'tvm' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'tvm' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>⏰ {isEn ? 'Time Value' : 'القيمة الزمنية'}</button>
        <button onClick={() => setActiveTab('compound')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'compound' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'compound' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'compound' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>📈 {isEn ? 'Compound Interest' : 'الفائدة المركبة'}</button>
        <button onClick={() => setActiveTab('fees')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'fees' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'fees' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'fees' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>⚠️ {isEn ? 'Fee Damage' : 'مقبرة الرسوم'}</button>
        <button onClick={() => setActiveTab('mortgage')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'mortgage' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'mortgage' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'mortgage' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>🏠 {isEn ? 'Mortgage' : 'العقار'}</button>
        <button onClick={() => setActiveTab('retirement')} style={{ padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'retirement' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'retirement' ? '#0a0b0f' : 'var(--text-secondary)', fontWeight: activeTab === 'retirement' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>🎯 {isEn ? 'Retirement' : 'خطة التقاعد'}</button>
      </div>

      {/* CONTENT */}
      {activeTab === 'portfolio' && renderPortfolio()}
      {activeTab === 'tvm' && renderTVM()}
      {activeTab === 'compound' && renderCompound()}
      {activeTab === 'fees' && renderFees()}
      {activeTab === 'mortgage' && renderMortgage()}
      {activeTab === 'retirement' && renderRetirement()}

      {/* EXCEL TIP MODAL */}
      {excelTip && (
        <div tabIndex={0} role="button" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setExcelTip(null)}>
          <div tabIndex={0} role="button" className="animate-fade-in-up" style={{ background: 'var(--bg-card)', padding: '2rem', borderRadius: 'var(--radius)', border: '1px solid var(--accent-make)', maxWidth: '400px', width: '100%', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem', textShadow: '0 0 20px rgba(246,173,85,0.4)' }}>💡</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>{isEn ? 'Excel Pro Tip' : 'نصيحة ذهبية من الإكسل'}</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '2rem', fontSize: '0.95rem' }}>{excelTip}</p>
            <button onClick={() => setExcelTip(null)} className="btn btn-primary" style={{ width: '100%', background: 'var(--accent-make)', color: '#000', fontWeight: 'bold' }}>{isEn ? 'Got it!' : 'وصلت الفكرة!'}</button>
          </div>
        </div>
      )}

    </div>
  );
}
