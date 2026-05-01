import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';

const COMMODITY_ETFS = [
  { symbol: 'GLD', name: 'SPDR Gold Shares', desc: 'صندوق الاستثمار في الذهب.' },
  { symbol: 'SLV', name: 'iShares Silver Trust', desc: 'صندوق الاستثمار في الفضة.' },
  { symbol: 'USO', name: 'United States Oil Fund', desc: 'صندوق الاستثمار في النفط.' },
  { symbol: 'RJI', name: 'ELEMENTS Rogers Intl Cmdty', desc: 'مؤشر سلع عالمي متنوع.' },
  { symbol: 'JJC', name: 'iPath Bloomberg Copper', desc: 'صندوق الاستثمار في النحاس.' },
  { symbol: 'GSG', name: 'iShares S&P GSCI Cmdty', desc: 'صندوق الاستثمار في العقود الآجلة للسلع.' }
];

const QUESTIONS = [
  { id: 'q1', text: 'ابحث في Yahoo Finance: ما هو تاريخ التأسيس (Inception Date) لصندوق الذهب (GLD)؟', hint: 'تاريخ التأسيس يعطيك فكرة عن مدى عراقة وتاريخ الصندوق المالي. ابحث في قسم Profile.' },
  { id: 'q2', text: 'ما هو حجم تداول الأسهم (Volume) الذي تم يوم 9 نوفمبر 2017 لصندوق الفضة (SLV)؟', hint: 'ابحث في Historical Data وقم بتغيير التواريخ لمعرفة حجم التداول.' },
  { id: 'q3', text: 'ما هي نسبة الرسوم الإدارية (Expense Ratio) لصندوق النفط (USO)؟', hint: 'الرسوم من أهم محددات نجاح الاستثمار. يمكنك إيجادها في تبويب Summary أو Profile.' },
  { id: 'q4', text: 'كم عدد العقود الآجلة (Futures Contracts) للسلع الموجودة في أداة (RJI)؟', hint: 'هذا الصندوق هو صندوق مؤشرات سلع متنوع بناه الشهير جيم روجرز.' },
  { id: 'q5', text: 'ما هو العائد منذ بداية العام (Year to Date Return - YTD) لصندوق النحاس (JJC)؟', hint: 'العائد (YTD) هو مقياس قياسي مهم جداً. ستجده بسهولة في قسم Summary.' },
  { id: 'q6', text: 'ما هو صافي قيمة الأصول (Net Asset Value - NAV) لصندوق (GSG)؟', hint: 'الـ NAV تعبر عن الحجم الحقيقي لأصول الصندوق. يمكنك إيجادها ضمن إحصاءات الصندوق.' }
];

export default function CommoditiesDiscovery() {
  const { financialData, updateExerciseData } = useFinanceData();
  const initialData = financialData?.commoditiesDiscovery?.answers || {
    q1: '', q2: '', q3: '', q4: '', q5: '', q6: ''
  };

  const [answers, setAnswers] = useState(initialData);

  useEffect(() => {
    updateExerciseData('commoditiesDiscovery', { answers });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const handleChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-orange)' }}>🛢️ استكشاف السلع الأساسية (Commodities)</h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
            السلع الأساسية (مثل الذهب والنفط) هي ملاذك الآمن للتحوط ضد التضخم (Inflation Hedge). 
            قم بهذا البحث الميداني للتعرف على أبرز الصناديق المتداولة للسلع وكيفية الحصول على بياناتها الحقيقية.
           </p>
        </header>

        {/* COMMODITY ETFS CHEAT SHEET */}
        <div style={{ marginBottom: '3rem' }}>
           <h3 style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>أشهر صناديق السلع الأساسية (ETFs)</h3>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
             {COMMODITY_ETFS.map(bond => (
               <div key={bond.symbol} className="glass-panel" style={{ padding: '1rem', borderLeft: '4px solid var(--accent-orange)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                 <div style={{ background: 'var(--bg-primary)', padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--text-primary)' }}>
                   {bond.symbol}
                 </div>
                 <div>
                   <div style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 'bold' }}>{bond.name}</div>
                   <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.2rem' }}>{bond.desc}</div>
                 </div>
               </div>
             ))}
           </div>
        </div>

        {/* WORKBOOK QUESTIONNAIRE */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
               <h3 style={{ margin: 0, color: 'var(--accent-blue)' }}>🔍 دفتر البحث الميداني (Yahoo Finance)</h3>
               <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  افتح Yahoo Finance ↗
               </a>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {QUESTIONS.map((q, i) => (
                <div key={q.id}>
                   <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ 
                        background: 'var(--bg-secondary)', color: 'var(--accent-orange)', 
                        minWidth: '35px', height: '35px', borderRadius: '50%', 
                        display: 'flex', justifyContent: 'center', alignItems: 'center', 
                        fontWeight: 'bold', fontSize: '1.1rem' 
                      }}>
                        {i + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                         <label style={{ fontSize: '1.1rem', color: 'var(--text-primary)', lineHeight: '1.5', display: 'block', marginBottom: '0.5rem' }}>
                           {q.text}
                         </label>
                         <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                           <span style={{ color: 'var(--accent-gold)' }}>💡 تلميح:</span> {q.hint}
                         </div>
                         <textarea 
                           className="input-field" 
                           rows="2" 
                           placeholder="اكتب إجابتك هنا..."
                           value={answers[q.id]}
                           onChange={e => handleChange(q.id, e.target.value)}
                           style={{ resize: 'vertical', borderLeft: '2px solid var(--accent-orange)' }}
                         />
                      </div>
                   </div>
                </div>
             ))}
           </div>
           
           <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '12px', border: '1px solid var(--accent-orange)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-primary)', margin: 0 }}>
               عند الأزمات والتوترات الاقتصادية الكبرى، تكون السلع الأساسية الملاذ الأول للحفاظ على القوة الشرائية ورأس المال!
             </p>
           </div>
        </div>

      </div>
    </div>
  );
}
