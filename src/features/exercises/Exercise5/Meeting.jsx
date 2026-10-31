import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Handshake, Lightbulb, Sparkles, Globe } from 'lucide-react';
import { getCategorizedMentors } from '@/shared/api/mentorsDb';

export default function Meeting() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const CATEGORIZED_MENTORS = getCategorizedMentors(isEn);

  const initialMentorship = financialData?.mentorship || {
    mentorName: '',
    tips: [
      { id: 1, tip: '', action: '' },
      { id: 2, tip: '', action: '' },
      { id: 3, tip: '', action: '' },
      { id: 4, tip: '', action: '' },
      { id: 5, tip: '', action: '' }
    ]
  };

  const [mentorName, setMentorName] = useState(initialMentorship.mentorName);
  const [tips, setTips] = useState(initialMentorship.tips);

  useEffect(() => {
    updateExerciseData('mentorship', { mentorName, tips });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mentorName, tips]);

  const handleTipChange = (id, field, value) => {
    const updated = tips.map(t => t.id === id ? { ...t, [field]: value } : t);
    setTips(updated);
  };

  const handleSelectMentor = (mentor) => {
    if (window.confirm(isEn 
      ? `Are you sure you want to load ${mentor.name}'s data? (Current inputs will be replaced)` 
      : `هل أنت متأكد من رغبتك في استخدام بيانات ${mentor.name}؟ (سيتم استبدال المدخلات الحالية بالكامل)`)) {
      setMentorName(mentor.name);
      setTips(mentor.tips);
    }
  };

  const isFormComplete = mentorName && tips.every(t => t.tip.trim() !== '');

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            <Handshake size={36} /> {isEn ? 'Financial Mentorship Meeting' : 'اجتماع الإرشاد المالي'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn 
              ? 'Wealth is not built in a vacuum. Sit down with a financial expert or wise figure map out 5 rules to follow.' 
              : 'الثروة لا تُبنى في الفراغ. اجلس مع شخص خبير أو حكيم مالياً، واستخلص منه ٥ نصائح ستغير طريقة توفيرك للمال بشكل عملي.'}
          </p>
        </header>

        {/* Mentor Name Input & Selection Dropdown */}
        <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)', marginBottom: '3rem' }}>
          
          <div style={{ marginBottom: '1.5rem', background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
             <h4 style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                <Lightbulb size={18} /> {isEn ? 'Choose a legend to auto-fill their timeless advice, or enter your own mentor:' : 'اختر مرشداً مالياً لملء النصائح تلقائياً، أو أدخل مرشدك الخاص بالأسفل:'}
             </h4>
             <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
               <select
                 aria-label={isEn ? 'Select a Financial Mentor' : 'اختر المرشد المالي المناسب'}
                 className="input-field"
                 style={{ 
                   width: '100%', 
                   padding: '0.75rem 1rem', 
                   fontSize: '0.95rem', 
                   background: 'var(--bg-card)', 
                   border: '1px solid var(--glass-border)', 
                   borderRadius: 'var(--radius)', 
                   color: 'var(--text-primary)', 
                   cursor: 'pointer',
                   outline: 'none',
                   transition: 'border-color 0.2s'
                 }}
                 onChange={(e) => {
                   const mentorId = e.target.value;
                   if (!mentorId) return;
                   const allMentors = CATEGORIZED_MENTORS.flatMap(c => c.mentors);
                   const selected = allMentors.find(m => m.id === mentorId);
                   if (selected) {
                     handleSelectMentor(selected);
                   }
                   e.target.value = ''; // Reset select
                 }}
                 defaultValue=""
               >
                 <option value="" disabled>
                   {isEn ? 'Select a Financial Mentor...' : 'اختر المرشد المالي المناسب...'}
                 </option>
                 {CATEGORIZED_MENTORS.map(cat => (
                   <optgroup key={cat.categoryId} label={cat.category} style={{ background: 'var(--bg-card)', color: 'var(--accent-gold)', fontWeight: 'bold' }}>
                     {cat.mentors.map(m => (
                       <option key={m.id} value={m.id} style={{ color: 'var(--text-primary)', background: 'var(--bg-card)' }}>
                         {m.name}: {m.desc}
                       </option>
                     ))}
                   </optgroup>
                 ))}
               </select>
             </div>
          </div>

          <label style={{ display: 'block', marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 'bold' }}>
            {isEn ? 'Or enter the name of your own expert / mentor:' : 'أو أدخل اسم الخبير / المرشد المالي الخاص بك:'}
          </label>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <input 
              type="text" 
              className="input-field" 
              style={{ flex: 1, fontSize: '1.5rem', textAlign: 'center', borderColor: mentorName ? 'var(--accent-green)' : 'var(--glass-border)' }}
              aria-label={isEn ? 'Mentor name' : 'اسم المرشد المالي'}
              placeholder={isEn ? "e.g. My Uncle, or Financial Advisor..." : "مثال: خالي محمد، أو المستشار المالي..."} 
              value={mentorName} 
              onChange={(e) => setMentorName(e.target.value)} 
            />
            {mentorName && (
              <a 
                href={`https://www.google.com/search?q=${encodeURIComponent(mentorName + ' financial advice')}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-secondary"
                style={{ height: '100%', padding: '0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
                title={isEn ? 'Search Google' : 'البحث في جوجل'}
              >
                <Globe size={20} />
              </a>
            )}
          </div>
        </div>

        {/* Tips Container */}
        {mentorName && (
          <div className="animate-fade-in-up">
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              {isEn ? 'What are the 5 golden rules provided by ' : 'ما هي النصائح الذهبية الـ 5 التي قدمها لك '} 
              <span style={{ color: 'var(--accent-gold)' }}>{mentorName}</span>{isEn ? '?' : '؟'}
              <a 
                href={`https://www.google.com/search?q=${encodeURIComponent(mentorName + ' financial advice')}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'none' }}
              >
                <Globe size={14} /> {isEn ? 'Search on Google' : 'ابحث عنه في جوجل'}
              </a>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {tips.map((tipObj) => (
                <div key={tipObj.id} style={{ background: 'rgba(255,255,255,0.02)', padding: '2rem', borderRadius: '16px', borderLeft: '4px solid var(--accent-gold)' }}>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-gold)' }}>{isEn ? `Rule #${tipObj.id}` : `نصيحة #${tipObj.id}`}</label>
                    <textarea 
                      aria-label={isEn ? 'Select a Financial Mentor' : 'اختر المرشد المالي المناسب'}
                 className="input-field" 
                      rows="2"
                      placeholder={isEn ? "Write the wisdom exactly as spoken..." : "اكتب الحكمة أو النصيحة كما قالها..."} 
                      value={tipObj.tip || ''}
                      onChange={(e) => handleTipChange(tipObj.id, 'tip', e.target.value)}
                    ></textarea>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-green)' }}>{isEn ? 'How will you apply this practically to your budget?' : 'كيف ستطبق هذه النصيحة عملياً في موازنتك؟'}</label>
                    <textarea 
                      aria-label={isEn ? 'Select a Financial Mentor' : 'اختر المرشد المالي المناسب'}
                 className="input-field" 
                      rows="2"
                      style={{ background: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.2)' }}
                      placeholder={isEn ? "e.g. I will cancel subscriptions or transfer cash immediately on payday..." : "مثال: سأقوم بتقليل اشتراكاتي الشهرية، أو سأحول نسبة فور استلام الراتب..."} 
                      value={tipObj.action || ''}
                      onChange={(e) => handleTipChange(tipObj.id, 'action', e.target.value)}
                    ></textarea>
                  </div>
                  
                </div>
              ))}
            </div>

            {/* Achievement Badge */}
            {isFormComplete && (
              <div className="animate-fade-in-up" style={{ marginTop: '3rem', padding: '2rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '16px', border: '2px dashed var(--accent-green)', textAlign: 'center' }}>
                <h3 style={{ color: 'var(--accent-green)', fontSize: '1.5rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Sparkles size={24} /> {isEn ? 'A great step towards wealth!' : 'خطوة رائعة نحو الثراء!'}
                </h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {isEn 
                   ? 'You have extracted personal wisdom. These rules will be part of your financial OS.' 
                   : 'لقد استخلصت حكمتك الخاصة. سيتم دمج هذه النصائح وحفظها لترافقك دائماً في الميزانية كتذكير دائم لك.'}
                </p>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
