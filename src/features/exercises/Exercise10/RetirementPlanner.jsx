import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import React, { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { fvLump, fvAnnuity, pmtForFV, formatCurrency } from '@/shared/lib/utils/financeMath';
import GrowthChart, { LegendItem } from '@/shared/ui/GrowthChart';
import { Target, CheckCircle2, PieChart } from 'lucide-react';

export default function RetirementPlanner() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const settings = financialData?.settings || {};
  const data = financialData?.retirement || {};
  const expData = financialData?.exercise3 || {};
  const bsData = financialData?.balanceSheet || {};
  const isDemo = isDemoUser(settings.firstName);

  // Prefill baseline (valid adult defaults 30 / 60 when unset or 0)
  const currentAge = Number(settings.age) >= 18 ? Number(settings.age) : 30;
  const retireAge = Number(settings.retirementAge) >= 40 ? Number(settings.retirementAge) : 60;
  const yrsToRetire = Math.max(0, retireAge - currentAge);
  const mExp = expData.totalExpenses || settings.monthlyExpenses || 0;
  const defaultRetExp = isDemo ? Math.round(mExp * 0.75) : 0; // 75% rule

  const resolvedSettingsReturn =
    settings.investReturn !== undefined && settings.investReturn !== null && settings.investReturn !== ''
      ? Number(settings.investReturn)
      : 8;

  // Try to find retirement assets if available
  const currentRetirementSavings =
    Number(bsData.assets?.ret_acct || bsData.assets?.retirement || 0) +
    Number(bsData.assets?.inv_acct || bsData.assets?.stocks || 0);

  const [expNeeded, setExpNeeded] = useState(data.monthlyExp !== undefined ? data.monthlyExp : defaultRetExp);
  const [returnRate, setReturnRate] = useState(
    data.userEditedReturn && data.returnRate !== undefined ? data.returnRate : resolvedSettingsReturn
  );
  const [userEditedReturn, setUserEditedReturn] = useState(Boolean(data.userEditedReturn));
  const [years, setYears] = useState(
    data.userEditedYears && data.years !== undefined ? data.years : yrsToRetire
  );
  const [userEditedYears, setUserEditedYears] = useState(Boolean(data.userEditedYears));
  const [taxRate, setTaxRate] = useState(data.taxRate !== undefined ? data.taxRate : (isDemo ? 25 : 0));
  const [currentSavings, setCurrentSavings] = useState(data.currentSavings !== undefined ? data.currentSavings : currentRetirementSavings);
  const [inflation, setInflation] = useState(data.inflation !== undefined ? data.inflation : (isDemo ? 3 : 0));

  useEffect(() => {
    if (!userEditedReturn) {
      setReturnRate(resolvedSettingsReturn);
    }
  }, [resolvedSettingsReturn, userEditedReturn]);

  useEffect(() => {
    if (!userEditedYears) {
      setYears(yrsToRetire);
    }
  }, [yrsToRetire, userEditedYears]);

  useEffect(() => {
    updateExerciseData('retirement', {
      monthlyExp: expNeeded,
      returnRate,
      userEditedReturn,
      years,
      userEditedYears,
      taxRate,
      currentSavings,
      inflation
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expNeeded, returnRate, userEditedReturn, years, userEditedYears, taxRate, currentSavings, inflation]);

  // Calculations
  const adjMonthly = expNeeded * Math.pow(1 + inflation / 100, years);
  const nestEgg = adjMonthly * 300; // 300x multiplier (4% rule/12)
  const curSavFV = fvLump(currentSavings, returnRate, years);
  const remaining = Math.max(0, nestEgg - curSavFV);
  const monthly = pmtForFV(remaining, returnRate, years, 12);
  const daily = monthly / 30;
  const progress = nestEgg > 0 ? Math.min(100, (curSavFV / nestEgg) * 100) : 0;

  // Chart
  const chartPts = [];
  const step = Math.max(1, Math.floor(years / 10));
  for (let y = step; y <= years; y += step) {
    const proj = fvLump(currentSavings, returnRate, y) + fvAnnuity(monthly, returnRate, y, 12);
    chartPts.push({ value: proj, color: proj >= nestEgg ? 'var(--accent-save)' : 'var(--accent-make)', label: `${y}y` });
  }

  // 110 Rule Allocation
  const riskyPct = Math.max(0, 110 - currentAge);
  const safePct = 100 - riskyPct;

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', background: 'rgba(183, 148, 244, 0.05)', borderColor: 'rgba(183, 148, 244, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}><Target size={32} color="var(--text-secondary)" /></div>
        <div>
          <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginBottom: '0.5rem', lineHeight: 1.6 }}>
            {isEn ? '"You need about 75% of your current annual expenses to retire comfortably. Use the 300× monthly multiplier: if you need $3,000/month, you need $900,000 saved. Start now and thank your younger self later."' : '"ستحتاج في مرحلة التقاعد إلى ما يقارب 75% من قيمة مصاريفك الحالية. ولحساب إجمالي الثروة المطلوبة استخدم قاعدة الـ 300 ضعف: إن كنت تحتاج ألف دينار شهرياً، فعش التقاعد يجب أن يكون 300 ألف."'}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>- {isEn ? 'Course · Exercise #10 · Retirement Needs Calculator' : 'الدورة · تمرين #10 · حاسبة احتياجات سن التقاعد'}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Current Age' : 'عمرك الحالي'}</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{currentAge}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Retirement Age' : 'سن التقاعد المستهدف'}</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{retireAge}</div>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Years to Retire' : 'السنوات المتبقية'}</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{yrsToRetire}</div>
        </div>
      </div>

      <div className="glass-panel accent-make" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Target size={24} /> {isEn ? 'Exercise #10: How Much Do You Need to Retire?' : 'تمرين #10: ما هو حجم الثروة (عش التقاعد) لتحقيق الهدف؟'}</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {isEn ? 'Pre-filled from your Settings profile and Income Statement. Uses the 300× monthly multiplier and accounts for inflation.' : 'مملوءة بناءً على قائمة الدخل الخاصة بك. تستخدم قاعدة الـ 300 ضعف الشهري لتحديد الثروة المستهدفة بناءً على التضخم المتوقع.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <label className="input-label">{isEn ? 'Monthly Expenses Needed (Retirement)' : 'حاجتك من المصاريف الشهرية وقت التقاعد'}</label>
            <FinancialNumberInput min={0} max={9999999} className="input-field" value={expNeeded} onChange={e => setExpNeeded(Number(e.target.value))} />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{isEn ? 'Rule of thumb: 75% of current expenses' : 'القاعدة: 75% من مصاريفك الشهرية الحالية'}</div>
          </div>
          <div>
            <label className="input-label">{isEn ? 'Annual Investment Return (%)' : 'عائد المحفظة السنوي (%)'}</label>
            <FinancialNumberInput min={0} max={30} formatAs="number" step="0.5" className="input-field" value={returnRate} onChange={e => { setUserEditedReturn(true); setReturnRate(Number(e.target.value)); }} />
          </div>
          <div>
            <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{isEn ? 'Years Until Retire' : 'السنوات للوصول'}</span>
              <span style={{ color: 'var(--accent-make)' }}>{years}</span>
            </label>
            <input type="range" min="0" max="60" value={years} onChange={e => { setUserEditedYears(true); setYears(Number(e.target.value)); }} style={{ width: '100%' }} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Current Retirement Savings' : 'رصيد المدخرات والأسهم الحالي'}</label>
            <FinancialNumberInput min={0} max={99999999} className="input-field" value={currentSavings} onChange={e => setCurrentSavings(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Inflation Rate Assumption (%)' : 'معدل التضخم السنوي المحتمل (%)'}</label>
            <FinancialNumberInput min={0} max={30} formatAs="number" step="0.5" className="input-field" value={inflation} onChange={e => setInflation(Number(e.target.value))} />
          </div>
          <div>
            <label className="input-label">{isEn ? 'Estimated Tax Rate on Withdrawals (%)' : 'نسبة الضريبة (أو الزكاة) على التدفقات (%)'}</label>
            <FinancialNumberInput min={0} max={100} formatAs="number" className="input-field" value={taxRate} onChange={e => setTaxRate(Number(e.target.value))} />
          </div>
        </div>

        <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '1.5rem', border: '1px solid var(--glass-border)', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Retirement Nest Egg Needed (300× Monthly Multiplier)' : 'إجمالي (عش التقاعد) الاستثماري المطلوب لتغطيتك (قاعدة الـ 300)'}</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-make)', marginTop: '0.5rem' }}>{formatCurrency(nestEgg, settings.currencySymbol)}</div>
          
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem', marginBottom: '1.5rem' }}>
            {isEn ? `Adjusted for ${inflation}% inflation over ${years} years, your future monthly need is ${formatCurrency(adjMonthly, '')}/month.` : `بعد احتساب تآكل القوة الشرائية بسبب التضخم (${inflation}%) لـ ${years} سنة، فمصاريفك المستقبلية الموازية لقيمتها اليوم هي ${formatCurrency(adjMonthly, '')}/شهر.`}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Monthly Savings Needed' : 'المتطلب الشهري لتصله'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{formatCurrency(monthly, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Daily Savings Needed' : 'المتطلب اليومي'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--accent-save)' }}>{formatCurrency(daily, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Already Saved Growth' : 'نمو رصيدك الحالي'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{formatCurrency(curSavFV, settings.currencySymbol)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? 'Still Need to Reach' : 'الفجوة المتبقية'}</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{formatCurrency(remaining, settings.currencySymbol)}</div>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            <span>{isEn ? 'Progress toward retirement nest egg' : 'مدى اقترابك من عش التقاعد المستهدف'}</span>
            <span style={{ color: 'var(--accent-save)', fontWeight: 'bold' }}>{progress.toFixed(1)}%</span>
          </div>
          <div style={{ 
            height: '14px', 
            background: 'rgba(0, 0, 0, 0.25)', 
            borderRadius: '20px', 
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.05)'
          }}>
            <div style={{ 
              width: `${progress}%`, 
              height: '100%', 
              background: progress >= 100 
                ? 'linear-gradient(90deg, var(--accent-save), #059669)' 
                : progress >= 50 
                  ? 'linear-gradient(90deg, var(--accent-make), #d97706)' 
                  : 'linear-gradient(90deg, var(--accent-protect), #2563eb)', 
              transition: 'width 0.6s ease',
              borderRadius: '20px'
            }}></div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {progress >= 100 ? (isEn ? <span style={{display: 'flex', alignItems: 'center', gap: '0.2rem'}}><CheckCircle2 size={14} /> You have already accumulated enough! Your current savings will cover the nest egg.</span> : <span style={{display: 'flex', alignItems: 'center', gap: '0.2rem'}}><CheckCircle2 size={14} /> أحسنت! مدخراتك الفائقة لوحدها قادرة على النمو لتغطيتك بلا أي تدخل إضافي!</span>) : (isEn ? `You need to save ${formatCurrency(monthly, '')}/month (${formatCurrency(daily, '')}/day) to reach your goal.` : `أنت بحاجة للإلتزام واقتطاع ${formatCurrency(monthly, '')}/شهرياً لتحقق خطتك للنجاه.`)}
          </div>
        </div>

        <GrowthChart data={chartPts} maxVal={Math.max(nestEgg, chartPts[chartPts.length-1]?.value || 0)}>
          <LegendItem color="var(--accent-make)" label={isEn ? "Projected Wealth" : "ثروتك المستقبلية المتوقعة"}  wrapperStyle={{ fontSize: 12, whiteSpace: 'normal', overflowWrap: 'break-word' }} layout="horizontal" />
          <LegendItem color="var(--accent-save)" label={isEn ? "Goal Surpassed" : "بلوغ الهدف وتجاوزه"}  wrapperStyle={{ fontSize: 12, whiteSpace: 'normal', overflowWrap: 'break-word' }} layout="horizontal" />
        </GrowthChart>
      </div>

      <div className="glass-panel accent-protect" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><PieChart size={24} /> {isEn ? 'Portfolio Allocation: 110 Minus Your Age Rule' : 'توزيع الأصول: خطة استراتيجية (110 - عمرك)'}</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {isEn ? 'From the course: take 110 minus your current age. That is the % to keep in higher-risk investments (stocks, ETFs). The rest goes in lower-risk.' : 'خطة الدورة المعتمدة: قاعدة مئة وعشرة ناقص عمرك، استقطع هذه النسبة لتوجيهها لأصول المخاطرة العالية (نمو)، والمتبقي للسندات والأصول الثابتة قليلة الخطر.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem' }}>
          <div style={{ padding: '1.5rem', background: 'rgba(246, 173, 85, 0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(246, 173, 85, 0.2)' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Higher Risk / Growth (Stocks / ETFs)' : 'أصول نمو عالية المخاطرة (كالأسهم و ETFs)'}</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-make)' }}>{riskyPct}%</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>{isEn ? `110 − ${currentAge} = ${riskyPct}%` : `(110 - ${currentAge} = ${riskyPct}%)`}</div>
          </div>
          <div style={{ padding: '1.5rem', background: 'rgba(99, 179, 237, 0.05)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(99, 179, 237, 0.2)' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{isEn ? 'Lower Risk / Income (Bonds / Cash)' : 'أصول دخل ثابت قليلة الخطر (كالسندات)'}</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-protect)' }}>{safePct}%</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.3rem' }}>{isEn ? 'Rebalance every 3 years' : 'أعد موازنة حيازتك كل 3 سنوات'}</div>
          </div>
        </div>
      </div>

    </div>
  );
}
