import { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

export default function Ex1CoffeeInteractive() {
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  const exercise1 = financialData?.exercise1 || {};
  const isDemo = isDemoUser(settings.firstName);

  const yearsToRetirement = Math.max(0, parseInt(settings.retirementAge || 0) - parseInt(settings.age || 0));
  
  const [dailyCost, setDailyCost] = useState(exercise1.dailyCoffeeCost !== undefined && exercise1.dailyCoffeeCost !== null ? exercise1.dailyCoffeeCost : 0);
  const [returnRate, setReturnRate] = useState(exercise1.expectedReturnRate !== undefined && exercise1.expectedReturnRate !== null ? exercise1.expectedReturnRate : (isDemo ? 9.5 : 0));
  const [years, setYears] = useState(exercise1.yearsToSave !== undefined && exercise1.yearsToSave !== null ? exercise1.yearsToSave : (isDemo ? (yearsToRetirement || 20) : 0));

  useEffect(() => {
    updateExerciseData('exercise1', {
      dailyCoffeeCost: dailyCost,
      expectedReturnRate: returnRate,
      yearsToSave: years
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyCost, returnRate, years]);

  const monthlyCost = dailyCost * 30;
  const nMonths = years * 12;
  const rMonthly = (returnRate / 100) / 12;
  
  let futureValue = 0;
  if(rMonthly > 0 && nMonths > 0) {
    futureValue = monthlyCost * ((Math.pow(1 + rMonthly, nMonths) - 1) / rMonthly);
  } else if (rMonthly === 0) {
    futureValue = monthlyCost * nMonths;
  }

  const totalSavedPrincipal = monthlyCost * nMonths;
  const profitEarned = futureValue - totalSavedPrincipal;

  const formatCurrency = (val) => {
    const numberFormat = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(val);
    return `${numberFormat} ${settings?.currency || 'د.ك'}`;
  };

  return (
    <div className="glass-panel" style={{ padding: '2.5rem', width: '100%', textAlign: 'right' }}>
      
      <header style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--accent-green)', fontSize: '1.75rem' }}>☕ مثال 1: أثر الاستقطاعات اليومية الصغيرة</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '0.9rem' }}>
          أخبرنا عن مصروف عفوي تقوم به يومياً (مثل القهوة، السجائر)، وسنثبت لك كم ستمتلك وقت التقاعد إن وجهت هذا المبلغ للاستثمار!
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '3rem' }}>
        
        {/* Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>المصروف اليومي</label>
            <FinancialNumberInput 
              max={9999999} min={0} className="input-field" value={dailyCost} 
              onChange={(e) => setDailyCost(Number(e.target.value) || 0)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>العائد المتوقع (%)</label>
            <FinancialNumberInput 
              max={100} min={0} step="0.5" className="input-field" value={returnRate} 
              onChange={(e) => setReturnRate(Number(e.target.value) || 0)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>سنوات الاستثمار</label>
            <FinancialNumberInput 
              max={100} min={1} className="input-field" value={years} 
              onChange={(e) => setYears(Number(e.target.value) || 0)} 
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', display: 'block', marginTop:'0.2rem'}}>مربوط آلياً بفارق التقاعد</span>
          </div>
        </div>

        {/* Results Widget */}
        <div style={{ 
          background: 'rgba(0,0,0,0.3)', 
          borderRadius: '16px', 
          padding: '2rem',
          border: '1px solid var(--glass-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <h3 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>النتيجة المذهلة</h3>
          
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>قيمة ما صرفته عند تقاعدك لو استثمرته</div>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-green)', margin: '0.5rem 0' }}>
              {formatCurrency(futureValue)}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>حجم الأصل الموفر</div>
              <div style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginTop: '0.25rem' }}>{formatCurrency(totalSavedPrincipal)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-gold)' }}>الأرباح المركبة</div>
              <div style={{ fontSize: '1.1rem', color: 'var(--accent-gold)', marginTop: '0.25rem' }}>{formatCurrency(profitEarned)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}