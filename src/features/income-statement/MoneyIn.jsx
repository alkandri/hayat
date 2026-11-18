import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { Banknote, CircleDot, CheckCircle2, Rocket } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
export default function MoneyIn() {
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  const currentBudget = financialData?.budget?.current || { salary: 0, bonus: 0, otherIncome: 0 };
  const targetBudget = financialData?.budget?.target || { salary: 0, bonus: 0, otherIncome: 0 };

  const [current, setCurrent] = useState(currentBudget);
  const [target, setTarget] = useState(targetBudget);

  useEffect(() => {
    updateExerciseData('budget', {
      current: current,
      target: target
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, target]);

  const handleCurrentChange = (e) => {
    const fieldName = e.target.name.replace('_current', '');
    setCurrent({ ...current, [fieldName]: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) });
  };

  const handleTargetChange = (e) => {
    const fieldName = e.target.name.replace('_target', '');
    setTarget({ ...target, [fieldName]: Math.min(9999999, Math.max(0, Number(e.target.value) || 0)) });
  };

  const currentTotal = current.salary + current.bonus + current.otherIncome;
  const targetTotal = target.salary + target.bonus + target.otherIncome;
  const targetGrowth = targetTotal - currentTotal;

  const formatCurrency = (val) => {
    const num = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(val || 0);
    return `${num} ${settings?.currency || 'د.ك'}`;
  };

  return (
    <div className="center-content">
      <div className="glass-panel animate-fade-in-up" style={{ padding: '3rem', width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ color: 'var(--accent-green)', fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Banknote size={32} /> مصادر الدخل (Money In)
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            دعنا نبدأ بتحديد التدفقات النقدية الداخلة إليك. اكتب راتبك الحالي ثم فكر في &quot;الرقم المستهدف&quot; الذي تطمح للوصول إليه.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          
          {/* CURRENT COLUMN */}
          <div style={{ background: 'rgba(0,0,0,0.02)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <CircleDot color="var(--accent-red)" size={24} /> وضعك الحالي
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الراتب الشهري (Salary)</label>
                <FinancialNumberInput min={0} max={9999999} name="salary_current" className="input-field" value={current.salary || ''} onChange={handleCurrentChange} placeholder="مثال: 3000" />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>العمولات أو المكافآت (Bonuses)</label>
                <FinancialNumberInput min={0} max={9999999} name="bonus_current" className="input-field" value={current.bonus || ''} onChange={handleCurrentChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>أعمال حرة أو دخل أخر (Other)</label>
                <FinancialNumberInput min={0} max={9999999} name="otherIncome_current" className="input-field" value={current.otherIncome || ''} onChange={handleCurrentChange} />
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '2px dashed var(--glass-border)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>إجمالي الدخل الحالي:</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{formatCurrency(currentTotal)}</div>
              </div>
            </div>
          </div>

          {/* TARGET COLUMN */}
          <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <h3 style={{ color: 'var(--accent-green)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <CheckCircle2 color="var(--accent-green)" size={24} /> وضعك المستهدف
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الراتب المستهدف</label>
                <FinancialNumberInput min={0} max={9999999} name="salary_target" className="input-field" value={target.salary || ''} onChange={handleTargetChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>مكافآت مستهدفة للتطوير</label>
                <FinancialNumberInput min={0} max={9999999} name="bonus_target" className="input-field" value={target.bonus || ''} onChange={handleTargetChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>تنمية دخل جانبي (Side Hustle)</label>
                <FinancialNumberInput min={0} max={9999999} name="otherIncome_target" className="input-field" value={target.otherIncome || ''} onChange={handleTargetChange} />
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '2px dashed rgba(16, 185, 129, 0.3)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>إجمالي الدخل المأمول:</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-green)' }}>{formatCurrency(targetTotal)}</div>
                {targetGrowth > 0 && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-gold)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    زيادة طموحة مقدارها: {formatCurrency(targetGrowth)} <Rocket size={16} />
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
