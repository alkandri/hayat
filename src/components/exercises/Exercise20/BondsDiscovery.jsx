import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';

const BOND_ETFS = [
  { symbol: 'BND', name: 'Vanguard Total Bond Market ETF', desc: 'سوق السندات الأمريكي الشامل.' },
  { symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond ETF', desc: 'سندات الخزانة الأمريكية طويلة الأجل (20+ سنة).' },
  { symbol: 'TIP', name: 'iShares TIPS Bond ETF', desc: 'سندات محمية من التضخم.' },
  { symbol: 'VLTCX', name: 'Vanguard Long-Term Corporate Bd Idx', desc: 'سندات شركات كبرى طويلة الأجل.' },
  { symbol: 'ISHG', name: 'iShares 1-3 Yr Int Treasury Bond', desc: 'سندات خزانة دولية قصيرة الأجل.' },
  { symbol: 'BNDX', name: 'Vanguard Total International Bond', desc: 'سوق السندات الدولي الشامل.' }
];

const QUESTIONS = [
  { id: 'q1', text: 'ابحث في Yahoo Finance: ما هي نسبة السندات التي تمتلك تقييماً ائتمانياً ممتازاً (AAA) أو أعلى في صندوق (BNDX)؟', hint: 'ابحث عن BNDX ثم اذهب لتبويب Holdings أو Profile.' },
  { id: 'q2', text: 'ابحث في Yahoo Finance: ما هي نسبة السندات ذات التقييم (AAA) في صندق الخزانة (TLT)؟', hint: 'السندات الحكومية الأمريكية عادة ما تكون مدعومة بالكامل وتعتبر الأكثر أماناً.' },
  { id: 'q3', text: 'ماذا يعني اختصار TIPS في عالم السندات؟ ولماذا يعتبر مهماً إذا ارتفعت الأسعار؟', hint: 'ابحث في جوجل عن "What does Treasury TIPS stand for".' },
  { id: 'q4', text: 'باستخدام Yahoo Finance: ما هي أكبر 5 مراكز (Holdings) تملكها أداة (VLTCX)؟', hint: 'هذا الصندوق يستثمر في ديون الشركات، انظر إلى من يقرضون أموالهم!' },
  { id: 'q5', text: 'بالنسبة لصندوق السندات الدولية (ISHG)، ما هي أكثر 5 دول (Countries) يستثمر فيها الصندوق ويحمل سنداتها؟', hint: 'هذا سيعطيك فكرة عن التوزيع الجغرافي للمخاطر (Geographic Exposure).' },
  { id: 'q6', text: 'في صندوق السندات الدولية الشامل (BNDX)، ما هي أكثر 3 دول يستثمر الصندوق بها؟', hint: 'راجع قسم Holdings > Sector/Country weightings.' }
];

export default function BondsDiscovery() {
  const { financialData, updateExerciseData } = useFinanceData();
  const initialData = financialData?.bondsDiscovery?.answers || {
    q1: '', q2: '', q3: '', q4: '', q5: '', q6: ''
  };

  const [answers, setAnswers] = useState(initialData);

  useEffect(() => {
    updateExerciseData('bondsDiscovery', { answers });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const handleChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-primary)' }}>📜 استكشاف عالم السندات (Bonds)</h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
            السندات هي "درع" المحفظة الاستثمارية ومرساة الأمان. 
            يدعوك هذا التمرين للبحث الميداني للتعرف على أبرز صناديق السندات العالمية وكيفية تقييم درجة أمانها.
           </p>
        </header>

        {/* BOND ETFS CHEAT SHEET */}
        <div style={{ marginBottom: '3rem' }}>
           <h3 style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>أشهر صناديق السندات المتداولة (ETFs)</h3>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
             {BOND_ETFS.map(bond => (
               <div key={bond.symbol} className="glass-panel" style={{ padding: '1rem', borderLeft: '4px solid var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
               <h3 style={{ margin: 0, color: 'var(--accent-blue)' }}>🔍 دفتر البحث الميداني (أسئلة من Yahoo Finance)</h3>
               <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  افتح Yahoo Finance ↗
               </a>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {QUESTIONS.map((q, i) => (
                <div key={q.id}>
                   <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ 
                        background: 'var(--bg-secondary)', color: 'var(--accent-primary)', 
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
                           placeholder="اكتب إجابتك أو ما توصلت إليه من بحثك هنا..."
                           value={answers[q.id]}
                           onChange={e => handleChange(q.id, e.target.value)}
                           style={{ resize: 'vertical' }}
                         />
                      </div>
                   </div>
                </div>
             ))}
           </div>
           
           <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid var(--accent-green)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-primary)', margin: 0 }}>
               بمجرد انتهائك من الإجابة، ستكون قد فهمت لماذا لا يتم وضع كامل ثروة أي إنسان في الأسهم فقط. 
               السندات هي حصن الأمان الذي يحمي محفظتك وقت الأزمات!
             </p>
           </div>
        </div>

      </div>
    </div>
  );
}
