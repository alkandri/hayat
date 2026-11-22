import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { CreditCard, CircleDot, CheckCircle2, CircleDollarSign, AlertTriangle } from 'lucide-react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { formatCurrency as sharedFormatCurrency } from '@/shared/lib/utils/financeMath';
export default function MoneyOut() {
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};
  const currentBudget = financialData?.budget?.current || {};
  const targetBudget = financialData?.budget?.target || {};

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

  const currentTotal = (current.rent||0) + (current.utilities||0) + (current.food||0) + (current.entertainment||0) + (current.debt||0);
  const targetTotal = (target.rent||0) + (target.utilities||0) + (target.food||0) + (target.entertainment||0) + (target.debt||0);
  const savingsTarget = currentTotal - targetTotal; // Positive if target is less than current

  const formatCurrency = (val) => sharedFormatCurrency(val || 0, settings?.currencySymbol || settings?.currency || 'د.ك');

  return (
    <div className="center-content">
      <div className="glass-panel animate-fade-in-up" style={{ padding: '3rem', width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ color: 'var(--accent-red)', fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CreditCard size={32} /> المصروفات الأساسية (Money Out)
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            ما هي نفقاتك الشهرية؟ استعرض مصروفاتك الحالية، ثم حدد هدفاً ذكياً لتقليلها (أو تحجيمها) لتعظيم مدخراتك.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          
          {/* CURRENT COLUMN */}
          <div style={{ background: 'rgba(0,0,0,0.02)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <CircleDot color="var(--accent-red)" size={24} /> صرفك الحالي
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الإيجار أو القرض العقاري (Rent/Mortgage)</label>
                <FinancialNumberInput min={0} max={9999999} name="rent_current" className="input-field" value={current.rent || ''} onChange={handleCurrentChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الفواتير (كهرباء، هاتف، إنترنت)</label>
                <FinancialNumberInput min={0} max={9999999} name="utilities_current" className="input-field" value={current.utilities || ''} onChange={handleCurrentChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الطعام والمقاضي (Food & Groceries)</label>
                <FinancialNumberInput min={0} max={9999999} name="food_current" className="input-field" value={current.food || ''} onChange={handleCurrentChange} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الرفاهية (Lifestyle & Entertainment)</label>
                <FinancialNumberInput min={0} max={9999999} name="entertainment_current" className="input-field" value={current.entertainment || ''} onChange={handleCurrentChange} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الديون والأقساط (Debt & Loans)</label>
                <FinancialNumberInput min={0} max={9999999} name="debt_current" className="input-field" value={current.debt || ''} onChange={handleCurrentChange} />
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '2px dashed var(--glass-border)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>إجمالي المصروفات الحالية:</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-red)' }}>{formatCurrency(currentTotal)}</div>
              </div>
            </div>
          </div>

          {/* TARGET COLUMN */}
          <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <h3 style={{ color: 'var(--accent-green)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
              <CheckCircle2 color="var(--accent-green)" size={24} /> ميزانيتك المستهدفة
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الإيجار المستهدف</label>
                <FinancialNumberInput min={0} max={9999999} name="rent_target" className="input-field" value={target.rent || ''} onChange={handleTargetChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>الفواتير المقننة</label>
                <FinancialNumberInput min={0} max={9999999} name="utilities_target" className="input-field" value={target.utilities || ''} onChange={handleTargetChange} />
              </div>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>ميزانية الطعام المضبوطة</label>
                <FinancialNumberInput min={0} max={9999999} name="food_target" className="input-field" value={target.food || ''} onChange={handleTargetChange} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>ميزانية الرفاهية الذكية</label>
                <FinancialNumberInput min={0} max={9999999} name="entertainment_target" className="input-field" value={target.entertainment || ''} onChange={handleTargetChange} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>تسديد الديون المخطط له</label>
                <FinancialNumberInput min={0} max={9999999} name="debt_target" className="input-field" value={target.debt || ''} onChange={handleTargetChange} />
              </div>

              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '2px dashed rgba(16, 185, 129, 0.3)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>إجمالي المصروفات المستهدفة:</div>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-gold)' }}>{formatCurrency(targetTotal)}</div>
                
                {savingsTarget > 0 && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-green)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    ستوفر شهرياً: {formatCurrency(savingsTarget)} <CircleDollarSign size={16} />
                  </div>
                )}
                {savingsTarget < 0 && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-red)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    تحذير: مصروفاتك المستهدفة أعلى! <AlertTriangle size={16} />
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
