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
import { pinWeakness, pinWeaknessMessage } from '@/shared/lib/pinPolicy';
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
    if (!pin || pin.length < 4 || pin.length > 6 || !/^\d{4,6}$/.test(pin)) {
      setError(isEn ? 'PIN must be 4 to 6 digits' : 'الرمز السري يجب أن يتكون من 4 إلى 6 أرقام');
      return;
    }
    // Same weak-PIN rule as the server (src/shared/lib/pinPolicy.js), which applies it to every role.
    const weak = pinWeakness(pin);
    if (weak) {
      setError(pinWeaknessMessage(weak, isEn ? 'en' : 'ar'));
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
          {isEn ? 'To secure your data, please set a 4 to 6 digit PIN for your profile.' : 'لحماية بياناتك، يرجى تعيين رمز سري مكون من 4 إلى 6 أرقام لملفك الشخصي.'}
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <input 
              type="password" aria-label={isEn ? "Security PIN" : "الرمز السري"}
              maxLength={6} 
              inputMode="numeric"
              pattern="[0-9]*"
              autoFocus
              value={pin} 
              onKeyDown={(e) => {
                if (e.key === 'Backspace' || e.key === 'Delete') {
                  setError('');
                  return;
                }
                if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
                  const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                  if (pin.length >= 6 && !hasSelection) {
                    setError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                  }
                }
              }}
              onChange={e => {
                const raw = String(e.target.value || '')
                  .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
                  .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
                  .replace(/\D/g, '');
                if (raw.length > 6) {
                  setError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                } else if (error && raw.length < 6) {
                  setError('');
                }
                setPin(raw.slice(0, 6));
              }}
              style={{ width: '100%', padding: '1rem', textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5em', background: 'var(--bg-input)', border: '2px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)' }}
            />
            {error && <div role="alert" style={{ color: 'var(--danger)', marginTop: '0.5rem', fontSize: '0.85rem' }}>{error}</div>}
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
  const userStorageKey = currentUser ? (currentUser.id || currentUser.name) : '';
  const [navMode, setNavMode] = useLocalStorage(userStorageKey ? `finance_app_navMode_${userStorageKey}` : 'finance_app_navMode', null);
  const router = useRouter();
  const navigate = (path) => router.push(path);
  const location = usePathname() || '';
  const isAdvancedValuation = location === '/advanced-valuation' || location.startsWith('/advanced-valuation/') || location === '/stock-valuation' || location === '/valuation' || location.startsWith('/valuation/');
  const hideTools = isAdvancedValuation;
  const [showConfirm, setShowConfirm] = useState(false);
  const [prevUserKey, setPrevUserKey] = useState(userStorageKey);
  const [slidesCompleted, setSlidesCompleted] = useState(() => {
    if (!currentUser) return false;
    const key = currentUser.id || currentUser.name;
    return window.localStorage.getItem(`hayat_slides_completed_${key}`) === 'true' ||
           (currentUser.name ? window.localStorage.getItem(`hayat_slides_completed_${currentUser.name}`) === 'true' : false);
  });
  
  if (userStorageKey !== prevUserKey) {
    setPrevUserKey(userStorageKey);
    const key = currentUser?.id || currentUser?.name;
    const isCompleted = key 
      ? (window.localStorage.getItem(`hayat_slides_completed_${key}`) === 'true' ||
         (currentUser?.name ? window.localStorage.getItem(`hayat_slides_completed_${currentUser.name}`) === 'true' : false))
      : false;
    setSlidesCompleted(isCompleted);
  }

  // Scroll to top on route changes for better UX
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location]);
  
  // Purge leaked Gemini API keys from localStorage
  useEffect(() => {
    purgeLegacyGeminiKeys();
  }, []);

  // Backward compatibility: automatically migrate legacy hash routes (e.g., #/debt-destroyer -> /debt-destroyer)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const APP_ROUTES = [
      '/debt-destroyer', '/income-statement', '/balance-sheet', '/annual-tracker',
      '/analytics', '/terminal', '/what-if', '/advanced-valuation', '/self-assessment',
      '/settings', '/help-center', '/contact-center', '/make-money', '/portfolio-journal',
      '/protection-audit', '/doc-organizer', '/bank-comparison', '/stock-valuations',
      '/bonds-discovery', '/commodities', '/reits-discovery', '/diversification',
      '/time-machine', '/education-planner', '/tax-dreams', '/meeting', '/smart-habits',
      '/make-checklist', '/ticker-help', '/advisors', '/offers', '/control-panel', '/valuation'
    ];

    const migrateHashRoute = () => {
      const hash = window.location.hash;
      if (!hash || hash === '#main-content' || hash.startsWith('#main-content') || hash === '#' || hash === '#/') return;

      const cleanHash = hash.replace(/^#\/?/, '/');
      const basePath = cleanHash.split('?')[0].split('#')[0];
      const isMatch = APP_ROUTES.some(r => basePath === r || basePath.startsWith(r + '/'));

      if (isMatch) {
        if (window.location.pathname === basePath && window.history && window.history.replaceState) {
          window.history.replaceState(null, '', cleanHash);
        }
        router.replace(cleanHash);
      }
    };

    migrateHashRoute();
    window.addEventListener('hashchange', migrateHashRoute);
    window.addEventListener('popstate', migrateHashRoute);

    return () => {
      window.removeEventListener('hashchange', migrateHashRoute);
      window.removeEventListener('popstate', migrateHashRoute);
    };
  }, [router]);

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

  const confirmStartJourney = async () => {
    setShowConfirm(false);
    const name = window.prompt(lang === 'en' ? "Enter your real name:" : "أدخل اسمك الحقيقي لبدء رحلتك:");
    if (name && name.trim() !== '') {
      try {
        if (userName) {
          localStorage.removeItem(`finance_app_data_${userName}`);
        }
        await login(name.trim());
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

  const handleRegistration = async ({ name, email, pin, role = 'user', adminKey, isNew }) => {
    const pinToUse = pin || '0000';
    if (isNew) {
      try {
        await register({ name, email, pin: pinToUse, role, adminKey });
        setNavMode('sidebar');
        setTimeout(() => {
          navigate(role !== 'user' ? '/control-panel' : '/settings');
        }, 100);
      } catch (e) {
        console.error('[Registration Failure Stack]:', e?.stack || e);
        addToast(e.message, 'error');
        throw e;
      }
    } else {
      try {
        const loggedUser = await login(name, pinToUse);
        setNavMode('sidebar');
        if (loggedUser && ['superadmin', 'admin', 'employee'].includes(loggedUser.role)) {
          setTimeout(() => {
            navigate('/control-panel');
          }, 100);
        }
      } catch (e) {
        console.error('[Login Failure Stack]:', e?.stack || e);
        addToast(e.message, 'error');
        throw e;
      }
    }
  };

  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف'].includes(userName?.toLowerCase());
  const isStaff = currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role);
  const needsPinSetup = false;

  const renderContent = () => {
    if (!userName) return <Onboarding onComplete={handleRegistration} />;
    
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
            const key = currentUser?.id || currentUser?.name || userName;
            window.localStorage.setItem(`hayat_slides_completed_${key}`, 'true');
            if (currentUser?.id && currentUser?.name) {
              window.localStorage.setItem(`hayat_slides_completed_${currentUser.name}`, 'true');
            }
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
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <h2 style={{ fontSize: '1.15rem', color: 'var(--accent-green)', margin: 0, padding: 0, display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {getSmartGreeting()}
          </h2>
          
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            {!location.includes('/contact-center') && <TopAIGuide />}
          </div>

          {!hideTools && (
            <div className="header-utility-group">
              <button onClick={() => navigate('/help-center')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={lang === 'en' ? "Help & Glossary" : "المساعدة والمصطلحات"} aria-label={lang === 'en' ? "Help & Glossary" : "المساعدة والمصطلحات"}>
                <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <BookOpen size={14} /> <span className="hide-on-mobile">{lang === 'en' ? 'Help' : 'المساعدة'}</span>
                </div>
              </button>
              {!isAdvancedValuation && (
                <button tabIndex="0" aria-label={lang === 'en' ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} onKeyDown={(e) => { if(e.key === 'Enter') toggleLanguage(); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                  <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {lang === 'ar' ? 'English' : 'العربية'} <Globe size={14} />
                  </div>
                </button>
              )}
              {isDemoUser && (
                <button aria-label={lang === 'en' ? "Start My Journey" : "بدء رحلتي الحقيقية"} onClick={handleStartJourney} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: 'var(--text-on-gold)', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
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
