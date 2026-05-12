import { useState, useEffect } from 'react';
import { useFinanceData } from '../../../context/FinanceContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Handshake, Lightbulb, Sparkles, Globe } from 'lucide-react';
const getMentors = (isEn) => [
  {
    name: isEn ? 'Ray Dalio' : 'راي داليو (Ray Dalio)',
    tips: [
      { id: 1, tip: isEn ? 'Radical Transparency and Truth.' : 'الشفافية الراديكالية وتقبل الحقيقة المطلقة.', action: isEn ? 'I will face my financial reality without making excuses.' : 'سأواجه واقعي المالي (ديوني، قلة ادخاري) دون اختلاق أعذار أو إنكار.' },
      { id: 2, tip: isEn ? 'Diversification is the holy grail of investing.' : 'التنويع هو الكأس المقدسة للاستثمار.', action: isEn ? 'I will not put all my eggs in one basket.' : 'لن أضع جميع أموالي في أصل واحد، سأوزع ثروتي بين الأسهم، السندات، والعقار.' },
      { id: 3, tip: isEn ? 'Pain + Reflection = Progress.' : 'ألم + تأمل = تقدم.', action: isEn ? 'I will learn from my past financial mistakes.' : 'سأراجع أخطائي المالية السابقة (خسائر، ديون استهلاكية) لأتعلم منها وأتقدم.' },
      { id: 4, tip: isEn ? 'Cash is trash in the long run.' : 'الكاش النقدي هو الأسوأ على المدى الطويل.', action: isEn ? 'I will invest my surplus to beat inflation.' : 'سأستثمر الفوائض النقدية مباشرة لحمايتها من التضخم (تآكل القوة الشرائية).' },
      { id: 5, tip: isEn ? 'Understand the big debt cycles.' : 'افهم الدورات الاقتصادية وأزمات الديون الكبرى.', action: isEn ? 'I will avoid taking on excessive debt during economic booms.' : 'سأتجنب الاستدانة المفرطة في أوقات الانتعاش وأستعد دائماً للركود الاقتصادي.' }
    ]
  },
  {
    name: isEn ? 'Warren Buffett' : 'وارن بافيت (Warren Buffett)',
    tips: [
      { id: 1, tip: isEn ? 'Rule No. 1: Never lose money. Rule No. 2: Never forget Rule No. 1.' : 'القاعدة الأولى: لا تخسر المال. القاعدة الثانية: لا تنسى القاعدة الأولى أبداً.', action: isEn ? 'I will mitigate risks before investing.' : 'سأقوم ببناء محفظة طوارئ وتقييم المخاطر قبل الدخول في أي استثمار لتحماية رأس مالي.' },
      { id: 2, tip: isEn ? 'Price is what you pay. Value is what you get.' : 'السعر هو ما تدفعه، والقيمة هي ما تحصل عليه.', action: isEn ? 'I will look for intrinsic value.' : 'لن أشتري أسهماً أو أصولاً فقط لأنها مشهورة، بل سأبحث دائماً عن قيمتها الجوهرية (المكررات) قبل القرار.' },
      { id: 3, tip: isEn ? 'Successful investing takes time, discipline, and patience.' : 'الاستثمار الناجح يتطلب الوقت والانضباط والصبر.', action: isEn ? 'I will invest for the long term.' : 'سأستثمر بأسلوب تراكمي طويل الأجل ولن أتابع شاشة الأسهم كل دقيقة.' },
      { id: 4, tip: isEn ? 'Never invest in a business you cannot understand.' : 'لا تستثمر أبداً في أعمال لا تفهمها.', action: isEn ? 'I will only invest in things I can explain.' : 'سأتوقف عن الاستثمار في الأصول المعقدة التي لا أستطيع شرحها في جملتين بسيطتين.' },
      { id: 5, tip: isEn ? 'Be fearful when others are greedy, and greedy when others are fearful.' : 'الخوف عندما يكون الآخرون جشعين، والجشع عندما يكون الآخرون خائفين.', action: isEn ? 'I will buy assets during market downturns.' : 'سأستغل أوقات الركود والهلع في السوق المتراجع لشراء الأصول بأفضل الأسعار.' }
    ]
  },
  {
    name: isEn ? 'Peter Lynch' : 'بيتر لينش (Peter Lynch)',
    tips: [
      { id: 1, tip: isEn ? 'Invest in what you know.' : 'استثمر في ما تعرفه وتفهمه من خلال حياتك اليومية.', action: isEn ? 'I will look for investment opportunities in my daily life.' : 'سأبدأ بتحليل الشركات التي أستخدم منتجاتها يومياً (مثل التكنولوجيا أو الأغذية) كفرص استثمارية.' },
      { id: 2, tip: isEn ? 'The biggest risk is not investing in stocks.' : 'أكبر مخاطرة هي عدم الاستثمار في الأسهم للنجاة من التضخم.', action: isEn ? 'I will invest monthly to battle inflation.' : 'لن أترك كل أموالي نقداً؛ سأقوم بضخ جزء شهرياً للحماية من تآكل القوة الشرائية.' },
      { id: 3, tip: isEn ? 'Behind every stock is a company. Find out how it is doing.' : 'خلف كل سهم هناك شركة، فابحث عن كيف تبلي هذه الشركة.', action: isEn ? 'I will read financial reports.' : 'لن أنظر للسهم كمجرد أرقام، بل سأقرأ التقارير المالية للشركة وأرباحها.' },
      { id: 4, tip: isEn ? 'There is no need to rush. The market will be there tomorrow.' : 'ليست هناك حاجة للتسرع، السوق سيكون موجوداً غداً.', action: isEn ? 'I will beat FOMO and invest patiently.' : 'لن أستسلم لظاهرة الخوف من تفويت الفرصة (FOMO) وسأنتظر أهدافي بصبر.' },
      { id: 5, tip: isEn ? 'Discover great companies before Wall Street does.' : 'اكتشف الشركات الرائعة قبل أن يكتشفها الجميع في وول ستريت.', action: isEn ? 'I will allocate a tiny portion for highly promising startups.' : 'سأبحث عن الشركات الواعدة مبكراً وأخصص جزءاً بسيطاً للمخاطرة المحسوبة فيها.' }
    ]
  },
  {
    name: isEn ? 'Local Economic Expert' : 'جاسم السعدون (خبير اقتصادي كويتي)',
    tips: [
      { id: 1, tip: isEn ? 'Do not make decisions based on short-term reactions.' : 'لا تبنِ قراراتك على ردود فعل قصيرة المدى، بل على تحليل أساسي عميق.', action: isEn ? 'I will read detailed economic reports.' : 'سأقوم بقراءة التقارير الاقتصادية الموثوقة لفهم اتجاهات السوق قبل الاستثمار.' },
      { id: 2, tip: isEn ? 'A single source of income (salary) is a risk.' : 'الاعتماد الكلي على مصدر دخل واحد (الراتب) مجازفة للمستقبل.', action: isEn ? 'I will start producing a second income.' : 'سأبدأ بتنويع مصادر دخلي وتأسيس محفظة أصول تدر عائداً ثانياً مستقلاً.' },
      { id: 3, tip: isEn ? 'Consumer debt is the silent enemy of wealth.' : 'احترس من الاقتراض الاستهلاكي، فهو العدو الصامت للثروة في مجتمع الرفاهية.', action: isEn ? 'I will only borrow for productive assets.' : 'لن آخذ قروضاً شخصية لأجل استهلاك، بل سأقتصر على القروض الإنتاجية فقط.' },
      { id: 4, tip: isEn ? 'Our economy is sensitive to geopolitics and oil prices.' : 'اقتصادنا حساس للتطورات الجيوسياسية وأسعار وتقلبات النفط.', action: isEn ? 'I will diversify globally.' : 'سأحرص على تنويع محفظتي عالمياً بجانب الاستثمار المحلي لتقليل المخاطر الإقليمية.' },
      { id: 5, tip: isEn ? 'Illusions are made in booms, true wealth is made in crises.' : 'في أوقات الرخاء يُصنع الوهم، وفي أوقات الأزمات تصنع الثروات الحقيقية.', action: isEn ? 'I will reserve cash to hunt opportunities.' : 'سأوفر سيولة نقدية مقتطعة واحتياطيات لاقتناص الفرص عندما تمر أي تحديات.' }
    ]
  }
];

export default function Meeting() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const MENTORS = getMentors(isEn);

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
    if (window.confirm(isEn ? 'Are you sure you want to load this mentor\'s data? (Current inputs will be replaced)' : 'هل أنت متأكد من رغبتك في استخدام بيانات هذا الخبير؟ (سيتم استبدال المدخلات الحالية ولكن لن تتأثر باقي التمارين)')) {
      setMentorName(mentor.name);
      setTips(mentor.tips);
    }
  };

  const isFormComplete = mentorName && tips.every(t => t.tip.trim() !== '');

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}><Handshake size={36} /> {isEn ? 'Financial Mentorship Meeting' : 'اجتماع الإرشاد المالي'}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            {isEn 
              ? 'Wealth is not built in a vacuum. Sit down with a financial expert or wise figure map out 5 rules to follow.' 
              : 'الثروة لا تُبنى في الفراغ. اجلس مع شخص خبير أو حكيم مالياً، واستخلص منه ٥ نصائح ستغير طريقة توفيرك للمال بشكل عملي.'}
          </p>
        </header>

        {/* Mentor Name Input */}
        <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)', marginBottom: '3rem' }}>
          
          <div style={{ marginBottom: '1.5rem', background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
             <h4 style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               <Lightbulb size={18} /> {isEn ? 'Choose a legend to auto-fill their timeless advice, or enter your own mentor:' : 'يمكنك اختيار أحد هؤلاء العمالقة لملء البيانات تلقائياً، أو إدخال خبيرك الخاص:'}
             </h4>
             <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                {MENTORS.map(m => (
                  <button 
                    type="button"
                    key={m.name} 
                    className="btn" 
                    onClick={() => handleSelectMentor(m)}
                    style={{ background: 'var(--glass-bg)', color: 'var(--accent-gold)', border: '1px solid var(--accent-gold)', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                  >
                    {m.name}
                  </button>
                ))}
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
              <span style={{ color: 'var(--accent-gold)' }}>{mentorName}</span>؟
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
                      className="input-field" 
                      rows="2"
                      placeholder={isEn ? "Write the wisdom exactly as spoken..." : "اكتب الحكمة أو النصيحة كما قالها..."} 
                      value={tipObj.tip}
                      onChange={(e) => handleTipChange(tipObj.id, 'tip', e.target.value)}
                    ></textarea>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--accent-green)' }}>{isEn ? 'How will you apply this practically to your budget?' : 'كيف ستطبق هذه النصيحة عملياً في موازنتك؟'}</label>
                    <textarea 
                      className="input-field" 
                      rows="2"
                      style={{ background: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.2)' }}
                      placeholder={isEn ? "e.g. I will cancel subscriptions or transfer cash immediately on payday..." : "مثال: سأقوم بتقليل اشتراكاتي الشهرية، أو سأحول نسبة فور استلام الراتب..."} 
                      value={tipObj.action}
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
