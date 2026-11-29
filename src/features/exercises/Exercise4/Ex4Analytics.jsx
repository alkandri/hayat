import React, { useState } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { KpiCardGrid } from '@/components/KpiCardGrid';
import { Activity, CircleDollarSign, Home, CreditCard, Star, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

const MetricGauge = ({ title, currentVal, targetVal, threshold, textGood, textBad, textNeutral, invertIdeal = false, hasData = true, isEn }) => {
  const signedMargin = invertIdeal ? (threshold - currentVal) : (currentVal - threshold);
  const currentTone = hasData ? toneForAmount(signedMargin) : 'neutral';
  const currentToneClass = FINANCE_TONE_CLASSES[currentTone];
  const currentToneColor = currentTone === 'emerald'
    ? 'var(--accent-save)'
    : currentTone === 'rose'
      ? 'var(--danger)'
      : 'var(--text-muted)';

  const isCurrentGood = currentTone === 'emerald';
  const isTargetGood = invertIdeal ? targetVal <= threshold : targetVal >= threshold;
  const clampedBarWidth = hasData ? Math.max(0, Math.min(currentVal, 100)) : 0;

  return (
    <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)', marginBottom: '2rem' }}>
      <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>{title}</h3>
      
      <div style={{ position: 'relative', width: '100%', height: '1.5rem', background: 'rgba(0,0,0,0.05)', borderRadius: '1rem', overflow: 'hidden', marginBottom: '1rem' }}>
        <div style={{ 
          position: 'absolute', top: 0, bottom: 0, left: 0, 
          width: `${Math.min(targetVal, 100)}%`, 
          background: 'var(--accent-save)', opacity: 0.25,
          transition: 'width 1s ease-out'
        }}></div>

        <div style={{ 
          position: 'absolute', top: 0, bottom: 0, left: 0, 
          width: `${clampedBarWidth}%`, 
          background: currentToneColor,
          transition: 'width 1s ease-out'
        }}></div>

        <div style={{ 
          position: 'absolute', top: '-5px', bottom: '-5px', 
          left: `${Math.max(0, Math.min(threshold, 100))}%`, 
          width: '3px', background: 'var(--accent-gold)', zIndex: 10,
          boxShadow: '0 0 5px rgba(0,0,0,0.5)'
        }} title={`الحد الذهبي: ${threshold}%`}></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', fontSize: '0.9rem', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: currentToneColor }}></span>
          <span className={currentToneClass} style={{ color: currentToneColor }}>
            {isEn ? 'Current Status:' : 'الوضع الحالي:'}{' '}
            <strong
              dir="ltr"
              data-testid="kpi-current-status"
              className={currentToneClass}
              style={{ color: currentToneColor }}
            >
              {currentVal.toFixed(1)}%
            </strong>
          </span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.5)' }}></span>
          <span style={{ color: isTargetGood ? 'var(--accent-save)' : 'var(--text-secondary)' }}>
            {isEn ? 'Target Goal:' : 'الهدف المخطط:'}{' '}
            <strong dir="ltr" style={{ color: isTargetGood ? 'var(--accent-save)' : 'var(--text-secondary)' }}>
              {targetVal.toFixed(1)}%
            </strong>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '4px', height: '12px', background: 'var(--accent-gold)' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>{isEn ? (invertIdeal ? 'Global Limit:' : 'Global Minimum:') : (invertIdeal ? 'الحد العالمي:' : 'الحد الأدنى العالمي:') } <strong dir="ltr" style={{ color: 'var(--accent-gold)' }}>{threshold.toFixed(1)}%</strong></span>
        </div>
      </div>

      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        {!hasData ? (
          <span className="finance-neutral" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Info size={18} /> {textNeutral || (isEn ? 'Enter your income and expenses in the Budget Editor to evaluate this indicator.' : 'أدخل بيانات الدخل والمصروفات في قائمة الدخل لاحتساب وتقييم هذا المؤشر.')}
          </span>
        ) : isCurrentGood ? (
           <span className="finance-emerald" style={{ color: 'var(--accent-save)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <CheckCircle2 size={18} /> {textGood}
           </span>
        ) : (
           <span className="finance-rose" style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <AlertTriangle size={18} /> {textBad}
           </span>
        )}
      </div>
    </div>
  );
};

export default function Ex4Analytics() {
  const { financialData, updateExerciseData, privacyMode } = useFinanceData() || {};
  const { lang } = useLanguage() || {};
  const isEn = lang === 'en';
  const currency = financialData?.settings?.currencySymbol || 'KWD';

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newKpi, setNewKpi] = useState({
    title: '', mode: 'linked', linkedCategory: 'food', manualCurrent: '', targetVal: '', invertIdeal: true
  });

  const dExp = financialData?.incomeStatement?.expenses || {};
  const cSum = (sec) => (financialData?.incomeStatement?.custom?.[sec] || []).reduce((s, i) => s + Math.max(0, Number(i.value) || 0), 0);
  const getExpVal = (k) => Math.max(0, Number(dExp[`${k}_current`] ?? dExp[k]) || 0);

  const storeDebts = useFinanceStore(state => state.debts) || [];
  const storePortfolio = useFinanceStore(state => state.portfolio) || [];
  const sharedMetrics = selectMetrics(financialData, 1, { debts: storeDebts, portfolio: storePortfolio });

  const currentIncome = sharedMetrics.mIncome || 0;
  const houseExp = sharedMetrics.houseExp || 0;
  const debtExp = sharedMetrics.debtExp || 0;
  const foodExp = sharedMetrics.foodExp || 0;
  const taxExp = sharedMetrics.taxSum || 0;
  const carExp = getExpVal('carPmt') + getExpVal('car_pmt') + getExpVal('carIns') + getExpVal('car_ins') + getExpVal('carMaint') + getExpVal('car_maint') + getExpVal('gas') + getExpVal('parking') + getExpVal('transit') + getExpVal('transportOther') + cSum('expCar');
  const otherExp = getExpVal('daycare') + getExpVal('mobile') + getExpVal('hobbies') + getExpVal('clothing') + getExpVal('healthIns') + getExpVal('gym') + getExpVal('pharmacy') + getExpVal('otherExp1') + cSum('expOther');

  const hasFinancialData = (sharedMetrics.rawIncome || 0) > 0 || currentIncome > 0 || (sharedMetrics.mExpenses || 0) > 0 || debtExp > 0;

  // 1. Savings Rate (Unified with Dashboard & Income Statement via selectMetrics)
  const currentSavingsRate = sharedMetrics.savRate !== null
    ? sharedMetrics.savRate
    : ((sharedMetrics.mExpenses || 0) > 0 ? -100 : 0);
  const targetSavingsRate = 20; // 20% target

  // 2. Housing KPI
  const currentHousingRate = sharedMetrics.houseRatio !== null
    ? sharedMetrics.houseRatio
    : (houseExp > 0 ? 100 : 0);
  const targetHousingRate = 28;

  // 3. Debt KPI
  const currentDebtRate = sharedMetrics.debtRatio !== null
    ? sharedMetrics.debtRatio
    : (debtExp > 0 ? 100 : 0);
  const targetDebtRate = 15;

  const customKPIs = financialData?.ex4Analytics?.customKPIs || [];

  const [kpiFormError, setKpiFormError] = useState('');

  const sanitizeCustomPct = (val, minAllowed = 0) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return minAllowed;
    return Math.max(minAllowed, Math.min(100, n));
  };

  const handleAddKpi = (e) => {
    const trimmedTitle = String(newKpi.title || '').trim();
    const minTarget = newKpi.invertIdeal ? 0 : 1;
    const rawTarget = Number(newKpi.targetVal);
    const rawManual = Number(newKpi.manualCurrent);

    if (!trimmedTitle || newKpi.targetVal === '' || !Number.isFinite(rawTarget)) {
      setKpiFormError(isEn ? 'Please enter a valid KPI title and target percentage (0%–100%).' : 'يرجى إدخال اسم المؤشر ونسبة هدف صالحة بين 0% و100%.');
      return;
    }
    if (rawTarget < minTarget || rawTarget > 100) {
      setKpiFormError(
        isEn
          ? `Target Goal must be between ${minTarget}% and 100%.`
          : `يجب أن تكون نسبة الهدف المخطط بين ${minTarget}% و100%.`
      );
      return;
    }
    if (newKpi.mode === 'manual') {
      if (newKpi.manualCurrent === '' || !Number.isFinite(rawManual) || rawManual < 0 || rawManual > 100) {
        setKpiFormError(isEn ? 'Current Ratio must be between 0% and 100%.' : 'يجب أن تكون القيمة الحالية بين 0% و100%.');
        return;
      }
    }

    setKpiFormError('');
    const newCustomKPI = {
      id: (e && typeof e.timeStamp === 'number' ? Math.round(e.timeStamp * 1000) : 0) + customKPIs.length + 1,
      title: trimmedTitle,
      mode: newKpi.mode,
      linkedCategory: newKpi.linkedCategory,
      manualCurrent: sanitizeCustomPct(rawManual, 0),
      targetVal: sanitizeCustomPct(rawTarget, minTarget),
      invertIdeal: Boolean(newKpi.invertIdeal)
    };

    updateExerciseData('ex4Analytics', {
      ...(financialData?.ex4Analytics || {}),
      customKPIs: [...customKPIs, newCustomKPI]
    });
    
    setNewKpi({ title: '', mode: 'linked', linkedCategory: 'food', manualCurrent: '', targetVal: '', invertIdeal: true });
    setShowAddDialog(false);
  };

  const handleDeleteKpi = (id) => {
    updateExerciseData('ex4Analytics', {
      ...(financialData?.ex4Analytics || {}),
      customKPIs: customKPIs.filter(k => k.id !== id)
    });
  };

  const getLinkedValue = (cat) => {
    let val = 0;
    if (cat === 'housing') val = houseExp;
    else if (cat === 'debt') val = debtExp;
    else if (cat === 'food') val = foodExp;
    else if (cat === 'car') val = carExp;
    else if (cat === 'tax') val = taxExp;
    else if (cat === 'other') val = otherExp;
    if (currentIncome > 0) return (val / currentIncome) * 100;
    return val > 0 ? 100 : 0;
  };

  const savingsGoodText = currentSavingsRate >= targetSavingsRate
    ? (isEn ? 'Great! You save 20% or more of your income. Keep building wealth.' : 'رائع! أنت تدخر 20% أو أكثر من دخلك. هذا هو الطريق الصحيح لبناء الثروة.')
    : (isEn
        ? `Good! Your savings rate (${currentSavingsRate.toFixed(1)}%) passes the 10% minimum — keep pushing toward the 20% target.`
        : `جيد! معدل ادخارك (${currentSavingsRate.toFixed(1)}%) يتجاوز الحد الأدنى العالمي (10%) — واصل التقدم نحو الهدف الذهبي (20%).`);

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}><Activity size={36} /> {isEn ? 'Financial Health Review' : 'مراجعة الصحة المالية'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn ? 'We compare your financial metrics with golden rules to test your financial health!' : 'نقارن الآن أرقامك الحالية مع القواعد الذهبية العالمية لنختبر مدى صحة وضعك المالي!'}
            <br/>{isEn ? '(The golden line represents the global benchmark)' : '(الخط الذهبي في المؤشرات يمثل نقطة الاختبار العالمية)'}
          </p>
        </header>

        <div style={{ marginBottom: '2rem' }}>
          <KpiCardGrid
            cards={[
              {
                label: isEn ? 'Monthly Income' : 'الدخل الشهري',
                value: formatCurrency(sharedMetrics.mIncome, currency, privacyMode),
                tone: FINANCE_TONE_CLASSES[toneForAmount(sharedMetrics.mIncome, { zeroIsNeutral: true })],
              },
              {
                label: isEn ? 'Monthly Expenses' : 'المصروفات الشهرية',
                value: formatCurrency(sharedMetrics.mExpenses, currency, privacyMode),
                tone: FINANCE_TONE_CLASSES[toneForAmount(-sharedMetrics.mExpenses, { zeroIsNeutral: true })],
              },
              {
                label: isEn ? 'Net Surplus / Deficit' : 'صافي الفائض / العجز',
                value: formatCurrency(sharedMetrics.mSavings, currency, privacyMode),
                tone: FINANCE_TONE_CLASSES[toneForAmount(sharedMetrics.mSavings, { zeroIsNeutral: true })],
              },
              {
                label: isEn ? 'Net Worth' : 'صافي الثروة',
                value: formatCurrency(sharedMetrics.netWorth, currency, privacyMode),
                tone: FINANCE_TONE_CLASSES[toneForAmount(sharedMetrics.netWorth, { zeroIsNeutral: true })],
              },
            ]}
          />
        </div>

        <MetricGauge 
          title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CircleDollarSign size={20} /> {isEn ? "1. Savings Rate" : "1. مؤشر معدل الإدخار (Savings Rate)"}</span>}
          currentVal={currentSavingsRate}
          targetVal={targetSavingsRate}
          threshold={10}
          invertIdeal={false}
          hasData={hasFinancialData}
          textGood={savingsGoodText}
          textBad={isEn ? `Your savings rate is ${currentSavingsRate.toFixed(1)}%. The golden rule suggests saving at least 20%.` : `معدل ادخارك الحالي هو ${currentSavingsRate.toFixed(1)}%. القاعدة الذهبية تنصح بادخار 20% على الأقل لتأمين مستقبلك.`}
          isEn={isEn}
        />

        <MetricGauge 
          title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Home size={20} /> {isEn ? "2. Housing KPI" : "2. مؤشر عبء السكن (Housing KPI)"}</span>}
          currentVal={currentHousingRate}
          targetVal={targetHousingRate}
          threshold={28}
          invertIdeal={true}
          hasData={hasFinancialData}
          textGood={isEn ? "Excellent! Your housing costs are healthy." : "ممتاز! تكاليف سكنك في النطاق الصحي ولا ترهق ميزانيتك."}
          textBad={isEn ? `Warning! Housing consumes ${currentHousingRate.toFixed(1)}% of your income. Banks suggest staying under 28%.` : `احذر! السكن يستهلك ${currentHousingRate.toFixed(1)}% من راتبك. البنوك تحذر من تجاوز حاجز الـ 28% لتجنب الضغط المالي.`}
          isEn={isEn}
        />

        <MetricGauge 
          title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><CreditCard size={20} /> {isEn ? "3. Debt Ratio" : "3. مؤشر استنزاف الديون (Debt Ratio)"}</span>}
          currentVal={currentDebtRate}
          targetVal={targetDebtRate}
          threshold={15}
          invertIdeal={true}
          hasData={hasFinancialData}
          textGood={isEn ? "Perfect! Your debt installments are low." : "رائع جداً! أقساط ديونك منخفضة ومقبولة المدى."}
          textBad={isEn ? `Attention! Debt consumes ${currentDebtRate.toFixed(1)}% of your income! Excessive debt is the enemy of wealth.` : `انتباه! ديونك تقتطع ${currentDebtRate.toFixed(1)}% من دخلك! الديون المفرطة هي العدو الأول للحرية المالية.`}
          isEn={isEn}
        />

        {/* CUSTOM KPIs */}
        {customKPIs.map(kpi => {
          const isInvert = Boolean(kpi.invertIdeal);
          const rawCurrent = kpi.mode === 'linked' ? getLinkedValue(kpi.linkedCategory) : kpi.manualCurrent;
          const safeCurrentVal = sanitizeCustomPct(rawCurrent, 0);
          const safeTargetVal = sanitizeCustomPct(kpi.targetVal, isInvert ? 0 : 1);
          const kpiHasData = kpi.mode === 'manual' ? true : hasFinancialData;
          const customGoodMsg = isInvert
            ? (isEn
                ? `Excellent! (${safeCurrentVal.toFixed(1)}%) is within your ${safeTargetVal.toFixed(1)}% maximum limit.`
                : `ممتاز! نسبتك الحالية (${safeCurrentVal.toFixed(1)}%) ضمن الحد الأقصى المخصص (${safeTargetVal.toFixed(1)}%).`)
            : (isEn
                ? `Great! (${safeCurrentVal.toFixed(1)}%) meets or exceeds your ${safeTargetVal.toFixed(1)}% target.`
                : `رائع! نسبتك الحالية (${safeCurrentVal.toFixed(1)}%) تحقق أو تتجاوز هدفك المخصص (${safeTargetVal.toFixed(1)}%).`);
          const customBadMsg = isInvert
            ? (isEn
                ? `Warning! (${safeCurrentVal.toFixed(1)}%) exceeds your ${safeTargetVal.toFixed(1)}% maximum limit.`
                : `تنبيه! نسبتك الحالية (${safeCurrentVal.toFixed(1)}%) تتجاوز الحد الأقصى المخصص (${safeTargetVal.toFixed(1)}%).`)
            : (isEn
                ? `Below target: (${safeCurrentVal.toFixed(1)}%) has not yet reached your ${safeTargetVal.toFixed(1)}% minimum goal.`
                : `دون الهدف: نسبتك الحالية (${safeCurrentVal.toFixed(1)}%) أقل من هدفك الأدنى المخصص (${safeTargetVal.toFixed(1)}%).`);
          return (
            <div key={kpi.id} style={{ position: 'relative' }}>
              <button 
                aria-label={isEn ? "Delete KPI" : "حذف المؤشر"}
                onClick={() => handleDeleteKpi(kpi.id)} 
                style={{ position: 'absolute', top: '8px', right: isEn ? '8px' : 'auto', left: isEn ? 'auto' : '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: 'var(--danger)', borderRadius: '50%', minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', cursor: 'pointer', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title={isEn ? "Delete KPI" : "حذف المؤشر"}
              >×</button>
              <MetricGauge 
                title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Star size={20} /> {kpi.title}</span>}
                currentVal={safeCurrentVal}
                targetVal={safeTargetVal}
                threshold={safeTargetVal}
                invertIdeal={isInvert}
                hasData={kpiHasData}
                textGood={customGoodMsg}
                textBad={customBadMsg}
                isEn={isEn}
              />
            </div>
          );
        })}

        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <button onClick={() => { setKpiFormError(''); setShowAddDialog(true); }} className="btn btn-secondary" style={{ padding: '0.8rem 2rem', fontSize: '1rem', borderStyle: 'dashed' }}>
            {isEn ? '+ Add Custom Health KPI' : '+ إضافة مؤشر صحة مالي مخصص'}
          </button>
        </div>

      </div>

      {/* Add Custom KPI Dialog */}
      {showAddDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Create Custom KPI' : 'إنشاء مؤشر مالي مخصص'}
          style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
          }}
        >
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '450px', width: '90%', textAlign: isEn ? 'left' : 'right', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--accent-gold)' }}>
              {isEn ? 'Create Custom KPI' : 'إنشاء مؤشر مالي مخصص'}
            </h3>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              {isEn ? 'Choose how you want to track this indicator. You can link it to an existing budget category, or enter values manually for full control.' : 'اختر كيف تريد تتبع هذا المؤشر. يمكنك ربطه تلقائياً بأحد بنود ميزانيتك، أو إدخال القيمة يدوياً للتحكم الكامل.'}
            </p>

            {kpiFormError && (
              <div role="alert" className="finance-rose" style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.3)', fontSize: '0.85rem', fontWeight: 600 }}>
                {kpiFormError}
              </div>
            )}

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'KPI Title (e.g. Education Ratio)' : 'اسم المؤشر (مثل: نسبة مصاريف التعليم)'}</label>
              <input type="text" className="input-field" value={newKpi.title} onChange={(e) => { setKpiFormError(''); setNewKpi({...newKpi, title: e.target.value}); }} placeholder={isEn ? 'Name...' : 'الاسم...'} />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Tracking Mode' : 'طريقة التتبع'}</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input type="radio" checked={newKpi.mode === 'linked'} onChange={() => { setKpiFormError(''); setNewKpi({...newKpi, mode: 'linked'}); }} />
                  {isEn ? 'Auto-Link to Category' : 'ربط تلقائي بالبند'}
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input type="radio" checked={newKpi.mode === 'manual'} onChange={() => { setKpiFormError(''); setNewKpi({...newKpi, mode: 'manual'}); }} />
                  {isEn ? 'Manual Entry' : 'إدخال يدوي'}
                </label>
              </div>
            </div>

            {newKpi.mode === 'linked' ? (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Select Category' : 'اختر البند المربوط'}</label>
                <select className="input-field" value={newKpi.linkedCategory} onChange={(e) => setNewKpi({...newKpi, linkedCategory: e.target.value})}>
                  <option value="housing">{isEn ? 'Housing' : 'السكن'}</option>
                  <option value="debt">{isEn ? 'Debt' : 'الديون'}</option>
                  <option value="food">{isEn ? 'Food & Groceries' : 'الطعام والتبضع'}</option>
                  <option value="car">{isEn ? 'Transport & Car' : 'المواصلات والسيارة'}</option>
                  <option value="tax">{isEn ? 'Taxes' : 'الضرائب'}</option>
                  <option value="other">{isEn ? 'Other Expenses' : 'مصاريف أخرى'}</option>
                </select>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-protect)', marginTop: '0.5rem' }}>
                  {isEn ? `Current System Value: ${getLinkedValue(newKpi.linkedCategory).toFixed(1)}%` : `القيمة المسجلة حالياً في النظام: ${getLinkedValue(newKpi.linkedCategory).toFixed(1)}%`}
                </div>
              </div>
            ) : (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Current Ratio (%) — 0% to 100%' : 'القيمة الحالية (%) — من 0% إلى 100%'}</label>
                <FinancialNumberInput
                  min={0}
                  max={100}
                  formatAs="number"
                  allowNegative={false}
                  aria-label={isEn ? 'Current Ratio (%)' : 'القيمة الحالية (%)'}
                  className="input-field"
                  value={newKpi.manualCurrent}
                  onChange={(e) => { setKpiFormError(''); setNewKpi({...newKpi, manualCurrent: e.target.value}); }}
                  placeholder="0"
                />
              </div>
            )}

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                {isEn
                  ? `Target Goal (%) — ${newKpi.invertIdeal ? '0%' : '1%'} to 100%`
                  : `الهدف المخطط للنسبة (%) — من ${newKpi.invertIdeal ? '0%' : '1%'} إلى 100%`}
              </label>
              <FinancialNumberInput
                min={newKpi.invertIdeal ? 0 : 1}
                max={100}
                formatAs="number"
                allowNegative={false}
                aria-label={isEn ? 'Target Goal (%)' : 'الهدف المخطط للنسبة (%)'}
                className="input-field"
                value={newKpi.targetVal}
                onChange={(e) => { setKpiFormError(''); setNewKpi({...newKpi, targetVal: e.target.value}); }}
                placeholder="0"
              />
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Goal Logic' : 'المنطق'}</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                <input type="radio" checked={newKpi.invertIdeal === true} onChange={() => { setKpiFormError(''); setNewKpi({...newKpi, invertIdeal: true}); }} />
                {isEn ? 'Less is Better (like Expenses/Debt)' : 'الأقل أفضل (مثل المصاريف والديون)'}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input type="radio" checked={newKpi.invertIdeal === false} onChange={() => { setKpiFormError(''); setNewKpi({...newKpi, invertIdeal: false}); }} />
                {isEn ? 'More is Better (like Savings/Income)' : 'الأكثر أفضل (مثل الادخار والدخل)'}
              </label>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button onClick={() => { setKpiFormError(''); setShowAddDialog(false); }} className="btn btn-secondary">
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button onClick={handleAddKpi} className="btn btn-primary" style={{ background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }} disabled={!String(newKpi.title || '').trim() || newKpi.targetVal === '' || (newKpi.mode === 'manual' && newKpi.manualCurrent === '')}>
                {isEn ? 'Create KPI' : 'إنشاء المؤشر'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
