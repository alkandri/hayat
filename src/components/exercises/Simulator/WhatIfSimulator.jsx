import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { FlaskConical, Settings, TrendingUp, AlertTriangle, CheckCircle, ArrowLeft, ArrowRight, Home, Briefcase, Zap, LineChart } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function WhatIfSimulator() {
  const navigate = useNavigate();
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const currency = financialData?.settings?.currencySymbol || '';
  
  // Formatters
  const fmtC = (val) => new Intl.NumberFormat('en-US', { numberingSystem: 'latn', style: 'currency', currency: 'KWD', maximumFractionDigits: 0 }).format(val).replace('KWD', currency);

  // Scenario Types
  const [scenario, setScenario] = useState('purchase'); // purchase, income, shock

  // Purchase State
  const [cost, setCost] = useState(30000);
  const [down, setDown] = useState(5000);
  const [rate, setRate] = useState(5);
  const [years, setYears] = useState(5);

  // Income State
  const [incomeBoost, setIncomeBoost] = useState(500);
  const [investRatio, setInvestRatio] = useState(50); // %

  // Shock State
  const [shockMonths, setShockMonths] = useState(6);

  // Baseline Math
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const mIncomeOrig = Object.values(dInc).reduce((a, b) => a + (Number(b) || 0), 0);
  const mExpensesOrig = Object.values(dExp).reduce((a, b) => a + (Number(b) || 0), 0);
  const mSavingsOrig = mIncomeOrig - mExpensesOrig;

  const assets = financialData?.balanceSheet?.assets || {};
  const liab = financialData?.balanceSheet?.liabilities || {};
  const startAssets = Object.values(assets).reduce((a, b) => a + (Number(b)||0), 0);
  const startLiab = Object.values(liab).reduce((a, b) => a + (Number(b)||0), 0);
  const startNw = startAssets - startLiab;

  const cashAssets = (Number(assets['cash']) || 0) + (Number(assets['checking']) || 0) + (Number(assets['savings']) || 0);

  // Math & Projections
  const chartPoints = 120; // 10 years * 12 months
  const chartData = useMemo(() => {
    const data = [];
    
    // Purchase Math
    const financed = Math.max(0, cost - down);
    const monthlyRate = rate / 100 / 12;
    const numPayments = years * 12;
    const monthlyPayment = rate === 0 
      ? (numPayments > 0 ? financed / numPayments : 0)
      : (numPayments > 0 ? (financed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -numPayments)) : 0);
    const immediateDepreciation = cost * 0.10;

    let nwBase = startNw;
    let nwSim = startNw;
    
    // For Purchase
    if (scenario === 'purchase') {
      nwSim -= immediateDepreciation;
    }
    
    // For Shock
    let simCash = cashAssets;

    let assetValue = cost - immediateDepreciation;
    let currentDebt = financed;

    for (let m = 1; m <= chartPoints; m++) {
       // Baseline always grows by original savings
       nwBase += mSavingsOrig;
       
       let monthSavingsSim = mSavingsOrig;

       if (scenario === 'purchase') {
         monthSavingsSim = mSavingsOrig - monthlyPayment;
         const intPaid = m <= numPayments ? currentDebt * monthlyRate : 0;
         if (m <= numPayments) {
            currentDebt -= (monthlyPayment - intPaid);
         }
         const depAmount = assetValue * 0.01;
         assetValue -= depAmount;
         nwSim = nwSim + monthSavingsSim + (m <= numPayments ? (monthlyPayment - intPaid) : 0) - depAmount;
       } 
       else if (scenario === 'income') {
         // Invest part of boost, save the rest
         const invested = incomeBoost * (investRatio / 100);
         // Assume 7% annual return on invested part. Just rough compound.
         monthSavingsSim = mSavingsOrig + incomeBoost;
         nwSim += monthSavingsSim; // Base addition
         // Add investment growth (rough 7% annual)
         nwSim += invested * (0.07 / 12) * m;
       }
       else if (scenario === 'shock') {
         // Income is 0 for shockMonths, but expenses continue.
         if (m <= shockMonths) {
            monthSavingsSim = -mExpensesOrig; // Negative cash flow
         } else {
            monthSavingsSim = mSavingsOrig; // Back to normal
         }
         simCash += monthSavingsSim;
         nwSim += monthSavingsSim;
       }

       data.push({
         month: m,
         year: Math.floor(m / 12),
         baseline: Math.round(nwBase),
         simulated: Math.round(nwSim),
         simCash: Math.round(simCash)
       });
    }
    return data;
  }, [scenario, cost, down, rate, years, incomeBoost, investRatio, shockMonths, mSavingsOrig, startNw, mExpensesOrig, cashAssets]);

  // Derived Results for UI
  const monthlyPayment = scenario === 'purchase' ? (rate === 0 ? (cost - down)/(years*12 || 1) : ((cost - down) * (rate/100/12)) / (1 - Math.pow(1 + rate/100/12, -(years*12)))) : 0;
  const newSavings = scenario === 'purchase' ? mSavingsOrig - monthlyPayment : (scenario === 'income' ? mSavingsOrig + incomeBoost : mSavingsOrig);
  
  let aiConclusion = null;
  if (scenario === 'purchase') {
    if (newSavings < 0) {
      aiConclusion = { type: 'danger', icon: <AlertTriangle size={24} />, title: isEn ? 'Danger: Negative Cash Flow' : 'خطر: عجز نقدي', desc: isEn ? `This purchase exceeds your ability to pay. You will lose ${fmtC(Math.abs(newSavings))} monthly.` : `هذا الشراء يفوق قدرتك. سيتسبب بعجز شهري قيمته ${fmtC(Math.abs(newSavings))}.` };
    } else {
      const diff10 = chartData[119].baseline - chartData[119].simulated;
      aiConclusion = { type: 'warn', icon: <CheckCircle size={24} />, title: isEn ? 'Cash Flow is Safe' : 'السيولة آمنة', desc: isEn ? `You can afford this, but it will reduce your 10-year net worth by ${fmtC(diff10)}.` : `بإمكانك تحمل التكلفة، لكن صافي ثروتك بعد 10 سنوات سيقل بمقدار ${fmtC(diff10)}.` };
    }
  } else if (scenario === 'income') {
    const diff10 = chartData[119].simulated - chartData[119].baseline;
    aiConclusion = { type: 'success', icon: <TrendingUp size={24} />, title: isEn ? 'Massive Growth Potential' : 'إمكانيات نمو هائلة', desc: isEn ? `This income boost increases your 10-year net worth by ${fmtC(diff10)}!` : `هذه الزيادة سترفع ثروتك بعد 10 سنوات بمقدار ${fmtC(diff10)}!` };
  } else if (scenario === 'shock') {
    const depletedMonth = chartData.findIndex(d => d.simCash < 0);
    if (depletedMonth !== -1 && depletedMonth < shockMonths) {
      aiConclusion = { type: 'danger', icon: <AlertTriangle size={24} />, title: isEn ? 'Emergency Fund Insufficient' : 'صندوق الطوارئ غير كافٍ', desc: isEn ? `Your cash runs out in month ${depletedMonth}. You need to save more.` : `ستنفد سيولتك النقدية في الشهر الـ ${depletedMonth}. يجب أن تدخر أكثر للأزمات.` };
    } else {
      aiConclusion = { type: 'success', icon: <CheckCircle size={24} />, title: isEn ? 'Financially Resilient' : 'مرونة مالية ممتازة', desc: isEn ? `You survive the ${shockMonths}-month shock without running out of cash!` : `ستتجاوز الأزمة لـ ${shockMonths} أشهر دون أن تنفد سيولتك!` };
    }
  }

  const renderTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel" style={{ padding: '1rem', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>{isEn ? `Month ${label}` : `شهر ${label}`}</p>
          {payload.map((entry, idx) => (
            <div key={idx} style={{ color: entry.color, display: 'flex', gap: '1rem', justifyContent: 'space-between', fontSize: '0.9rem' }}>
              <span>{isEn ? (entry.name === 'simulated' ? 'Scenario' : 'Baseline') : (entry.name === 'simulated' ? 'السيناريو' : 'الأساس')}</span>
              <span style={{ fontWeight: 'bold' }}>{fmtC(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '-1rem', position: 'relative', zIndex: 50 }}>
        <button onClick={() => navigate('/')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </button>
      </div>

      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <FlaskConical size={32} color="var(--accent-dash)" /> {isEn ? 'AI What-If Lab' : 'مختبر القرارات (ماذا لو؟)'}
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Simulate life events and see the 10-year impact on your wealth.' : 'قم بمحاكاة القرارات والأحداث وشاهد تأثيرها على ثروتك خلال 10 سنوات.'}</p>
      </div>

      {/* Scenario Tabs */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
         <button onClick={() => setScenario('purchase')} className={`btn ${scenario === 'purchase' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <Home size={18} /> {isEn ? 'Major Purchase' : 'شراء أصل كبير'}
         </button>
         <button onClick={() => setScenario('income')} className={`btn ${scenario === 'income' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <TrendingUp size={18} /> {isEn ? 'Income Boost' : 'زيادة الدخل'}
         </button>
         <button onClick={() => setScenario('shock')} className={`btn ${scenario === 'shock' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <AlertTriangle size={18} /> {isEn ? 'Economic Shock' : 'صدمة اقتصادية'}
         </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.5fr)', gap: '2rem' }}>
        
        {/* Controls */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
           <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <Settings size={20} color="var(--text-muted)" /> {isEn ? 'Configure Scenario' : 'إعدادات السيناريو'}
           </h3>
           
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
             
             {scenario === 'purchase' && (
               <>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Asset Price' : 'قيمة الأصل'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-make)' }}>{fmtC(cost)}</span>
                   </div>
                   <input type="range" min="1000" max="250000" step="1000" value={cost} onChange={e => setCost(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-make)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Down Payment' : 'الدفعة الأولى'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-protect)' }}>{fmtC(down)}</span>
                   </div>
                   <input type="range" min="0" max={cost} step="500" value={down} onChange={e => setDown(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-protect)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Interest Rate' : 'نسبة المرابحة'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{rate}%</span>
                   </div>
                   <input type="range" min="0" max="15" step="0.5" value={rate} onChange={e => setRate(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--danger)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Term (Years)' : 'سنوات السداد'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{years}</span>
                   </div>
                   <input type="range" min="1" max="30" step="1" value={years} onChange={e => setYears(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--text-primary)' }} />
                 </div>
               </>
             )}

             {scenario === 'income' && (
               <>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Monthly Income Boost' : 'زيادة الدخل الشهري'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--save)' }}>+{fmtC(incomeBoost)}</span>
                   </div>
                   <input type="range" min="50" max="5000" step="50" value={incomeBoost} onChange={e => setIncomeBoost(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--save)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Invest % of Boost' : 'نسبة استثمار الزيادة'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-dash)' }}>{investRatio}%</span>
                   </div>
                   <input type="range" min="0" max="100" step="5" value={investRatio} onChange={e => setInvestRatio(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-dash)' }} />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                     {isEn ? 'Assumes 7% annual return on invested amount.' : 'بافتراض عائد سنوي 7% على المبلغ المستثمر.'}
                   </p>
                 </div>
               </>
             )}

             {scenario === 'shock' && (
               <>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Months without Income' : 'أشهر بدون دخل'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{shockMonths}</span>
                   </div>
                   <input type="range" min="1" max="24" step="1" value={shockMonths} onChange={e => setShockMonths(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--danger)' }} />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                     {isEn ? 'Simulates job loss. Expenses continue while income is 0.' : 'يحاكي فقدان الوظيفة. المصروفات مستمرة بينما الدخل 0.'}
                   </p>
                 </div>
               </>
             )}
           </div>
        </div>
        
        {/* Results */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
           
           <div className="glass-panel" style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <LineChart size={20} color="var(--accent-make)" /> {isEn ? '10-Year Net Worth Projection' : 'توقع صافي الثروة (10 سنوات)'}
              </h3>
              
              <div style={{ flex: 1, minHeight: '300px', width: '100%', direction: 'ltr' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorBase" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--text-muted)" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="var(--text-muted)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorSim" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={scenario === 'shock' ? 'var(--danger)' : 'var(--accent-make)'} stopOpacity={0.4}/>
                        <stop offset="95%" stopColor={scenario === 'shock' ? 'var(--danger)' : 'var(--accent-make)'} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} minTickGap={30} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} tickFormatter={(val) => `${val/1000}k`} />
                    <Tooltip content={renderTooltip} />
                    <Area type="monotone" dataKey="baseline" stroke="var(--text-muted)" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorBase)" />
                    <Area type="monotone" dataKey="simulated" stroke={scenario === 'shock' ? 'var(--danger)' : 'var(--accent-make)'} strokeWidth={3} fillOpacity={1} fill="url(#colorSim)" />
                    {scenario === 'shock' && <ReferenceLine y={0} stroke="red" strokeDasharray="3 3" label="Zero Net Worth" />}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1rem' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                   <div style={{ width: '12px', height: '4px', background: 'var(--text-muted)', borderTop: '2px dashed var(--text-muted)' }}></div>
                   <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Current Trajectory' : 'المسار الحالي'}</span>
                 </div>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                   <div style={{ width: '12px', height: '4px', background: scenario === 'shock' ? 'var(--danger)' : 'var(--accent-make)' }}></div>
                   <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Simulated Trajectory' : 'مسار السيناريو'}</span>
                 </div>
              </div>
           </div>

           {/* AI Conclusion */}
           {aiConclusion && (
             <div className="glass-panel animate-fade-in-up" style={{ 
               padding: '1.5rem', 
               borderLeft: `4px solid ${aiConclusion.type === 'danger' ? 'var(--danger)' : (aiConclusion.type === 'warn' ? 'var(--accent-gold)' : 'var(--save)')}`,
               display: 'flex', alignItems: 'flex-start', gap: '1rem',
               background: `linear-gradient(to right, ${aiConclusion.type === 'danger' ? 'rgba(239,68,68,0.05)' : (aiConclusion.type === 'warn' ? 'rgba(212,175,55,0.05)' : 'rgba(16,185,129,0.05)')}, transparent)`
             }}>
                <div style={{ 
                  color: aiConclusion.type === 'danger' ? 'var(--danger)' : (aiConclusion.type === 'warn' ? 'var(--accent-gold)' : 'var(--save)'),
                  padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%'
                }}>
                  {aiConclusion.icon}
                </div>
                <div>
                   <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>{aiConclusion.title}</h4>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0, lineHeight: 1.5 }}>{aiConclusion.desc}</p>
                </div>
             </div>
           )}

        </div>
      </div>
    </div>
  );
}
