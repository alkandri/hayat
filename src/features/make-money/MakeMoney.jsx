import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import React, { useState, useEffect } from 'react';
import ErrorBoundary from '@/shared/ui/ErrorBoundary';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { 
  Briefcase, TrendingUp, AlertTriangle, Home, Target, Clock, 
  BadgeDollarSign, Coffee, Car, Info, Save, MessageCircle, X, CheckCircle, Flag, Star, Scale
} from 'lucide-react';
import { formatCurrency, formatNum, formatPct } from '@/shared/lib/utils/financeMath';

export default function MakeMoney() {
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const [activeTab, setActiveTab] = useState('tvm');

  const settings = financialData?.settings || {};
  const currency = settings.currencySymbol || '';
  const userAge = settings.age ? Number(settings.age) : 30;
  const retireAge = settings.retirementAge ? Number(settings.retirementAge) : 60;
  const defReturn = settings.investReturn !== undefined && settings.investReturn !== null ? settings.investReturn : 9.5;

  const expSt = financialData?.incomeStatement?.expenses || {};
  const mExp = (Object.values(expSt) || []).reduce((s, v) => s + (Number(v)||0), 0) || (financialData?.exercise3?.totalExpenses) || 0;
  const taxSum = (expSt.fedTax||0) + (expSt.stateTax||0) + (expSt.ssTax||0) + (expSt.hcTax||0) + (expSt.otherTax||0);
  const annExpNoTax = (mExp - taxSum) * 12;

  const bs = financialData?.balanceSheet || {};
  const tA = (Object.values(bs.assets||{}) || []).reduce((s, v) => s + (Number(v)||0), 0);
  const tL = (Object.values(bs.liabilities||{}) || []).reduce((s, v) => s + (Number(v)||0), 0);
  const nw = tA - tL;
  const dInc = financialData?.incomeStatement?.income || {};
  const mIncome = (Object.values(dInc) || []).reduce((a, b) => a + (Number(b)||0), 0);
  const mSavings = mIncome - mExp;

  // TVM STATES
  const [t1Args, setT1Args] = useState({ daily: 0, rate: defReturn > 0 ? defReturn : 9.5, years: (retireAge > userAge) ? (retireAge - userAge) : 40, couple: 1 });
  const [t2Args, setT2Args] = useState({ item: '', cost: 0, rate: defReturn > 0 ? defReturn : 9, years: 7 });
  const [t3Args, setT3Args] = useState({ rate: defReturn > 0 ? defReturn : 9.5, amount: 0 });
  const [t6Args, setT6Args] = useState({ rent: 0, rate: defReturn > 0 ? defReturn : 8, years: 30 });

  // COMPOUND STATES
  const [ciArgs, setCiArgs] = useState({ principal: 0, monthly: Math.max(250, mSavings), rate: defReturn, years: Math.max(10, retireAge - userAge), freq: 12, tax: 0, reinvest: true });
  const [scenarioA, setScenarioA] = useState(null);
  const [excelTip, setExcelTip] = useState(null);

  // FEES STATES
  const [feeArgs, setFeeArgs] = useState({ monthly: 0, principal: 0, rate: defReturn, mf: 2.5, etf: 0.09, years: 30 });

  // MORTGAGE STATES
  const [mArgs, setMArgs] = useState({ price: "400000", down: "100000", rate: "5.0", term: "30", varRate: "8.0", income: String(Math.max(1500 * 12, mIncome * 12)) });

  // RETIREMENT STATES
  const [rArgs, setRArgs] = useState({ monthlyNeed: 0, rate: defReturn, years: Math.max(10, retireAge - userAge), tax: 0, current: 0, monthlySavings: Math.max(250, mSavings), inflation: 3 });

  // PORTFOLIO STATES
  const [investments, setInvestments] = useState([]);

  // SYNC DOWNSTREAM CALCULATORS WITH CI ARGS (Top Sliders)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFeeArgs(prev => ({ ...prev, monthly: ciArgs.monthly, years: ciArgs.years, rate: ciArgs.rate }));
    setRArgs(prev => ({ ...prev, monthlySavings: ciArgs.monthly, years: ciArgs.years, rate: ciArgs.rate }));
  }, [ciArgs.monthly, ciArgs.years, ciArgs.rate]);

  // HELPERS
  const fvAnnuity = (pmt, rAnnual, years, freq) => {
    if (years <= 0 || freq <= 0) return 0;
    const r = rAnnual / 100 / freq; const n = years * freq;
    return r===0 ? pmt*n : pmt * (Math.pow(1+r, n) - 1) / r;
  };
  const fvLump = (pv, rAnnual, years) => {
    if (years <= 0) return pv;
    return pv * Math.pow(1 + rAnnual/100, years);
  };
  const mortgagePayment = (loan, rAnnual, years) => {
    if (years <= 0 || loan <= 0) return 0;
    const r = rAnnual / 100 / 12; const n = years * 12;
    return r===0 ? loan/n : loan * r * Math.pow(1+r, n) / (Math.pow(1+r, n) - 1);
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
          <MessageCircle size={32} color="var(--accent-make)" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>{isEn ? '"Small daily savings can lead to a fortune later in life. It all adds up. The earlier you start, the better: but it\'s never too late."' : '"المدخرات اليومية الصغيرة تصنع ثروات طائلة لاحقاً. كل فلس يهم. كلما بدأت أبكر كان أفضل."'}</div>
            <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{isEn ? '- Course Principle · Time Value of Money' : '- القاعدة الذهبية · القيمة الزمنية للمال'}</div>
          </div>
        </div>

        {/* T1 */}
        <div className="glass-panel accent-make" style={{ padding: '1.5rem' }}>
          <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Coffee size={18} /> {isEn ? 'Example 1: Daily Habit Savings' : 'المثال 1: مدخرات العادات اليومية (قهوة، سجائر)'}</h4>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'How much will you save by eliminating one daily expense and investing it instead?' : 'كم ستوفر وتجني إذا تخليت عن عادة يومية واحدة واستثمرت قيمتها؟'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Daily Cost' : 'التكلفة اليومية'}</label>
                <FinancialNumberInput aria-label={isEn ? 'Daily Cost' : 'التكلفة اليومية'} min="0" value={t1Args.daily ?? ''} onChange={e=>setT1Args({...t1Args, daily: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Return Rate (%)' : 'نسبة العائد السنوي (%)'}</label>
                <FinancialNumberInput aria-label={isEn ? 'Return Rate (%)' : 'نسبة العائد السنوي (%)'} formatAs="number" min="0" max="50" value={t1Args.rate ?? ''} onChange={e=>setT1Args({...t1Args, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Years' : 'السنوات'}: {t1Args.years}</label>
                <input aria-label={isEn ? 'Years' : 'السنوات'} type="range" min="1" max="60" value={t1Args.years} onChange={e=>setT1Args({...t1Args, years: Number(e.target.value)})} style={{ width:'100%' }}/>
              </div>
            </div>
            
            <div style={{ background: 'rgba(246,173,85,0.08)', border: '1px solid rgba(246,173,85,0.25)', borderRadius: 'var(--radius)', padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Future Value' : 'القيمة المستقبلية لامتناعك'} <Info size={14} /></span>
                <div className="tooltip-text">{isEn ? 'The final amount generated from your invested daily savings combined with compound interest.' : 'المبلغ النهائي الناتج من استثمار قيمة العادة اليومية لسنوات مع الفائدة المركبة.'}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(t1FV, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {isEn ? `This cost over ${t1Args.years} years will save you this amount.` : `هذه التكلفة لمدة ${t1Args.years} سنوات سوف توفر لك هذا المبلغ.`}
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', fontSize: '0.8rem' }}>
                <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Total Invested' : 'إجمالي ما دفعته'}</div><div>{formatCurrency(t1Inv, '')}</div></div>
                <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Interest Earned' : 'الأرباح المتراكمة'}</div><div style={{ color: 'var(--accent-save)' }}>{formatCurrency(t1FV - t1Inv, '')}</div></div>
              </div>
            </div>
          </div>
        </div>

        {/* T2 */}
        <div className="glass-panel accent-make" style={{ padding: '1.5rem' }}>
          <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Car size={18} /> {isEn ? 'Example 2: Opportunity Cost' : 'المثال 2: التكلفة البديلة لمشترياتك'}</h4>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'What is that expensive purchase REALLY costing you if you invested the money instead?' : 'كم تكلفك مشترياتك حقاً لو استثمرت قيمتها بدلاً من الصرف؟'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Item Name' : 'اسم الغرض'}</label>
                <input aria-label={isEn ? 'Item Name' : 'اسم الغرض'} type="text" value={t2Args.item} onChange={e=>setT2Args({...t2Args, item: e.target.value})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Cost' : 'سعر الغرض'}</label>
                <FinancialNumberInput aria-label={isEn ? 'Cost' : 'سعر الغرض'} min="0" value={t2Args.cost ?? ''} onChange={e=>setT2Args({...t2Args, cost: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
              </div>
            </div>
            
            <div style={{ background: 'rgba(246,173,85,0.08)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Future Value if Invested' : 'قيمته المستقبلية لو استثمرته'} <Info size={14} /></span>
                <div className="tooltip-text">{isEn ? 'The amount you gave up obtaining by choosing to buy this item instead of investing the cash.' : 'الثروة التي كان يمكنك الوصول إليها لو قمت باستثمار مال الغرض بدلاً من شرائه (Opportunity Cost).'}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(t2FV, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {isEn ? `This cost over ${t2Args.years} years will save you this amount.` : `هذه التكلفة لمدة ${t2Args.years} سنوات سوف توفر لك هذا المبلغ.`}
              </div>
            </div>
          </div>
        </div>

        {/* T3 & T6 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="glass-panel accent-make" style={{ padding: '1.5rem' }}>
            <h4 className="tooltip-container" style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><X size={16} /> {isEn ? 'The Rule of 72' : 'قاعدة الـ 72 لمضاعفة المال'} <Info size={14} /></span>
              <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px' }}>{isEn ? 'Rule of 72: A quick mathematical shortcut. Divide 72 by your expected annual return rate, and you get the approximate number of years it takes for your investment to double.' : 'قاعدة 72: اختصار رياضي لحساب سرعة مضاعفة المال. بقسمة الرقم 72 على نسبة الأرباح السنوية، ستحصل على عدد السنوات اللازمة ليتضاعف مبلغك الاستثماري مرتين.'}</div>
            </h4>
            <div style={{ marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'Years to double your money.' : 'سنوات اللازمة ليضاعف استثمارك الحالي نفسه.'}</div>
            <FinancialNumberInput aria-label={isEn ? 'The Rule of 72' : 'قاعدة الـ 72 لمضاعفة المال'} formatAs="number" min="0" max="100" value={t3Args.rate ?? ''} onChange={e=>setT3Args({...t3Args, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.5rem' }}>{formatNum(t3Yrs, 1)} {isEn ? 'Years' : 'سنوات'}</div>
          </div>
          
          <div className="glass-panel accent-make" style={{ padding: '1.5rem' }}>
            <h4 className="tooltip-container" style={{ fontSize: '1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Home size={18} /> {isEn ? 'Example 3: The True Cost of Rent' : 'المثال 3: الكلفة الحقيقية للإيجار'} <Info size={14} /></span>
              <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px' }}>{isEn ? 'Opportunity cost of throwing away rent over 30 years if invested instead.' : 'قيمة الإيجار الضائعة كفرصة استثمار خلال فترة الدفع لو تم استثمارها بدلاً من دفعها للإيجار.'}</div>
            </h4>
            <div style={{ marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{isEn ? 'What is rent costing your future wealth?' : 'ما هي الكلفة الحقيقية للإيجار على ثروتك المستقبلية؟'}</div>
            <FinancialNumberInput aria-label={isEn ? "Monthly Rent" : "الإيجار الشهري"} min="0" value={t6Args.rent ?? ''} onChange={e=>setT6Args({...t6Args, rent: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }} placeholder={isEn ? "Monthly Rent" : "الإيجار الشهري"}/>
            
            <div style={{ background: 'rgba(246,173,85,0.08)', border: '1px solid rgba(246,173,85,0.25)', borderRadius: 'var(--radius)', padding: '1.5rem', marginTop: '1rem' }}>
              <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Future Value of Rent' : 'القيمة المستقبلية للامتناع عن الإيجار'} <Info size={14} /></span>
                <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px' }}>{isEn ? 'The wealth you would have built if you invested the rent money instead.' : 'الثروة التي كانت ستبنى لو تم استثمار أموال الإيجار هذه.'}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(t6FV, currency)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {isEn ? `This cost over ${t6Args.years} years will save you this amount.` : `هذه التكلفة لمدة ${t6Args.years} سنوات سوف توفر لك هذا المبلغ.`}
              </div>
            </div>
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
      if (ciArgs.years <= 0) {
        addToast(isEn ? 'Please set investment years to a value greater than 0 first.' : 'يرجى تحديد سنوات الاستثمار بقيمة أكبر من 0 أولاً.', 'warning');
        return;
      }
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
        <div className="glass-panel accent-save" style={{
          padding: '1.5rem',
          background: 'linear-gradient(135deg, rgba(62,207,142,0.05), transparent)'
        }}>
          <h3 className="tooltip-container" style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Flag size={20} /> {isEn ? 'Your Financial Independence (FI) Number & SWR' : 'رقم حريتك واستقلالك المالي (FI) ومعيار السحب الآمن'} <Info size={16} /></span>
            <div className="tooltip-text">{isEn ? 'Calculated utilizing the 4% Safe Withdrawal Rate (SWR) rule: Annual Expenses × 25 gives you the nest egg you need to withdraw 4% annually without depleting the principal.' : 'محسوب بناءً على معيار السحب الآمن 4% (SWR): بضرب مصاريفك السنوية بـ 25، تحصل على رأس المال اللازم لتتمكن من سحب 4% سنوياً للأبد دون أن ينفد.'}</div>
          </h3>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{isEn ? 'Reaching this means work is optional forever.' : 'حين تبلغ هذا الرقم، يصبح العمل اختيارياً وتمتلك كامل وقتك.'}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'FI Target' : 'الرقم المستهدف'}</div><div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(fiNum, currency)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Current NW' : 'ثروتك الحالية'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatCurrency(curNw, currency)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Progress' : 'نسبة الإنجاز'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatPct(fiPct)}</div></div>
            <div><div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{isEn ? 'Savings Rate' : 'معدل ادخارك'}</div><div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{mIncome>0 ? formatPct((mSavings/mIncome)*100) : '-'}</div></div>
          </div>
          <div style={{ 
            height: '14px', 
            background: 'rgba(0, 0, 0, 0.25)', 
            borderRadius: '20px', 
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div style={{ 
              height: '100%', 
              width: `${fiPct}%`, 
              background: 'linear-gradient(90deg, var(--accent-save), #059669)', 
              transition: 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
              borderRadius: '20px'
            }}></div>
          </div>
        </div>

        {/* CI CALC & CHART */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><TrendingUp size={20} /> {isEn ? 'Compound Interest Calculator' : 'حاسبة الفائدة المركبة الذكية'}</h3>
                <button onClick={() => setExcelTip(isEn ? 'Starting 10 years earlier can save you half the savings effort later thanks to the superpower of compound interest.' : 'البدء مبكراً بـ 10 سنوات قد يوفر عليك نصف مجهود الادخار لاحقاً بفضل القوة الخارقة للفائدة المركبة والتراكم الأسي.')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"} aria-label={isEn ? "Show tip" : "عرض النصيحة"}><Info size={20} className="text-accent-make" /></button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Starting Principal (Current Savings)' : 'المبلغ الحالي (رأس المال)'} <Info size={14} /></span>
                    <div className="tooltip-text">{isEn ? 'The amount of money you already have invested right now.' : 'الأموال المتوفرة للاستثمار حالياً لتبدأ بها.'}</div>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input aria-label={isEn ? 'Starting Principal (Current Savings)' : 'المبلغ الحالي (رأس المال)'} type="range" min="0" max="100000" step="500" value={ciArgs.principal} onChange={e=>setCiArgs({...ciArgs, principal: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <FinancialNumberInput aria-label={isEn ? 'Starting Principal (Current Savings)' : 'المبلغ الحالي (رأس المال)'} min="0" value={ciArgs.principal ?? ''} onChange={e=>setCiArgs({...ciArgs, principal: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)', margin: 0 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Monthly Contribution (The Wealth Engine)' : 'الادخار الشهري المستمر (المحرك الأساسي للثروة)'} <Info size={14} /></span>
                      <div className="tooltip-text">{isEn ? 'The fixed amount you plan to add to the account every month.' : 'المبلغ الثابت الذي تلتزم بإيداعه في المحفظة الاستثمارية كل شهر بانتظام.'}</div>
                    </label>
                    <button onClick={handleReverseCalc} style={{ background: 'var(--accent-make)', color: 'var(--text-on-make)', border: 'none', padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Target size={14} /> {isEn ? 'Calculate for me' : 'احسب لي كم أدخر؟'}</span>
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input aria-label={isEn ? 'Monthly Contribution' : 'الادخار الشهري المستمر'} type="range" min="0" max="5000" step="50" value={ciArgs.monthly} onChange={e=>setCiArgs({...ciArgs, monthly: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <FinancialNumberInput aria-label={isEn ? 'Monthly Contribution' : 'الادخار الشهري المستمر'} min="0" value={ciArgs.monthly ?? ''} onChange={e=>setCiArgs({...ciArgs, monthly: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <label className="tooltip-container" style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Annual Return (%)' : 'عائد الاستثمار السنوي (%)'} <Info size={14} /></span>
                    <div className="tooltip-text">{isEn ? 'Estimated average annual growth rate. Historical stock market returns hover around 7-10%.' : 'متوسط نمو الأرباح السنوي. تاريخياً أسواق الأسهم الواسعة تحقق بين 7-10% سنوياً.'}</div>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input aria-label={isEn ? 'Annual Return (%)' : 'عائد الاستثمار السنوي (%)'} type="range" min="0" max="20" step="0.5" value={ciArgs.rate} onChange={e=>setCiArgs({...ciArgs, rate: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <FinancialNumberInput aria-label={isEn ? 'Annual Return (%)' : 'عائد الاستثمار السنوي (%)'} formatAs="number" min="0" max="50" step="0.5" value={ciArgs.rate ?? ''} onChange={e=>setCiArgs({...ciArgs, rate: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <label className="tooltip-container" style={{ fontSize:'0.85rem', color:'var(--text-primary)', margin: 0, fontWeight: 'bold' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{isEn ? 'Reinvest Dividends' : 'إعادة استثمار الأرباح وتراكمها'} <Info size={14} /></span>
                      <div className="tooltip-text">{isEn ? 'Turn this off to see what happens if you withdraw your profits instead of reinvesting them.' : 'أطفئ هذا الخيار لترى أثر سحب الأرباح وعدم تركها تتراكم (الفائدة البسيطة مقابل المركبة).'}</div>
                    </label>
                    <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '40px', height: '22px' }}>
                      <input aria-label={isEn ? 'Reinvest Dividends' : 'إعادة استثمار الأرباح وتراكمها'} type="checkbox" checked={ciArgs.reinvest !== false} onChange={e => setCiArgs({...ciArgs, reinvest: e.target.checked})} style={{ opacity: 0, width: 0, height: 0 }} />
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
                    <input aria-label={isEn ? 'Years to Grow' : 'سنوات الاستثمار'} type="range" min="1" max="60" value={ciArgs.years} onChange={e=>setCiArgs({...ciArgs, years: Number(e.target.value)})} style={{ flex: 1 }}/>
                    <FinancialNumberInput aria-label={isEn ? 'Years to Grow' : 'سنوات الاستثمار'} formatAs="number" min="1" max="60" value={ciArgs.years} onChange={e=>setCiArgs({...ciArgs, years: Number(e.target.value)})} style={{ width:'80px', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'rgba(246,173,85,0.08)', borderRadius: 'var(--radius)', border: '1px solid rgba(246,173,85,0.2)', padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                 <div style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                   {isEn ? 'Your Portfolio Value' : 'قيمة محفظتك النهائية (حسب اختيارك)'}
                 </div>
                 <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-make)', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{formatCurrency(rawFV, currency)}</div>
                 
                 {/* 3. Inflation Factor */}
                 <div style={{
                    fontSize: '0.85rem',
                    lineHeight: '1.4',
                    color: 'var(--text-secondary)',
                    marginTop: '0.25rem',
                    borderInlineStart: '2px solid var(--danger)',
                    paddingInlineStart: '0.5rem'
                  }}>
                   {isEn ? 'Real Purchasing Power (3% Inflation): ' : 'تنبيه التضخم: القوة الشرائية الحقيقية بفرض تضخم 3% هي '}
                   <strong style={{ color: 'var(--text-primary)' }}>{formatCurrency(realFV, currency)}</strong>
                   <div style={{ fontSize: '0.75rem', marginTop: '4px', opacity: 0.8 }}>
                     {isEn ? '* 100K today will not buy the same things in the future.' : '*تم احتساب القيمة بناءً على القوة الشرائية المستقبلية. 100 ألف اليوم لن تشتري نفس الأشياء مستقبلاً.'}
                   </div>
                 </div>

                 {/* 2. Monthly SWR Salary */}
                 <div style={{
                    background: 'rgba(62,207,142,0.1)',
                    padding: '0.75rem',
                    marginTop: '1rem',
                    borderInlineStart: isEn ? '3px solid var(--accent-save)' : 'none',
                    borderInlineEnd: isEn ? 'none' : '3px solid var(--accent-save)',
                    borderStartStartRadius: isEn ? 0 : 'var(--radius-sm)',
                    borderEndStartRadius: isEn ? 0 : 'var(--radius-sm)',
                    borderStartEndRadius: isEn ? 'var(--radius-sm)' : 0,
                    borderEndEndRadius: isEn ? 'var(--radius-sm)' : 0
                  }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{isEn ? 'Expected Monthly Retirement Salary (4% Rule)' : 'الراتب التقاعدي الشهري المتوقع (قاعدة 4%)'}</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(monthlySalary, currency)} <span style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>/ {isEn ? 'mo' : 'شهر'}</span></div>
                 </div>

                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem', fontSize: '0.85rem' }}>
                    <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Total Invested' : 'إجمالي الدفعات'}</div><div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(invested, '')}</div></div>
                    <div><div style={{ color: 'var(--text-muted)' }}>{isEn ? 'Interest Earned' : 'الأرباح التراكمية'}</div><div style={{ fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(interest, '')}</div></div>
                 </div>

                 <button onClick={() => setScenarioA({ fv: rawFV, invested, interest, chartData, name: isEn ? 'Saved Scenario A' : 'السيناريو المحفوظ' })} className="btn btn-secondary" style={{ marginTop: '1.5rem', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
                    <Save size={18} /> {isEn ? 'Save Scenario for Comparison (+)' : 'احفظ كسيناريو للمقارنة (+)'}
                 </button>

                 {scenarioA && (
                   <div className="animate-fade-in-up" style={{ background: 'rgba(255,255,255,0.05)', border: '1px dashed var(--accent-save)', borderRadius: 'var(--radius)', padding: '1rem', marginTop: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h4 style={{ color: 'var(--text-primary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}><Scale size={16} /> {isEn ? 'Scenario Comparison' : 'مقارنة السيناريوهات'}</h4>
                        <button type="button" aria-label={isEn ? 'Close scenario' : 'إغلاق المقارنة'} onClick={() => setScenarioA(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><X size={16} /></button>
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
                     <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><AlertTriangle size={18} /> {isEn ? 'The Cost of Waiting (Decision Lab)' : 'تكلفة التأجيل (مختبر القرارات)'}</span>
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
                   <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Star size={14} /> {isEn ? 'Benchmark: Starting at Age 25' : 'علامة مرجعية: لو بدأت في سن الـ 25'} <Info size={14} /></span>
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
                 <div style={{ fontSize: '0.75rem', color: 'var(--text-on-save)', background: 'var(--accent-save)', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold', marginBottom: '4px', whiteSpace: 'nowrap' }}>{isEn ? 'Age 25' : 'سن 25'}</div>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-save)', border: '3px solid var(--bg-card)', transform: 'translateY(6px)' }}></div>
             </div>
          </div>

        </div>

      </div>
    );
  };

  // --- FEES RENDER ---
  const renderFees = () => {
    const fvETF = fvAnnuity(feeArgs.monthly, feeArgs.rate - feeArgs.etf, feeArgs.years, 12) + fvLump(feeArgs.principal || 0, feeArgs.rate - feeArgs.etf, feeArgs.years);
    const fvMF = fvAnnuity(feeArgs.monthly, feeArgs.rate - feeArgs.mf, feeArgs.years, 12) + fvLump(feeArgs.principal || 0, feeArgs.rate - feeArgs.mf, feeArgs.years);
    const lost = fvETF - fvMF;
    const pctLost = fvETF > 0 ? (lost / fvETF) * 100 : 0;

    return (
      <div className="glass-panel accent-danger" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertTriangle size={20} /> {isEn ? 'The Graveyard of Fees (Mutual Funds vs ETFs)' : 'مقبرة الرسوم (صناديق الاستثمار المشتركة ضد ETF)'}</h3>
          <button onClick={() => setExcelTip(isEn ? 'An extra 2% fee seems small today, but it will confiscate half your future wealth. Always invest in low-cost index funds (ETFs).' : 'رسوم 2% إضافية تبدو صغيرة اليوم، لكنها ستصادر نصف ثروتك المستقبلية. استثمر في صناديق المؤشرات المنخفضة التكلفة (ETFs).')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"} aria-label={isEn ? "Show tip" : "عرض النصيحة"}><Info size={20} className="text-accent-make" /></button>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>{isEn ? 'A simple 2.5% fee doesn\'t sound like much, but thanks to compound interest, it eats more than half your potential wealth. Look at the destruction below.' : 'رسوم 2.5% من مدير الثروات تبدو قليلة وظاهرها غير مؤذٍ، لكن لولا الفائدة المركبة التي ستجعلها تبتلع نصف ثروتك على المدى الطويل.'}</div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Initial Principal' : 'رأس المال الأولي'}</label><FinancialNumberInput aria-label={isEn ? 'Initial Principal' : 'رأس المال الأولي'} min="0" value={feeArgs.principal ?? ''} onChange={e=>setFeeArgs({...feeArgs, principal: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="10000" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Monthly Investment' : 'الاستثمار الشهري'}</label><FinancialNumberInput aria-label={isEn ? 'Monthly Investment' : 'الاستثمار الشهري'} min="0" value={feeArgs.monthly ?? ''} onChange={e=>setFeeArgs({...feeArgs, monthly: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="300" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Gross Return (%)' : 'العائد الكلي قبل الخصم'}</label><FinancialNumberInput aria-label={isEn ? 'Gross Return (%)' : 'العائد الكلي قبل الخصم'} formatAs="number" min="0" max="50" value={feeArgs.rate ?? ''} onChange={e=>setFeeArgs({...feeArgs, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="9.5" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Mutual Fund Fee (%)' : 'رسوم الصندوق التقليدي (%)'}</label><FinancialNumberInput aria-label={isEn ? 'Mutual Fund Fee (%)' : 'رسوم الصندوق التقليدي (%)'} formatAs="number" min="0" max="20" value={feeArgs.mf ?? ''} onChange={e=>setFeeArgs({...feeArgs, mf: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="2.5" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'ETF Fee (%)' : 'رسوم الصندوق المنخفض الـ ETF (%)'}</label><FinancialNumberInput aria-label={isEn ? 'ETF Fee (%)' : 'رسوم الصندوق المنخفض الـ ETF (%)'} formatAs="number" min="0" max="20" value={feeArgs.etf ?? ''} onChange={e=>setFeeArgs({...feeArgs, etf: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px' }} placeholder="0.09" /></div>
            <div><label style={{ fontSize:'0.8rem', color:'var(--text-secondary)' }}>{isEn ? 'Years' : 'السنوات'}: {feeArgs.years}</label><input aria-label={isEn ? 'Years' : 'السنوات'} type="range" min="1" max="60" value={feeArgs.years} onChange={e=>setFeeArgs({...feeArgs, years: Number(e.target.value)})} style={{ width:'100%' }}/></div>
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
              <div style={{ fontSize: '0.85rem', color: 'var(--danger)', textTransform: 'uppercase', fontWeight: 'bold' }}><span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><BadgeDollarSign size={18} /> {isEn ? 'Amount Destroyed by Fees' : 'الثروة التي دمرتها واختطفتها الرسوم'}</span></div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--danger)', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{formatCurrency(lost, currency)}</div>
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
    const loan = Math.max(0, Number(mArgs.price || 0) - Number(mArgs.down || 0));
    const safeTerm = Math.max(0, Number(mArgs.term || 0));
    const pmtFixed = mortgagePayment(loan, mArgs.rate, safeTerm);
    const totalFixed = pmtFixed * 12 * safeTerm;
    const intFixed = Math.max(0, totalFixed - loan);

    const pmtVar = mortgagePayment(loan, mArgs.varRate, safeTerm);
    const totalVar = pmtVar * 12 * safeTerm;
    const intVar = Math.max(0, totalVar - loan);

    return (
      <div className="glass-panel accent-make" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Home size={20} /> {isEn ? 'Mortgage Calculator' : 'حاسبة الرهن العقاري وتكلفة الديون'}</h3>
          <button onClick={() => setExcelTip(isEn ? 'Never let the bank fool you with a low variable rate at first. Always stress-test the worst-case scenario and ensure your mortgage is under 30% of your income.' : 'لا تدع البنك يخدعك بالفائدة المتغيرة المنخفضة في البداية. احسب دائماً السيناريو الأسوأ وتأكد أن قسطك العقاري لا يتجاوز 30% من دخلك.')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"} aria-label={isEn ? "Show tip" : "عرض النصيحة"}><Info size={20} className="text-accent-make" /></button>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>{isEn ? 'Never let your mortgage exceed 2× your pre-tax income. See exactly what the bank takes.' : 'قارن تكلفة الفائدة الحقيقية بين القرض الثابت والمتغير والمخاطر المخفية.'}</div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Home Price' : 'قيمة العقار'}</label><FinancialNumberInput aria-label={isEn ? 'Home Price' : 'قيمة العقار'} min="0" value={mArgs.price ?? ''} onChange={e=>setMArgs({...mArgs, price: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="400000" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Down Payment' : 'الدفعة المقدمة'}</label><FinancialNumberInput aria-label={isEn ? 'Down Payment' : 'الدفعة المقدمة'} min="0" value={mArgs.down ?? ''} onChange={e=>setMArgs({...mArgs, down: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="100000" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Fixed Rate (%)' : 'الفائدة الثابتة (%)'}</label><FinancialNumberInput aria-label={isEn ? 'Fixed Rate (%)' : 'الفائدة الثابتة (%)'} formatAs="number" min="0" max="50" value={mArgs.rate ?? ''} onChange={e=>setMArgs({...mArgs, rate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="5.0" /></div>
             <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Variable Rate Worst-Case (%)' : 'أسوأ سيناريو للفائدة المتغيرة (%)'}</label><FinancialNumberInput aria-label={isEn ? 'Variable Rate Worst-Case (%)' : 'أسوأ سيناريو للفائدة المتغيرة (%)'} formatAs="number" min="0" max="50" value={mArgs.varRate ?? ''} onChange={e=>setMArgs({...mArgs, varRate: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }} placeholder="8.0" /></div>
             <div>
               <label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Loan Term (Years)' : 'مدة القرض (سنوات)'}: {mArgs.term}</label>
               <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                 <input aria-label={isEn ? 'Loan Term (Years)' : 'مدة القرض (سنوات)'} type="range" min="1" max="40" value={mArgs.term} onChange={e=>setMArgs({...mArgs, term: Number(e.target.value)})} style={{ flex: 1 }}/>
                 <FinancialNumberInput aria-label={isEn ? 'Loan Term (Years)' : 'مدة القرض (سنوات)'} formatAs="number" min="1" max="40" value={mArgs.term} onChange={e=>setMArgs({...mArgs, term: Number(e.target.value)})} style={{ width:'70px', padding:'0.4rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color: 'var(--text-primary)' }}/>
               </div>
             </div>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ background: 'rgba(62,207,142,0.05)', border: '1px solid rgba(62,207,142,0.3)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div style={{ color: 'var(--accent-save)', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle size={18} /> {isEn ? 'Fixed Rate Mortgage' : 'التمويل بنسبة ثابتة'}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Monthly':'القسط الشهري'}:</span><strong style={{ color:'var(--accent-save)'}}>{formatCurrency(pmtFixed, currency)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}><span style={{ color: 'var(--text-secondary)'}}>{isEn?'Total Interest':'إجمالي أرباح البنك'}:</span><strong style={{ color:'var(--danger)'}}>{formatCurrency(intFixed, currency)}</strong></div>
            </div>
            
            <div style={{ background: 'rgba(252,129,129,0.05)', border: '1px solid rgba(252,129,129,0.3)', borderRadius: 'var(--radius)', padding: '1.5rem' }}>
              <div style={{ color: 'var(--danger)', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}><AlertTriangle size={18} /> {isEn ? 'Variable Rate Nightmare' : 'كابوس الفائدة المتغيرة'}</div>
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
    const extraPmt = n <= 0 ? 0 : (rPer === 0 ? deficitToCover / n : deficitToCover * rPer / (Math.pow(1 + rPer, n) - 1));

    const riskyPct = Math.max(0, 110 - userAge);
    const safePct = 100 - riskyPct;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ background: 'linear-gradient(135deg, rgba(183,148,244,0.08), rgba(99,179,237,0.06))', padding: '1.5rem', borderRadius: 'var(--radius)', border: '1px solid rgba(183,148,244,0.2)' }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
             <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Target size={20} /> {isEn ? 'Retirement Nest Egg Strategy' : 'استراتيجية التقاعد (Nest Egg)'}</h3>
             <button onClick={() => setExcelTip(isEn ? 'The 300 Rule is just the beginning. Ensure your annual withdrawal rate does not exceed 4% to ensure your money never runs out.' : 'قاعدة الـ 300 هي مجرد بداية. تأكد من أن نسبة سحبك السنوي من ثروتك في التقاعد لا تتجاوز 4% لضمان عدم نفاذ المال أبداً (معيار السحب الآمن).')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }} title={isEn ? "Excel Tip" : "نصيحة الإكسل"} aria-label={isEn ? "Show tip" : "عرض النصيحة"}><Info size={20} className="text-accent-make" /></button>
           </div>
           <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
             
             <div>
                <div><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Monthly Expenses Needed in Retirement' : 'مصاريفك الشهرية التي تحتاجها للتقاعد'}</label><FinancialNumberInput aria-label={isEn ? 'Monthly Expenses Needed in Retirement' : 'مصاريفك الشهرية التي تحتاجها للتقاعد'} min="0" value={rArgs.monthlyNeed ?? ''} onChange={e=>setRArgs({...rArgs, monthlyNeed: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Current Savings Dedicated to Retirement' : 'المدخرات الحالية المخصصة للتقاعد'}</label><FinancialNumberInput aria-label={isEn ? 'Current Savings Dedicated to Retirement' : 'المدخرات الحالية المخصصة للتقاعد'} min="0" value={rArgs.current ?? ''} onChange={e=>setRArgs({...rArgs, current: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Current Monthly Savings' : 'الادخار الشهري الحالي المخصص للتقاعد'}</label><FinancialNumberInput aria-label={isEn ? 'Current Monthly Savings' : 'الادخار الشهري الحالي المخصص للتقاعد'} min="0" value={rArgs.monthlySavings ?? ''} onChange={e=>setRArgs({...rArgs, monthlySavings: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
                <div style={{ marginTop: '0.5rem' }}><label style={{ fontSize:'0.8rem', color:'var(--text-muted)' }}>{isEn ? 'Years Until Retire' : 'السنوات حتى التقاعد'}</label><FinancialNumberInput aria-label={isEn ? 'Years Until Retire' : 'السنوات حتى التقاعد'} formatAs="number" min="0" max="80" value={rArgs.years ?? ''} onChange={e=>setRArgs({...rArgs, years: Number(e.target.value)})} style={{ width:'100%', padding:'0.5rem', background:'var(--bg-input)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', color:'var(--text-primary)' }}/></div>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
               <div className="glass-panel" style={{ padding: '1rem', textAlign: 'center' }}>
                  <div className="tooltip-container" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>{isEn ? 'Nest Egg Needed (300× Rule)' : 'الثروة المستهدفة للتقاعد (قاعدة الـ 300)'} <Info size={14} /></span>
                    <div className="tooltip-text">{isEn ? 'Multiply your monthly retirement expenses by 300. This is the estimated total capital you need to retire safely.' : 'اضرب مصروفك الشهري الذي ترغب به في التقاعد بـ 300 لتحصل على رأس المال التقريبي الكافي لتعيش على عوائده.'}</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(nestEgg, currency, true)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '1rem', fontSize: '0.85rem' }}>
                    <div><div style={{ color: 'var(--text-secondary)' }}>{isEn?'Projected Savings':'ثروتك المتوقعة'}</div><div style={{ color: 'var(--accent-make)', fontWeight: 'bold' }}>{formatCurrency(projectedSavings, '', true)}</div></div>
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

        <div className="glass-panel accent-protect" style={{ padding: '2rem' }}>
           <h4 className="tooltip-container" style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
             <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><TrendingUp size={20} /> {isEn ? 'Portfolio Allocation (110 Minus Age)' : 'توزيع المحفظة (قاعدة 110 ناقص عمرك)'} <Info size={16} /></span>
             <div className="tooltip-text" style={{ bottom: 'auto', top: '100%', marginTop: '8px', zIndex: 100 }}>{isEn ? 'A rule of thumb for asset allocation. 110 minus your age is the percentage of your portfolio you should keep in stocks, and the remainder in safer assets like bonds.' : 'معيار لتوزيع الأصول حسب المخاطرة العمرية. اطرح عمرك من 110، والنتيجة هي نسبة الأسهم (أعلى مخاطرة)، والباقي في الملاذات الآمنة (سندات).'}</div>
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
           <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.75rem' }}>{isEn ? `Based on your age (${userAge}), you should keep ${riskyPct}% in market investments and ${safePct}% in safe havens.` : `بناءً على عمرك (${userAge})، يجب إبقاء ${riskyPct}% مشتغلة في الأسواق و${safePct}% في الملاذات الآمنة.`}</div>
        </div>
      </div>
    );
  };

  // --- RENDERING TABS --- //
  return (
    <ErrorBoundary>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '3rem', textAlign: isEn ? 'left' : 'right' }}>
      
      {/* HEADER SECTION */}
      {/* Static Market Message replacing the Live Ticker requirement */}
      <div style={{ background: 'var(--bg-card)', padding: '1rem', borderRadius: 'var(--radius)', border: '1px solid var(--border)', marginBottom: '1.5rem', textAlign: 'center' }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <TrendingUp size={16} />
          {isEn ? 'Global Market Data & Trading Platform access will be available during active market hours.' : 'بيانات السوق المباشرة ومنصة التداول ستكون متاحة خلال ساعات عمل السوق الرسمية.'}
        </p>
      </div>
      {/* FLUTTER: DIVIDEND_CALENDAR 
          "بما أنك تملك بيانات الصناديق والأسهم، برمج 'تقويماً للتوزيعات' يخبر المستخدم بمواعيد استلام أرباحه النقدية المتوقعة".
      */}
      {/* FLUTTER: TRANSACTION_HISTORY 
          "أضف قسماً لتاريخ العمليات (شراء/بيع) لكل سهم، لتمكين المستخدم من مراجعة أدائه الاستثماري على المدى الطويل".
      */}
      <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--accent-make)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
          <TrendingUp size={36} color="var(--accent-make)" /> {isEn ? 'Make Money & Invest' : 'تنمية الأموال والاستثمار'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>{isEn ? 'The final pillar: making your money work hard for you so you don\'t have to.' : 'الركيزة الأخيرة: اجعل أموالك تعمل وتتضاعف من أجلك. أدوات الاستثمار والمضاعفة الكاملة.'}</p>
      </div>

      <div role="tablist" aria-label={isEn ? 'Investment calculators' : 'حاسبات الاستثمار'} style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-card)', padding: '0.5rem', borderRadius: 'var(--radius)', overflowX: 'auto', border: '1px solid var(--border)' }}>
        <button type="button" role="tab" aria-selected={activeTab === 'tvm'} onClick={() => setActiveTab('tvm')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'tvm' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'tvm' ? 'var(--text-on-make)' : 'var(--text-secondary)', fontWeight: activeTab === 'tvm' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>
          <Clock size={18} /> {isEn ? 'Time Value' : 'القيمة الزمنية'}
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'compound'} onClick={() => setActiveTab('compound')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'compound' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'compound' ? 'var(--text-on-make)' : 'var(--text-secondary)', fontWeight: activeTab === 'compound' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>
          <TrendingUp size={18} /> {isEn ? 'Compound Interest' : 'الفائدة المركبة'}
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'fees'} onClick={() => setActiveTab('fees')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'fees' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'fees' ? 'var(--text-on-make)' : 'var(--text-secondary)', fontWeight: activeTab === 'fees' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>
          <AlertTriangle size={18} /> {isEn ? 'Fee Damage' : 'مقبرة الرسوم'}
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'mortgage'} onClick={() => setActiveTab('mortgage')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'mortgage' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'mortgage' ? 'var(--text-on-make)' : 'var(--text-secondary)', fontWeight: activeTab === 'mortgage' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>
          <Home size={18} /> {isEn ? 'Mortgage' : 'العقار'}
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'retirement'} onClick={() => setActiveTab('retirement')} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', background: activeTab === 'retirement' ? 'var(--accent-make)' : 'transparent', color: activeTab === 'retirement' ? 'var(--text-on-make)' : 'var(--text-secondary)', fontWeight: activeTab === 'retirement' ? 'bold' : 'normal', border: 'none', cursor: 'pointer', flexShrink: 0, transition: '0.2s' }}>
          <Target size={18} /> {isEn ? 'Retirement' : 'خطة التقاعد'}
        </button>
      </div>

      {/* CONTENT */}
      {activeTab === 'tvm' && renderTVM()}
      {activeTab === 'compound' && renderCompound()}
      {activeTab === 'fees' && renderFees()}
      {activeTab === 'mortgage' && renderMortgage()}
      {activeTab === 'retirement' && renderRetirement()}

      {/* EXCEL TIP MODAL */}
      {excelTip && (
        <div role="presentation" onKeyDown={(e) => { if (e.key === 'Escape') setExcelTip(null); }} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={() => setExcelTip(null)}>
          <div role="dialog" aria-modal="true" aria-label={isEn ? 'Excel Pro Tip' : 'نصيحة ذهبية من الإكسل'} className="animate-fade-in-up" style={{ background: 'var(--bg-card)', padding: '2rem', borderRadius: 'var(--radius)', border: '1px solid var(--accent-make)', maxWidth: '400px', width: '100%', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', textShadow: '0 0 20px rgba(246,173,85,0.4)', color: 'var(--accent-make)' }}><Info size={48} /></div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>{isEn ? 'Excel Pro Tip' : 'نصيحة ذهبية من الإكسل'}</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '2rem', fontSize: '0.95rem' }}>{excelTip}</p>
            <button onClick={() => setExcelTip(null)} className="btn btn-primary" style={{ width: '100%', background: 'var(--accent-make)', color: 'var(--text-on-make)', fontWeight: 'bold' }}>{isEn ? 'Got it!' : 'وصلت الفكرة!'}</button>
          </div>
        </div>
      )}

      </div>
    </ErrorBoundary>
  );
}
