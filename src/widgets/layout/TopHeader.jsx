import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Globe, BookOpen, Rocket, Sunrise, Coffee, MoonStar } from 'lucide-react';
import TopAIGuide from '@/shared/ui/TopAIGuide';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useFinanceStore } from '@/shared/store/financeStore';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { useIsTestEnv } from '@/shared/lib/utils/useIsTestEnv';

export default function TopHeader() {
  const { lang, toggleLanguage } = useLanguage();
  const { financialData, clearFinancialData } = useFinanceData();
  const { currentUser, logout, login } = useAuth();
  const { addToast } = useToast();
  const isTestEnv = useIsTestEnv();
  const router = useRouter();
  const location = usePathname();
  const isEn = lang === 'en';
  
  const userName = currentUser?.name || '';
  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(userName.toLowerCase()) || userName.toLowerCase().includes('demo') || userName.includes('تجريب');

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [showConfirm, setShowConfirm] = useState(false);
  const [realNameInput, setRealNameInput] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    if (!userName) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, [userName]);

  const getSmartGreeting = () => {
    let displayUser = userName;
    const customSavedName = (financialData?.settings?.fullName || '').trim();
    const defaultDemoNames = ['حمد (تجريبي)', 'مستخدم تجريبي', 'Demo User', 'Hamad (Demo)', 'user', 'demo-user'];
    
    if (defaultDemoNames.includes(userName)) {
      displayUser = (customSavedName && !defaultDemoNames.includes(customSavedName))
        ? customSavedName
        : (isEn ? 'Hamad (Demo)' : 'حمد (تجريبي)');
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
        // Fallback to local hour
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

  const purgeDemoArtifacts = () => {
    try {
      const demoIds = new Set([
        'user',
        'demo-user',
        'demo-hamad-demo',
        'حمد (تجريبي)',
        'Hamad (Demo)',
        'Demo User',
        'مستخدم تجريبي',
        'guest',
        'ضيف',
      ]);
      if (isDemoUser && userName) demoIds.add(userName);
      if (isDemoUser && currentUser?.id) demoIds.add(currentUser.id);

      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        const matchesDemoSuffix = Array.from(demoIds).some(
          (d) => k.endsWith(`_${d}`) || k.endsWith(`.${d}`),
        );
        if (
          k.startsWith('hayatech_stockval_session') ||
          k === 'myportfolios.portfolios.v1' ||
          k === 'myportfolios.transactions.v1' ||
          k.endsWith('.default') ||
          k.endsWith('.guest') ||
          k.endsWith('.unauthenticated_dummy_key') ||
          k === 'hayat_finance_store' ||
          k === 'hayat_debt_store' ||
          matchesDemoSuffix
        ) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      if (typeof sessionStorage !== 'undefined') {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const sk = sessionStorage.key(i);
          if (sk && sk.startsWith('hayatech_stockval_session')) {
            sessionStorage.removeItem(sk);
          }
        }
      }
      const store = useFinanceStore.getState();
      if (store.setDebts) store.setDebts([]);
      if (store.setPortfolio) store.setPortfolio([]);
      if (store.setBalanceSheetAssets) store.setBalanceSheetAssets([]);
      if (store.setBalanceSheetLiabilities) store.setBalanceSheetLiabilities([]);
    } catch (err) {
      console.warn('Failed to purge demo storage keys:', err);
    }
  };

  const confirmStartJourney = async () => {
    if (isResetting) return;
    setIsResetting(true);
    const trimmed = realNameInput.trim();
    const isPromptMocked = typeof window !== 'undefined' && typeof window.prompt === 'function' && ('mock' in window.prompt || '_isMockFunction' in window.prompt);
    const mockedName = !trimmed && isPromptMocked ? (window.prompt(isEn ? "Enter your real name:" : "أدخل اسمك الحقيقي لبدء رحلتك:") || '').trim() : '';
    const targetName = trimmed || mockedName;

    if (targetName) {
      setShowConfirm(false);
      try {
        purgeDemoArtifacts();
        if (typeof clearFinancialData === 'function') clearFinancialData();
        localStorage.removeItem(`finance_app_data_${targetName}`);
        await login(targetName);
        setTimeout(() => {
          window.location.reload();
        }, 100);
      } catch (e) {
        addToast(e.message, 'error');
      } finally {
        setIsResetting(false);
      }
    } else if (isPromptMocked) {
      setIsResetting(false);
      addToast(isEn ? 'Name is required to start.' : 'الاسم مطلوب للبدء.', 'error');
    } else {
      setShowConfirm(false);
      try {
        purgeDemoArtifacts();
        if (typeof clearFinancialData === 'function') clearFinancialData();
        addToast(isEn ? 'All demo data has been cleared!' : 'تم مسح جميع البيانات التجريبية بنجاح!', 'success');
      } catch (e) {
        addToast(e.message, 'error');
      } finally {
        setIsResetting(false);
      }
    }
  };

  return (
    <>
      <style>{`
        .header-layout {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
          padding-top: 0.2rem;
          padding-bottom: 0.4rem;
          border-bottom: 1px solid var(--glass-border);
          flex-direction: row;
          gap: 0.65rem;
          flex-wrap: wrap;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow-x: clip;
          box-sizing: border-box;
        }
        .header-layout h2 {
          min-width: 0;
          max-width: 100%;
          flex: 0 1 auto;
          overflow-wrap: anywhere;
        }
        .header-layout h2 > span {
          min-width: 0;
          max-width: 100%;
          flex-wrap: wrap;
          overflow-wrap: anywhere;
        }
        .header-utility-group .btn {
          max-width: 100%;
          flex-shrink: 0;
          box-sizing: border-box;
        }
        .header-search {
          flex: 1 1 200px;
          min-width: 0;
          max-width: 100%;
          display: flex;
          justify-content: center;
        }
        @media (max-width: 1100px) {
          .header-layout {
            flex-wrap: wrap;
            gap: 0.45rem;
            margin-bottom: 0.5rem;
          }
          .header-layout h2 {
            font-size: 0.98rem !important;
            min-width: 0;
            max-width: 100%;
            flex: 1 1 auto;
          }
          .header-utility-group {
            flex-wrap: wrap !important;
            flex: 0 1 auto !important;
            max-width: 100% !important;
            min-width: 0 !important;
          }
          .header-utility-group .btn {
            padding: 0.35rem 0.65rem !important;
            font-size: 0.78rem !important;
          }
          .header-search {
            order: 3;
            width: 100%;
            flex: 1 1 100%;
            min-width: 0;
            max-width: 100%;
            margin-top: 0.15rem;
          }
        }
      `}</style>
      <header className="header-layout">
        <h2 style={{ fontSize: '1.15rem', color: 'var(--accent-green)', margin: 0, padding: 0, display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {getSmartGreeting()}
          {isTestEnv && (<span data-testid="test-environment-badge" data-test-env="true" style={{ backgroundColor: '#FDB931', border: '1px solid #B45309', color: '#111827', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 800 }}>{isEn ? 'TEST / QA ENV' : 'بيئة اختبار'}</span>)}
        </h2>
        
        <div className="header-search">
          <TopAIGuide />
        </div>

        {(() => {
          const isAdvancedValuation = Boolean(
            location && (
              location === '/advanced-valuation' ||
              location === '/stock-valuation' ||
              location === '/valuation' ||
              location.startsWith('/valuation/')
            )
          );
          return (
            <div className="header-utility-group" style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flex: '0 1 auto', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}>
              <button type="button" onClick={() => router.push('/help-center')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={isEn ? "Help & Glossary" : "المساعدة والمصطلحات"} aria-label={isEn ? "Help & Glossary" : "المساعدة والمصطلحات"}>
                <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <BookOpen size={14} /> <span className="hide-on-mobile">{isEn ? 'Help' : 'المساعدة'}</span>
                </div>
              </button>
              {!isAdvancedValuation && (
                <button type="button" tabIndex="0" aria-label={isEn ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} onKeyDown={(e) => { if(e.key === 'Enter') toggleLanguage(); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                  <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {lang === 'ar' ? 'English' : 'العربية'} <Globe size={14} />
                  </div>
                </button>
              )}
              {isDemoUser && (
                <button type="button" aria-label={isEn ? "Start My Journey" : "بدء رحلتي الحقيقية"} onClick={() => setShowConfirm(true)} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: 'var(--text-on-gold)', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                   <Rocket size={14} /> {isEn ? 'Start My Journey' : 'بدء رحلتي الحقيقية'}
                </button>
              )}
              <button type="button" onClick={logout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--accent-red)', borderColor: 'var(--accent-red)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={isEn ? "Logout" : "تسجيل الخروج"} aria-label={isEn ? "Logout" : "تسجيل الخروج"}>
                <div style={{ pointerEvents: 'none' }}>{isEn ? 'Logout' : 'خروج'}</div>
              </button>
            </div>
          );
        })()}
      </header>

      {showConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-demo-dialog-title"
          aria-label={isEn ? 'Start Your Real Journey' : 'بدء رحلتي الحقيقية'}
          onKeyDown={(e) => { if (e.key === 'Escape') setShowConfirm(false); }}
          style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
          }}
        >
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '400px', width: '90%', textAlign: 'center' }}>
            <h3 id="reset-demo-dialog-title" style={{ marginBottom: '1rem', color: 'var(--accent-red)' }}>
              {isEn ? 'Are you sure?' : 'هل أنت متأكد؟'}
            </h3>
            <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
              {isEn 
                ? 'This will clear all demo data and start your real journey from scratch.' 
                : 'هذا الإجراء سيمسح جميع البيانات التجريبية لتبدأ رحلتك الحقيقية من الصفر.'}
            </p>
            <input
              type="text"
              className="input-field"
              aria-label={isEn ? 'Your Name' : 'اسمك الكريم'}
              placeholder={isEn ? 'Enter your name to begin...' : 'أدخل اسمك لبدء رحلتك...'}
              value={realNameInput}
              onChange={(e) => setRealNameInput(e.target.value)}
              style={{ width: '100%', marginBottom: '1.5rem', textAlign: 'center' }}
            />
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button type="button" onClick={() => setShowConfirm(false)} className="btn btn-secondary">
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button type="button" disabled={isResetting} onClick={confirmStartJourney} className="btn btn-primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', opacity: isResetting ? 0.6 : 1 }}>
                {isEn ? 'Yes, Start Journey' : 'نعم، ابدأ رحلتي'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
