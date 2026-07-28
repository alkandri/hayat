import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Trophy, Shield, PartyPopper, Rocket } from 'lucide-react';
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

  const auditTasks = [
    { id: '1', title: isEn ? 'Financial Accountant' : 'المحاسب المالي', desc: isEn ? 'Found a reliable accountant to work with?' : 'هل وجدت محاسباً موثوقاً للعمل معه؟' },
    { id: '2', title: isEn ? 'Bank Fees' : 'رسوم البنوك', desc: isEn ? 'Are you satisfied with your bank\'s fee structure and eliminated drain fees?' : 'هل أنت راضٍ عن هيكل الرسوم في بنكك الحالي وتخلصت من الرسوم الاستنزافية المستمرة؟' },
    { id: '3', title: isEn ? 'Deposit Insurance' : 'تأمين الودائع', desc: isEn ? 'Do you fully understand how much of your cash is government-insured?' : 'هل تفهم جيداً مقدار أموالك المؤمنة من قبل الحكومة في حساباتك؟' },
    { id: '4', title: isEn ? 'Budgeting' : 'إعداد الميزانية', desc: isEn ? 'Have you built a clear monthly budget to monitor cash flows?' : 'هل قمت ببناء ميزانية شهرية واضحة لمراقبة التدفقات النقدية؟' },
    { id: '5', title: isEn ? 'Company Benefits' : 'مزايا الشركة', desc: isEn ? 'Have you reviewed and fully utilized all your employer benefits?' : 'هل اطلعت على جميع المزايا التي توفرها جهة عملك واستفدت منها بالكامل؟' },
    { id: '6', title: isEn ? 'Credit Cards' : 'البطاقات الائتمانية', desc: isEn ? 'Cleaned up your credit cards and kept only what you smartly need?' : 'هل قمت بتقليص وتنظيف عدد بطاقاتك الائتمانية واكتفيت بما تحتاجه فقط بذكاء لمعدل تقييم جيد؟' },
    { id: '7', title: isEn ? 'Credit Score' : 'التقييم الائتماني', desc: isEn ? 'Do you know your credit score and feel satisfied with it for future loans?' : 'هل تعرف تقييمك الائتماني وتشعر بالرضا عن مستواك الحالي لضمان أفضل نسب قروض مستقبلية؟' },
    { id: '8', title: isEn ? 'Error Checking' : 'مراجعة الأخطاء', desc: isEn ? 'Do you review your monthly statements to catch erroneous withdrawals or fees?' : 'هل تقوم بمراجعة كشوفات حسابك شهرياً للتأكد من عدم وجود أخطاء في السحب أو الرسوم؟' },
    { id: '9', title: isEn ? 'Identity Protection' : 'حماية الهوية', desc: isEn ? 'Are you taking enough security measures against identity theft and fraud?' : 'هل تتخذ إجراءات أمان كافية لحماية بياناتك من سرقة الهوية والاحتيال الإلكتروني؟' },
    { id: '10', title: isEn ? 'Insurance Coverage' : 'التغطية التأمينية', desc: isEn ? 'Do you have enough insurance (car, life, health) to avoid catastrophic ruin?' : 'هل تمتلك تأميناً كافياً (سيارة، حياة، صحي، وتأمين منازل إن لزم) لتفادي الانتكاسات الكارثية المفاجئة؟' },
    { id: '11', title: isEn ? 'Net Worth Check' : 'حساب المركز المالي', desc: isEn ? 'Have you calculated your net worth and know exactly where you stand?' : 'هل قمت بحساب صافي ثروتك (Net Worth) وعرفت أين تقف مالياً بدقة؟' },
    { id: '12', title: isEn ? 'Filing System' : 'نظام الأرشفة', desc: isEn ? 'Have you designed a reliable system for filing receipts and tax docs?' : 'هل صممت نظاماً مرئياً وموثوقاً لأرشفة فواتيرك، إيصالاتك، ومستنداتك الضريبية؟' },
    { id: '13', title: isEn ? 'Retirement Goals' : 'أهداف التقاعد', desc: isEn ? 'Do you have a rough numerical target for how much you need to retire with dignity?' : 'هل تملك تصوراً ذهنياً ورقمياً تقريبياً عن المبلغ الذي تحتاجه للتقاعد بكرامة مالية؟' },
    { id: '14', title: isEn ? 'Wills and Estates' : 'الوصية الشرعية والمواريث', desc: isEn ? 'Have you laid out clear, documented wills for your heirs according to your laws?' : 'هل قمت بوضع أسس واضحة وموثقة للوصية والأمانات وحقوق الورثة كما يُوصي الشرع الحنيف وقوانين بلدك؟' }
  ];

  const progress = (state.completedTasks.length / auditTasks.length) * 36;
  const isAllDone = state.completedTasks.length === auditTasks.length;

  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isAllDone && state.completedTasks.length > 0) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [isAllDone, state.completedTasks.length]);

  return (
      <div className="center-content" style={{ position: 'relative', overflow: 'hidden', borderRadius: '16px', direction: isEn ? 'ltr' : 'rtl' }}>
        {showConfetti && (
          <div className="animate-fade-in-up" style={{ position: 'absolute', top: '20px', left: 0, right: 0, margin: '0 auto', width: '90%', maxWidth: '500px', background: 'rgba(16, 185, 129, 0.95)', border: '1px solid var(--accent-green)', zIndex: 9999, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', backdropFilter: 'blur(10px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}><Trophy size={32} color="var(--accent-green)" /></div>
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
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Shield size={36} /> {isEn ? 'Comprehensive Protection Audit' : 'تدقيق الدرع المالي الشامل'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '600px', margin: 'auto' }}>
            {isEn 
              ? 'We\'ve reached the end of the Protection module. We won\'t move past this unless your wealth has an unbreakable firewall. Is your financial life secured?' 
              : 'لقد وصلنا إلى ختام وحدة (حماية الأموال). لن نتجاوز هذه المرحلة إلا إذا تأكدنا من بناء أساس صلب وجدار حماية لا ينكسر لثروتك. هل حصّنت حياتك المالية؟'}
          </p>
        </header>

        {/* PROGRESS BAR */}
        <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '16px', border: `1px solid ${isAllDone ? 'var(--accent-green)' : 'var(--glass-border)'}`, marginBottom: '2rem', textAlign: 'center' }}>
           <h3 style={{ margin: 0, marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
              {isEn ? 'Shield Durability' : 'صلابة الدرع المالي'} {isAllDone && <PartyPopper size={24} />}
           </h3>
            <div style={{ 
               width: '100%', 
               height: '14px', 
               background: 'rgba(0, 0, 0, 0.25)', 
               borderRadius: '20px', 
               overflow: 'hidden',
               border: '1px solid rgba(255, 255, 255, 0.05)'
            }}>
               <div style={{ 
                  width: `${(progress / 36) * 100}%`, 
                  height: '100%', 
                  background: isAllDone ? 'linear-gradient(90deg, var(--accent-green), #059669)' : 'linear-gradient(90deg, var(--accent-orange), var(--accent-primary))',
                  transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                  borderRadius: '20px'
               }}></div>
            </div>
           <div style={{ marginTop: '0.5rem', fontWeight: 'bold', color: isAllDone ? 'var(--accent-green)' : 'var(--accent-primary)', fontSize: '1.2rem', direction: 'ltr' }}>
             {Math.round(progress)}% {isAllDone ? (isEn ? '(Fully Protected)' : '(الدرع المكتمل)') : (isEn ? '(of 36%)' : '(من أصل 36%)')}
           </div>
           
           {isAllDone && (
              <div className="animate-fade-in-up" style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', color: 'var(--accent-green)' }}>
                 <strong>{isEn ? 'Exceptional Work!' : 'عمل استثنائي!'} <Rocket size={18} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: '4px' }} /></strong> 
                 {isEn ? ' You have mastered your wealth protection. You are officially qualified to enter the fun part: Wealth Creation.' : ' لقد أتقنت حماية مالك. أنت الآن مؤهل رسمياً للبدء في المرحلة الممتعة: فصل "صناعة الثروات".'}
              </div>
           )}
        </div>

        {/* CHECKLIST */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr)', gap: '1rem' }}>
          {auditTasks.map((task) => {
             const isDone = state.completedTasks.includes(task.id);
             return (
               <div tabIndex={0} role="button" 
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
