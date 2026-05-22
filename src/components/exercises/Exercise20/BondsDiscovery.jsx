import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { ScrollText, Search, Lightbulb } from 'lucide-react';
export default function BondsDiscovery() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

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

  const bondETFs = [
    { symbol: 'BND', name: 'Vanguard Total Bond Market ETF', desc: isEn ? 'Total US Bond Market.' : 'سوق السندات الأمريكي الشامل.' },
    { symbol: 'TLT', name: 'iShares 20+ Year Treasury Bond ETF', desc: isEn ? 'US long-term treasury bonds (20+ years).' : 'سندات الخزانة الأمريكية طويلة الأجل (20+ سنة).' },
    { symbol: 'TIP', name: 'iShares TIPS Bond ETF', desc: isEn ? 'Treasury Inflation-Protected Securities.' : 'سندات محمية من التضخم.' },
    { symbol: 'VLTCX', name: 'Vanguard Long-Term Corporate Bd Idx', desc: isEn ? 'Long-term corporate bonds.' : 'سندات شركات كبرى طويلة الأجل.' },
    { symbol: 'ISHG', name: 'iShares 1-3 Yr Int Treasury Bond', desc: isEn ? 'Short-term international treasury bonds.' : 'سندات خزانة دولية قصيرة الأجل.' },
    { symbol: 'BNDX', name: 'Vanguard Total International Bond', desc: isEn ? 'Total International Bond Market.' : 'سوق السندات الدولي الشامل.' }
  ];

  const questions = [
    { id: 'q1', text: isEn ? 'Search Yahoo Finance: What percentage of bonds hold an excellent (AAA) credit rating in BNDX?' : 'ابحث في Yahoo Finance: ما هي نسبة السندات التي تمتلك تقييماً ائتمانياً ممتازاً (AAA) أو أعلى في صندوق (BNDX)؟', hint: isEn ? 'Search BNDX then go to the Holdings or Profile tab.' : 'ابحث عن BNDX ثم اذهب لتبويب Holdings أو Profile.' },
    { id: 'q2', text: isEn ? 'Search Yahoo Finance: What percentage of bonds have a (AAA) rating in the TLT fund?' : 'ابحث في Yahoo Finance: ما هي نسبة السندات ذات التقييم (AAA) في صندق الخزانة (TLT)؟', hint: isEn ? 'US Government bonds are fully backed and considered the safest.' : 'السندات الحكومية الأمريكية عادة ما تكون مدعومة بالكامل وتعتبر الأكثر أماناً.' },
    { id: 'q3', text: isEn ? 'What does the acronym TIPS stand for in bonds? Why is it important if prices rise?' : 'ماذا يعني اختصار TIPS في عالم السندات؟ ولماذا يعتبر مهماً إذا ارتفعت الأسعار؟', hint: isEn ? 'Google "What does Treasury TIPS stand for".' : 'ابحث في جوجل عن "What does Treasury TIPS stand for".' },
    { id: 'q4', text: isEn ? 'Using Yahoo Finance: What are the top 5 holdings of VLTCX?' : 'باستخدام Yahoo Finance: ما هي أكبر 5 مراكز (Holdings) تملكها أداة (VLTCX)؟', hint: isEn ? 'This fund invests in corporate debt. Look at who they are lending to!' : 'هذا الصندوق يستثمر في ديون الشركات، انظر إلى من يقرضون أموالهم!' },
    { id: 'q5', text: isEn ? 'For the ISHG international bond fund, what are the top 5 countries it invests in?' : 'بالنسبة لصندوق السندات الدولية (ISHG)، ما هي أكثر 5 دول (Countries) يستثمر فيها الصندوق ويحمل سنداتها؟', hint: isEn ? 'This gives you an idea of Geographic Exposure.' : 'هذا سيعطيك فكرة عن التوزيع الجغرافي للمخاطر (Geographic Exposure).' },
    { id: 'q6', text: isEn ? 'In the BNDX fund, what are the top 3 countries it invests in?' : 'في صندوق السندات الدولية الشامل (BNDX)، ما هي أكثر 3 دول يستثمر الصندوق بها؟', hint: isEn ? 'Check the Holdings > Sector/Country weightings section.' : 'راجع قسم Holdings > Sector/Country weightings.' }
  ];

  return (
    <div className="center-content" style={{ paddingBottom: '4rem', direction: isEn ? 'ltr' : 'rtl' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-primary)' }}>
             <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><ScrollText size={36} /> {isEn ? 'Exploring the World of Bonds' : 'استكشاف عالم السندات (Bonds)'}</span>
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
             {isEn 
               ? 'Bonds are the "shield" of your investment portfolio and your anchor of safety. This exercise invites you to research major bond funds and understand how to evaluate their safety.' 
               : 'السندات هي "درع" المحفظة الاستثمارية ومرساة الأمان. يدعوك هذا التمرين للبحث الميداني للتعرف على أبرز صناديق السندات العالمية وكيفية تقييم درجة أمانها.'}
           </p>
        </header>

        {/* BOND ETFS CHEAT SHEET */}
        <div style={{ marginBottom: '3rem' }}>
           <h3 style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>
             {isEn ? 'Popular Bond ETFs' : 'أشهر صناديق السندات المتداولة (ETFs)'}
           </h3>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
             {bondETFs.map(bond => (
               <div key={bond.symbol} className="glass-panel" style={{ padding: '1rem', borderLeft: isEn ? '4px solid var(--accent-gold)' : 'none', borderRight: isEn ? 'none' : '4px solid var(--accent-gold)', borderRadius: isEn ? '0 12px 12px 0' : '12px 0 0 12px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', flexDirection: isEn ? 'row' : 'row' }}>
               <h3 style={{ margin: 0, color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Search size={24} /> {isEn ? 'Field Research Workbook (Yahoo Finance)' : 'دفتر البحث الميداني (أسئلة من Yahoo Finance)'}
               </h3>
               <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  {isEn ? 'Open Yahoo Finance ↗' : 'افتح Yahoo Finance ↗'}
               </a>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {questions.map((q, i) => (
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
                           <span style={{ color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '4px' }}><Lightbulb size={14} /> {isEn ? 'Hint:' : 'تلميح:'}</span> {q.hint}
                         </div>
                         <textarea 
                           className="input-field" 
                           rows="2" 
                           placeholder={isEn ? "Write your answer or findings here..." : "اكتب إجابتك أو ما توصلت إليه من بحثك هنا..."}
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
               {isEn 
                 ? 'Once you finish, you will understand why nobody puts 100% of their wealth in stocks. Bonds are the fortress that protects your portfolio during crises!' 
                 : 'بمجرد انتهائك من الإجابة، ستكون قد فهمت لماذا لا يتم وضع كامل ثروة أي إنسان في الأسهم فقط. السندات هي حصن الأمان الذي يحمي محفظتك وقت الأزمات!'}
             </p>
           </div>
        </div>

      </div>
    </div>
  );
}
