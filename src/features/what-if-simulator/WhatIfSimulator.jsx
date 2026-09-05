import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { FlaskConical, Settings, TrendingUp, AlertTriangle, CheckCircle, ArrowLeft, ArrowRight, Home, Briefcase, Zap, LineChart, BookOpen, Lightbulb, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';

export default function WhatIfSimulator() {
  const router = useRouter();
  const navigate = (path) => router.push(path);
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
  const ex3 = financialData?.exercise3 || {};
  let mIncomeOrig = Number(ex3.totalIncome) || 
    Object.values(financialData?.incomeStatement?.income || {}).reduce((a, b) => a + (Number(b) || 0), 0) ||
    (financialData?.exercise2?.incomeSources || []).reduce((a, b) => a + (Number(b.amount) || 0), 0);
    
  const mExpensesOrig = Number(ex3.totalExpenses) || 
    Object.values(financialData?.incomeStatement?.expenses || {}).reduce((a, b) => a + (Number(b) || 0), 0) ||
    Number(financialData?.settings?.monthlyExpenses) || 0;
  
  // UX Fix for C-6: If the user hasn't entered any income but has expenses, assume they break even.
  // Otherwise, an Economic Shock mathematically evaluates to 0 impact (losing 0 income = 0 difference).
  if (mIncomeOrig === 0 && mExpensesOrig > 0) {
    mIncomeOrig = mExpensesOrig;
  }
  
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
    let investedBalance = 0;

    for (let m = 1; m <= chartPoints; m++) {
       // Baseline always grows by original savings
       nwBase += mSavingsOrig;
       
       let monthSavingsSim = mSavingsOrig;

       if (scenario === 'purchase') {
         const currentMonthlyPayment = m <= numPayments ? monthlyPayment : 0;
         monthSavingsSim = mSavingsOrig - currentMonthlyPayment;
         const intPaid = m <= numPayments ? currentDebt * monthlyRate : 0;
         if (m <= numPayments) {
            currentDebt -= (currentMonthlyPayment - intPaid);
         }
         const depAmount = assetValue * 0.005;
         assetValue -= depAmount;
         nwSim = nwSim + monthSavingsSim + (m <= numPayments ? (currentMonthlyPayment - intPaid) : 0) - depAmount;
       } 
       else if (scenario === 'income') {
         const invested = incomeBoost * (investRatio / 100);
         monthSavingsSim = mSavingsOrig + incomeBoost;
         
         // Update invested balance with this month's contribution
         investedBalance += invested;
         // Calculate and add this month's interest
         const interestThisMonth = investedBalance * (0.07 / 12);
         investedBalance += interestThisMonth;
         
         // Add base savings + boost + investment returns
         nwSim += monthSavingsSim + interestThisMonth;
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
  
  const lastPoint = chartData[chartData.length - 1] || { baseline: 0, simulated: 0 };
  const baselineNW = lastPoint.baseline;
  const simulatedNW = lastPoint.simulated;
  const nwImpact = simulatedNW - baselineNW;
  const nwImpactPercent = baselineNW !== 0 ? (nwImpact / Math.abs(baselineNW)) * 100 : 0;

  const netImpactColor = nwImpact > 0 ? 'var(--save)' : nwImpact < 0 ? 'var(--danger)' : 'var(--text-muted)';
  const netImpactBg = nwImpact > 0 ? 'rgba(16, 185, 129, 0.05)' : nwImpact < 0 ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255, 255, 255, 0.02)';

  // Bilingual narrative configurations
  const narratives = {
    purchase: {
      eduTitle: isEn ? 'The Cost of Ownership & Depreciation' : 'تكلفة الامتلاك واستهلاك القيمة',
      eduDesc: isEn 
        ? 'Major purchases, especially when financed, carry both immediate and long-term costs. Beyond the interest payments, assets like vehicles or electronics depreciate rapidly over time, which drags down your net worth compared to investing those funds.'
        : 'المشتريات الكبيرة، خاصة عند تمويلها، تحمل تكاليف فورية وطويلة الأجل. فبالإضافة إلى فوائد التمويل، تنخفض قيمة الأصول (كالسيارات أو الأجهزة) بمرور الوقت، مما يقلل صافي ثروتك مقارنة باستثمار تلك المبالغ.',
      tipTitle: isEn ? 'Actionable Advice' : 'نصيحة عملية',
      tipDesc: newSavings < 0
        ? (isEn 
            ? 'Avoid financing this asset under these terms. Consider a larger down payment, a longer payment term, or choosing a less expensive model to keep your monthly savings positive.'
            : 'تجنب تمويل هذا الأصل بهذه الشروط. فكّر في زيادة الدفعة الأولى، أو إطالة مدة السداد، أو اختيار موديل أقل تكلفة للحفاظ على فائض نقدي شهري إيجابي.')
        : (isEn
            ? 'Since your cash flow remains positive, you can afford this purchase. However, to minimize the 10-year wealth impact, try to pay off the financing early or look for lower interest rate options.'
            : 'بما أن تدفقك النقدي لا يزال إيجابياً، يمكنك تحمل هذه التكلفة. ومع ذلك، لتقليل الأثر على ثروتك، حاول سداد التمويل مبكراً أو ابحث عن خيارات مرابحة بنسبة أقل.')
    },
    income: {
      eduTitle: isEn ? 'The Power of Compounding & Savings Rate' : 'قوة الفائدة المركبة ومعدل الادخار',
      eduDesc: isEn
        ? "An income boost is a powerful tool for wealth creation, but its true impact depends on the 'saving rate' and compounding returns. By investing a portion of the extra income, compound interest exponentially multiplies your wealth over a 10-year horizon."
        : 'زيادة الدخل هي أداة قوية لبناء الثروة، ولكن أثرها الحقيقي يعتمد على نسبة الادخار والعوائد المركبة. استثمار جزء من الدخل الإضافي يتيح للأرباح المركبة مضاعفة ثروتك بشكل كبير خلال 10 سنوات.',
      tipTitle: isEn ? 'Actionable Advice' : 'نصيحة عملية',
      tipDesc: isEn
        ? 'Directing your income boost to investments accelerates your path to financial independence. Tip: Automate transferring at least 50% of any income increase directly into diversified investment accounts.'
        : 'توجيه زيادة الدخل نحو الاستثمار يسرّع طريقك نحو الاستقلال المالي. نصيحة: قم بأتمتة تحويل 50% على الأقل من أي زيادة في الدخل مباشرةً إلى حسابات استثمارية متنوعة.'
    },
    shock: {
      eduTitle: isEn ? 'Liquidity vs. Net Worth' : 'السيولة مقابل صافي الثروة',
      eduDesc: isEn
        ? 'Economic shocks test your financial resilience and liquidity. Having cash reserves prevents you from being forced to sell investments at a loss or taking on high-interest debt when income halts, preserving your long-term net worth.'
        : 'الأزمات الاقتصادية تختبر مرونتك المالية وسيولتك. وجود احتياطي نقدي يمنعك من الاضطرار لبيع استثماراتك بخسارة أو تحمل ديون مرتفعة التكلفة عند انقطاع الدخل، مما يحمي ثروتك على المدى الطويل.',
      tipTitle: isEn ? 'Actionable Advice' : 'نصيحة عملية',
      tipDesc: (chartData.findIndex(d => d.simCash < 0) !== -1 && chartData.findIndex(d => d.simCash < 0) < shockMonths)
        ? (isEn
            ? 'This simulation shows a critical liquidity gap. Tip: You need to build a larger cash reserve (ideally 3-6 months of expenses) and outline a plan to cut non-essential expenses immediately during an emergency.'
            : 'توضح هذه المحاكاة فجوة سيولة حرجة. نصيحة: أنت بحاجة لبناء احتياطي نقدي أكبر (يفضل مصروفات 3-6 أشهر) ووضع خطة فورية لخفض المصاريف غير الضرورية عند الأزمات.')
        : (isEn
            ? 'Great job! Your current emergency reserve is robust. Tip: Keep maintaining this buffer, but periodically review it as your monthly living expenses grow to ensure you remain fully covered.'
            : 'عمل رائع! احتياطي الطوارئ الحالي لديك قوي. نصيحة: استمر في الحفاظ عليه، وقم بمراجعته بشكل دوري مع نمو مصروفاتك الشهرية لضمان التغطية الكاملة.')
    }
  }[scenario];
  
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
          <FlaskConical size={32} color="var(--accent-dash)" /> {isEn ? 'Smart What-If Lab' : 'مختبر القرارات (ماذا لو؟)'}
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

      <div className="simulator-grid">
        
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
                    <input type="range" min="1000" max="250000" step="1000" value={cost} onChange={e => {
                      const newCost = Number(e.target.value);
                      setCost(newCost);
                      if (down > newCost) setDown(newCost);
                    }} style={{ width: '100%', accentColor: 'var(--accent-make)' }} />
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
                      <span style={{ fontWeight: 'bold', color: 'var(--save)' }} dir="ltr">+{fmtC(incomeBoost)}</span>
                    </div>
                   <input type="range" min="50" max="5000" step="50" value={incomeBoost} onChange={e => setIncomeBoost(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--save)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Invest % of Boost' : 'نسبة استثمار الزيادة'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-dash)' }}>{investRatio}%</span>
                   </div>
                    <input type="range" min="0" max="100" step="5" value={investRatio} onChange={e => setInvestRatio(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-dash)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <TrendingUp size={16} color="var(--accent-dash)" style={{ flexShrink: 0 }} />
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, fontWeight: '500' }}>
                        {isEn ? 'Assumes 7% annual compound return on the invested amount.' : 'بافتراض عائد سنوي مركّب بنسبة 7% على المبلغ المستثمر.'}
                      </p>
                    </div>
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
           
           {/* Comparison Metrics Card */}
           <div className="glass-panel animate-fade-in-up" style={{
             padding: '1.5rem',
             background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(255,255,255,0.01) 100%)',
             border: '1px solid var(--border)',
             display: 'flex',
             flexDirection: 'column',
             gap: '1.5rem'
           }}>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
               {/* Baseline NW */}
               <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-app)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} title={isEn ? 'This represents your current net worth plus your current monthly savings accumulating over 120 months (10 years).' : 'هذا الرقم يمثل صافي ثروتك الحالي مضافاً إليه إجمالي مدخراتك الشهرية الحالية متراكمة لمدة 120 شهراً (10 سنوات).'}>
                   <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500', whiteSpace: 'nowrap' }}>
                     {isEn ? 'Baseline (10 Yrs)' : 'بدون السيناريو (١٠ سنوات)'}
                   </span>
                   <Info size={14} color="var(--text-muted)" style={{ cursor: 'help', flexShrink: 0 }} />
                 </div>
                 <span style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--text-secondary)', direction: 'ltr', display: 'inline-block', whiteSpace: 'nowrap' }}>
                   {fmtC(baselineNW)}
                 </span>
               </div>

               {/* Simulated NW */}
               <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-app)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} title={isEn ? 'This is your baseline net worth adjusted by the financial impact of the selected scenario (including payments, depreciation, or investment growth).' : 'هذا الرقم يمثل مسار الأساس (أعلاه) مع إضافة تأثير السيناريو الذي اخترته كمدفوعات الأقساط، التمويل، إهلاك الأصول، أو النمو الاستثماري.'}>
                   <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500', whiteSpace: 'nowrap' }}>
                     {isEn ? 'Simulated (10 Yrs)' : 'مع السيناريو (١٠ سنوات)'}
                   </span>
                   <Info size={14} color="var(--text-muted)" style={{ cursor: 'help', flexShrink: 0 }} />
                 </div>
                 <span style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'var(--text-primary)', direction: 'ltr', display: 'inline-block', whiteSpace: 'nowrap' }}>
                   {fmtC(simulatedNW)}
                 </span>
               </div>
             </div>

             {/* Wealth Impact */}
             <div style={{ 
               display: 'flex', 
               alignItems: 'center',
               justifyContent: 'space-between',
               padding: '1.25rem 1.5rem',
               borderRadius: '8px',
               background: netImpactBg,
               border: `1px solid ${nwImpact !== 0 ? netImpactColor : 'var(--border)'}`,
             }}>
               <span style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                 {isEn ? 'Net Wealth Impact' : 'الأثر النهائي على الثروة'}
               </span>
               <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                 <span style={{ fontSize: '1.8rem', fontWeight: '900', color: netImpactColor, direction: 'ltr', display: 'inline-block', whiteSpace: 'nowrap' }}>
                   {nwImpact > 0 ? '+' : ''}{fmtC(nwImpact)}
                 </span>
                 {baselineNW !== 0 && nwImpact !== 0 && (
                   <div style={{
                     display: 'inline-flex',
                     alignItems: 'center',
                     gap: '4px',
                     padding: '0.35rem 0.75rem',
                     borderRadius: '8px',
                     fontSize: '0.85rem',
                     fontWeight: 'bold',
                     color: '#ffffff',
                     backgroundColor: netImpactColor,
                     boxShadow: `0 2px 6px ${netImpactColor}30`,
                     direction: 'ltr'
                   }}>
                     <span>{nwImpact > 0 ? '▲' : '▼'}</span>
                     <span>{Math.abs(nwImpactPercent).toFixed(1)}%</span>
                   </div>
                 )}
               </div>
             </div>
           </div>

           <div className="glass-panel" style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <LineChart size={20} color="var(--accent-make)" /> {isEn ? '10-Year Net Worth Projection' : 'توقع صافي الثروة (10 سنوات)'}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                  {isEn 
                    ? 'This chart illustrates your wealth trajectory over a 10-year period. The dotted line shows your expected net worth if you change nothing (Baseline). The solid colored area represents the new projection (Simulated) based on the scenario configured above.' 
                    : 'يوضح هذا الرسم البياني مسار ثروتك خلال ١٠ سنوات. يمثل الخط المتقطع توقعات ثروتك إذا لم تقم بأي تغيير (مسار الأساس). بينما تمثل المساحة الملونة التوقعات الجديدة (السيناريو) بناءً على الإعدادات التي قمت باختيارها أعلاه.'}
                </p>
              </div>
              
              <div style={{ width: '100%', height: '350px', minHeight: 350, direction: 'ltr' }}>
                 <div className="min-w-0 w-full" style={{ minWidth: 260, minHeight: 260 }}>
<ResponsiveContainer width="99%" height="100%">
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
                     <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" opacity={0.15} />
                     <XAxis 
                       dataKey="month" 
                       tick={{ fill: 'var(--text-muted)', fontSize: 12 }} 
                       minTickGap={20}
                       tickFormatter={(val) => val % 12 === 0 ? (isEn ? `Yr ${val/12}` : `سنة ${val/12}`) : ''}
                     />
                     <YAxis 
                       domain={[val => Math.min(0, val), 'auto']}
                       tick={{ fill: 'var(--text-muted)', fontSize: 12 }} 
                       tickFormatter={(val) => {
                         if (val >= 1e6 || val <= -1e6) return `${(val/1e6).toFixed(1)}M ${currency}`;
                         if (val >= 1e3 || val <= -1e3) return `${(val/1e3).toFixed(0)}k ${currency}`;
                         return `${val} ${currency}`;
                       }} 
                     />
                     <Tooltip content={renderTooltip} />
                     <Area type="monotone" dataKey="baseline" stroke="var(--text-muted)" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorBase)" />
                     <Area type="monotone" dataKey="simulated" stroke={scenario === 'shock' ? 'var(--danger)' : 'var(--accent-make)'} strokeWidth={3} fillOpacity={1} fill="url(#colorSim)" />
                     {scenario === 'shock' && <ReferenceLine y={0} stroke="red" strokeDasharray="3 3" label="Zero Net Worth" />}
                   </AreaChart>
                 </ResponsiveContainer>
</div>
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

           {/* Smart Advisor Panel (combining Conclusion, Education, and Actionable Insight) */}
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {/* 1. Impact Alert (original aiConclusion) */}
              {aiConclusion && (
                <div className="glass-panel animate-fade-in-up" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1.25rem',
                  border: `1px solid ${aiConclusion.type === 'danger' ? 'var(--danger)' : (aiConclusion.type === 'warn' ? 'var(--accent-dash)' : 'var(--save)')}`,
                  background: `linear-gradient(to right, ${aiConclusion.type === 'danger' ? 'rgba(239,68,68,0.08)' : (aiConclusion.type === 'warn' ? 'rgba(59,130,246,0.08)' : 'rgba(16,185,129,0.08)')}, transparent)`,
                  borderRadius: '12px'
                }}>
                   <div style={{ 
                     color: aiConclusion.type === 'danger' ? 'var(--danger)' : (aiConclusion.type === 'warn' ? 'var(--accent-dash)' : 'var(--save)'),
                     padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '50%',
                     display: 'flex', alignItems: 'center', justifyContent: 'center'
                   }}>
                     {aiConclusion.icon}
                   </div>
                   <div>
                      <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.25rem', fontSize: '1rem', fontWeight: 'bold' }}>{aiConclusion.title}</h4>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0, lineHeight: 1.5 }}>{aiConclusion.desc}</p>
                   </div>
                </div>
              )}

              {/* 2. Educational & Actionable Insights Box */}
              {narratives && (
                <div className="glass-panel animate-fade-in-up" style={{
                  padding: '1.5rem',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-card)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem'
                }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                    <Zap size={18} color="var(--accent-dash)" />
                    {isEn ? 'Smart Advisor Insights' : 'تحليل المستشار الذكي'}
                  </h4>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                    {/* Educational Narrative */}
                    <div style={{
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: '8px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-dash)' }}>
                        <BookOpen size={16} />
                        <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{narratives.eduTitle}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4', margin: 0 }}>
                        {narratives.eduDesc}
                      </p>
                    </div>

                    {/* Actionable Advice */}
                    <div style={{
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: '8px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--save)' }}>
                        <Lightbulb size={16} />
                        <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>{narratives.tipTitle}</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4', margin: 0 }}>
                        {narratives.tipDesc}
                      </p>
                    </div>
                  </div>
                </div>
              )}

           </div>

        </div>
      </div>
    </div>
  );
}
