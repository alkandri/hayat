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
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  
  const handleStartJourney = () => {
    setShowConfirm(true);
  };

  const confirmStartJourney = () => {
    window.localStorage.clear();
    window.location.reload();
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
        setNavMode('sidebar'); // Auto skip navigation selection
        // Dispatch an event to navigate to Settings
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
            {lang === 'en' ? `Welcome, ${userName === 'حمد (تجريبي)' || userName === 'مستخدم تجريبي' || userName === 'Demo User' || userName === 'Hamad (Demo)' ? 'Hamad (Demo)' : userName}` : `أهلاً، ${userName === 'Hamad (Demo)' || userName === 'مستخدم تجريبي' || userName === 'Demo User' || userName === 'حمد (تجريبي)' ? 'حمد (تجريبي)' : userName}`}
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button aria-label={lang === 'en' ? "Settings" : "الإعدادات"} onClick={() => navigate('/settings')} className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '1.2rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={lang === 'en' ? "Settings" : "الإعدادات"}>
              ⚙️
            </button>
            <button aria-label={lang === 'en' ? "Toggle Theme" : "تبديل المظهر"} onClick={toggleTheme} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '1rem', border: '1px solid var(--border)' }}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button aria-label={lang === 'en' ? "Change Language" : "تغيير اللغة"} onClick={toggleLanguage} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
              {lang === 'ar' ? 'English 🌐' : 'العربية 🌐'}
            </button>
            {(userName === 'مستخدم تجريبي' || userName === 'Demo User' || userName === 'حمد (تجريبي)' || userName === 'Hamad (Demo)') && (
              <button onClick={handleStartJourney} className="btn btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }}>
                 {lang === 'en' ? '🚀 Start My Journey' : '🚀 بدء رحلتي الحقيقية'}
              </button>
            )}
            <button onClick={logout} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', color: 'var(--accent-red)', borderColor: 'var(--accent-red)' }} title={lang === 'en' ? "Logout" : "تسجيل الخروج"}>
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
