import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Sun, Moon, User, PlusCircle, Sparkles, Banknote, ShieldAlert, TrendingUp } from 'lucide-react';
export default function Onboarding({ onComplete, onDemoSelect }) {
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme, setTheme } = useTheme();
  const { users } = useAuth();
  const isEn = lang === 'en';
  
  // Force light mode on mount
  useEffect(() => {
    if (setTheme) setTheme('light');
  }, [setTheme]);
  
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState({ name: '', email: '', pin: '' });
  const [mode, setMode] = useState(users && users.length > 0 ? 'login' : 'register');

  const slides = [
    {
      title: isEn ? "Your Finances, Made Effortless" : "أموالك، بجهد أقل بكثير",
      desc: isEn ? "Track your income, budget smartly, and master your cashflow with just a few clicks. Money management without the stress." : "تتبع درجات دخلك، وتحكم بميزانيتك بطريقة ذكية وسلسة دون أي تعقيد. الإدارة المالية كما يجب أن تكون.",
      icon: <Banknote size={100} color="#059669" />,
      bgColor: "#A7F3D0",
      accent: "#059669"
    },
    {
      title: isEn ? "Manage Defenses. Simplify Life." : "إدارة حكيمة. حياة أبسط.",
      desc: isEn ? "Uncover your net worth, destroy high-interest debt, and establish a bulletproof emergency fund. Your financial shield." : "اكتشف القيمة الحقيقية لصافي ثروتك، تخلص من ديونك المزعجة، وابنِ درعك المالي الحصين للطوارئ.",
      icon: <ShieldAlert size={100} color="#B45309" />,
      bgColor: "#FDE68A",
      accent: "#B45309"
    },
    {
      title: isEn ? "Spend Smart. Invest Easy." : "أنفق بذكاء. استثمر بأمان.",
      desc: isEn ? "Calculate compound interest, target financial independence, and invest like the top 1%. Your ultimate wealth hub." : "استخدم حاسبات التقاعد الذكية، استفد من الفائدة المركبة، واستهدف استقلالك المالي بعيداً عن الرسوم المدمرة.",
      icon: <TrendingUp size={100} color="#0284C7" />,
      bgColor: "#BAE6FD",
      accent: "#0284C7"
    }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    const nameRegex = /^[\p{L}\s]+$/u;
    let newErrors = { name: '', email: '', pin: '' };
    let hasError = false;
    
    if (!name.trim()) {
      newErrors.name = isEn ? 'Please enter your full name to continue.' : 'يرجى إدخال اسمك الأول والأخير للمتابعة.';
      hasError = true;
    } else if (!nameRegex.test(name.trim())) {
      newErrors.name = isEn ? 'Name can only contain letters and spaces.' : 'الاسم يجب أن يحتوي على أحرف فقط ولا يُسمح بالرموز أو الأرقام.';
      hasError = true;
    } else if (name.trim().length > 50) {
      newErrors.name = isEn ? 'Name is too long (maximum 50 characters).' : 'الاسم طويل جداً (الحد الأقصى 50 حرفاً).';
      hasError = true;
    } else if (name.trim().length < 2) {
      newErrors.name = isEn ? 'Name is too short.' : 'الاسم قصير جداً.';
      hasError = true;
    }

    if (!email.trim() || !email.includes('@') || !email.includes('.')) {
      newErrors.email = isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.';
      hasError = true;
    }
    
    if (!pin || pin.trim().length !== 4 || !/^\d{4}$/.test(pin)) {
      newErrors.pin = isEn ? 'PIN must be exactly 4 digits.' : 'الرمز السري يجب أن يتكون من 4 أرقام فقط.';
      hasError = true;
    }
    
    setErrors(newErrors);
    
    if (!hasError) {
      onComplete({ name: name.trim(), email: email.trim(), pin: pin.trim(), isNew: true });
    }
  };

  const handleLogin = (userName) => {
    onComplete({ name: userName, email: '', isNew: false });
  };

  if (step === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', flexDirection: 'column' }}>
        <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
          <button tabIndex="0" aria-label={isEn ? "Toggle Theme" : "تبديل المظهر"} onClick={toggleTheme} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.5rem 0.8rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1rem' }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button tabIndex="0" aria-label={isEn ? "Toggle Language" : "تغيير اللغة"} onClick={toggleLanguage} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
               {isEn ? 'عربي' : 'English'}
          </button>
        </div>
        <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '600px', width: '100%', textAlign: 'center', background: 'var(--bg-card)' }}>
          <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <div style={{ 
              width: '80px', height: '80px', 
              background: 'linear-gradient(135deg, var(--accent-save), #059669)', 
              borderRadius: '24px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(52, 211, 153, 0.25)',
              transform: 'rotate(-5deg)'
            }}>
               <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                 <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
               </svg>
            </div>
          </div>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 style={{ marginBottom: '0.5rem', color: 'var(--accent-green)', fontSize: '2rem' }}>
               {isEn ? (mode === 'login' ? 'Welcome Back' : 'Welcome Aboard') : (mode === 'login' ? 'أهلاً بك مجدداً' : 'مرحباً بك')}
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>
               {isEn ? "Your interactive guide to saving, protecting, and investing your money wisely." : "دليلك التفاعلي لتعلم كيفية التوفير، حماية ثروتك، واستثمار أموالك بذكاء."}
            </p>
          </div>

          {mode === 'login' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ textAlign: isEn ? 'left' : 'right', marginBottom: '1rem' }}>
                <p style={{ marginBottom: '0.5rem', fontWeight: '500', color: 'var(--text-primary)' }}>
                  {isEn ? "Select your profile:" : "اختر ملفك الشخصي:"}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {users.map(u => (
                    <button key={u.name} onClick={() => handleLogin(u.name)} className="btn btn-secondary" style={{ padding: '1rem', width: '100%', textAlign: 'center', fontSize: '1.1rem', background: 'var(--bg-panel)', borderColor: 'var(--border)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><User size={18} /> {u.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => setMode('register')} className="btn btn-primary" style={{ padding: '0.85rem', width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><PlusCircle size={18} /> {isEn ? "Create New Profile" : "إنشاء ملف شخصي جديد"}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="firstName" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {isEn ? "First and Last Name" : "الاسم الأول والأخير"}
                </label>
                <input
                  id="firstName"
                  type="text"
                  className="input-field"
                  placeholder={isEn ? "e.g., Ahmed Ali" : "مثال: أحمد علي"}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if(errors.name) setErrors({...errors, name: ''});
                  }}
                  dir={isEn ? 'ltr' : 'rtl'}
                  autoComplete="name"
                  maxLength={50}
                  style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                  autoFocus
                />
                {errors.name && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.name}</p>}
              </div>

              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="email" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {isEn ? "Email Address" : "البريد الإلكتروني للتسجيل"}
                </label>
                <input
                  id="email"
                  type="email"
                  className="input-field"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if(errors.email) setErrors({...errors, email: ''});
                  }}
                  dir="ltr"
                  autoComplete="email"
                  maxLength={50}
                  style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                />
                {errors.email && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.email}</p>}
              </div>

              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="pin" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {isEn ? "4-Digit Session PIN" : "رمز قفل الجلسة (4 أرقام)"}
                </label>
                <input
                  id="pin"
                  type="password"
                  pattern="[0-9]*"
                  inputMode="numeric"
                  className="input-field"
                  placeholder="****"
                  value={pin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    if (val.length <= 4) {
                      setPin(val);
                      if(errors.pin) setErrors({...errors, pin: ''});
                    }
                  }}
                  dir="ltr"
                  maxLength={4}
                  style={{ width: '100%', fontSize: '1.2rem', padding: '0.8rem 1rem', letterSpacing: '0.5rem', textAlign: 'center' }}
                />
                {errors.pin && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.pin}</p>}
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem', fontSize: '1.05rem', background: '#0f172a', color: '#fff' }}>
                {isEn ? "Save my profile (in this browser)" : "حفظ ملفي الشخصي (في هذا المتصفح)"}
              </button>
              {users && users.length > 0 && (
                <button type="button" onClick={() => setMode('login')} className="btn btn-secondary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem' }}>
                  {isEn ? "Back to Login" : "العودة لتسجيل الدخول"}
                </button>
              )}
              <button type="button" onClick={onDemoSelect} className="btn btn-secondary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem', color: 'var(--accent-make)', borderColor: 'var(--accent-make)' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Sparkles size={18} /> {isEn ? "View Interactive Demo" : "تصفح نسخة تجريبية (Demo) مليئة بالأرقام"}</span>
              </button>
              
              <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {isEn ? "Your data stays in this browser only. Don't clear cookies, or your information will be lost." : "بياناتك تُحفظ في هذا المتصفح فقط. لا تقم بمسح الكوكيز لتجنب فقدان معلوماتك."}
              </p>
            </form>
          )}
        </div>
      </div>
    );
  }

  const currentSlide = slides[step === 0 ? 0 : step - 1];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <style>{`
        @keyframes floatUpDown {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(3deg); }
        }
        .splash-icon {
          font-size: 8rem;
          filter: drop-shadow(0 20px 30px rgba(0,0,0,0.15));
          animation: floatUpDown 4s ease-in-out infinite;
        }
      `}</style>

      <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
        <button tabIndex="0" aria-label={isEn ? "Toggle Theme" : "تبديل المظهر"} onClick={toggleTheme} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.4rem 0.8rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1rem' }}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button tabIndex="0" aria-label={isEn ? "Toggle Language" : "تغيير اللغة"} onClick={toggleLanguage} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.4rem 1rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
           {isEn ? 'عربي' : 'English'}
        </button>
      </div>

      <div className="animate-fade-in-up" key={step} style={{ background: currentSlide.bgColor, width: '100%', maxWidth: '420px', height: '680px', borderRadius: '32px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)' }}>
           
           <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
               <div className="splash-icon">
                  {currentSlide.icon}
               </div>
               
               <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', fontWeight: 'bold', fontSize: '1.2rem', color: currentSlide.accent, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>
                  Finance OS
               </div>
           </div>

           <div style={{ background: 'var(--bg-panel)', height: '42%', borderTopLeftRadius: '32px', borderTopRightRadius: '32px', padding: '2.5rem 2rem 2rem 2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                
                <div style={{ textAlign: 'center' }}>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '1rem', lineHeight: 1.3 }}>{currentSlide.title}</h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{currentSlide.desc}</p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {[0, 1, 2].map(idx => (
                            <div key={idx} style={{ width: step === idx ? '24px' : '8px', height: '8px', borderRadius: '4px', background: step === idx ? currentSlide.accent : 'var(--border)', transition: 'all 0.3s ease' }} />
                        ))}
                    </div>

                    <button onClick={() => { if (step === 3) setStep(0); else setStep(step + 1); }} style={{ width: '100%', background: currentSlide.accent, color: '#fff', padding: '1.1rem', borderRadius: '16px', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', border: 'none', transition: 'all 0.2s', boxShadow: `0 8px 20px ${currentSlide.accent}40` }}>
                        {isEn ? (step === 3 ? 'Back to Registration' : 'Continue') : (step === 3 ? 'العودة للتسجيل' : 'المتابعة')}
                    </button>
                </div>

           </div>
      </div>
    </div>
  );
}
