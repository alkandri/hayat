"use client";

import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import MainLayout from '@/widgets/layout/MainLayout';
import Onboarding from '@/features/onboarding/components/Onboarding';
import TopHeader from '@/widgets/layout/TopHeader';
import MobileBlocker from '@/shared/ui/MobileBlocker';
import ErrorBoundary from '@/shared/ui/ErrorBoundary';
import { purgeLegacyStorage } from '@/bootstrap/purgeLegacyKeys';
import { purgeUserAuxiliaryStorage } from '@/shared/lib/context/FinanceContext';

const KNOWN_EXACT_ROUTES = new Set([
  '/',
  '/advanced-valuation', '/advisors', '/analytics', '/annual-tracker',
  '/balance-sheet', '/bank-comparison', '/bonds-discovery', '/commodities',
  '/contact-center', '/control-panel', '/debt-destroyer', '/diversification',
  '/doc-organizer', '/education-planner', '/help-center', '/income-statement',
  '/make-checklist', '/make-money', '/meeting', '/offers', '/portfolio-journal',
  '/protection-audit', '/reits-discovery', '/self-assessment', '/settings',
  '/smart-habits', '/stock-valuation', '/stock-valuations', '/tax-dreams',
  '/terminal', '/ticker-help', '/time-machine', '/valuation', '/what-if',
]);

export function isKnownAppRoute(pathname) {
  if (!pathname) return true;
  const norm = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (KNOWN_EXACT_ROUTES.has(norm)) return true;
  if (/^\/valuation\/[^/]+$/.test(norm)) return true;
  return false;
}

export function resolveLegacyHash(hash) {
  if (
    !hash ||
    hash === '#main-content' ||
    hash.startsWith('#main-content') ||
    hash === '#' ||
    hash === '#/'
  ) {
    return { redirectUrl: null, strippedHistory: false };
  }

  const hasExplicitRouteSlash = hash.startsWith('#/');
  const cleanHash = hash.replace(/^#\/?/, '/');
  const rawBase = cleanHash.split('?')[0]?.split('#')[0] || '';
  const basePath = rawBase !== '/' ? rawBase.replace(/\/+$/, '') : '/';

  if (basePath === '/') {
    return { redirectUrl: null, strippedHistory: false };
  }

  const isKnownMatch =
    KNOWN_EXACT_ROUTES.has(basePath) ||
    Array.from(KNOWN_EXACT_ROUTES).some(r => r !== '/' && basePath.startsWith(r + '/'));

  if (isKnownMatch || hasExplicitRouteSlash) {
    return { redirectUrl: cleanHash, strippedHistory: true };
  }

  return { redirectUrl: null, strippedHistory: false };
}

const GlobalLoader = ({ isEn }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
    <Loader2 size={48} className="animate-spin" style={{ color: 'var(--accent-green)', marginBottom: '1rem' }} />
    <h2 style={{ fontFamily: 'var(--font-display)' }}>{isEn ? 'Preparing Your Secure Workspace...' : 'جاري تجهيز مساحتك المالية الآمنة...'}</h2>
    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>{isEn ? 'Loading your encrypted financial profile' : 'جاري فتح ملفك المالي المشفّر'}</p>
  </div>
);

export default function AppWrapper({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, isAuthLoading, register, login, logout } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  const currentUserRef = useRef(currentUser);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // Enforce pre-onboarding route gating on direct navigation (e.g. /terminal, /analytics -> /)
  // while preserving deep-link intent in sessionStorage for post-authentication resumption (TC-1.4)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isAuthLoading || currentUser) return;
    if (pathname && pathname !== '/' && isKnownAppRoute(pathname)) {
      try {
        const existingTarget = sessionStorage.getItem('hayat_redirect_target');
        if (!existingTarget) {
          const searchSuffix = window.location.search || '';
          sessionStorage.setItem('hayat_redirect_target', `${pathname}${searchSuffix}`);
        }
      } catch (e) {}
      router.replace('/');
    }
  }, [isAuthLoading, currentUser, pathname, router]);

  // Backward compatibility: automatically migrate legacy hash routes (e.g., #/debt-destroyer -> /debt-destroyer)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    purgeLegacyStorage();

    const migrateHashRoute = () => {
      const { redirectUrl } = resolveLegacyHash(window.location.hash);
      if (redirectUrl) {
        const targetBase = redirectUrl.split('?')[0].split('#')[0];
        try {
          const isLoggedOut = !currentUserRef.current && !window.localStorage?.getItem('finance_app_current_user');
          if (isLoggedOut && isKnownAppRoute(targetBase)) {
            sessionStorage.setItem('hayat_redirect_target', redirectUrl);
          } else {
            sessionStorage.removeItem('hayat_redirect_target');
          }
        } catch (e) {}

        if (window.location.pathname === targetBase && window.history?.replaceState) {
          window.history.replaceState(null, '', redirectUrl);
        }
        router.replace(redirectUrl);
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
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('hayat_fresh_demo_reset', 'true');
        const demoTargets = new Set(['user', 'demo-user', 'Demo User', 'مستخدم تجريبي', 'حمد (تجريبي)', 'Hamad (Demo)']);
        try {
          const usersRaw = localStorage.getItem('finance_app_users_list');
          const usersList = usersRaw ? JSON.parse(usersRaw) : [];
          if (Array.isArray(usersList)) {
            usersList.forEach((u) => {
              const nm = String(u?.name || '').toLowerCase();
              const uid = String(u?.id || '').toLowerCase();
              if (nm === 'user' || nm.includes('demo') || nm.includes('تجريب') || uid.startsWith('demo')) {
                if (u?.id) demoTargets.add(String(u.id).trim());
                if (u?.name) demoTargets.add(String(u.name).trim());
              }
            });
          }
        } catch {}
        for (const key of demoTargets) {
          localStorage.removeItem(`finance_app_data_${key}`);
          localStorage.removeItem(`hayat_finance_store_${key}`);
        }
        purgeUserAuxiliaryStorage({ id: 'demo-user', name: demoName }, true);
      } catch (e) {}
    }
    try {
      await login(demoName, '1234');
      checkPostAuthRedirect();
    } catch (e) {
      if (e?.message) {
        await register({ name: demoName, email: 'demo@hayat.com', pin: '1234' });
        await login(demoName, '1234');
        checkPostAuthRedirect();
      } else {
        addToast(e.message, 'error');
      }
    }
  };

  // TC-006 (BUG-P2-ROUTE404): Allow Next.js not-found.jsx ({children}) to render on unknown URLs even when logged out
  if (!isKnownAppRoute(pathname)) {
    return (
      <div className="screen-container">
        {children}
      </div>
    );
  }

  if (isAuthLoading) {
    return <GlobalLoader isEn={isEn} />;
  }
  if (!currentUser) {
    return (
      <div className="app-container" data-testid="onboarding-auth-gate">
        <Onboarding onComplete={handleRegistration} onDemoSelect={handleStartDemo} />
      </div>
    );
  }
  if (currentUser.status === 'suspended') {
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="suspended-account-title"
        style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(20, 18, 24, 0.95)', backdropFilter: 'blur(15px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', padding: '2rem', textAlign: 'center' }}
      >
        <div style={{ padding: '2rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', color: '#ef4444', marginBottom: '2rem', border: '1px solid rgba(239, 68, 68, 0.2)', boxShadow: '0 0 40px rgba(239, 68, 68, 0.2)' }}>
          <ShieldAlert size={64} />
        </div>
        <h2 id="suspended-account-title" style={{ fontSize: '2rem', fontFamily: 'var(--font-display)', marginBottom: '1rem', color: '#ef4444' }}>
          {isEn ? 'Account Suspended' : 'تم إيقاف الحساب'}
        </h2>
        <p style={{ color: '#94a3b8', maxWidth: '500px', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '2.5rem' }}>
          {isEn
            ? 'Your profile has been suspended by the administration. If you believe this is an error, please contact support.'
            : 'تم إيقاف حسابك الشخصي من قِبل إدارة المنصة. إذا كنت تعتقد أن هذا الإجراء تم بالخطأ، يرجى التواصل مع الدعم الفني.'}
        </p>
        <button
          type="button"
          onClick={() => logout()}
          className="btn"
          style={{ minHeight: '44px', minWidth: '44px', padding: '0.85rem 2rem', background: '#ef4444', color: '#fff', borderRadius: '12px', border: 'none', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.3)' }}
        >
          {isEn ? 'Logout & Exit' : 'تسجيل الخروج والرجوع'}
        </button>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <a href="#main-content" className="skip-link">
        {isEn ? 'Skip to content' : 'تخطي إلى المحتوى'}
      </a>
      <MobileBlocker />
      {currentUser && <TopHeader />}
      <ErrorBoundary onNavigateHome={() => router.push('/')}>
        <MainLayout navMode="sidebar" userName={currentUser.name}>
          {children}
        </MainLayout>
      </ErrorBoundary>
    </div>
  );
}
