"use client";

import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Loader2, KeyRound } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/widgets/layout/MainLayout';
import Onboarding from '@/features/onboarding/components/Onboarding';
import TopHeader from '@/widgets/layout/TopHeader';
import MobileBlocker from '@/shared/ui/MobileBlocker';
import ErrorBoundary from '@/shared/ui/ErrorBoundary';
import { purgeLegacyStorage } from '@/bootstrap/purgeLegacyKeys';

const GlobalLoader = ({ isEn }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
    <Loader2 size={48} className="animate-spin" style={{ color: 'var(--accent-green)', marginBottom: '1rem' }} />
    <h2 style={{ fontFamily: 'var(--font-display)' }}>{isEn ? 'Connecting to Server...' : 'جاري الاتصال بالخادم...'}</h2>
    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>{isEn ? 'Loading your financial profile' : 'جاري جلب ملفك المالي'}</p>
  </div>
);

const ForcePinSetup = ({ userName, role, updateUserPin, isEn }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!pin || pin.length < 4 || pin.length > 6 || !/^\d{4,6}$/.test(pin)) {
      setError(isEn ? 'PIN must be 4 to 6 digits' : 'الرمز السري يجب أن يتكون من 4 إلى 6 أرقام');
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
        <h2 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Set Your Security PIN' : 'قم بتعيين رمزك السري'}</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {isEn ? 'Please set a 4 to 6 digit PIN for your profile.' : 'يرجى تعيين رمز سري مكون من 4 إلى 6 أرقام لملفك الشخصي.'}
        </p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <input 
            type="password" 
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
              if (/^\d$/.test(e.key)) {
                const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                if (pin.length >= 6 && !hasSelection) {
                  setError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                }
              }
            }}
            onChange={e => {
              const raw = e.target.value.replace(/\D/g, '');
              if (raw.length > 6) {
                setError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
              } else if (error && raw.length < 6) {
                setError('');
              }
              setPin(raw.slice(0, 6));
            }}
            style={{ width: '100%', padding: '1rem', textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5em' }}
          />
          {error && <div role="alert" style={{ color: 'var(--danger)', marginTop: '0.5rem', fontSize: '0.85rem' }}>{error}</div>}
          <button type="submit" className="btn btn-primary" style={{ padding: '1rem', fontSize: '1.1rem' }}>
            {isEn ? 'Save PIN' : 'حفظ الرمز السري'}
          </button>
        </form>
      </div>
    </main>
  );
};

import { useToast } from '@/shared/lib/context/ToastContext';

export default function AppWrapper({ children }) {
  const router = useRouter();
  const { currentUser, isAuthLoading, updateUserPin, register, login } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  // Backward compatibility: automatically migrate legacy hash routes (e.g., #/debt-destroyer -> /debt-destroyer)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    purgeLegacyStorage();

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
        try {
          sessionStorage.setItem('hayat_redirect_target', cleanHash);
        } catch (e) {}

        if (window.history && window.history.replaceState) {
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

  const checkPostAuthRedirect = () => {
    try {
      const target = typeof window !== 'undefined' ? sessionStorage.getItem('hayat_redirect_target') : null;
      if (target) {
        sessionStorage.removeItem('hayat_redirect_target');
        router.replace(target);
        return true;
      }
    } catch (e) {}
    return false;
  };

  const handleRegistration = async (userData) => {
    try {
      const pinToUse = userData.pin || '0000';
      if (userData.isNew) {
        await register({ name: userData.name, email: userData.email, pin: pinToUse });
        addToast(isEn ? 'Profile saved successfully!' : 'تم حفظ الملف الشخصي بنجاح!', 'success');
      } else {
        await login(userData.name, pinToUse);
        addToast(isEn ? 'Logged in successfully' : 'تم تسجيل الدخول بنجاح', 'success');
      }
      checkPostAuthRedirect();
    } catch (e) {
      console.error('[Registration Failure Stack]:', e?.stack || e);
      addToast(e.message, 'error');
      throw e;
    }
  };

  const handleStartDemo = async () => {
    const demoName = 'user';
    try {
      await login(demoName);
      checkPostAuthRedirect();
    } catch (e) {
      if (e.message.includes('not found')) {
        await register({ name: demoName, email: 'demo@hayat.com', pin: '1234' });
        await login(demoName);
        checkPostAuthRedirect();
      } else {
        addToast(e.message, 'error');
      }
    }
  };

  if (isAuthLoading) {
    return <GlobalLoader isEn={isEn} />;
  }
  if (!currentUser) {
    return (
      <div className="app-container">
        <Onboarding onComplete={handleRegistration} onDemoSelect={handleStartDemo} />
      </div>
    );
  }
  
  // Removed forced PIN setup logic here so it is opt-in from settings.

  return (
    <div className="screen-container">
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to content' : 'تخطي إلى المحتوى'}
      </a>
      <MobileBlocker />
      {currentUser && <TopHeader />}
      <ErrorBoundary>
        <MainLayout navMode="sidebar" userName={currentUser.name}>
          {children}
        </MainLayout>
      </ErrorBoundary>
    </div>
  );
}
