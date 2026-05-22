import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Landmark, Target } from 'lucide-react';
const QUESTIONS = [
  { id: 'q1', label: 'نسبة تأمين ودائعك؟ (Insurance)', en: 'Deposit Insurance (%)' },
  { id: 'q2', label: 'معدل الفائدة / الأرباح؟ (Interest Rate)', en: 'Interest Rate' },
  { id: 'q3', label: 'رسوم سحب الكاش؟ (Withdrawal Fees)', en: 'Withdrawal Fees' },
  { id: 'q4', label: 'رسوم الحد الأدنى للرصيد؟ (Min Balance Fees)', en: 'Min Balance Fees' },
  { id: 'q5', label: 'رسوم الشيك المرتجع؟ (Bounced Check Fees)', en: 'Bounced Check Fees' },
  { id: 'q6', label: 'رسوم إغلاق الحساب؟ (Closing Fees)', en: 'Account Closing Fees' },
  { id: 'q7', label: 'رسوم الحوالات الدولية؟ (Wiring Fees)', en: 'International Wiring Fees' },
  { id: 'q8', label: 'الرسوم الإدارية الشهرية؟ (Monthly Fees)', en: 'Monthly Base Fees' },
  { id: 'q9', label: 'رسوم إصدار الشيكات؟ (Checking Fees)', en: 'Checkbook Issuance' },
  { id: 'q10', label: 'رسوم سحب من صرافات أخرى؟ (Other ATM Fees)', en: 'Out-of-network ATM' },
  { id: 'q11', label: 'رسوم العمليات الدولية؟ (Foreign Transaction Fees)', en: 'Foreign Transaction Fees' },
  { id: 'q12', label: 'رسوم إضافية مخفية؟ (Other Fees)', en: 'Other Hidden Fees' },
];

export default function BankComparison() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  
  const settings = financialData?.settings || {};
  const country = settings.country || (isEn ? 'your country' : 'دولة إقامتك');

  const getDefaultBanks = () => {
    if (country === 'Kuwait' || country === 'الكويت') {
      return [
        { id: 'b_nbk', name: 'NBK (الوطني)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0' },
        { id: 'b_kfh', name: 'KFH (بيتك)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '10', q6: '0', q7: '5', q8: '0', q9: '0', q10: '0.5', q11: '2.5', q12: '0' },
        { id: 'b_boubyan', name: 'Boubyan (بوبيان)', q1: '100', q2: '4.0', q3: '0', q4: '0', q5: '10', q6: '0', q7: '4', q8: '0', q9: '0', q10: '0.5', q11: '2.0', q12: '0' },
      ];
    } else if (country === 'Saudi Arabia' || country === 'السعودية') {
      return [
        { id: 'b_rajhi', name: 'Al Rajhi (الراجحي)', q1: '100', q2: '4.8', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.75', q12: '0' },
        { id: 'b_alahli', name: 'SNB (الأهلي)', q1: '100', q2: '4.5', q3: '0', q4: '0', q5: '50', q6: '0', q7: '50', q8: '0', q9: '0', q10: '2', q11: '2.75', q12: '0' },
        { id: 'b_alinma', name: 'Alinma (الإنماء)', q1: '100', q2: '4.6', q3: '0', q4: '0', q5: '50', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.0', q12: '0' },
      ];
    } else if (country === 'UAE' || country === 'الإمارات') {
      return [
        { id: 'b_enbd', name: 'ENBD (الإمارات دبي الوطني)', q1: '100', q2: '4.0', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0' },
        { id: 'b_adcb', name: 'ADCB (أبوظبي التجاري)', q1: '100', q2: '4.2', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0' },
        { id: 'b_dib', name: 'DIB (دبي الإسلامي)', q1: '100', q2: '3.8', q3: '0', q4: '0', q5: '100', q6: '0', q7: '40', q8: '0', q9: '0', q10: '2', q11: '2.5', q12: '0' },
      ];
    }
    return [
      { id: 'b_1', name: isEn ? 'Bank A' : 'البنك الأول', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 'b_2', name: isEn ? 'Bank B' : 'البنك الثاني', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' },
      { id: 'b_3', name: isEn ? 'Bank C' : 'البنك الثالث', q1: '', q2: '', q3: '', q4: '', q5: '', q6: '', q7: '', q8: '', q9: '', q10: '', q11: '', q12: '' }
    ];
  };

  const initialData = Array.isArray(financialData?.bankComparison) && financialData.bankComparison.length > 0 ? financialData.bankComparison : getDefaultBanks();
  
  const [banks, setBanks] = useState(initialData);
  const safeBanks = Array.isArray(banks) ? banks : [];
  const [isFetching, setIsFetching] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);

  useEffect(() => {
    updateExerciseData('bankComparison', safeBanks);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banks]);

  const handleInputChange = (bankId, field, value) => {
    setBanks(prev => Array.isArray(prev) ? prev.map(b => b.id === bankId ? { ...b, [field]: value } : b) : getDefaultBanks());
  };

  const addBank = () => {
    const newBank = { id: `b_${Date.now()}`, name: isEn ? 'New Bank Name...' : 'اسم البنك...' };
    setBanks([...safeBanks, newBank]);
  };

  const removeBank = (bankId) => {
    setBanks(safeBanks.filter(b => b.id !== bankId));
  };

  return (
    <div className="center-content" style={{ maxWidth: '100%' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '100%', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-blue)' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Landmark size={36} /> {isEn ? 'Bank Shield & Comparison' : 'أمان الأموال ومقارنة البنوك'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: '1rem auto' }}>
            {isEn 
              ? `Are you losing wealth to hidden fees? We will attempt to fetch data for ${country}, or you can enter it manually.` 
              : `هل تضيع ثروتك بسبب الرسوم المخفية؟ سنحاول جلب معدلات ورسوم بنوك ( ${country} ) تلقائياً، وإن لم تتوفر قم بسؤالهم وإدخالها يدوياً.`}
          </p>
        </header>



        {safeBanks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', background: 'var(--bg-secondary)', borderRadius: '16px', border: '2px dashed var(--glass-border)' }}>
             <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>{isEn ? 'No banks added yet.' : 'لا توجد بنوك للمقارنة حالياً'}</h3>
             <button onClick={addBank} className="btn btn-primary" style={{ background: 'var(--accent-blue)', color: '#fff', fontSize: '1.1rem' }}>
               + {isEn ? 'Add Bank to Compare' : 'إضافة بنك للمقارنة'}
             </button>
          </div>
        ) : (
          <div className="custom-scroll" style={{ display: 'grid', gridAutoFlow: 'column', justifyContent: 'center', gap: '1.5rem', width: '100%', overflowX: 'auto', padding: '0 1rem 2rem 1rem' }}>
              
              {/* ROW HEADERS (Sticky left conceptually) */}
              <div style={{ display: 'flex', flexDirection: 'column', width: '200px', flexShrink: 0, gap: '1rem' }}>
                <div style={{ height: '30px' }}></div>
                <div style={{ height: '70px', display: 'flex', alignItems: 'flex-end', paddingBottom: '1rem', color: 'var(--text-secondary)' }}>
                  <strong>{isEn ? 'Metrics & Fees' : 'معايير التقييم البنكي'}</strong>
                </div>
                {QUESTIONS.map(q => (
                  <div key={q.id} style={{ height: '50px', display: 'flex', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-primary)', background: 'var(--glass-bg)', padding: '0 1rem', borderRadius: '8px' }}>
                    {isEn ? q.en : q.label}
                  </div>
                ))}
                <div style={{ height: '50px', display: 'flex', alignItems: 'center', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.05)', padding: '0 1rem', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  {isEn ? 'Total Deductions/Fees' : 'التكلفة السنوية التقديرية'}
                </div>
              </div>

              {/* BANKS COLUMNS */}
              {safeBanks.map((bank, index) => (
                <div key={bank.id} className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', width: '220px', flexShrink: 0, gap: '1rem' }}>
                  
                  <div style={{ height: '30px', display: 'flex', justifyContent: isEn ? 'flex-end' : 'flex-start', alignItems: 'flex-end' }}>
                     <button aria-label="Remove bank" onClick={() => removeBank(bank.id)} style={{ background: 'var(--danger)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem' }} title={isEn ? "Remove" : "حذف"}>×</button>
                  </div>

                  <div style={{ height: '70px' }}>
                     <input 
                       type="text" 
                       value={bank.name} 
                       onChange={(e) => handleInputChange(bank.id, 'name', e.target.value)}
                       style={{ 
                         width: '100%', height: '100%', 
                         background: 'var(--bg-secondary)', 
                         border: '2px solid var(--accent-blue)', 
                         borderRadius: '12px', 
                         textAlign: 'center',
                         color: 'var(--text-primary)',
                         fontWeight: 'bold',
                         fontSize: '0.95rem',
                         outline: 'none',
                         padding: '0.5rem'
                       }}
                       placeholder={isEn ? "Bank Name..." : "اسم البنك..."}
                     />
                  </div>
                  
                  {QUESTIONS.map(q => {
                    const hasValue = bank[q.id] !== undefined && String(bank[q.id]).trim() !== '';
                    const needsAttention = fetchFailed && !hasValue;
                    
                    return (
                    <div key={`${bank.id}-${q.id}`} style={{ height: '50px' }}>
                      <input 
                        type="text" 
                        placeholder={isEn ? "Enter Value/Rate..." : "أدخل القيمة/النسبة..."}
                        className="input-field"
                        value={bank[q.id] !== undefined ? bank[q.id] : ''}
                        onChange={(e) => handleInputChange(bank.id, q.id, e.target.value)}
                        style={{ 
                          height: '100%', 
                          fontSize: '0.9rem', 
                          textAlign: 'center',
                          transition: 'all 0.3s',
                          border: needsAttention ? '1px solid var(--danger)' : '1px solid var(--border)',
                          backgroundColor: needsAttention ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-input)'
                        }}
                      />
                    </div>
                  )})}
                  
                  <div style={{ height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '12px', border: '2px dashed rgba(239, 68, 68, 0.3)' }}>
                    {(() => {
                      const sum = QUESTIONS.reduce((acc, currentQ) => {
                        const val = parseFloat(bank[currentQ.id]);
                        // Filter out question 1 & 2 because they are insurance vs interest. Fees are 3-12.
                        if (currentQ.id === 'q1' || currentQ.id === 'q2') return acc;
                        return acc + (isNaN(val) ? 0 : val);
                      }, 0);
                      return sum > 0 ? sum + ' ' + (financialData?.settings?.currencySymbol || '') : '-';
                    })()}
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px' }}>
                <button aria-label={isEn ? 'Add' : 'إضافة'} onClick={addBank} style={{ background: 'var(--glass-bg)', border: '2px dashed var(--accent-blue)', color: 'var(--accent-blue)', borderRadius: '12px', width: '100%', height: '70%', cursor: 'pointer', fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.2s' }}>
                  +
                </button>
              </div>
              
            </div>
          )}
        
        {safeBanks.length > 0 && (
          <>
            <div style={{ marginTop: '2rem', background: 'rgba(56, 189, 248, 0.1)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--accent-blue)', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--accent-blue)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Target size={24} /> {isEn ? 'The Final Step' : 'الخطوة الأخيرة'}</h3>
              <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.6' }}>
                {isEn 
                 ? "The bank offering the lowest hidden fees and the highest deposit interest is your winner. Open an account with them and transfer your core wealth!"
                 : "بعد تعبئة هذا الجدول، البنك الذي يقدم (أقل رسوم) + (أعلى نسبة توفير) + (تغطية تأمينية) هو الفائز. قم بفتح حساب لديهم وانقل أموالك الرئيسية فوراً لحمايتها!"}
              </p>
            </div>
            
            {/* Affiliate CTA */}
            <div className="glass-panel" style={{ marginTop: '2rem', padding: '2rem', textAlign: 'center', border: '1px solid var(--accent-gold)' }}>
              <h4 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '1rem' }}>
                {isEn ? 'Looking for international banking?' : 'تبحث عن بنك دولي وبطاقات بدون رسوم؟'}
              </h4>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
                {isEn 
                  ? 'Open a multi-currency account with zero hidden fees and get premium cards today.' 
                  : 'افتح حساب متعدد العملات بدون رسوم مخفية واحصل على بطاقات مميزة للسفر والتجارة.'}
              </p>
              <button 
                className="btn btn-primary" 
                style={{ background: 'var(--accent-gold)', color: 'var(--text-on-gold)', fontWeight: 'bold' }}
                onClick={() => window.open('https://example.com/affiliate-link', '_blank')}
              >
                {isEn ? 'Open Account Now (Partner)' : 'افتح حسابك الآن (شريك معتمد)'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}