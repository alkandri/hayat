import { useState } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import Onboarding from './components/Onboarding';
import MainLayout from './components/layout/MainLayout';
import { useFinanceData, EMPTY_DATA, DEMO_DATA } from './context/FinanceContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import './index.css';

function App() {
  const [userName, setUserName] = useLocalStorage('finance_app_userName', '');
  const [navMode, setNavMode] = useLocalStorage('finance_app_navMode', null);
  const [showConfirm, setShowConfirm] = useState(false);
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  const handleStartJourney = () => {
    setShowConfirm(true);
  };

  const confirmStartJourney = () => {
    window.localStorage.clear();
    window.location.href = '/';
  };

  const handleStartDemo = () => {
    window.localStorage.setItem('finance_app_data', JSON.stringify(DEMO_DATA));
    window.localStorage.setItem('finance_app_userName', JSON.stringify('مستخدم تجريبي'));
    window.localStorage.setItem('finance_app_navMode', JSON.stringify('sidebar'));
    window.location.reload();
  };

  const handleRegistration = ({ name, email }) => {
    setUserName(name);
    setNavMode('sidebar'); // Auto skip navigation selection
    // Update the base settings with the registration data
    updateExerciseData('settings', { 
        ...financialData?.settings, 
        firstName: name, 
        email: email 
    });
    // Dispatch an event to navigate to Settings
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('navigate', { detail: 102 }));
    }, 100);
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
            {lang === 'en' ? `Welcome, ${userName}` : `أهلاً، ${userName}`}
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button onClick={() => window.dispatchEvent(new CustomEvent('open-settings'))} className="btn btn-secondary" style={{ padding: '0.4rem', fontSize: '1.2rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title={lang === 'en' ? "Settings" : "الإعدادات"}>
              ⚙️
            </button>
            <button onClick={toggleTheme} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '1rem', border: '1px solid var(--border)' }}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button onClick={toggleLanguage} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
              {lang === 'ar' ? 'English 🌐' : 'العربية 🌐'}
            </button>
            {(userName === 'مستخدم تجريبي' || userName === 'Demo User') && (
              <button onClick={handleStartJourney} className="btn btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', background: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }}>
                 {lang === 'en' ? '🚀 Start My Journey' : '🚀 بدء رحلتي الحقيقية'}
              </button>
            )}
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
