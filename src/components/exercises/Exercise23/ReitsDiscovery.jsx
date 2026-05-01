import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';

const REIT_ETFS = [
  { symbol: 'VNQ', name: 'Vanguard REIT ETF', desc: 'صندوق فانغارد العقاري الضخم (أمريكا).' },
  { symbol: 'SRET', name: 'Global X SuperDividend REIT', desc: 'صندوق عالي التوزيعات العقارية عالمياً.' },
  { symbol: 'XRE.TO', name: 'iShares S&P/TSX Capped REIT', desc: 'صندوق كندي للعقارات.' },
  { symbol: 'SCHH', name: 'Schwab US REIT ETF', desc: 'صندوق تشارلز شواب العقاري الأمريكي.' },
  { symbol: 'REET', name: 'iShares Global REIT', desc: 'صندوق عقاري دولي شامل.' },
  { symbol: 'RWR', name: 'SPDR Dow Jones REIT', desc: 'صندوق مؤشر داو جونز العقاري.' }
];

const QUESTIONS = [
  { id: 'q1', text: 'ابحث في Yahoo Finance: ما هي نسبة الرسوم الإدارية (Expense Ratio) لصندوق (VNQ)؟ وما هي الشركات التي تحتل المراكز من 2 إلى 5 داخله؟', hint: 'ستجد الرسوم في Summary بينما المراكز الاستثمارية ستجدها في تبويب Holdings.' },
  { id: 'q2', text: 'ما هو تاريخ التأسيس (Inception Date) لصندوق عالي التوزيعات (SRET)؟', hint: 'ابحث في قسم Profile الخاص بالصندوق.' },
  { id: 'q3', text: 'في أي دولة تتركز استثمارات الصندوق (XRE.TO)؟', hint: 'لاحظ الرمز (.TO) وأيضاً يمكنك مراجعة قسائم Holdings لمعرفة التوزيع الجغرافي.' },
  { id: 'q4', text: 'كم يبلغ العائد الموزع (Dividend Yield) الخاص بأكبر شركة استثمارية داخل صندوق (SCHH)؟', hint: 'يجب أن تجد أولاً ما هي الشركة الأولى في Holdings الخاصة بـ SCHH، ثم تبحث عن الشركة نفسها لترى العائد (Yield).' },
  { id: 'q5', text: 'ما هو متوسط حجم التداول اليومي (Average Daily Volume) للصندوق (REET)؟', hint: 'ستجده بوضوح في تبويب Summary، وهو مقياس مهم لسيولة الصندوق.' },
  { id: 'q6', text: 'ما هو حجم القيمة السوقية (Market Cap) للشركة التي تحتل المركز الثالث ضمن استثمارات الصندوق (RWR)؟', hint: 'اذهب إلى Holdings الخاص بـ RWR، استخرج ثالث شركة، ثم ابحث عنها لمعرفة حجمها السوقي.' }
];

export default function ReitsDiscovery() {
  const { financialData, updateExerciseData } = useFinanceData();
  const initialData = financialData?.reitsDiscovery?.answers || {
    q1: '', q2: '', q3: '', q4: '', q5: '', q6: ''
  };

  const [answers, setAnswers] = useState(initialData);

  useEffect(() => {
    updateExerciseData('reitsDiscovery', { answers });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  const handleChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-green)' }}>🏢 استكشاف الصناديق العقارية (REITs)</h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
            الصناديق العقارية (REITs) تتيح لك أن تصبح مالكاً لمراكز تجارية ومستشفيات وناطحات سحاب حول العالم دون عناء الإدارة. 
            في هذا التمرين ستكتشف أشهر هذه الصناديق التي توزع أرباحاً دورية مجزية.
           </p>
        </header>

        {/* REITS ETFS CHEAT SHEET */}
        <div style={{ marginBottom: '3rem' }}>
           <h3 style={{ color: 'var(--accent-gold)', marginBottom: '1rem' }}>أشهر صناديق الاستثمار العقاري المتداولة</h3>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
             {REIT_ETFS.map(bond => (
               <div key={bond.symbol} className="glass-panel" style={{ padding: '1rem', borderLeft: '4px solid var(--accent-green)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
               <h3 style={{ margin: 0, color: 'var(--accent-blue)' }}>🔍 دفتر البحث العقاري من (Yahoo Finance)</h3>
               <a href="https://finance.yahoo.com/" target="_blank" rel="noreferrer" style={{ background: 'var(--accent-blue)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  افتح Yahoo Finance ↗
               </a>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {QUESTIONS.map((q, i) => (
                <div key={q.id}>
                   <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ 
                        background: 'var(--bg-secondary)', color: 'var(--accent-green)', 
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
                           style={{ resize: 'vertical', borderLeft: '2px solid var(--accent-green)' }}
                         />
                      </div>
                   </div>
                </div>
             ))}
           </div>
           
           <div style={{ marginTop: '3rem', padding: '1.5rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', border: '1px solid var(--accent-green)', textAlign: 'center' }}>
             <p style={{ color: 'var(--text-primary)', margin: 0 }}>
               الصناديق العقارية تمكنك من جني الإيجارات دولياً وأنت جالس في منزلك! هل تعتقد أنها أفضل من الاستثمار العقاري التقليدي المرهق؟
             </p>
           </div>
        </div>

      </div>
    </div>
  );
}
