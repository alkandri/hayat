import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Globe, BookOpen, Rocket, Sunrise, Coffee, MoonStar } from 'lucide-react';
import TopAIGuide from '@/shared/ui/TopAIGuide';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';

export default function TopHeader() {
  const { lang, toggleLanguage } = useLanguage();
  const { financialData } = useFinanceData();
  const { currentUser, logout, login } = useAuth();
  const { addToast } = useToast();
  const router = useRouter();
  const location = usePathname();
  const isEn = lang === 'en';
  
  const userName = currentUser?.name || '';
  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(userName.toLowerCase()) || userName.toLowerCase().includes('demo') || userName.includes('تجريب');
  
  const hideTools = location?.startsWith('/advanced-valuation') || location?.startsWith('/stock-valuation');

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (!userName) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, [userName]);

  const getSmartGreeting = () => {
    let displayUser = userName;
    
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

  const confirmStartJourney = () => {
    setShowConfirm(false);
    const name = window.prompt(isEn ? "Enter your real name:" : "أدخل اسمك الحقيقي لبدء رحلتك:");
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
      addToast(isEn ? 'Name is required to start.' : 'الاسم مطلوب للبدء.', 'error');
    }
  };

  return (
    <>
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
        <h2 style={{ fontSize: '1.15rem', color: 'var(--accent-green)', margin: 0, padding: 0, display: 'flex', alignItems: 'center' }}>
          {getSmartGreeting()}
        </h2>
        
        <div style={{ flex: '1 1 300px', minWidth: '280px', display: 'flex', justifyContent: 'center' }}>
          <TopAIGuide />
        </div>

        {!hideTools && (
          <div className="header-utility-group" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'flex-end', flex: '1 1 auto' }}>
            <button onClick={() => router.push('/help-center')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={isEn ? "Help & Glossary" : "المساعدة والمصطلحات"} aria-label={isEn ? "Help & Glossary" : "المساعدة والمصطلحات"}>
              <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <BookOpen size={14} /> <span className="hide-on-mobile">{isEn ? 'Help' : 'المساعدة'}</span>
              </div>
            </button>
            <button tabIndex="0" aria-label={isEn ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} onKeyDown={(e) => { if(e.key === 'Enter') toggleLanguage(); }} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
              <div style={{ pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                {lang === 'ar' ? 'English' : 'العربية'} <Globe size={14} />
              </div>
            </button>
            {isDemoUser && (
              <button aria-label={isEn ? "Start My Journey" : "بدء رحلتي الحقيقية"} onClick={() => setShowConfirm(true)} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: 'var(--text-on-gold)', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }}>
                 <Rocket size={14} /> {isEn ? 'Start My Journey' : 'بدء رحلتي الحقيقية'}
              </button>
            )}
            <button onClick={logout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: 'var(--accent-red)', borderColor: 'var(--accent-red)', zIndex: 10, cursor: 'pointer', minHeight: '44px', minWidth: '44px', justifyContent: 'center' }} title={isEn ? "Logout" : "تسجيل الخروج"} aria-label={isEn ? "Logout" : "تسجيل الخروج"}>
              <div style={{ pointerEvents: 'none' }}>{isEn ? 'Logout' : 'خروج'}</div>
            </button>
          </div>
        )}
      </header>

      {showConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '400px', textAlign: 'center' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--accent-red)' }}>
              {isEn ? 'Are you sure?' : 'هل أنت متأكد؟'}
            </h3>
            <p style={{ marginBottom: '2rem', color: 'var(--text-secondary)' }}>
              {isEn 
                ? 'This will clear all demo data and start your real journey from scratch.' 
                : 'هذا الإجراء سيمسح جميع البيانات التجريبية لتبدأ رحلتك الحقيقية من الصفر.'}
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={() => setShowConfirm(false)} className="btn btn-secondary">
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button onClick={confirmStartJourney} className="btn btn-primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}>
                {isEn ? 'Yes, Start Journey' : 'نعم، ابدأ رحلتي'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
