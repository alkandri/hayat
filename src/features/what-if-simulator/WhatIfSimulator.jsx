import React, { useState, useMemo } from 'react';
import Link from 'next/link';

import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { FlaskConical, Settings, TrendingUp, AlertTriangle, CheckCircle, ArrowLeft, ArrowRight, Home, Zap, LineChart, BookOpen, Lightbulb, Info } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';
import { TaxImpactCalculator } from '@/features/calculators/TaxImpactCalculator';
import { formatCurrency } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { 
  calcPurchaseScenario, 
  calcIncomeScenario, 
  calcShockScenario, 
  resolveBaselineFinances 
} from './whatIfCalculators';

export default function WhatIfSimulator() {
  const { financialData, privacyMode } = useFinanceData() || {};
  const { lang } = useLanguage() || {};
  const isEn = lang === 'en';
  const currency = financialData?.settings?.currencySymbol || 'KWD';
  
  // Formatters
  const fmtC = (val) => formatCurrency(val, currency, privacyMode);

  const markSimulated = () => {
    try {
      if (typeof window === 'undefined') return;
      const u = useAuthStore.getState().currentUser;
      const k = u?.id || u?.name;
      if (k) window.localStorage.setItem(`hayat_simulated_${k}`, 'true');
    } catch {}
  };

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
  const [customShockIncome, setCustomShockIncome] = useState(null);
  const [customShockExpenses, setCustomShockExpenses] = useState(null);
  const [customEmergencyFund, setCustomEmergencyFund] = useState(null);

  // Baseline finances resolution
  const storeDebts = useFinanceStore(state => state.debts);
  const storePortfolio = useFinanceStore(state => state.portfolio);
  const finances = useMemo(() => resolveBaselineFinances(financialData, { debts: storeDebts, portfolio: storePortfolio }), [financialData, storeDebts, storePortfolio]);
  const { mIncomeOrig, mExpensesOrig, mSavingsOrig, startNw, cashAssets, hasProfileData, defaultIncome, defaultExpenses, defaultCash } = finances;

  const shockIncome = customShockIncome !== null ? customShockIncome : defaultIncome;
  const shockExpenses = customShockExpenses !== null ? customShockExpenses : defaultExpenses;
  const shockEmergencyFund = customEmergencyFund !== null ? customEmergencyFund : defaultCash;

  const settingsInvestReturn = financialData?.settings?.investReturn;
  const resolvedReturnPct = settingsInvestReturn !== undefined && settingsInvestReturn !== null && settingsInvestReturn !== '' ? Number(settingsInvestReturn) : 8;
  // Math & Projections via pure calculation engine
  const scenarioResult = useMemo(() => {
    if (scenario === 'purchase') {
      return calcPurchaseScenario({
        cost,
        down,
        rate,
        years,
        baselineSavings: mSavingsOrig,
        startNw,
        chartPoints: 120
      });
    }
    if (scenario === 'income') {
      return calcIncomeScenario({
        incomeBoost,
        investRatio,
        annualReturn: resolvedReturnPct / 100,
        baselineSavings: mSavingsOrig,
        startNw,
        chartPoints: 120
      });
    }
    if (scenario === 'shock') {
      return calcShockScenario({
        shockMonths,
        shockIncome,
        shockExpenses,
        emergencyFund: shockEmergencyFund,
        startNw,
        chartPoints: 120
      });
    }
    return { data: [], baselineNW: 0, simulatedNW: 0, nwImpact: 0, nwImpactPercent: 0 };
  }, [
    scenario,
    cost,
    down,
    rate,
    years,
    incomeBoost,
    investRatio,
    shockMonths,
    shockIncome,
    shockExpenses,
    shockEmergencyFund,
    mSavingsOrig,
    startNw,
    resolvedReturnPct
  ]);

  const chartData = scenarioResult.data;
  const monthlyPayment = scenarioResult.monthlyPayment || 0;
  const newSavings = scenario === 'purchase'
    ? mSavingsOrig - monthlyPayment
    : (scenario === 'income' ? mSavingsOrig + incomeBoost : -shockExpenses);

  const baselineNW = scenarioResult.baselineNW;
  const simulatedNW = scenarioResult.simulatedNW;
  const nwImpact = scenarioResult.nwImpact;
  const nwImpactPercent = scenarioResult.nwImpactPercent;

  const baselineToneClass = FINANCE_TONE_CLASSES[toneForAmount(baselineNW, { zeroIsNeutral: true })];
  const simulatedToneClass = FINANCE_TONE_CLASSES[toneForAmount(simulatedNW, { zeroIsNeutral: true })];
  const impactToneClass = FINANCE_TONE_CLASSES[toneForAmount(nwImpact, { zeroIsNeutral: true })];

  const netImpactColor = nwImpact > 0 ? 'var(--accent-save)' : nwImpact < 0 ? 'var(--danger)' : 'var(--text-muted)';
  const netImpactBg = nwImpact > 0 ? 'rgba(16, 185, 129, 0.06)' : nwImpact < 0 ? 'rgba(239, 68, 68, 0.06)' : 'rgba(255, 255, 255, 0.02)';
  const simChartColor = simulatedNW < 0 || nwImpact < 0 ? 'var(--danger)' : nwImpact > 0 ? 'var(--accent-save)' : 'var(--accent-make)';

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
      tipDesc: scenarioResult.isDepletedDuringShock
        ? (isEn
            ? `This simulation reveals a critical liquidity gap at month ${scenarioResult.depletedMonth}. Tip: Build an emergency buffer of at least ${fmtC(shockExpenses * shockMonths)} (${shockMonths} months of living costs) to survive without debt.`
            : `توضح هذه المحاكاة فجوة سيولة حرجة في الشهر الـ ${scenarioResult.depletedMonth}. نصيحة: ابنِ احتياطياً نقدياً لا يقل عن ${fmtC(shockExpenses * shockMonths)} (${shockMonths} أشهر من المصروفات) لتجاوز الأزمة دون ديون.`)
        : (isEn
            ? `Great job! Your cash reserve (${fmtC(shockEmergencyFund)}) fully absorbs this ${shockMonths}-month shock. Tip: Re-accumulate your emergency fund after income resumes.`
            : `عمل رائع! احتياطيك النقدي (${fmtC(shockEmergencyFund)}) يمتص هذه الأزمة (${shockMonths} أشهر) بالكامل. نصيحة: أعد ملء صندوق الطوارئ فور انتظام الراتب.`)
    }
  }[scenario];
  
  let aiConclusion = null;
  if (scenario === 'purchase') {
    if (newSavings < 0) {
      aiConclusion = { type: 'danger', icon: <AlertTriangle size={24} />, title: isEn ? 'Danger: Negative Cash Flow' : 'خطر: عجز نقدي', desc: isEn ? `This purchase exceeds your ability to pay. You will lose ${fmtC(Math.abs(newSavings))} monthly.` : `هذا الشراء يفوق قدرتك. سيتسبب بعجز شهري قيمته ${fmtC(Math.abs(newSavings))}.` };
    } else {
      aiConclusion = { type: 'warn', icon: <CheckCircle size={24} />, title: isEn ? 'Cash Flow is Safe' : 'السيولة آمنة', desc: isEn ? `You can afford this, but it will reduce your 10-year net worth by ${fmtC(Math.abs(nwImpact))}.` : `بإمكانك تحمل التكلفة، لكن صافي ثروتك بعد 10 سنوات سيقل بمقدار ${fmtC(Math.abs(nwImpact))}.` };
    }
  } else if (scenario === 'income') {
    aiConclusion = { type: 'success', icon: <TrendingUp size={24} />, title: isEn ? 'Massive Growth Potential' : 'إمكانيات نمو هائلة', desc: isEn ? `This income boost increases your 10-year net worth by ${fmtC(Math.abs(nwImpact))}!` : `هذه الزيادة سترفع ثروتك بعد 10 سنوات بمقدار ${fmtC(Math.abs(nwImpact))}!` };
  } else if (scenario === 'shock') {
    if (scenarioResult.isDepletedDuringShock) {
      aiConclusion = { 
        type: 'danger', 
        icon: <AlertTriangle size={24} />, 
        title: isEn ? 'Emergency Fund Insufficient' : 'صندوق الطوارئ غير كافٍ', 
        desc: isEn 
          ? `Your cash buffer is depleted by month ${scenarioResult.depletedMonth}. Total wealth impact over 10 years: -${fmtC(Math.abs(nwImpact))}.` 
          : `ستنفد سيولتك الاحتياطية في الشهر الـ ${scenarioResult.depletedMonth}. إجمالي الأثر السلبي على ثروتك: -${fmtC(Math.abs(nwImpact))}.` 
      };
    } else {
      aiConclusion = { 
        type: 'success', 
        icon: <CheckCircle size={24} />, 
        title: isEn ? 'Financially Resilient' : 'مرونة مالية ممتازة', 
        desc: isEn 
          ? `You survive the ${shockMonths}-month shock without running out of cash! Total 10-year wealth impact: -${fmtC(Math.abs(nwImpact))}.` 
          : `ستتجاوز الأزمة لـ ${shockMonths} أشهر دون أن تنفد سيولتك! إجمالي انخفاض الثروة المتوقع: -${fmtC(Math.abs(nwImpact))}.` 
      };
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
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', gap: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', textDecoration: 'none' }} className="hover-effect">
          {isEn ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {isEn ? 'Back to Dashboard' : 'العودة للداشبورد'}
        </Link>
      </div>

      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <FlaskConical size={32} color="var(--accent-dash)" /> {isEn ? 'Smart What-If Lab' : 'مختبر القرارات (ماذا لو؟)'}
        </h2>
        <p style={{ color: 'var(--text-secondary)' }}>{isEn ? 'Simulate life events and see the 10-year impact on your wealth.' : 'قم بمحاكاة القرارات والأحداث وشاهد تأثيرها على ثروتك خلال 10 سنوات.'}</p>
      </div>

      {/* Scenario Tabs */}
      <div onClickCapture={markSimulated} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
         <button onClick={() => setScenario('purchase')} className={`btn ${scenario === 'purchase' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <Home size={18} /> {isEn ? 'Major Purchase' : 'شراء أصل كبير'}
         </button>
         <button onClick={() => setScenario('income')} className={`btn ${scenario === 'income' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <TrendingUp size={18} /> {isEn ? 'Income Boost' : 'زيادة الدخل'}
         </button>
         <button onClick={() => setScenario('shock')} className={`btn ${scenario === 'shock' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <AlertTriangle size={18} /> {isEn ? 'Economic Shock' : 'صدمة اقتصادية'}
         </button>
         <button onClick={() => setScenario('tax')} className={`btn ${scenario === 'tax' ? 'btn-primary' : 'btn-secondary'}`} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
            <Zap size={18} /> {isEn ? 'Tax Drag' : 'أثر الضريبة'}
         </button>
      </div>

      {scenario === 'tax' ? (
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <TaxImpactCalculator />
        </div>
      ) : (
      <div className="simulator-grid">
        
        {/* Controls */}
        <div onChangeCapture={markSimulated} className="glass-panel" style={{ padding: '2rem' }}>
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
                    <input aria-label={isEn ? 'Asset Price' : 'قيمة الأصل'} type="range" min="1000" max="250000" step="1000" value={cost} onChange={e => {
                      const newCost = Number(e.target.value);
                      setCost(newCost);
                      if (down > newCost) setDown(newCost);
                    }} style={{ width: '100%', accentColor: 'var(--accent-make)' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}><span>{fmtC(1000)}</span><span>{fmtC(250000)}</span></div>
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Down Payment' : 'الدفعة الأولى'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-protect)' }}>{fmtC(down)}</span>
                   </div>
                   <input aria-label={isEn ? 'Down Payment' : 'الدفعة الأولى'} type="range" min="0" max={cost} step="500" value={down} onChange={e => setDown(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-protect)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Interest Rate' : 'نسبة المرابحة'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>{rate}%</span>
                   </div>
                   <input aria-label={isEn ? 'Interest Rate' : 'نسبة المرابحة'} type="range" min="0" max="15" step="0.5" value={rate} onChange={e => setRate(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--danger)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Term (Years)' : 'سنوات السداد'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{years}</span>
                   </div>
                   <input aria-label={isEn ? 'Term (Years)' : 'سنوات السداد'} type="range" min="1" max="30" step="1" value={years} onChange={e => setYears(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--text-primary)' }} />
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
                   <input aria-label={isEn ? 'Monthly Income Boost' : 'زيادة الدخل الشهري'} type="range" min="50" max="5000" step="50" value={incomeBoost} onChange={e => setIncomeBoost(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--save)' }} />
                 </div>
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Invest % of Boost' : 'نسبة استثمار الزيادة'}</label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-dash)' }}>{investRatio}%</span>
                   </div>
                    <input aria-label={isEn ? 'Invest % of Boost' : 'نسبة استثمار الزيادة'} type="range" min="0" max="100" step="5" value={investRatio} onChange={e => setInvestRatio(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-dash)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.75rem', background: 'var(--bg-app)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <TrendingUp size={16} color="var(--accent-dash)" style={{ flexShrink: 0 }} />
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, fontWeight: '500' }}>
                        {isEn ? `Assumes ${resolvedReturnPct}% annual compound return on the invested amount.` : `بافتراض عائد سنوي مركّب بنسبة ${resolvedReturnPct}% على المبلغ المستثمر.`}
                      </p>
                    </div>
                  </div>
               </>
             )}

             {scenario === 'shock' && (
               <>
                 {/* Duration of Income Loss */}
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                       {isEn ? 'Months without Income' : 'مدة انقطاع الدخل'}
                     </label>
                     <span style={{ fontWeight: 'bold', color: 'var(--danger)' }}>
                       {shockMonths} {isEn ? (shockMonths === 1 ? 'Month' : 'Months') : (shockMonths === 1 ? 'شهر' : shockMonths === 2 ? 'شهران' : shockMonths <= 10 ? 'أشهر' : 'شهراً')}
                     </span>
                   </div>
                   <input
                     type="range"
                     min="1"
                     max="24"
                     step="1"
                     aria-label={isEn ? 'Months without Income' : 'مدة انقطاع الدخل'}
                     value={shockMonths}
                     onChange={e => setShockMonths(Number(e.target.value))}
                     style={{ width: '100%', accentColor: 'var(--danger)' }}
                   />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                     {isEn ? 'Simulates job loss or unpaid leave duration.' : 'يحاكي فترة التوقف عن العمل أو فقدان الوظيفة.'}
                   </p>
                 </div>

                 {/* Monthly Income Lost */}
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                       {isEn ? 'Monthly Income Lost' : 'الدخل الشهري المنقطع'}
                     </label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-make)' }}>
                       {fmtC(shockIncome)}
                     </span>
                   </div>
                   <input
                     type="range"
                     min="200"
                     max="10000"
                     step="50"
                     aria-label={isEn ? 'Monthly Income Lost' : 'الدخل الشهري المنقطع'}
                     value={shockIncome}
                     onChange={e => setCustomShockIncome(Number(e.target.value))}
                     style={{ width: '100%', accentColor: 'var(--accent-make)' }}
                   />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                     {isEn ? 'The regular monthly earnings halted during the shock.' : 'الراتب أو الدخل الشهري الذي يتوقف بالكامل خلال فترة الصدمة.'}
                   </p>
                 </div>

                 {/* Continuing Living Expenses */}
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                       {isEn ? 'Continuing Monthly Expenses' : 'المصروفات الشهرية المستمرة'}
                     </label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-protect)' }}>
                       {fmtC(shockExpenses)}
                     </span>
                   </div>
                   <input
                     type="range"
                     min="100"
                     max="10000"
                     step="50"
                     aria-label={isEn ? 'Continuing Monthly Expenses' : 'المصروفات الشهرية المستمرة'}
                     value={shockExpenses}
                     onChange={e => setCustomShockExpenses(Number(e.target.value))}
                     style={{ width: '100%', accentColor: 'var(--accent-protect)' }}
                   />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                     {isEn ? 'Living expenses and obligations that must continue to be paid.' : 'تكاليف المعيشة والالتزامات المستمرة التي يلزم دفعها شهرياً.'}
                   </p>
                 </div>

                 {/* Emergency Cash Buffer */}
                 <div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                     <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                       {isEn ? 'Available Cash Buffer' : 'السيولة والاحتياطي المتاح'}
                     </label>
                     <span style={{ fontWeight: 'bold', color: 'var(--accent-dash)' }}>
                       {fmtC(shockEmergencyFund)}
                     </span>
                   </div>
                   <input
                     type="range"
                     min="0"
                     max="50000"
                     step="250"
                     aria-label={isEn ? 'Available Cash Buffer' : 'السيولة والاحتياطي المتاح'}
                     value={shockEmergencyFund}
                     onChange={e => setCustomEmergencyFund(Number(e.target.value))}
                     style={{ width: '100%', accentColor: 'var(--accent-dash)' }}
                   />
                   <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                     {isEn ? 'Liquid savings available to absorb living costs.' : 'السيولة والمدخرات المتاحة لتغطية المصاريف وتجنب الديون.'}
                   </p>
                 </div>

                 {/* Context info & reset button */}
                 <div style={{
                   display: 'flex',
                   alignItems: 'center',
                   justifyContent: 'space-between',
                   padding: '0.65rem 0.75rem',
                   background: 'rgba(255, 255, 255, 0.02)',
                   borderRadius: '8px',
                   border: '1px solid var(--border)',
                   fontSize: '0.8rem',
                   color: 'var(--text-muted)',
                   gap: '0.5rem'
                 }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                     <Info size={14} style={{ flexShrink: 0 }} />
                     <span>
                       {hasProfileData 
                         ? (isEn ? 'Pre-filled from your profile' : 'مستورد من ملفك المالي')
                         : (isEn ? 'Benchmark defaults loaded' : 'تم تحميل المعايير القياسية')}
                     </span>
                   </div>
                   {(customShockIncome !== null || customShockExpenses !== null || customEmergencyFund !== null) && (
                     <button
                       type="button"
                       onClick={() => {
                         setCustomShockIncome(null);
                         setCustomShockExpenses(null);
                         setCustomEmergencyFund(null);
                       }}
                       style={{
                         background: 'none',
                         border: 'none',
                         color: 'var(--accent-dash)',
                         cursor: 'pointer',
                         fontSize: '0.75rem',
                         fontWeight: 'bold',
                         padding: '2px 6px',
                         textDecoration: 'underline'
                       }}
                     >
                       {isEn ? 'Reset' : 'إعادة ضبط'}
                     </button>
                   )}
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
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {/* Baseline NW */}
               <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-app)', borderRadius: '8px', border: '1px solid var(--border)', minWidth: 0 }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', maxWidth: '100%' }} title={isEn ? 'This represents your current net worth plus your current monthly savings accumulating over 120 months (10 years).' : 'هذا الرقم يمثل صافي ثروتك الحالي مضافاً إليه إجمالي مدخراتك الشهرية الحالية متراكمة لمدة 120 شهراً (10 سنوات).'}>
                   <span className="truncate" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                     {isEn ? 'Baseline (10 Yrs)' : 'بدون السيناريو (10 سنوات)'}
                   </span>
                   <Info size={14} color="var(--text-muted)" style={{ cursor: 'help', flexShrink: 0 }} />
                 </div>
                 <span
                   data-testid="whatif-baseline-nw"
                   className={`fin truncate ${baselineToneClass}`}
                   style={{ fontSize: '1.6rem', fontWeight: 'bold', direction: 'ltr', display: 'inline-block', maxWidth: '100%' }}
                 >
                   {fmtC(baselineNW)}
                 </span>
               </div>

               {/* Simulated NW */}
               <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'flex-start', padding: '1rem', background: 'var(--bg-app)', borderRadius: '8px', border: '1px solid var(--border)', minWidth: 0 }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', maxWidth: '100%' }} title={isEn ? 'This is your baseline net worth adjusted by the financial impact of the selected scenario (including payments, depreciation, or investment growth).' : 'هذا الرقم يمثل مسار الأساس (أعلاه) مع إضافة تأثير السيناريو الذي اخترته كمدفوعات الأقساط، التمويل، إهلاك الأصول، أو النمو الاستثماري.'}>
                   <span className="truncate" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '500' }}>
                     {isEn ? 'Simulated (10 Yrs)' : 'مع السيناريو (10 سنوات)'}
                   </span>
                   <Info size={14} color="var(--text-muted)" style={{ cursor: 'help', flexShrink: 0 }} />
                 </div>
                 <span
                   data-testid="whatif-simulated-nw"
                   className={`fin truncate ${simulatedToneClass}`}
                   style={{ fontSize: '1.6rem', fontWeight: 'bold', direction: 'ltr', display: 'inline-block', maxWidth: '100%' }}
                 >
                   {fmtC(simulatedNW)}
                 </span>
               </div>
             </div>

             {/* Wealth Impact */}
             <div style={{ 
               display: 'flex', 
               alignItems: 'center',
               justifyContent: 'space-between',
               flexWrap: 'wrap',
               gap: '0.75rem',
               padding: '1.25rem 1.5rem',
               borderRadius: '8px',
               background: netImpactBg,
               border: `1px solid ${nwImpact !== 0 ? netImpactColor : 'var(--border)'}`,
             }}>
               <span style={{ fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                 {isEn ? 'Net Wealth Impact' : 'الأثر النهائي على الثروة'}
               </span>
               <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                 <span
                   data-testid="whatif-net-impact"
                   className={`fin ${impactToneClass}`}
                   style={{ fontSize: '1.8rem', fontWeight: '900', direction: 'ltr', display: 'inline-block', whiteSpace: 'nowrap' }}
                 >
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
                     boxShadow: nwImpact > 0 ? '0 2px 6px rgba(16, 185, 129, 0.25)' : '0 2px 6px rgba(239, 68, 68, 0.25)',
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
                    : 'يوضح هذا الرسم البياني مسار ثروتك خلال 10 سنوات. يمثل الخط المتقطع توقعات ثروتك إذا لم تقم بأي تغيير (مسار الأساس). بينما تمثل المساحة الملونة التوقعات الجديدة (السيناريو) بناءً على الإعدادات التي قمت باختيارها أعلاه.'}
                </p>
              </div>
              
              <div style={{ width: '100%', height: '350px', minHeight: 350, direction: 'ltr' }}>
                 <div className="min-w-0 w-full" style={{ width: '100%', height: 350, minWidth: 0 }}>
                   <ResponsiveContainer width="100%" height={350} minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 350 }}>
                   <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                     <defs>
                       <linearGradient id="colorBase" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor="var(--text-muted)" stopOpacity={0.2}/>
                         <stop offset="95%" stopColor="var(--text-muted)" stopOpacity={0}/>
                       </linearGradient>
                       <linearGradient id="colorSim" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor={simChartColor} stopOpacity={0.4}/>
                         <stop offset="95%" stopColor={simChartColor} stopOpacity={0}/>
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
                     <Area type="monotone" dataKey="simulated" stroke={simChartColor} strokeWidth={3} fillOpacity={1} fill="url(#colorSim)" />
                     {(scenario === 'shock' || simulatedNW < 0) && <ReferenceLine y={0} stroke="var(--danger)" strokeDasharray="3 3" label="Zero Net Worth" />}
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
                   <div style={{ width: '12px', height: '4px', background: simChartColor }}></div>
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
      )}
    </div>
  );
}
