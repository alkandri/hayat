import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { Activity, Shield, CheckCircle2, AlertTriangle } from 'lucide-react';

function RiskGauge({ title, value, unit = '%', idealText, warningText, description, isHigherBetter, threshold, isEn }) {
  // Determine if the current value is good based on the threshold rule
  const isGood = isHigherBetter ? value >= threshold : value <= threshold;
  
  // Calculate fill percentage strictly between 0 and 100 for proper visual
  let fillPct = Math.min(Math.max(value, 0), 100);
  
  // If the logic is "lower is better" (like debt), and value is huge (e.g. 200%), we just max out the bar
  if (!isHigherBetter && value > 100) fillPct = 100;

  return (
    <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: `1px solid ${isGood ? 'var(--accent-green)' : 'var(--accent-red)'}`, marginBottom: '2rem', transition: 'all 0.3s' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.4rem', color: 'var(--text-primary)' }}>{title}</h3>
        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: isGood ? 'var(--accent-green)' : 'var(--accent-red)' }}>
          {value.toFixed(1)}{unit}
        </div>
      </div>
      
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>{description}</p>

      {/* The Visual Gauge */}
      <div style={{ position: 'relative', height: '20px', background: 'var(--glass-bg)', borderRadius: '10px', overflow: 'hidden', marginBottom: '1rem' }}>
        <div style={{
          position: 'absolute', top: 0, bottom: 0, left: 0,
          width: `${fillPct}%`,
          background: isGood ? 'var(--accent-green)' : 'var(--accent-red)',
          transition: 'width 1s ease-in-out'
        }}></div>
        {/* Threshold Line */}
        <div style={{
          position: 'absolute', top: 0, bottom: 0, left: `${threshold}%`,
          width: '3px', background: 'var(--text-primary)', zIndex: 10,
          boxShadow: '0 0 5px rgba(0,0,0,0.5)'
        }} title={isEn ? `Target Threshold: ${threshold}%` : `النسبة المستهدفة: ${threshold}%`}></div>
      </div>

      <div style={{ padding: '1rem', background: isGood ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
        <span style={{ color: isGood ? 'var(--accent-green)' : 'var(--accent-red)', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {isGood ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          {isGood ? idealText : warningText}
        </span>
      </div>
    </div>
  );
}

import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function BSAnalytics() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const bs = financialData?.balanceSheet || { assets: {}, liabilities: {} };
  const budget = financialData?.budget || { current: {} };
  
  const initialRisk = financialData?.riskManagement || { lifeInsurancePayout: 0 };
  const initialPayout = Number(initialRisk.lifeInsurancePayout);
  const [lifeInsurance, setLifeInsurance] = useState(initialPayout === 0 ? '' : initialPayout);

  // Auto save life insurance
  useEffect(() => {
    updateExerciseData('riskManagement', { lifeInsurancePayout: Number(lifeInsurance) });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lifeInsurance]);

  const handleInsuranceChange = (e) => {
    const raw = e.target.value.replace(/^0+/, ''); // إزالة الأصفار البادئة
    const parsed = raw === '' ? '' : Number(raw);
    if (raw === '' || (!isNaN(parsed) && parsed >= 0)) {
      setLifeInsurance(parsed);
    }
  };

  // Calculate Balance Sheet Aggregates
  const storeDebts = useFinanceStore(state => state.debts);
  const storePortfolio = useFinanceStore(state => state.portfolio);
  const unifiedMetrics = selectMetrics(financialData, 1, { debts: storeDebts, portfolio: storePortfolio });
  const totalAssets = unifiedMetrics.totalAssets;
  const totalLiabilities = unifiedMetrics.totalLiab;
  const netWorth = totalAssets - totalLiabilities;

  // Calculate Income Statement Expenses
  const monthlyExpenses = 
    (budget.current.rent || 0) + 
    (budget.current.utilities || 0) + 
    (budget.current.food || 0) + 
    (budget.current.entertainment || 0) + 
    (budget.current.debt || 0);
  const effectiveMonthlyExpenses = unifiedMetrics.mExpenses > 0 ? unifiedMetrics.mExpenses : monthlyExpenses;
  const annualExpenses = effectiveMonthlyExpenses * 12;

  // Exercise 8 KPIs
  const solvencyRatio = totalAssets > 0 ? (netWorth / totalAssets) * 100 : 0;
  const debtToEquityRatio = netWorth !== 0 ? (totalLiabilities / netWorth) * 100 : 0;
  const debtToAssetsRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;

  // Exercise 9 KPIs (Cross Analytics)
  const lostJobRatio = annualExpenses > 0 ? (netWorth / annualExpenses) : 0;
  const familySafetyRatio = annualExpenses > 0 ? ((Number(lifeInsurance) + netWorth) / annualExpenses) : 0;

  if (totalAssets === 0 && totalLiabilities === 0) {
    return (
      <div className="center-content">
        <div className="animate-fade-in-up" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <h2>{isEn ? 'Please fill out Assets and Liabilities in the Balance Sheet first to view analytics.' : 'يرجى تعبئة الأصول والخصوم في قسم (المركز المالي) أولاً لكي نعمل على تحليلها.'}</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}><Activity size={36} /> {isEn ? 'Net Worth Analytics' : 'تحليل قوة المركز المالي'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn ? 'We use banking rules to assess your ability to withstand financial shocks based on your entries.' : 'نستخدم هنا القواعد المصرفية لتقييم قدرتك على تحمل الصدامات المالية وتحليل نسبة الديون بناءً على مدخلاتك.'}
          </p>
        </header>

        <RiskGauge 
          title={isEn ? "Solvency Ratio" : "نسبة الملاءة المالية (Solvency Ratio)"}
          value={solvencyRatio}
          threshold={50}
          isHigherBetter={true}
          description={isEn ? "Measures your ability to survive if your asset prices crash. (Net Worth / Total Assets)." : "تقيس هذه النسبة قدرتك على النجاة إذا انهارت أسعار أصولك. (يتم حسابها بقسمة صافي الثروة على إجمالي الأصول)."}
          idealText={isEn ? `Excellent! If markets crash by ${solvencyRatio.toFixed(1)}%, you can still cover your debts without bankruptcy.` : `نسبة ممتازة! إذا انهارت أسواق المال والعقار بمقدار ${solvencyRatio.toFixed(1)}% فإنك ستظل قادراً على تغطية ديونك ولن تفلس.`}
          warningText={isEn ? `You are on the edge! A ${solvencyRatio.toFixed(1)}% drop in asset prices will drown you in debt. Try to raise this above 50%.` : `أنت على الحافة! إذا انخفضت أسعار أصولك بمقدار ${solvencyRatio.toFixed(1)}% فقط، ستغرق في الديون. يجب العمل على رفع هذه النسبة فوق 50%.`}
          isEn={isEn}
        />

        <RiskGauge 
          title={isEn ? "Debt to Assets Ratio" : "نسبة الدين إلى الأصول (Debt to Assets)"}
          value={debtToAssetsRatio}
          threshold={50}
          isHigherBetter={false}
          description={isEn ? "Indicates what percentage of your assets is financed by debt. (Total Debt / Total Assets)." : "تشير إلى نسبة الممتلكات التي تم تمويلها بالاستدانة. (تُحسب بقسمة إجمالي الديون على إجمالي الأصول)."}
          idealText={isEn ? "Excellent! Your debts are a very safe percentage of your assets (under 50%). You own the lion's share of your wealth." : "ممتاز! ديونك تمثل نسبة آمنة جداً من ممتلكاتك (أقل من 50%)، مما يعني أن لك حصة الأسد من أصولك ولست رهينة للمقرضين."}
          warningText={isEn ? "Warning! Debts consume more than half of your assets. The bank owns more of your assets than you do." : "انتبه! ديونك تأكل أكثر من نصف ممتلكاتك. أي أن البنك أو المقرضين يملكون أكثر مما تملكه أنت حالياً من هذه الأصول."}
          isEn={isEn}
        />

        <RiskGauge 
          title={isEn ? "Debt to Equity Ratio" : "نسبة الدين إلى حقوق الملكية (Debt to Equity)"}
          value={debtToEquityRatio}
          threshold={100} 
          isHigherBetter={false}
          description={isEn ? "Shows how much you rely on debt to fund your life. The higher it is, the higher your financial risk. (Total Debt / Net Worth)." : "توضح مدى اعتمادك على الديون لتمويل حياتك، كلما ارتفعت كلما زاد الخطر المالي. (تحسب بقسمة ديونك على صافي ثروتك)."}
          idealText={isEn ? "Debt risk is completely under control. Your net worth can easily absorb your debts." : "خطر الديون تحت السيطرة تماماً. ثروتك الصافية قادرة على ابتلاع ديونك، وأنت في وضع آمن."}
          warningText={isEn ? "Your debts far exceed your net worth! If you're young, this might be normal, but as you age, it's a massive risk." : "ديونك أعلى من ثروتك الصافية بكثير! إذا كنت طالباً أو في بداية العشرينات فهذا طبيعي، ولكن مع التقدم في العمر يعد هذا خطراً ساحقاً على حريتك المالية."}
          isEn={isEn}
        />

        {/* Phase 10: Exercise 9 Emergency Cross Analytics */}
        <div style={{ marginTop: '5rem', paddingTop: '3rem', borderTop: '2px dashed var(--glass-border)' }}>
          <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}><Shield size={36} /> {isEn ? 'Emergency & Family Protection' : 'خطة الطوارئ وحماية العائلة'}</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
              {isEn ? 'Stress test! We link your annual expenses to your assets to see how long you can survive without income.' : 'اختبار الصدمات! سنقوم هنا بربط "مصروفاتك السنوية" مع "ممتلكاتك" لمعرفة كم سنة تستطيع أنت وعائلتك النجاة في حال توقف الدخل.'}
            </p>
          </header>

          <RiskGauge 
            title={isEn ? "Lost Job Ratio" : "مؤشر الصمود عند فقدان الوظيفة (Lost Job Ratio)"}
            value={lostJobRatio}
            unit={isEn ? " yr" : " سنة"}
            threshold={1}
            isHigherBetter={true}
            description={isEn ? "If you lose your job today, how many years can you sustain your current expenses using your net worth? (Goal: 1+ year)." : "لو فُصلت من عملك اليوم وتوقف دخلك تماماً، كم سنة يمكنك الاستمرار في دفع مصروفاتك الحالية بالاعتماد على أسعار أصولك الكلية؟ (الهدف: سنة أو أكثر)."}
            idealText={isEn ? `Great! You have enough wealth to cover expenses for ${lostJobRatio.toFixed(1)} years without working. That's true freedom!` : `وضعك ممتاز! لديك ما يكفي من الثروة لتغطية نفقاتك لمدة ${lostJobRatio.toFixed(1)} سنة دون الحاجة للعمل. هذا يمثل أقصى درجات الحرية والمناورة في الحياة!`}
            warningText={isEn ? `You are in cash flow danger zone. You can only survive for ${(lostJobRatio*12).toFixed(0)} months if your income stops! Focus heavily on liquidity.` : `أنت في منطقة خطر التدفق النقدي. لا تستطيع النجاة لأكثر من ${(lostJobRatio*12).toFixed(0)} شهر فقط لو توقف راتبك! ركز بشدة على زيادة الملاءة المالية.`}
            isEn={isEn}
          />

          <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--accent-gold)', marginBottom: '2rem', textAlign: 'center' }}>
            <label style={{ display: 'block', marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 'bold' }}>
              {isEn ? 'If you have dependents, enter your Life Insurance policy payout value:' : 'لو كنت متزوجاً ولك أطفال، أدخل قيمة (بوليصة التأمين على الحياة) التي تملكها:'}
            </label>
            <FinancialNumberInput step="1000"
              className="input-field" 
              style={{ fontSize: '1.5rem', textAlign: 'center', maxWidth: '300px', borderColor: lifeInsurance > 0 ? 'var(--accent-green)' : 'var(--glass-border)' }}
              placeholder={isEn ? "e.g., 50000" : "مثال: 50,000 د.ك"}
              value={lifeInsurance} 
              onChange={handleInsuranceChange}
              onFocus={e => e.target.select()}
            />
            <p style={{ marginTop: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {isEn ? 'Life insurance is vital to protect your dependents. Leave empty if single/no dependents.' : 'التأمين على الحياة ضرورة لحماية أيتامك لكي لا ينهار مستواهم المعيشي. اترك الحقل فارغاً إذا كنت أعزباً.'}
            </p>
          </div>

          <RiskGauge 
            title={isEn ? "Family Insurance Ratio" : "مؤشر الأمان العائلي (Family Insurance Ratio)"}
            value={familySafetyRatio}
            unit={isEn ? " yr" : " سنة"}
            threshold={10} 
            isHigherBetter={true}
            description={isEn ? "In case of your passing, how many years can your family maintain their standard of living based on your (Insurance + Net Worth)? (Goal: 10 years)." : "في حال وفاتك لا سمح الله، كم سنة ستستطيع عائلتك أن تعيش في نفس المستوى المعيشي بالاعتماد على (مبلغ التأمين على الحياة + صافي ثروتك الموروثة)؟ (الهدف: 10 سنوات)."}
            idealText={isEn ? `Your family is totally safe! You've secured their future for ${familySafetyRatio.toFixed(1)} years after you're gone.` : `عائلتك في أمان تام! لقد أمّنت مستقبلهم المالي لمدة ${familySafetyRatio.toFixed(1)} سنة قادمة حتى يتمكنوا من الوقوف على أرجلهم من بعدك.`}
            warningText={isEn ? `Your family is under-insured. Wealth + Insurance only covers ${familySafetyRatio.toFixed(1)} years of expenses. Strongly consider upping your insurance.` : `مستقبل عائلتك المالي غير محمي بشكل كافٍ. أموالك والتأمين يغطي مصاريفهم لمدة ${familySafetyRatio.toFixed(1)} سنة فقط من بعدك. فكر جدياً في زيادة تأمينك.`}
            isEn={isEn}
          />

        </div>

      </div>
    </div>
  );
}
