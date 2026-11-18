import { useState } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { selectMetrics } from '@/shared/lib/context/selectors';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';
import { KpiCardGrid } from '@/components/KpiCardGrid';
import { Activity, CircleDollarSign, Home, CreditCard, Star, CheckCircle2, AlertTriangle } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

const MetricGauge = ({ title, currentVal, targetVal, threshold, textGood, textBad, invertIdeal = false, isEn }) => {
  const isCurrentGood = invertIdeal ? currentVal <= threshold : currentVal >= threshold;
  const isTargetGood = invertIdeal ? targetVal <= threshold : targetVal >= threshold;

  return (
    <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)', marginBottom: '2rem' }}>
      <h3 style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>{title}</h3>
      
      <div style={{ position: 'relative', width: '100%', height: '1.5rem', background: 'rgba(0,0,0,0.05)', borderRadius: '1rem', overflow: 'hidden', marginBottom: '1rem' }}>
        <div style={{ 
          position: 'absolute', top: 0, bottom: 0, left: 0, 
          width: `${Math.min(targetVal, 100)}%`, 
          background: 'var(--accent-green)', opacity: 0.3,
          transition: 'width 1s ease-out'
        }}></div>

        <div style={{ 
          position: 'absolute', top: 0, bottom: 0, left: 0, 
          width: `${Math.max(0, Math.min(currentVal, 100))}%`, 
          background: isCurrentGood ? 'var(--accent-teal)' : 'var(--accent-red)',
          transition: 'width 1s ease-out'
        }}></div>

        <div style={{ 
          position: 'absolute', top: '-5px', bottom: '-5px', 
          left: `${threshold}%`, 
          width: '3px', background: 'var(--accent-gold)', zIndex: 10,
          boxShadow: '0 0 5px rgba(0,0,0,0.5)'
        }} title={`الحد الذهبي: ${threshold}%`}></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', fontSize: '0.9rem', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: isCurrentGood ? 'var(--accent-teal)' : 'var(--accent-red)' }}></span>
          <span style={{ color: isCurrentGood ? 'var(--accent-green)' : 'var(--accent-red)' }}>{isEn ? 'Current Status:' : 'الوضع الحالي:'} <strong dir="ltr">{currentVal.toFixed(1)}%</strong></span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.5)' }}></span>
          <span style={{ color: isTargetGood ? 'var(--accent-green)' : 'var(--text-secondary)' }}>{isEn ? 'Target Goal:' : 'الهدف المخطط:'} <strong dir="ltr">{targetVal.toFixed(1)}%</strong></span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '4px', height: '12px', background: 'var(--accent-gold)' }}></span>
          <span style={{ color: 'var(--text-secondary)' }}>{isEn ? (invertIdeal ? 'Global Limit:' : 'Global Minimum:') : (invertIdeal ? 'الحد العالمي:' : 'الحد الأدنى العالمي:') } <strong dir="ltr" style={{ color: 'var(--accent-gold)' }}>{threshold.toFixed(1)}%</strong></span>
        </div>
      </div>

      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        {isCurrentGood ? (
           <span style={{ color: 'var(--accent-green)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <CheckCircle2 size={18} /> {textGood}
           </span>
        ) : (
           <span style={{ color: 'var(--accent-red)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <AlertTriangle size={18} /> {textBad}
           </span>
        )}
      </div>
    </div>
  );
};

export default function Ex4Analytics() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newKpi, setNewKpi] = useState({
    title: '', mode: 'linked', linkedCategory: 'food', manualCurrent: '', targetVal: '', invertIdeal: true
  });

  // Use Income Statement data
  const dInc = financialData?.incomeStatement?.income || {};
  const dExp = financialData?.incomeStatement?.expenses || {};
  const cSum = (sec) => (financialData?.incomeStatement?.custom?.[sec] || []).reduce((s, i) => s + (Number(i.value) || 0), 0);
  
  const taxExp = (dExp.fedTax||0) + (dExp.stateTax||0) + (dExp.ssTax||0) + (dExp.hcTax||0) + (dExp.otherTax||0) + cSum('expTaxes');
  const rawIncome = (Object.values(dInc).reduce((a, b) => a + (Number(b)||0), 0) + cSum('incJob') + cSum('incOther')) || (financialData?.exercise3?.totalIncome) || 0;
  const currentIncome = Math.max(0, rawIncome - taxExp);

  const rawExpenses = Object.values(dExp).reduce((a, b) => a + (Number(b)||0), 0) + ['expTaxes','expHousing','expCar','expFood','expOther'].reduce((s,k) => s + cSum(k), 0);
  const currentExpenses = Math.max(0, rawExpenses - taxExp);
  
  const houseExp = (dExp.rent||0) + (dExp.mortgage||0) + (dExp.utilities||0) + (dExp.cable||0) + (dExp.homeIns||0) + (dExp.propTax||0) + (dExp.homeMaint||0) + (dExp.furniture||0) + cSum('expHousing');
  const storeDebts = useFinanceStore(state => state.debts) || [];
  const activeStoreDebts = storeDebts.filter(d => !d.isExample);
  const ddDebts = activeStoreDebts.length > 0 ? activeStoreDebts : (financialData?.debtDestroyer?.debts || []).filter(d => !d.isExample);
  const ddMinPayments = ddDebts.reduce((sum, d) => sum + (Number(d.minPayment) || 0), 0);
  const explicitDebtExp = (Number(dExp.carPmt) || 0) + (Number(dExp.otherLoans) || 0) + (Number(dExp.studentLoans) || 0) + (Number(dExp.ccInterest) || 0) + (Number(dExp.otherDebt) || 0);
  const debtExp = Math.max(explicitDebtExp, ddMinPayments);
  const foodExp = (dExp.groceries||0) + (dExp.dining||0) + (dExp.coffee||0) + (dExp.otherFood||0) + cSum('expFood');
  const carExp = (dExp.carPmt||0) + (dExp.carIns||0) + (dExp.carMaint||0) + (dExp.gas||0) + (dExp.parking||0) + (dExp.transit||0) + (dExp.transportOther||0) + cSum('expCar');
  const otherExp = (dExp.daycare||0) + (dExp.mobile||0) + (dExp.hobbies||0) + (dExp.clothing||0) + (dExp.healthIns||0) + (dExp.gym||0) + (dExp.pharmacy||0) + (dExp.otherExp1||0) + cSum('expOther');

  const sharedMetrics = selectMetrics(financialData, 1, { debts: storeDebts });

  // 1. Savings Rate (Unified with Dashboard & Income Statement via selectMetrics)
  const currentSavingsRate = sharedMetrics.savRate !== null ? sharedMetrics.savRate : 0;
  const targetSavingsRate = 20; // 20% target

  // 2. Housing KPI
  const currentHousingRate = sharedMetrics.houseRatio !== null ? sharedMetrics.houseRatio : 0;
  const targetHousingRate = 28;

  // 3. Debt KPI
  const currentDebtRate = sharedMetrics.debtRatio !== null ? sharedMetrics.debtRatio : 0;
  const targetDebtRate = 15;

  const customKPIs = financialData?.ex4Analytics?.customKPIs || [];

  const handleAddKpi = () => {
    if (!newKpi.title || !newKpi.targetVal) return;
    if (newKpi.mode === 'manual' && !newKpi.manualCurrent) return;

    const newCustomKPI = {
      id: Date.now(),
      title: newKpi.title,
      mode: newKpi.mode,
      linkedCategory: newKpi.linkedCategory,
      manualCurrent: Math.max(0, Number(newKpi.manualCurrent) || 0),
      targetVal: Math.max(0, Number(newKpi.targetVal) || 0),
      invertIdeal: newKpi.invertIdeal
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
    return currentIncome > 0 ? (val / currentIncome) * 100 : 0;
  };



  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: 'right' }}>
        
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
                value: formatCurrency(sharedMetrics.mIncome, financialData?.settings?.currencySymbol || 'KWD'),
                tone: 'finance-emerald',
              },
              {
                label: isEn ? 'Monthly Expenses' : 'المصروفات الشهرية',
                value: formatCurrency(sharedMetrics.mExpenses, financialData?.settings?.currencySymbol || 'KWD'),
                tone: 'finance-rose',
              },
              {
                label: isEn ? 'Net Surplus / Deficit' : 'صافي الفائض / العجز',
                value: formatCurrency(sharedMetrics.mSavings, financialData?.settings?.currencySymbol || 'KWD'),
                tone: FINANCE_TONE_CLASSES[toneForAmount(sharedMetrics.mSavings, { zeroIsNeutral: true })],
              },
              {
                label: isEn ? 'Net Worth' : 'صافي الثروة',
                value: formatCurrency(sharedMetrics.netWorth, financialData?.settings?.currencySymbol || 'KWD'),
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
          textGood={isEn ? "Great! You save more than 20%. Keep building wealth." : "رائع! أنت تدخر أكثر من 20% من دخلك. هذا هو الطريق الصحيح لبناء الثروة."}
          textBad={isEn ? `Your savings rate is ${currentSavingsRate.toFixed(1)}%. The golden rule suggests saving at least 20%.` : `معدل ادخارك الحالي هو ${currentSavingsRate.toFixed(1)}%. القاعدة الذهبية تنصح بادخار 20% على الأقل لتأمين مستقبلك.`}
          isEn={isEn}
        />

        <MetricGauge 
          title={<span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Home size={20} /> {isEn ? "2. Housing KPI" : "2. مؤشر عبء السكن (Housing KPI)"}</span>}
          currentVal={currentHousingRate}
          targetVal={targetHousingRate}
          threshold={28}
          invertIdeal={true}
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
          textGood={isEn ? "Perfect! Your debt installments are low." : "رائع جداً! أقساط ديونك منخفضة ومقبولة المدى."}
          textBad={isEn ? `Attention! Debt consumes ${currentDebtRate.toFixed(1)}% of your income! Excessive debt is the enemy of wealth.` : `انتباه! ديونك تقتطع ${currentDebtRate.toFixed(1)}% من دخلك! الديون المفرطة هي العدو الأول للحرية المالية.`}
          isEn={isEn}
        />

        {/* CUSTOM KPIs */}
        {customKPIs.map(kpi => {
          const currentVal = kpi.mode === 'linked' ? getLinkedValue(kpi.linkedCategory) : kpi.manualCurrent;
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
                currentVal={currentVal}
                targetVal={kpi.targetVal}
                threshold={kpi.targetVal}
                invertIdeal={kpi.invertIdeal}
                textGood={isEn ? "You are within your custom target!" : "أنت ضمن نطاق الهدف المخصص الخاص بك!"}
                textBad={isEn ? "You have missed your custom target." : "لقد تجاوزت النطاق المخصص الخاص بك."}
                isEn={isEn}
              />
            </div>
          );
        })}

        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <button onClick={() => setShowAddDialog(true)} className="btn btn-secondary" style={{ padding: '0.8rem 2rem', fontSize: '1rem', borderStyle: 'dashed' }}>
            {isEn ? '+ Add Custom Health KPI' : '+ إضافة مؤشر صحة مالي مخصص'}
          </button>
        </div>

      </div>

      {/* Add Custom KPI Dialog */}
      {showAddDialog && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '450px', width: '90%', textAlign: isEn ? 'left' : 'right', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--accent-gold)' }}>
              {isEn ? 'Create Custom KPI' : 'إنشاء مؤشر مالي مخصص'}
            </h3>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              {isEn ? 'Choose how you want to track this indicator. You can link it to an existing budget category, or enter values manually for full control.' : 'اختر كيف تريد تتبع هذا المؤشر. يمكنك ربطه تلقائياً بأحد بنود ميزانيتك، أو إدخال القيمة يدوياً للتحكم الكامل.'}
            </p>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'KPI Title (e.g. Education Ratio)' : 'اسم المؤشر (مثل: نسبة مصاريف التعليم)'}</label>
              <input type="text" className="input-field" value={newKpi.title} onChange={(e) => setNewKpi({...newKpi, title: e.target.value})} placeholder={isEn ? 'Name...' : 'الاسم...'} />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Tracking Mode' : 'طريقة التتبع'}</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input type="radio" checked={newKpi.mode === 'linked'} onChange={() => setNewKpi({...newKpi, mode: 'linked'})} />
                  {isEn ? 'Auto-Link to Category' : 'ربط تلقائي بالبند'}
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input type="radio" checked={newKpi.mode === 'manual'} onChange={() => setNewKpi({...newKpi, mode: 'manual'})} />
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
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Current Ratio (%)' : 'القيمة الحالية (%)'}</label>
                <FinancialNumberInput max="100" className="input-field" value={newKpi.manualCurrent} onChange={(e) => setNewKpi({...newKpi, manualCurrent: e.target.value})} placeholder="0" />
              </div>
            )}

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Target Goal (%)' : 'الهدف المخطط للنسبة (%)'}</label>
              <FinancialNumberInput max="100" className="input-field" value={newKpi.targetVal} onChange={(e) => setNewKpi({...newKpi, targetVal: e.target.value})} placeholder="0" />
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Goal Logic' : 'المنطق'}</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                <input type="radio" checked={newKpi.invertIdeal === true} onChange={() => setNewKpi({...newKpi, invertIdeal: true})} />
                {isEn ? 'Less is Better (like Expenses/Debt)' : 'الأقل أفضل (مثل المصاريف والديون)'}
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input type="radio" checked={newKpi.invertIdeal === false} onChange={() => setNewKpi({...newKpi, invertIdeal: false})} />
                {isEn ? 'More is Better (like Savings/Income)' : 'الأكثر أفضل (مثل الادخار والدخل)'}
              </label>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowAddDialog(false)} className="btn btn-secondary">
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button onClick={handleAddKpi} className="btn btn-primary" style={{ background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }} disabled={!newKpi.title || !newKpi.targetVal || (newKpi.mode === 'manual' && !newKpi.manualCurrent)}>
                {isEn ? 'Create KPI' : 'إنشاء المؤشر'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
