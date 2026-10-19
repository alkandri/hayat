import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect } from 'react';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { formatCurrency as globalFormatCurrency } from '@/shared/lib/utils/financeMath';
import { Car } from 'lucide-react';

export default function Ex1LandCruiserInteractive() {
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  const exercise1 = financialData?.exercise1 || {};
  const isDemo = isDemoUser(settings.firstName);
  
  const [itemName, setItemName] = useState(exercise1.ex2_item !== undefined && exercise1.ex2_item !== null ? exercise1.ex2_item : (isDemo ? 'سيارة Land Cruiser' : ''));
  const [cost, setCost] = useState(exercise1.ex2_cost !== undefined && exercise1.ex2_cost !== null ? exercise1.ex2_cost : (isDemo ? 32000 : 0));
  const [years, setYears] = useState(exercise1.ex2_years !== undefined && exercise1.ex2_years !== null ? exercise1.ex2_years : (isDemo ? 7 : 0));
  const [returnRate, setReturnRate] = useState(exercise1.ex2_rate !== undefined && exercise1.ex2_rate !== null ? exercise1.ex2_rate : (isDemo ? 9.0 : 0));

  useEffect(() => {
    updateExerciseData('exercise1', {
      ex2_item: itemName,
      ex2_cost: cost,
      ex2_years: years,
      ex2_rate: returnRate
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemName, cost, years, returnRate]);

  // Lump Sum Future Value Formula: FV = PV * (1 + r)^n
  const rDecimal = returnRate / 100;
  
  let futureValue = 0;
  if(rDecimal >= 0 && years > 0 && cost > 0) {
    futureValue = cost * Math.pow(1 + rDecimal, years);
  } else if (rDecimal === 0) {
    futureValue = cost;
  }

  const profitEarned = futureValue - cost;

  const formatCurrency = (val) => {
    return globalFormatCurrency(val, settings?.currencySymbol || settings?.currency || 'د.ك');
  };

  return (
    <div className="glass-panel" style={{ padding: '2.5rem', width: '100%', textAlign: 'right' }}>
      
      <header style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--accent-gold)', fontSize: '1.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Car size={28} /> مثال 2: الشراء مقابل قدرة الاستثمار</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '0.9rem' }}>
          هذا المثال يوضح لك التكلفة الخفية (تكلفة الفرصة البديلة) عند شراء سلعة باهظة الثمن، وما يمكنك تحقيقه لو تم استثمار نفس المبلغ لعدد معين من السنوات.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '3rem' }}>
        
        {/* Inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>اسم السلعة (مثلاً: سيارة)</label>
            <input 
              type="text" className="input-field" value={itemName} 
              onChange={(e) => setItemName(e.target.value)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>تكلفة الشراء الكاش</label>
            <FinancialNumberInput 
              max={9999999} min={0} className="input-field" value={cost} 
              onChange={(e) => setCost(Number(e.target.value) || 0)} 
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>السنوات</label>
              <FinancialNumberInput 
                max={100} min={1} className="input-field" value={years} 
                onChange={(e) => setYears(Number(e.target.value) || 0)} 
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>العائد (%)</label>
              <FinancialNumberInput 
                max={100} min={0} step="0.5" className="input-field" value={returnRate} 
                onChange={(e) => setReturnRate(Number(e.target.value) || 0)} 
              />
            </div>
          </div>
        </div>

        {/* Results Widget */}
        <div style={{ 
          background: 'rgba(0,0,0,0.03)', 
          borderRadius: '16px', 
          padding: '2rem',
          border: '1px solid var(--glass-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <h3 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>النتيجة المذهلة</h3>
          
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              لو تجنبت شراء <strong style={{color: 'var(--text-primary)'}}>{itemName}</strong> اليوم، واستثمرت المبلغ.. 
              ستمتلك بعد {years} سنوات مبلغاً ضخماً قدره:
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-gold)', margin: '1rem 0' }}>
              {formatCurrency(futureValue)}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>قيمة المبلغ الأصلي</div>
              <div style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginTop: '0.25rem' }}>{formatCurrency(cost)}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-green)' }}>الأرباح من الاستثمار</div>
              <div style={{ fontSize: '1.1rem', color: 'var(--accent-green)', marginTop: '0.25rem' }}>{formatCurrency(profitEarned)}</div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
