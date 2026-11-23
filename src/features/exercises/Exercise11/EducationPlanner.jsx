import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState } from 'react';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useFinanceData, isDemoUser } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { GraduationCap, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function EducationPlanner() {
  const { currentUser } = useAuth();
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  const settings = financialData?.settings || {};
  const activeUserKey = currentUser?.id || currentUser?.name || 'guest';
  const isDemo = isDemoUser(currentUser?.name || settings.firstName);

  const persistedChildren = Array.isArray(financialData?.education?.children)
    ? financialData.education.children.filter((c) => !c?.isExample)
    : [];

  const [localDraft, setLocalDraft] = useState({ userKey: activeUserKey, children: null });
  const children =
    localDraft.userKey === activeUserKey && localDraft.children !== null
      ? localDraft.children
      : persistedChildren;

  const commitChildren = (nextChildren) => {
    setLocalDraft({ userKey: activeUserKey, children: nextChildren });
    const totalMonthly = nextChildren.reduce(
      (sum, c) => sum + Math.min(9999999, Math.max(0, Number(c.monthlySavings) || 0)),
      0
    );
    updateExerciseData('education', {
      children: nextChildren,
      monthlySavings: totalMonthly,
    });
  };

  const handleChange = (id, field, value) => {
    let safeValue = value;
    if (field === 'goalCost' || field === 'monthlySavings') {
      safeValue = Math.min(9999999, Math.max(0, Number(value) || 0));
    } else if (field === 'yearsToCollege') {
      safeValue = Math.min(30, Math.max(0, Number(value) || 0));
    } else if (field === 'expectedReturn') {
      safeValue = Math.min(50, Math.max(0, Number(value) || 0));
    }
    const nextChildren = children.map((child) =>
      child.id === id ? { ...child, [field]: safeValue } : child
    );
    commitChildren(nextChildren);
  };

  const handleAddChild = () => {
    const nextChild = isDemo
      ? {
          id: Date.now(),
          name: '',
          goalCost: 40000,
          monthlySavings: 100,
          yearsToCollege: 15,
          expectedReturn: 9.5,
        }
      : {
          id: Date.now(),
          name: '',
          goalCost: 0,
          monthlySavings: 0,
          yearsToCollege: 0,
          expectedReturn: 0,
        };
    commitChildren([...children, nextChild]);
    addToast(isEn ? 'Child profile added' : 'تم إضافة طفل بنجاح', 'success');
  };

  const handleRemoveChild = (id) => {
    commitChildren(children.filter((child) => child.id !== id));
    addToast(isEn ? 'Child profile removed' : 'تم حذف الطفل', 'success');
  };

  // Compound Interest Math (Future Value of Series)
  const calculateFV = (monthlySaved, rate, years) => {
    if (years <= 0) return 0;
    const P = monthlySaved;
    let r = rate / 100;
    if (r > 0.5) r = 0.5;
    const n = 12;

    if (r === 0) return P * n * years;

    const ratePerPeriod = r / n;
    return P * ((Math.pow(1 + ratePerPeriod, n * years) - 1) / ratePerPeriod);
  };

  const calculateRequiredMonthly = (targetFV, rate, years) => {
     if (years <= 0 || targetFV <= 0) return 0;
     let r = rate / 100;
     if (r === 0) return targetFV / (years * 12);
     const n = 12;
     const ratePerPeriod = r / n;
     const divisor = Math.pow(1 + ratePerPeriod, n * years) - 1;
     return (targetFV * ratePerPeriod) / divisor;
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-blue)' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><GraduationCap size={36} /> {isEn ? 'Education Planner (Kids Fund)' : 'صندوق أمجاد (التعليم الجامعي)'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn ? 'Investing in your children\'s education is the greatest investment. Plan for each child below.' : 'الاستثمار في أبنائك هو أعظم استثمار. أضف أبناءك أدناه لنحسب فجوة التغطية الجامعية لكل منهم.'}
          </p>
        </header>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          {children.length === 0 && (
             <div className="animate-fade-in-up" style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-panel)', borderRadius: '24px', border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
               <div style={{ opacity: 0.5, display: 'flex', alignItems: 'center' }}><GraduationCap size={64} /></div>
               <div>
                 <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>{isEn ? 'No children profiles yet' : 'لم تقم بإضافة أبناء بعد'}</h4>
                 <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>{isEn ? 'Start planning your children\'s future by adding their profiles here to calculate required college savings.' : 'ابدأ التخطيط لمستقبل أبنائك الجامعي، أضف طفلك الأول هنا لنحسب لك الخطة المطلوبة لضمان تعليمه.'}</p>
               </div>
               <button onClick={handleAddChild} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'var(--accent-blue)', color: 'var(--text-on-blue)' }}>
                 <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>+ {isEn ? 'Add First Child' : 'إضافة طفلك الأول'} <GraduationCap size={18} /></span>
               </button>
             </div>
          )}

          {children.map((child, index) => {
            const finalValue = calculateFV(child.monthlySavings, child.expectedReturn, child.yearsToCollege);
            const isGoalReached = finalValue >= child.goalCost;
            const actualPercent = child.goalCost > 0 ? (finalValue / child.goalCost) * 100 : 100;
            const visualPercent = Math.min(100, actualPercent);
            const requiredMonthly = calculateRequiredMonthly(child.goalCost, child.expectedReturn, child.yearsToCollege);
            const gapAmount = child.goalCost - finalValue; // The GAP

            return (
              <div key={child.id} style={{ background: 'var(--bg-secondary)', borderRadius: '16px', border: `1px solid ${isGoalReached ? 'var(--accent-green)' : 'var(--glass-border)'}`, overflow: 'hidden' }}>
                
                {/* CARD HEADER */}
                <div style={{ padding: '1rem 2rem', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                  <button onClick={() => handleRemoveChild(child.id)} style={{ background: 'rgba(239, 68, 68, 0.1)', border: 'none', color: 'var(--danger)', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                     {isEn ? 'Remove' : 'حذف الطفل'}
                  </button>
                  
                  <input 
                    type="text" 
                    aria-label={isEn ? `Child #${index + 1} Name` : `اسم الطفل #${index + 1}`}
                    value={child.name}
                    onChange={(e) => handleChange(child.id, 'name', e.target.value)}
                    placeholder={isEn ? `Child #${index + 1} Name` : `اسم الطفل #${index + 1}`}
                    style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed var(--accent-blue)', color: 'var(--accent-blue)', fontSize: '1.5rem', fontWeight: 'bold', outline: 'none', width: '250px', textAlign: isEn ? 'left' : 'right' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isEn ? '1fr 1.2fr' : '1.2fr 1fr', gap: '0' }}>
                  
                  {/* FORM SIDE */}
                  <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', borderRight: isEn ? '1px solid var(--border)' : 'none', borderLeft: isEn ? 'none' : '1px solid var(--border)' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                        {isEn ? 'Target Education Cost (Total)' : 'تكلفة الجامعة المستهدفة (الإجمالي)'}
                      </label>
                      <FinancialNumberInput min={0} max={9999999} aria-label={isEn ? 'Target Education Cost' : 'تكلفة الجامعة المستهدفة'} className="input-field" value={child.goalCost === 0 ? '' : child.goalCost} onChange={(e) => handleChange(child.id, 'goalCost', Number(e.target.value))} style={{ textAlign: isEn ? 'left' : 'right' }}/>
                    </div>

                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                        {isEn ? 'Monthly Savings for this child:' : 'ما تدخره شهرياً لهذا الطفل خصيصاً:'}
                      </label>
                      <FinancialNumberInput min={0} max={9999999} aria-label={isEn ? 'Monthly Savings' : 'الادخار الشهري'} className="input-field" value={child.monthlySavings === 0 ? '' : child.monthlySavings} onChange={(e) => handleChange(child.id, 'monthlySavings', Number(e.target.value))} style={{ textAlign: isEn ? 'left' : 'right' }} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                          {isEn ? 'Years to College' : 'السنوات للجامعة'}
                        </label>
                        <FinancialNumberInput min={0} max={30} formatAs="number" aria-label={isEn ? 'Years to College' : 'السنوات للجامعة'} className="input-field" value={child.yearsToCollege === 0 ? '' : child.yearsToCollege} onChange={(e) => handleChange(child.id, 'yearsToCollege', Number(e.target.value))} style={{ textAlign: isEn ? 'left' : 'right' }}/>
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                          {isEn ? 'Exp. Return (%)' : 'العائد السنوي (%)'}
                        </label>
                        <FinancialNumberInput min={0} max={50} formatAs="number" aria-label={isEn ? 'Expected Return (%)' : 'العائد السنوي (%)'} className="input-field" value={child.expectedReturn === 0 ? '' : child.expectedReturn} onChange={(e) => handleChange(child.id, 'expectedReturn', Number(e.target.value))} step="0.5" style={{ textAlign: isEn ? 'left' : 'right' }}/>
                      </div>
                    </div>
                  </div>

                  {/* RESULTS SIDE */}
                  <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    
                    <div style={{ position: 'relative', width: '180px', height: '180px', marginBottom: '1.5rem' }}>
                      <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={isGoalReached ? 'var(--accent-green)' : 'var(--accent-blue)'} strokeWidth="3" strokeDasharray={`${visualPercent}, 100`} style={{ transition: 'stroke-dasharray 1s ease-in-out' }} />
                      </svg>
                      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', width: '100%' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: isGoalReached ? 'var(--accent-green)' : 'var(--text-primary)', marginBottom: '0.2rem' }}>
                          {actualPercent.toFixed(0)}%
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'center', width: '100%' }}>
                       <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{isEn ? 'Expected Value:' : 'سيملك هذا الطفل:'}</div>
                       <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: isGoalReached ? 'var(--accent-green)' : 'var(--accent-blue)', marginBottom: '1rem' }}>
                         {formatCurrency(finalValue)} {settings?.currency || (isEn ? 'KWD' : 'د.ك')}
                       </div>

                       {/* THE GAP WARNING */}
                       {!isGoalReached ? (
                         <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '1rem', borderRadius: '8px', border: '1px dashed rgba(239, 68, 68, 0.3)' }}>
                           <div style={{ color: 'var(--danger)', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                             <AlertTriangle size={16} /> {isEn ? 'Financial Shortfall (The Gap):' : 'الفجوة المالية (العجز المتوقع):'}
                           </div>
                           <div style={{ fontSize: '1.4rem', color: 'var(--danger)', fontWeight: 'bold', marginBottom: '0.5rem', fontFamily: 'var(--font-mono)' }}>
                             -{formatCurrency(gapAmount)} {settings?.currency||'د.ك'}
                           </div>
                           <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                             {isEn ? 'Increase savings to' : 'ارفع ادخاره الشهري إلى'} <strong style={{ color: 'var(--accent-red)' }}>{formatCurrency(requiredMonthly)}</strong> {isEn ? 'to close the gap.' : 'لسد الفجوة والتغطية بالكامل.'}
                           </div>
                         </div>
                       ) : (
                         <div style={{ color: 'var(--accent-green)', fontSize: '0.9rem', background: 'rgba(16, 185, 129, 0.05)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                           <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}><CheckCircle2 size={18} /> <strong style={{ fontSize: '1.1rem' }}>{isEn ? 'Secured!' : 'مُؤمّن بالكامل!'}</strong></span>
                           <div style={{ fontSize: '1.4rem', color: 'var(--accent-green)', fontWeight: 'bold', marginBottom: '0.5rem', fontFamily: 'var(--font-mono)' }}>
                             +{formatCurrency(Math.abs(gapAmount))} {settings?.currency||'د.ك'}
                           </div>
                           <div style={{ fontSize: '0.85rem' }}>
                             {isEn ? 'Surplus projected above your goal. Excellent planning!' : 'فائض متوقع فوق هدفك الأساسي. خطة طفلك الجامعية ممتازة ومغطاة!'}
                           </div>
                         </div>
                       )}
                    </div>

                  </div>
                </div>
              </div>
            );
          })}

          {children.length > 0 && (
             <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                <button onClick={handleAddChild} className="btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.1rem', borderRadius: '50px', background: 'rgba(99, 179, 237, 0.1)', color: 'var(--accent-blue)', border: '1px dashed var(--accent-blue)' }}>
                  + {isEn ? 'Add Another Child' : 'إضافة طفل آخر لحسابه'}
                </button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
