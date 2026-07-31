"use client";
import { useState, useEffect, lazy, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import { useCurrentRoute } from '@/shared/hooks/useCurrentRoute';

const Onboarding = lazy(() => import('@/features/onboarding/components/Onboarding'));
const OnboardingSlides = lazy(() => import('@/shared/ui/OnboardingSlides'));
const MainLayout = lazy(() => import('@/widgets/layout/MainLayout'));

import CommandPalette from '@/shared/ui/CommandPalette';
import MobileBlocker from '@/shared/ui/MobileBlocker';
import TopAIGuide from '@/shared/ui/TopAIGuide';
import { useFinanceData, EMPTY_DATA, DEMO_DATA, getDemoData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Globe, Rocket, Sunrise, Coffee, MoonStar, KeyRound, Loader2, MessageSquare, BookOpen } from 'lucide-react';
import { purgeLegacyGeminiKeys } from '@/bootstrap/purgeLegacyKeys';
import './index.css';

const GlobalLoader = ({ isEn }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
    <Loader2 size={48} className="animate-spin" style={{ color: 'var(--accent-green)', marginBottom: '1rem' }} />
    <h2 style={{ fontFamily: 'var(--font-display)' }}>{isEn ? 'Connecting to Server...' : 'جاري الاتصال بالخادم...'}</h2>
    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>{isEn ? 'Loading your financial profile' : 'جاري جلب ملفك المالي'}</p>
  </div>
);

const RouteTransition = () => {
  const location = usePathname();
  const [key, setKey] = useState(location.pathname);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKey(location.pathname);
  }, [location.pathname]);

  return <div key={key} className="route-transition-overlay" />;
};

const ForcePinSetup = ({ userName, role, updateUserPin, isEn }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      setError(isEn ? 'PIN must be exactly 4 digits' : 'الرمز السري يجب أن يتكون من 4 أرقام فقط');
      return;
    }
    const isStaff = ['superadmin', 'admin', 'employee'].includes(role);
    if ((pin === '1234' || pin === '0000') && !isStaff) {
      setError(isEn ? 'Please choose a more secure PIN' : 'الرجاء اختيار رمز سري أكثر أماناً (لا تستخدم 1234 أو 0000)');
      return;
    }
    updateUserPin(userName, pin);
  };

  return (
    <main style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div className="glass-panel animate-fade-in-up" style={{ padding: '2.5rem', maxWidth: '400px', width: '100%', textAlign: 'center', background: 'var(--bg-card)' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '60px', height: '60px', background: 'var(--accent-green)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <KeyRound size={30} />
          </div>
        </div>
        <h2 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Set Your Security PIN' : 'قم بتعيين رمزك السري'}</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          {isEn ? 'To secure your data, please set a 4-digit PIN for your profile.' : 'لحماية بياناتك، يرجى تعيين رمز سري مكون من 4 أرقام لملفك الشخصي.'}
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <input 
              type="password" 
              maxLength="4" 
              inputMode="numeric"
              pattern="[0-9]*"
              autoFocus
              value={pin} 
              onChange={e => {
                const val = e.target.value.replace(/\D/g, '').slice(0,4);
                setPin(val);
                setError('');
              }}
              style={{ width: '100%', padding: '1rem', textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5em', background: 'var(--bg-input)', border: '2px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)' }}
            />
            {error && <div style={{ color: 'var(--danger)', marginTop: '0.5rem', fontSize: '0.85rem' }}>{error}</div>}
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: '1rem', fontSize: '1.1rem' }}>
            {isEn ? 'Save PIN' : 'حفظ الرمز السري'}
          </button>
        </form>
      </div>
    </main>
  );
};

function App() {
  const { currentUser, logout, register, login, updateUserPin, isAuthLoading } = useAuth();
  const userName = currentUser?.name || '';
  const [navMode, setNavMode] = useLocalStorage(currentUser ? `finance_app_navMode_${currentUser.name}` : 'finance_app_navMode', null);
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const location = usePathname();
  const hideTools = location.pathname.startsWith('/advanced-valuation') || location.pathname.startsWith('/stock-valuation');
  const [showConfirm, setShowConfirm] = useState(false);
  const [prevUserName, setPrevUserName] = useState(userName);
  const [slidesCompleted, setSlidesCompleted] = useState(() => {
    if (!userName) return false;
    return window.localStorage.getItem(`hayat_slides_completed_${userName}`) === 'true';
  });
  
  if (userName !== prevUserName) {
    setPrevUserName(userName);
    setSlidesCompleted(userName ? window.localStorage.getItem(`hayat_slides_completed_${userName}`) === 'true' : false);
  }

  // Scroll to top on route changes for better UX
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);
  
  // Purge leaked Gemini API keys from localStorage
  useEffect(() => {
    purgeLegacyGeminiKeys();
  }, []);

  const { isDataLoading, financialData } = useFinanceData();
  const { lang, toggleLanguage } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    if (!userName) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, [userName]);
  
  const handleStartJourney = () => {
    setShowConfirm(true);
  };

  const confirmStartJourney = () => {
    setShowConfirm(false);
    const name = window.prompt(lang === 'en' ? "Enter your real name:" : "أدخل اسمك الحقيقي لبدء رحلتك:");
    if (name && name.trim() !== '') {
      try {
        if (userName) {
          localStorage.removeItem(`finance_app_data_${userName}`);
        }
        localStorage.removeItem('finance_app_data_حمد (تجريبي)');
        localStorage.removeItem('finance_app_data_Demo User');
        localStorage.removeItem('finance_app_data_Hamad (Demo)');
        login(name.trim());
        setTimeout(() => {
          window.location.reload();
        }, 100);
      } catch (e) {
        addToast(e.message, 'error');
      }
    } else {
      addToast(lang === 'en' ? 'Name is required to start.' : 'الاسم مطلوب للبدء.', 'error');
    }
  };

  const handleStartDemo = () => {
    const demoData = getDemoData(lang);
    const demoName = 'user';
    
    const existingUsersStr = window.localStorage.getItem('finance_app_users_list');
    let usersList = [];
    try { usersList = existingUsersStr ? JSON.parse(existingUsersStr) : []; } catch { usersList = []; }
    const existingIdx = usersList.findIndex(u => u.name === demoName);
    const demoUserObj = { name: demoName, email: 'user@hayat.com', pin: '1234', role: 'user', status: 'active', disabledModules: {} };
    if (existingIdx === -1) {
      usersList.push(demoUserObj);
    } else {
      usersList[existingIdx] = { ...usersList[existingIdx], pin: '1234', role: 'user' };
    }
    window.localStorage.setItem('finance_app_users_list', JSON.stringify(usersList));
    
    window.localStorage.setItem('finance_app_current_user', JSON.stringify(demoUserObj));
    window.localStorage.setItem(`finance_app_data_${demoName}`, JSON.stringify(demoData));
    window.localStorage.setItem(`finance_app_navMode_${demoName}`, JSON.stringify('sidebar'));
    
    // Always force the slideshow to appear when starting the interactive demo
    window.localStorage.removeItem('hayat_slides_completed_user');
    
    window.localStorage.removeItem('finance_app_userName');
    window.localStorage.removeItem('finance_app_data_guest');
    
    window.location.reload();
  };

  const handleRegistration = async ({ name, email, pin, role = 'user', adminKey, isNew }) => {
    if (isNew) {
      try {
        await register({ name, email, pin, role, adminKey });
        setNavMode('sidebar');
        setTimeout(() => {
          navigate(role !== 'user' ? '/control-panel' : '/settings');
        }, 100);
      } catch (e) {
        addToast(e.message, 'error');
      }
    } else {
      try {
        const loggedUser = await login(name);
        setNavMode('sidebar');
        if (loggedUser && ['superadmin', 'admin', 'employee'].includes(loggedUser.role)) {
          setTimeout(() => {
            navigate('/control-panel');
          }, 100);
        }
      } catch (e) {
        addToast(e.message, 'error');
      }
    }
  };

  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(userName?.toLowerCase()) || userName?.toLowerCase().includes('demo') || userName?.includes('تجريب');
  const isStaff = currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role);
  const needsPinSetup = currentUser && (!currentUser.pin || (currentUser.pin === '1234' && !isStaff)) && !isDemoUser && !isStaff;

  const renderContent = () => {
    if (!userName) return <Onboarding onComplete={handleRegistration} onDemoSelect={handleStartDemo} />;
    
    if (currentUser?.status === 'suspended') {
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(20, 18, 24, 0.95)', backdropFilter: 'blur(15px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', padding: '2rem', textAlign: 'center' }}>
          <div style={{ padding: '2rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', color: '#ef4444', marginBottom: '2rem', border: '1px solid rgba(239, 68, 68, 0.2)', boxShadow: '0 0 40px rgba(239, 68, 68, 0.2)' }}>
            <Globe size={64} />
          </div>
          <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', marginBottom: '1rem', color: '#ef4444' }}>
            {lang === 'en' ? 'Account Suspended' : 'تم إيقاف الحساب'}
          </h2>
          <p style={{ color: '#94a3b8', maxWidth: '500px', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '2.5rem' }}>
            {lang === 'en' 
              ? 'Your profile has been suspended by the administration. If you believe this is an error, please contact support.' 
              : 'تم إيقاف حسابك الشخصي من قِبل إدارة المنصة. إذا كنت تعتقد أن هذا الإجراء تم بالخطأ، يرجى التواصل مع الدعم الفني.'}
          </p>
          <button onClick={logout} className="btn" style={{ padding: '0.85rem 2rem', background: '#ef4444', color: '#fff', borderRadius: '12px', border: 'none', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.3)' }}>
            {lang === 'en' ? 'Logout & Exit' : 'تسجيل الخروج والرجوع'}
          </button>
        </div>
      );
    }
    
    if (!slidesCompleted) {
      return (
        <OnboardingSlides 
          userName={userName} 
          onComplete={() => {
            window.localStorage.setItem(`hayat_slides_completed_${userName}`, 'true');
            setSlidesCompleted(true);
          }} 
        />
      );
    }
    
    return (
      <>
        {needsPinSetup && <ForcePinSetup userName={userName} role={currentUser?.role} updateUserPin={updateUserPin} isEn={isEn} />}
        <MainLayout navMode={navMode || 'sidebar'} userName={userName} />
      </>
    );
  };

  // Smart Greeting Logic
  const getSmartGreeting = () => {
    const isEn = lang === 'en';
    let displayUser = userName;
    
    // Normalize demo user name
    if (['حمد (تجريبي)', 'مستخدم تجريبي', 'Demo User', 'Hamad (Demo)'].includes(userName)) {
      displayUser = isEn ? 'Hamad (Demo)' : 'حمد (تجريبي)';
    }

    const country = financialData?.settings?.country || 'Kuwait';
    const timeZoneMap = {
      'Kuwait': 'Asia/Kuwait',
      'Saudi Arabia': 'Asia/Riyadh',
      'UAE': 'Asia/Dubai',
      'Qatar': 'Asia/Qatar',
      'Bahrain': 'Asia/Bahrain',
      'Oman': 'Asia/Muscat',
      'Egypt': 'Africa/Cairo',
      'UK': 'Europe/London',
      'Europe': 'Europe/Paris',
      'USA': 'America/New_York'
    };
    const timeZone = timeZoneMap[country];

    let hour = currentTime.getHours();
    if (timeZone) {
      try {
        const formatter = new Intl.DateTimeFormat('en-US', {
          hour: 'numeric',
          hour12: false,
          timeZone: timeZone
        });
        hour = parseInt(formatter.format(currentTime), 10);
      } catch (e) {
        console.error("Failed to get time in timezone:", timeZone, e);
      }
    }

    if (hour >= 5 && hour < 12) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEn ? `Good Morning, ${displayUser}` : `صباح الخير يا ${displayUser}`}
          <Sunrise size={20} strokeWidth={2} />
        </span>
      );
    } else if (hour >= 12 && hour < 17) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEn ? `Good Afternoon, ${displayUser}` : `أهلاً بك يا ${displayUser}`}
          <Coffee size={20} strokeWidth={2} />
        </span>
      );
    } else if (hour >= 17 && hour < 22) {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEn ? `Good Evening, ${displayUser}` : `مساك الله بالخير يا ${displayUser}`}
          <MoonStar size={20} strokeWidth={2} />
        </span>
      );
    } else {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEn ? `Good Night, ${displayUser}` : `طابت ليلتك يا ${displayUser}`}
          <MoonStar size={20} strokeWidth={2} />
        </span>
      );
    }
  };

  if (isAuthLoading || (userName && isDataLoading)) {
    return <GlobalLoader isEn={isEn} />;
  }

  return (
    <div className="screen-container">
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to content' : 'تخطي إلى المحتوى'}
      </a>
      <MobileBlocker />
      {userName && (
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '1rem',
          paddingTop: '0.25rem',
          paddingBottom: '0.5rem',
          borderBottom: '1px solid var(--glass-border)',
          flexDirection: 'row',
          gap: '1rem'
        }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--accent-green)', margin: 0, padding: 0, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {getSmartGreeting()}
          </h2>
          
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <TopAIGuide />
          </div>

          {!hideTools && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexDirection: 'row', flexShrink: 0 }}>
              <button onClick={() => navigate('/help-center')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={lang === 'en' ? "Help & Glossary" : "المساعدة والمصطلحات"} aria-label={lang === 'en' ? "Help & Glossary" : "المساعدة والمصطلحات"}>
                <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <BookOpen size={14} /> <span className="hide-on-mobile">{lang === 'en' ? 'Help' : 'المساعدة'}</span>
                </div>
              </button>
              <button tabIndex="0" aria-label={lang === 'en' ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} onKeyDown={(e) => { if(e.key === 'Enter') toggleLanguage(); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  {lang === 'ar' ? 'English' : 'العربية'} <Globe size={14} />
                </div>
              </button>
              {isDemoUser && (
                <button onClick={handleStartJourney} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: 'var(--text-on-gold)', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                   <Rocket size={14} /> {lang === 'en' ? 'Start My Journey' : 'بدء رحلتي الحقيقية'}
                </button>
              )}
              <button onClick={logout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--accent-red)', borderColor: 'var(--accent-red)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={lang === 'en' ? "Logout" : "تسجيل الخروج"} aria-label={lang === 'en' ? "Logout" : "تسجيل الخروج"}>
                <div style={{ pointerEvents: 'none' }}>{lang === 'en' ? 'Logout' : 'خروج'}</div>
              </button>
            </div>
          )}
        </header>
      )}

      <Suspense fallback={<GlobalLoader isEn={isEn} />}>
        {renderContent()}
      </Suspense>

      <RouteTransition />

      {showConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '400px', textAlign: 'center' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--accent-red)' }}>
              {lang === 'en' ? 'Are you sure?' : 'هل أنت متأكد؟'}
            </h3>
            <p style={{ marginBottom: '2rem', color: 'var(--text-secondary)' }}>
              {lang === 'en' 
                ? 'This will clear all demo data and start your real journey from scratch.' 
                : 'هذا الإجراء سيمسح جميع البيانات التجريبية لتبدأ رحلتك الحقيقية من الصفر.'}
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={() => setShowConfirm(false)} className="btn btn-secondary">
                {lang === 'en' ? 'Cancel' : 'إلغاء'}
              </button>
              <button onClick={confirmStartJourney} className="btn btn-primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}>
                {lang === 'en' ? 'Yes, Start Journey' : 'نعم، ابدأ رحلتي'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      <CommandPalette />
    </div>
  );
}

export default App;
