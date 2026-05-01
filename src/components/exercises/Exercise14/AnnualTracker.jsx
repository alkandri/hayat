import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { formatCurrency } from '../../../utils/financeMath';

const MONTHS = [
  { id: 1, name: 'يناير', en: 'January' }, { id: 2, name: 'فبراير', en: 'February' }, { id: 3, name: 'مارس', en: 'March' },
  { id: 4, name: 'أبريل', en: 'April' }, { id: 5, name: 'مايو', en: 'May' }, { id: 6, name: 'يونيو', en: 'June' },
  { id: 7, name: 'يوليو', en: 'July' }, { id: 8, name: 'أغسطس', en: 'August' }, { id: 9, name: 'سبتمبر', en: 'September' },
  { id: 10, name: 'أكتوبر', en: 'October' }, { id: 11, name: 'نوفمبر', en: 'November' }, { id: 12, name: 'ديسمبر', en: 'December' }
];

export default function AnnualTracker() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const { financialData, updateExerciseData } = useFinanceData();
  const settings = financialData?.settings || {};

  // Compute Baseline Budget (From Ex 2 and 3)
  const budgetObj = financialData?.budget?.current || {};
  const incomeStatement = financialData?.incomeStatement || {};
  
  // Use target/improved values if available, otherwise fallback to old budgetObj
  let expectedIncome = incomeStatement.targetTotalIncome || (budgetObj.salary || 0) + (budgetObj.bonus || 0) + (budgetObj.otherIncome || 0);
  let expectedExpense = incomeStatement.targetTotalExpenses || (budgetObj.rent || 0) + (budgetObj.utilities || 0) + (budgetObj.food || 0) + (budgetObj.entertainment || 0) + (budgetObj.debt || 0);
  
  // Fallback to settings if budget not done
  if (expectedIncome === 0 && settings.monthlyIncome > 0) expectedIncome = settings.monthlyIncome;
  if (expectedExpense === 0 && settings.monthlyExpenses > 0) expectedExpense = settings.monthlyExpenses;

  const initialData = financialData?.annualTracker || { months: {} };
  const [state, setState] = useState(initialData);
  const [activeMonth, setActiveMonth] = useState(new Date().getMonth() + 1);
  const [showCustomExpDialog, setShowCustomExpDialog] = useState(false);
  const [customExpName, setCustomExpName] = useState('');
  const [customExpAmount, setCustomExpAmount] = useState('');

  useEffect(() => {
    updateExerciseData('annualTracker', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const handleActualChange = (monthId, field, value) => {
    setState(prev => ({
      ...prev,
      months: {
        ...prev.months,
        [monthId]: {
          ...(prev.months[monthId] || { actualIncome: expectedIncome, actualExpense: expectedExpense }),
          [field]: Number(value)
        }
      }
    }));
  };

  const handleAddCustomExp = () => {
    if (!customExpName || !customExpAmount) return;
    setState(prev => {
      const d = prev.months[activeMonth] || { actualIncome: expectedIncome, actualExpense: expectedExpense, customExpenses: [] };
      const arr = d.customExpenses || [];
      return {
        ...prev,
        months: {
          ...prev.months,
          [activeMonth]: {
            ...d,
            customExpenses: [...arr, { id: Date.now(), name: customExpName, amount: Number(customExpAmount) }]
          }
        }
      }
    });
    setCustomExpName('');
    setCustomExpAmount('');
    setShowCustomExpDialog(false);
  };

  const handleRemoveCustomExp = (monthId, id) => {
    setState(prev => {
      const d = prev.months[monthId];
      if (!d) return prev;
      return {
        ...prev,
        months: {
          ...prev.months,
          [monthId]: {
            ...d,
            customExpenses: (d.customExpenses || []).filter(e => e.id !== id)
          }
        }
      }
    });
  };

  const getMonthData = (mId) => {
    const d = state.months[mId] || { actualIncome: expectedIncome, actualExpense: expectedExpense, customExpenses: [] };
    const customSum = (d.customExpenses || []).reduce((sum, item) => sum + Number(item.amount), 0);
    return {
      ...d,
      customExpenses: d.customExpenses || [],
      totalActualExpense: Number(d.actualExpense) + customSum
    };
  };

  // Variance Logic
  // Formula: Saved/Extra (Positive means surplus/saved, Negative means deficit/overspent)
  const calcNetVariance = (mId) => {
     const d = getMonthData(mId);
     const expenseSaved = expectedExpense - d.totalActualExpense;
     const incomeExtra = d.actualIncome - expectedIncome;
     return expenseSaved + incomeExtra; 
  };

  const currentMonthData = getMonthData(activeMonth);
  const currentNetVar = calcNetVariance(activeMonth);

  const currentYear = new Date().getFullYear();

  // Aggregation of total year variance (only for edited months)
  const totalVariance = MONTHS.reduce((sum, m) => {
    if (state.months[m.id] !== undefined) {
      return sum + calcNetVariance(m.id);
    }
    return sum;
  }, 0);

  const editedMonthsCount = Object.keys(state.months).length;

  return (<><div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1100px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-dash)' }}>
            🗓️ {isEn ? `Annual Budget Tracker - ${currentYear}` : `متتبع الميزانية السنوي لعام ${currentYear}`}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: '1rem auto' }}>
            {isEn 
              ? 'We pulled your planned budget. Enter your actual income and expenses each month to see if you stuck to the plan!'
              : 'نظام التتبع الشهري لسير خطتك. سحبنا ميزانيتك المخططة مسبقاً، أدخل ما حدث "بالفعل" كل شهر لنقيس مقدار التزامك!'
            }
          </p>
        </header>

        {/* TOP METRICS - The Budget Anchor */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--accent-green)', textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Expected Monthly Income' : 'المدخول الشهري المتوقع'}</div>
            <div style={{ fontSize: '1.8rem', color: 'var(--accent-green)', fontWeight: 'bold' }}>{formatCurrency(expectedIncome, settings.currencySymbol)}</div>
          </div>
          <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--accent-red)', textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Expected Monthly Expense' : 'المصروف الشهري المتوقع'}</div>
            <div style={{ fontSize: '1.8rem', color: 'var(--accent-red)', fontWeight: 'bold' }}>{formatCurrency(expectedExpense, settings.currencySymbol)}</div>
          </div>
          <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--accent-dash)', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Year-To-Date Variance' : 'محصلة الالتزام للعام بأكمله'}</div>
            <div style={{ fontSize: '2rem', color: totalVariance >= 0 ? 'var(--accent-save)' : 'var(--danger)', fontWeight: 'bold' }}>
              {totalVariance > 0 ? '+' : ''}{formatCurrency(totalVariance, settings.currencySymbol)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{editedMonthsCount} {isEn ? 'Months Logged' : 'أشهر مسجلة'}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isEn ? '1fr minmax(350px, 1.5fr)' : 'minmax(350px, 1.5fr) 1fr', gap: '2rem' }}>
          
          {/* LEFT: MONTH DETAILS EDITOR */}
          <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexDirection: isEn ? 'row-reverse' : 'row' }}>
              <div style={{ padding: '0.5rem 1rem', background: 'var(--glass-bg)', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--accent-dash)' }}>
                {isEn ? 'Track Performance' : 'تتبع أداء الشهر'}
              </div>
              <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', margin: 0 }}>
                {isEn ? `${MONTHS.find(m => m.id === activeMonth)?.en} Data` : `بيانات شهر ${MONTHS.find(m => m.id === activeMonth)?.name}`}
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '3rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-green)' }}>{isEn ? 'Income Logged' : 'ما تم جنيه'}</label>
                <input 
                  type="number" min="0" 
                  className="input-field" 
                  style={{ border: '1px solid rgba(16, 185, 129, 0.3)', textAlign: isEn ? 'left' : 'right' }}
                  value={currentMonthData.actualIncome === 0 ? '' : currentMonthData.actualIncome} 
                  onChange={(e) => handleActualChange(activeMonth, 'actualIncome', e.target.value)} 
                />
              </div>
              
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ color: 'var(--accent-red)', margin: 0 }}>{isEn ? 'Expense Logged' : 'ما تم صرفه'}</label>
                  <button onClick={() => setShowCustomExpDialog(true)} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '50%', width: '24px', height: '24px', color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }} title={isEn ? "Add Emergency Item" : "إضافة بند طارئ"}>+</button>
                </div>
                <input 
                  type="number" min="0" 
                  className="input-field" 
                  style={{ border: '1px solid rgba(239, 68, 68, 0.3)', textAlign: isEn ? 'left' : 'right', marginBottom: currentMonthData.customExpenses.length > 0 ? '0.5rem' : '0' }}
                  value={currentMonthData.actualExpense === 0 ? '' : currentMonthData.actualExpense} 
                  onChange={(e) => handleActualChange(activeMonth, 'actualExpense', e.target.value)} 
                />
                
                {/* Custom Expenses List */}
                {currentMonthData.customExpenses.length > 0 && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', padding: '0.5rem', marginTop: '0.5rem', border: '1px dashed rgba(239, 68, 68, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--danger)', marginBottom: '0.5rem', fontWeight: 'bold' }}>{isEn ? 'Emergency/Extra Items:' : 'بنود طارئة إضافية:'}</div>
                    {currentMonthData.customExpenses.map(exp => (
                      <div key={exp.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                        <span>{exp.name}</span>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span style={{ fontFamily: 'var(--font-mono)' }}>{formatCurrency(exp.amount, '')}</span>
                          <button onClick={() => handleRemoveCustomExp(activeMonth, exp.id)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem' }}>×</button>
                        </div>
                      </div>
                    ))}
                    <div style={{ borderTop: '1px solid rgba(239, 68, 68, 0.2)', paddingTop: '4px', marginTop: '4px', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--danger)' }}>
                      <span>{isEn ? 'Total Expenses:' : 'الإجمالي الكلي:'}</span>
                      <span>{formatCurrency(currentMonthData.totalActualExpense, '')}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ textAlign: 'center', background: currentNetVar >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', padding: '2rem', borderRadius: '12px', border: `1px solid ${currentNetVar >= 0 ? 'var(--accent-green)' : 'var(--danger)'}` }}>
               <h4 style={{ margin: 0, marginBottom: '0.5rem', fontSize: '1.2rem', color: currentNetVar >= 0 ? 'var(--accent-green)' : 'var(--danger)' }}>
                 {isEn ? 'Net Monthly Variance' : 'المحصلة النهائية لانحراف الميزانية (Variance)'}
               </h4>
               <div style={{ fontSize: '3rem', fontWeight: 'bold', color: currentNetVar >= 0 ? 'var(--text-primary)' : 'var(--danger)' }}>
                  {currentNetVar > 0 ? '+' : ''}{formatCurrency(currentNetVar, settings.currencySymbol)}
               </div>
               <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                 {currentNetVar >= 0 
                   ? (isEn ? 'Excellent! 🎉 You saved money or earned more than expected.' : 'عمل ممتاز! 🎉 أنت تدخر وتقوم بتحسين خطتك (فائض).') 
                   : (isEn ? 'Warning ⚠️ You spent more than expected! Review this month.' : 'تحذير ⚠️ أنت تصرف أكثر مما خططت له (عجز)! راجع مصروفات هذا الشهر.')}
               </p>
            </div>
            
          </div>

          {/* RIGHT: MONTHS NAVIGATION GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', alignContent: 'start' }}>
            {MONTHS.map(m => {
               const varScore = calcNetVariance(m.id);
               const isEdited = state.months[m.id] !== undefined;
               return (
                 <button 
                  key={m.id}
                  onClick={() => setActiveMonth(m.id)}
                  style={{
                    background: activeMonth === m.id ? 'var(--accent-dash)' : 'var(--glass-bg)',
                    border: `1px solid ${isEdited ? (varScore >= 0 ? 'var(--accent-green)' : 'var(--danger)') : 'var(--border)'}`,
                    borderRadius: '8px',
                    padding: '1rem 0.5rem',
                    color: activeMonth === m.id ? '#fff' : 'var(--text-primary)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                 >
                    <div style={{ fontSize: '1rem', fontWeight: 'bold' }}>{isEn ? m.en : m.name}</div>
                    {isEdited && (
                      <div style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: varScore >= 0 ? (activeMonth===m.id?'#fff':'var(--accent-green)') : (activeMonth===m.id?'#fff':'var(--danger)') }}>
                        {varScore > 0 ? '+' : ''}{formatCurrency(varScore, '')}
                      </div>
                    )}
                    {!isEdited && (
                       <div style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: 'var(--text-secondary)' }}>--</div>
                    )}
                 </button>
               )
            })}
          </div>

        </div>
        </div>
      </div>

      {/* Emergency Expense Dialog */}
      {showCustomExpDialog && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '400px', width: '90%', textAlign: isEn ? 'left' : 'right' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--danger)' }}>
              {isEn ? 'Add Emergency Expense' : 'إضافة بند طارئ جديد'}
            </h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Expense Name (e.g. Car Fix)' : 'اسم البند (مثل: تصليح سيارة)'}</label>
              <input 
                type="text" 
                className="input-field" 
                value={customExpName} 
                onChange={(e) => setCustomExpName(e.target.value)} 
                placeholder={isEn ? 'Name...' : 'الاسم...'}
              />
            </div>
            
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{isEn ? 'Amount' : 'المبلغ'}</label>
              <input 
                type="number" min="0" 
                className="input-field" 
                value={customExpAmount} 
                onChange={(e) => setCustomExpAmount(e.target.value)} 
                placeholder="0"
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowCustomExpDialog(false)} className="btn btn-secondary">
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button onClick={handleAddCustomExp} className="btn btn-primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }} disabled={!customExpName || !customExpAmount}>
                {isEn ? 'Add Expense' : 'إضافة المصروف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

