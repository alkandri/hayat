"use client";

import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { Loader2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import MainLayout from '@/widgets/layout/MainLayout';
import Onboarding from '@/features/onboarding/components/Onboarding';
import TopHeader from '@/widgets/layout/TopHeader';
import MobileBlocker from '@/shared/ui/MobileBlocker';
import ErrorBoundary from '@/shared/ui/ErrorBoundary';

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
        <h2 style={{ marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{isEn ? 'Set Your Security PIN' : 'قم بتعيين رمزك السري'}</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <input 
            type="password" 
            maxLength="4" 
            autoFocus
            value={pin} 
            onChange={e => {
              const val = e.target.value.replace(/\D/g, '').slice(0,4);
              setPin(val);
              setError('');
            }}
            style={{ width: '100%', padding: '1rem', textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5em' }}
          />
          {error && <div style={{ color: 'var(--danger)', marginTop: '0.5rem', fontSize: '0.85rem' }}>{error}</div>}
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
  const { currentUser, isAuthLoading, updateUserPin, register, login } = useAuth();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const handleRegistration = async (userData) => {
    try {
      if (userData.isNew) {
        await register({ name: userData.name, email: userData.email, pin: userData.pin || '1234' });
        await login(userData.name);
        addToast(isEn ? 'Profile saved successfully!' : 'تم حفظ الملف الشخصي بنجاح!', 'success');
      } else {
        await login(userData.name);
        addToast(isEn ? 'Logged in successfully' : 'تم تسجيل الدخول بنجاح', 'success');
      }
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const handleStartDemo = async () => {
    const demoName = 'user';
    try {
      await login(demoName);
    } catch (e) {
      if (e.message.includes('not found')) {
        await register({ name: demoName, email: 'demo@hayat.com', pin: '1234' });
        await login(demoName);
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
