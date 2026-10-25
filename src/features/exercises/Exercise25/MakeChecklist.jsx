import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { CheckCircle2, CircleDot, Trophy, TrendingUp } from 'lucide-react';
const CHECKLIST_ITEMS = [
  { id: 'q1', text: 'الاقتطاع التلقائي: هل تستقطع جزءاً من راتبك أوتوماتيكياً (أو يدوياً) للاستثمار المستمر؟' },
  { id: 'q2', text: 'التنويع: هل تشعر بالراحة والأمان تجاه درجة التنويع الحالية في محفظتك بناءً على الرادار السابق؟' },
  { id: 'q3', text: 'صناديق التعليم: (إن أمكن) هل تستفيد من الحسابات المعفاة من الضرائب والرسوم للادخار لتعليم الأبناء؟' },
  { id: 'q4', text: 'الرسوم الإدارية: هل أنت راضٍ عن الرسوم التي تدفعها للصناديق؟ (هل تستثمر بـ ETFs بدلاً من صناديق مشتركة مكلفة؟)' },
  { id: 'q5', text: 'صناديق المؤشرات: هل قمت بالبحث عن أرخص وأفضل الصناديق المتداولة (ETFs) مثل Vanguard وغيرها؟' },
  { id: 'q6', text: 'الفائدة والقروض: هل تفهم كيف تسحب القروض ثروتك؟ وهل حاولت إعادة جدولة قرضك (إذا انخفضت الفائدة)؟' },
  { id: 'q7', text: 'الضرائب والفترة الزمنية: هل تستثمر وتصمد لمدة تزيد عن عام على الأقل لتجنب ضرائب وتقلبات المدى القصير؟' },
  { id: 'q8', text: 'تجنب التداول بالهامش (Margin): هل ابتعدت تماماً عن أخذ قروض (Margin) لشراء الأسهم والسندات؟' },
  { id: 'q9', text: 'البحث المستمر: هل تقوم بأبحاثك الخاصة وتراجع تقارير الأرباح (Annual Reports) قبل أن تضع أموالك؟' },
  { id: 'q10', text: 'مدخرات التقاعد: هل تستفيد بالكامل من خطط الادخار التقاعدي (وخاصةً لو كان مدعوماً من جهة عملك)؟' }
];

export default function MakeChecklist({ userName }) {
  const { financialData, updateExerciseData } = useFinanceData();
  
  // Default structure: s = status (yes/no/na), c = comment
  const initialItems = financialData?.makeChecklist?.items || {
    q1: { s: 'na', c: '' }, q2: { s: 'na', c: '' }, q3: { s: 'na', c: '' }, q4: { s: 'na', c: '' }, 
    q5: { s: 'na', c: '' }, q6: { s: 'na', c: '' }, q7: { s: 'na', c: '' }, q8: { s: 'na', c: '' }, 
    q9: { s: 'na', c: '' }, q10: { s: 'na', c: '' }
  };

  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    updateExerciseData('makeChecklist', { items });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const handleStatusChange = (id, status) => {
    setItems(prev => ({ ...prev, [id]: { ...prev[id], s: status } }));
  };

  const handleCommentChange = (id, value) => {
    setItems(prev => ({ ...prev, [id]: { ...prev[id], c: value } }));
  };

  const isCompleted = Object.values(items).every(item => item.s !== 'na');

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '1000px', textAlign: 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <div style={{ display: 'inline-block', background: 'var(--accent-gold)', color: 'var(--bg-primary)', padding: '0.3rem 1rem', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.8rem', marginBottom: '1rem', letterSpacing: '1px' }}>
              نهاية الجزء الثالث من الدورة
           </div>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
             <CheckCircle2 size={36} /> مراجعة استراتيجية &quot;صناعة الثروة&quot;
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
            وصلنا لنهاية فصل (تنمية الأموال). هذه هي الفرصة الأخيرة لمراجعة ضميرك المالي 
            والاطمئنان أنك أتقنت إدارة المخاطر واختيار الأصول والهروب من الرسوم!
           </p>
        </header>

        <div className="glass-panel" style={{ padding: '2rem' }}>
           <h3 style={{ color: 'var(--accent-primary)', marginBottom: '2rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem' }}>
              أسئلة المراجعة (اقرأ وأجب وابنِ خطتك)
           </h3>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
             {CHECKLIST_ITEMS.map((item, idx) => (
                <div key={item.id} style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', borderRight: '4px solid var(--accent-blue)' }}>
                   <div style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '1.5rem', fontWeight: 'bold' }}>
                      {idx + 1}. {item.text}
                   </div>
                   
                   <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'flex-start' }}>
                      
                      {/* Toggles */}
                      <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-primary)', borderRadius: '30px', padding: '0.4rem', flexShrink: 0 }}>
                         <button 
                           type="button" aria-pressed={items[item.id].s === 'yes'} onClick={() => handleStatusChange(item.id, 'yes')}
                           style={{ 
                             padding: '0.5rem 1rem', borderRadius: '20px', border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s',
                             background: items[item.id].s === 'yes' ? 'var(--accent-green)' : 'transparent',
                             color: items[item.id].s === 'yes' ? '#fff' : 'var(--text-secondary)'
                           }}>
                           <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                             نعم <CircleDot size={16} />
                           </span>
                         </button>
                         <button 
                           type="button" aria-pressed={items[item.id].s === 'no'} onClick={() => handleStatusChange(item.id, 'no')}
                           style={{ 
                             padding: '0.5rem 1rem', borderRadius: '20px', border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s',
                             background: items[item.id].s === 'no' ? 'var(--accent-red)' : 'transparent',
                             color: items[item.id].s === 'no' ? '#fff' : 'var(--text-secondary)'
                           }}>
                           <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                             لا <CircleDot size={16} />
                           </span>
                         </button>
                         <button 
                           type="button" aria-pressed={items[item.id].s === 'na'} onClick={() => handleStatusChange(item.id, 'na')}
                           style={{ 
                             padding: '0.5rem 1rem', borderRadius: '20px', border: 'none', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.2s',
                             background: items[item.id].s === 'na' ? 'var(--glass-border)' : 'transparent',
                             color: items[item.id].s === 'na' ? 'var(--text-primary)' : 'var(--text-secondary)'
                           }}>
                           غير مطبق
                         </button>
                      </div>

                      {/* Comment Input */}
                      <div style={{ flex: '1 1 300px' }}>
                         <input 
                           type="text" 
                           className="input-field" 
                           placeholder="الخطوة القادمة، التعليق، أو قرارك..." aria-label={`تعليق البند ${idx + 1}`}
                           value={items[item.id].c}
                           onChange={(e) => handleCommentChange(item.id, e.target.value)}
                           style={{ width: '100%', fontSize: '0.9rem' }}
                         />
                      </div>

                   </div>
                </div>
             ))}
           </div>

           {isCompleted && (
             <div className="animate-fade-in-up" style={{ marginTop: '3rem', background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(59,130,246,0.1) 100%)', padding: '3rem', borderRadius: '16px', textAlign: 'center', border: '1px solid var(--accent-green)' }}>
                <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', color: 'var(--accent-gold)' }}>
                  <Trophy size={48} />
                  <TrendingUp size={48} />
                </div>
                <h2 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>تهانينا يا {userName || 'مستثمر'}!</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto' }}>
                  لقد أتممت بنجاح &quot;الجزء الثالث: صناعة الثروة&quot; وأصبحت مديراً حقيقياً لأموالك! 
                  أنت الآن لا تقرأ الأخبار فقط، بل تبني محفظة صلبة، تفلتر السندات، تقيم الأسهم، وتتهرب من وحوش القروض والرسوم بحنكة.
                  استعد للجزء الرابع والأخير!
                </p>
             </div>
           )}

        </div>

      </div>
    </div>
  );
}
