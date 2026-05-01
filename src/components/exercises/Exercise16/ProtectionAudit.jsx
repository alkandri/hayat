import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';

const AUDIT_TASKS = [
  { id: '1', title: 'المحاسب المالي', desc: 'هل وجدت محاسباً موثوقاً للعمل معه؟' },
  { id: '2', title: 'رسوم البنوك', desc: 'هل أنت راضٍ عن هيكل الرسوم في بنكك الحالي وتخلصت من الرسوم الاستنزافية المستمرة؟' },
  { id: '3', title: 'تأمين الودائع', desc: 'هل تفهم جيداً مقدار أموالك المؤمنة من قبل الحكومة في حساباتك؟' },
  { id: '4', title: 'إعداد الميزانية', desc: 'هل قمت ببناء ميزانية شهرية واضحة لمراقبة التدفقات النقدية؟' },
  { id: '5', title: 'مزايا الشركة', desc: 'هل اطلعت على جميع المزايا التي توفرها جهة عملك واستفدت منها بالكامل؟' },
  { id: '6', title: 'البطاقات الائتمانية', desc: 'هل قمت بتقليص وتنظيف عدد بطاقاتك الائتمانية واكتفيت بما تحتاجه فقط بذكاء لمعدل تقييم جيد؟' },
  { id: '7', title: 'التقييم الائتماني', desc: 'هل تعرف تقييمك الائتماني وتشعر بالرضا عن مستواك الحالي لضمان أفضل نسب قروض مستقبلية؟' },
  { id: '8', title: 'مراجعة الأخطاء', desc: 'هل تقوم بمراجعة كشوفات حسابك شهرياً للتأكد من عدم وجود أخطاء في السحب أو الرسوم؟' },
  { id: '9', title: 'حماية الهوية', desc: 'هل تتخذ إجراءات أمان كافية لحماية بياناتك من سرقة الهوية والاحتيال الإلكتروني؟' },
  { id: '10', title: 'التغطية التأمينية', desc: 'هل تمتلك تأميناً كافياً (سيارة، حياة، صحي، وتأمين منازل إن لزم) لتفادي الانتكاسات الكارثية المفاجئة؟' },
  { id: '11', title: 'حساب المركز المالي', desc: 'هل قمت بحساب صافي ثروتك (Net Worth) وعرفت أين تقف مالياً بدقة؟' },
  { id: '12', title: 'نظام الأرشفة', desc: 'هل صممت نظاماً مرئياً وموثوقاً لأرشفة فواتيرك، إيصالاتك، ومستنداتك الضريبية؟' },
  { id: '13', title: 'أهداف التقاعد', desc: 'هل تملك تصوراً ذهنياً ورقمياً تقريبياً عن المبلغ الذي تحتاجه للتقاعد بكرامة مالية؟' },
  { id: '14', title: 'الوصية الشرعية والمواريث', desc: 'هل قمت بوضع أسس واضحة وموثقة للوصية والأمانات وحقوق الورثة كما يُوصي الشرع الحنيف وقوانين بلدك؟' }
];

export default function ProtectionAudit() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const initialData = financialData?.protectionAudit || { completedTasks: [] };
  
  const [state, setState] = useState(initialData);

  useEffect(() => {
    updateExerciseData('protectionAudit', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const toggleTask = (taskId) => {
    setState(prev => {
      const isDone = prev.completedTasks.includes(taskId);
      if (isDone) {
        return { completedTasks: prev.completedTasks.filter(t => t !== taskId) };
      } else {
        return { completedTasks: [...prev.completedTasks, taskId] };
      }
    });
  };

  const progress = (state.completedTasks.length / AUDIT_TASKS.length) * 36;
  const isAllDone = state.completedTasks.length === AUDIT_TASKS.length;

  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isAllDone && state.completedTasks.length > 0) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [isAllDone, state.completedTasks.length]);

  return (
      <div className="center-content" style={{ position: 'relative', overflow: 'hidden', borderRadius: '16px' }}>
        {showConfetti && (
          <div className="animate-fade-in-up" style={{ position: 'absolute', top: '20px', left: 0, right: 0, margin: '0 auto', width: '90%', maxWidth: '500px', background: 'rgba(16, 185, 129, 0.95)', border: '1px solid var(--accent-green)', zIndex: 9999, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ fontSize: '2rem' }}>🏆</div>
              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <h4 style={{ margin: 0, color: 'white', fontSize: '1.2rem' }}>{isEn ? 'Protection Shield Complete!' : 'اكتمل الدرع المالي!'}</h4>
                <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
                  {isEn ? 'You are now fully protected. Exceptional work!' : 'عمل استثنائي! لقد أتقنت حماية مالك بالكامل.'}
                </p>
              </div>
            </div>
            <button onClick={() => setShowConfetti(false)} style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer', opacity: 0.8, padding: '0 10px' }}>
              ×
            </button>
          </div>
        )}
        <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '800px', textAlign: isEn ? 'left' : 'right', padding: '1rem' }}>
        
        <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: isAllDone ? 'var(--accent-green)' : 'var(--accent-orange)' }}>
            🛡️ تدقيق الدرع المالي الشامل
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '600px', margin: 'auto' }}>
            لقد وصلنا إلى ختام وحدة (حماية الأموال). لن نتجاوز هذه المرحلة إلا إذا تأكدنا من بناء أساس صلب وجدار حماية لا ينكسر لثروتك. هل حصّنت حياتك المالية؟
          </p>
        </header>

        {/* PROGRESS BAR */}
        <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: `1px solid ${isAllDone ? 'var(--accent-green)' : 'var(--glass-border)'}`, marginBottom: '2rem', textAlign: 'center' }}>
           <h3 style={{ margin: 0, marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
              صلابة الدرع المالي {isAllDone && '🎉'}
           </h3>
           <div style={{ width: '100%', height: '12px', background: 'var(--glass-bg)', borderRadius: '6px', overflow: 'hidden' }}>
              <div style={{ 
                 width: `${(progress / 36) * 100}%`, 
                 height: '100%', 
                 background: isAllDone ? 'var(--accent-green)' : 'linear-gradient(90deg, var(--accent-orange), var(--accent-primary))',
                 transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)'
              }}></div>
           </div>
           <div style={{ marginTop: '0.5rem', fontWeight: 'bold', color: isAllDone ? 'var(--accent-green)' : 'var(--accent-primary)', fontSize: '1.2rem', direction: 'ltr' }}>
             {Math.round(progress)}% {isAllDone ? (isEn ? '(Fully Protected)' : '(الدرع المكتمل)') : (isEn ? '(of 36%)' : '(من أصل 36%)')}
           </div>
           
           {isAllDone && (
              <div className="animate-fade-in-up" style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', color: 'var(--accent-green)' }}>
                 <strong>عمل استثنائي! 🚀</strong> لقد أتقنت حماية مالك. أنت الآن مؤهل رسمياً للبدء في المرحلة الممتعة: فصل "صناعة الثروات".
              </div>
           )}
        </div>

        {/* CHECKLIST */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr)', gap: '1rem' }}>
          {AUDIT_TASKS.map((task) => {
             const isDone = state.completedTasks.includes(task.id);
             return (
               <div 
                 key={task.id}
                 onClick={() => toggleTask(task.id)}
                 style={{
                   background: isDone ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-secondary)',
                   border: `1px solid ${isDone ? 'var(--accent-green)' : 'var(--glass-border)'}`,
                   padding: '1.5rem',
                   borderRadius: '12px',
                   display: 'flex',
                   alignItems: 'center',
                   gap: '1.5rem',
                   cursor: 'pointer',
                   transition: 'all 0.2s',
                   opacity: isDone ? 0.8 : 1
                 }}
                 className="hover-glow"
               >
                 <div style={{ 
                    width: '32px', height: '32px', borderRadius: '50%', 
                    border: `2px solid ${isDone ? 'var(--accent-green)' : 'var(--text-muted)'}`,
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    background: isDone ? 'var(--accent-green)' : 'transparent',
                    color: isDone ? '#fff' : 'var(--text-muted)', fontSize: '1.2rem', transition: 'all 0.2s', flexShrink: 0
                 }}>
                    ✓
                 </div>
                 <div>
                    <h4 style={{ margin: 0, color: isDone ? 'var(--accent-green)' : 'var(--text-primary)', fontSize: '1.1rem', textDecoration: isDone ? 'line-through' : 'none' }}>
                      {task.title}
                    </h4>
                    <p style={{ margin: 0, marginTop: '0.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      {task.desc}
                    </p>
                 </div>
               </div>
             )
          })}
        </div>

      </div>
    </div>
  );
}
