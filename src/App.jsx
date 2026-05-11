import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLocalStorage } from './hooks/useLocalStorage';
import Onboarding from './components/Onboarding';
import MainLayout from './components/layout/MainLayout';
import { useFinanceData, EMPTY_DATA, DEMO_DATA, getDemoData } from './context/FinanceContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { Sun, Moon, Settings, Eye, EyeOff, Globe, Rocket, Sunrise, Sunset, Coffee, MoonStar } from 'lucide-react';
import './index.css';

function App() {
  const { currentUser, logout, register, login } = useAuth();
  const userName = currentUser?.name || '';
  const [navMode, setNavMode] = useLocalStorage(currentUser ? `finance_app_navMode_${currentUser.name}` : 'finance_app_navMode', null);
  const navigate = useNavigate();
  const location = useLocation();
  const [showConfirm, setShowConfirm] = useState(false);
  
  // Scroll to top on route changes for better UX
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);
  const { financialData, updateExerciseData, privacyMode, togglePrivacyMode } = useFinanceData();
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  
  const handleStartJourney = () => {
    setShowConfirm(true);
  };

  const confirmStartJourney = () => {
    setShowConfirm(false);
    const name = window.prompt(lang === 'en' ? "Enter your real name:" : "أدخل اسمك الحقيقي لبدء رحلتك:");
    if (name && name.trim() !== '') {
      try {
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
    const demoName = lang === 'en' ? 'Hamad (Demo)' : 'حمد (تجريبي)';
    
    const existingUsersStr = window.localStorage.getItem('finance_app_users_list');
    let usersList = [];
    try { usersList = existingUsersStr ? JSON.parse(existingUsersStr) : []; } catch(e) {}
    if (!usersList.find(u => u.name === demoName)) {
      usersList.push({ name: demoName, email: 'demo@financeos.com' });
      window.localStorage.setItem('finance_app_users_list', JSON.stringify(usersList));
    }
    
    window.localStorage.setItem('finance_app_current_user', JSON.stringify({ name: demoName, email: 'demo@financeos.com' }));
    window.localStorage.setItem(`finance_app_data_${demoName}`, JSON.stringify(demoData));
    window.localStorage.setItem(`finance_app_navMode_${demoName}`, JSON.stringify('sidebar'));
    
    window.localStorage.removeItem('finance_app_userName');
    window.localStorage.removeItem('finance_app_data_guest');
    
    window.location.reload();
  };

  const handleRegistration = ({ name, email, isNew }) => {
    if (isNew) {
      try {
        register({ name, email });
        setNavMode('sidebar');
        setTimeout(() => {
          navigate('/settings');
        }, 100);
      } catch (e) {
        addToast(e.message, 'error');
      }
    } else {
      login(name);
    }
  };

  const renderContent = () => {
    if (!userName) return <Onboarding onComplete={handleRegistration} onDemoSelect={handleStartDemo} />;
    
    return <MainLayout navMode={navMode || 'sidebar'} userName={userName} />;
  };

  // Smart Greeting Logic
  const getSmartGreeting = () => {
    const hour = new Date().getHours();
    const isEn = lang === 'en';
    let displayUser = userName;
    
    // Normalize demo user name
    if (['حمد (تجريبي)', 'مستخدم تجريبي', 'Demo User', 'Hamad (Demo)'].includes(userName)) {
      displayUser = isEn ? 'Hamad (Demo)' : 'حمد (تجريبي)';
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
          {isEn ? `Good Afternoon, ${displayUser}` : `مساك الله بالخير يا ${displayUser}`}
          <Coffee size={20} strokeWidth={2} />
        </span>
      );
    } else {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {isEn ? `Good Evening, ${displayUser}` : `مساء الخير يا ${displayUser}`}
          <MoonStar size={20} strokeWidth={2} />
        </span>
      );
    }
  };

  return (
    <div className="screen-container">
      {userName && (
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '2rem',
          paddingBottom: '1rem',
          borderBottom: '1px solid var(--glass-border)',
          flexDirection: lang === 'en' ? 'row-reverse' : 'row'
        }}>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--accent-green)' }}>
            {getSmartGreeting()}
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button aria-label={lang === 'en' ? "Toggle Privacy" : "وضع الخصوصية"} onClick={togglePrivacyMode} className="btn btn-secondary" style={{ padding: '0.5rem', fontSize: '1.2rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }} title={lang === 'en' ? "Privacy Mode" : "وضع الخصوصية"}>
              {privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            <button aria-label={lang === 'en' ? "Settings" : "الإعدادات"} onClick={() => navigate('/settings')} className="btn btn-secondary" style={{ padding: '0.5rem', fontSize: '1.2rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }} title={lang === 'en' ? "Settings" : "الإعدادات"}>
              <Settings size={18} />
            </button>
            <button tabIndex="0" aria-label={lang === 'en' ? "Toggle Theme" : "تبديل المظهر"} onClick={toggleTheme} onKeyDown={(e) => { if(e.key === 'Enter') toggleTheme(); }} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '1rem', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button tabIndex="0" aria-label={lang === 'en' ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} onKeyDown={(e) => { if(e.key === 'Enter') toggleLanguage(); }} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-primary)' }}>
              {lang === 'ar' ? 'English' : 'العربية'} <Globe size={14} />
            </button>
            {(userName === 'مستخدم تجريبي' || userName === 'Demo User' || userName === 'حمد (تجريبي)' || userName === 'Hamad (Demo)') && (
              <button onClick={handleStartJourney} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)', color: '#000', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                 <Rocket size={16} /> {lang === 'en' ? 'Start My Journey' : 'بدء رحلتي الحقيقية'}
              </button>
            )}
            <button onClick={logout} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--accent-red)', borderColor: 'var(--accent-red)' }} title={lang === 'en' ? "Logout" : "تسجيل الخروج"}>
              {lang === 'en' ? 'Logout' : 'خروج'}
            </button>
          </div>
        </header>
      )}

      {renderContent()}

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
    </div>
  );
}

export default App;
