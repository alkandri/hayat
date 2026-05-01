import { useState, useEffect } from 'react';
import Exercise1 from '../exercises/MakeMoneyModule/MakeMoney';
import IncomeStatement from '../exercises/Exercise2_3/IncomeStatement';
import Ex4Analytics from '../exercises/Exercise4/Ex4Analytics';
import Meeting from '../exercises/Exercise5/Meeting';
import ChecklistVault from '../exercises/Exercise6/ChecklistVault';
import BalanceSheet from '../exercises/Exercise7/BalanceSheet';
import EducationPlanner from '../exercises/Exercise11/EducationPlanner';
import TaxAndDreams from '../exercises/Exercise12/TaxAndDreams';
import DocOrganizer from '../exercises/Exercise13/DocOrganizer';
import AnnualTracker from '../exercises/Exercise14/AnnualTracker';
import BankComparison from '../exercises/Exercise15/BankComparison';
import ProtectionAudit from '../exercises/Exercise16/ProtectionAudit';
import PortfolioJournal from '../exercises/Exercise18/PortfolioJournal';
import StockValuations from '../exercises/Exercise19/StockValuations';
import BondsDiscovery from '../exercises/Exercise20/BondsDiscovery';
import CommoditiesDiscovery from '../exercises/Exercise21/CommoditiesDiscovery';
import ReitsDiscovery from '../exercises/Exercise23/ReitsDiscovery';
import Diversification from '../exercises/Exercise24/Diversification';
import MakeChecklist from '../exercises/Exercise25/MakeChecklist';
import TickerHelp from '../exercises/BonusTools/TickerHelp';
import WhatIfSimulator from '../exercises/Simulator/WhatIfSimulator';
import Dashboard from './Dashboard';
import SettingsProfile from '../SettingsProfile';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';

import Tutorial from '../Tutorial';

export default function MainLayout({ navMode, userName }) {
  const [currentExercise, setCurrentExercise] = useState(0); // 0 corresponds to dashboard
  const { t, lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';

  useEffect(() => {
    if (!financialData?.settings?.isProfileComplete) {
       setCurrentExercise(102); // Settings
    }
    
    // Listen for top bar settings toggle and generic navigation
    const handleOpenSettings = () => setCurrentExercise(102);
    const handleNavigate = (e) => setCurrentExercise(e.detail);
    
    window.addEventListener('open-settings', handleOpenSettings);
    window.addEventListener('navigate', handleNavigate);
    
    return () => {
      window.removeEventListener('open-settings', handleOpenSettings);
      window.removeEventListener('navigate', handleNavigate);
    };
  }, [financialData?.settings?.isProfileComplete]);

  const core = [
    { id: 0, title: t('exTitles.dash'), component: <Dashboard /> }
  ];

  const exercises = [
    { id: 1, title: t('exTitles.e1'), component: <Exercise1 /> },
    { id: 2, title: t('exTitles.e2'), component: <IncomeStatement /> },
    { id: 5, title: t('exTitles.e5'), component: <Ex4Analytics /> },
    { id: 6, title: t('exTitles.e6'), component: <Meeting /> },
    { id: 7, title: t('exTitles.e7'), component: <ChecklistVault /> },
    { id: 8, title: t('exTitles.e8'), component: <BalanceSheet /> },
    { id: 11, title: t('exTitles.e11'), component: <EducationPlanner /> },
    { id: 12, title: t('exTitles.e12'), component: <TaxAndDreams /> },
    { id: 13, title: t('exTitles.e13'), component: <DocOrganizer /> },
    { id: 14, title: t('exTitles.e14'), component: <AnnualTracker /> },
    { id: 15, title: t('exTitles.e15'), component: <BankComparison /> },
    { id: 16, title: t('exTitles.e16'), component: <ProtectionAudit /> },
    { id: 18, title: t('exTitles.e18'), component: <PortfolioJournal /> },
    { id: 19, title: t('exTitles.e19'), component: <StockValuations /> },
    { id: 20, title: t('exTitles.e20'), component: <BondsDiscovery /> },
    { id: 21, title: t('exTitles.e21'), component: <CommoditiesDiscovery /> },
    { id: 23, title: t('exTitles.e23'), component: <ReitsDiscovery /> },
    { id: 24, title: t('exTitles.e24'), component: <Diversification /> },
    { id: 25, title: t('exTitles.e25'), component: <MakeChecklist userName={userName} /> },
  ];

  const topTools = [
    { id: 300, title: isEn ? 'AI Lab' : 'المحاكي', component: <WhatIfSimulator /> },
    { id: 200, title: t('exTitles.tutorial'), component: <Tutorial /> },
    { id: 102, title: t('exTitles.settings'), component: <SettingsProfile /> },
  ];

  const bonusTools = [
    { id: 101, title: t('exTitles.bonus2'), component: <TickerHelp /> }
  ];

  const allPages = [...core, ...exercises, ...bonusTools, ...topTools];
  const currentObj = allPages.find(e => e.id === currentExercise) || core[0];

  if (navMode === 'admin' || navMode === 'sidebar') {
    return (
      <div style={{ display: 'flex', gap: '2rem', height: '80vh', marginTop: '1rem', flexDirection: isEn ? 'row-reverse' : 'row' }}>
        <aside className="glass-panel custom-scroll desktop-sidebar" style={{ width: '280px', flexShrink: 0, display: 'flex', flexDirection: 'column', padding: '1.5rem', overflowY: 'auto' }}>
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--accent-gold)', textAlign: isEn ? 'left' : 'right' }}>{t('sidebarTitle')}</h3>
          <div style={{ flex: 1, paddingRight: isEn ? '0' : '0.5rem', paddingLeft: isEn ? '0.5rem' : '0' }}>
            
            <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              {isEn ? 'Overview' : 'نظرة عامة'}
            </div>
            
            <button
                onClick={() => setCurrentExercise(0)}
                className={`sidebar-nav-item ${currentExercise === 0 ? 'active' : ''}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%',
                  padding: '0.875rem 1rem', marginBottom: '0.5rem', border: '1px solid transparent', borderRadius: '12px',
                  background: currentExercise === 0 ? 'rgba(183, 148, 244, 0.1)' : 'transparent',
                  color: currentExercise === 0 ? 'var(--accent-dash)' : 'var(--text-secondary)',
                  cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row'
                }}
            >
                <div style={{ background: currentExercise === 0 ? 'var(--accent-dash)' : 'var(--bg-secondary)', color: '#fff', width: '28px', height: '28px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold', flexShrink: 0 }}>📊</div>
                <span style={{ fontSize: '0.95rem', fontWeight: currentExercise === 0 ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{t('exTitles.dash')}</span>
            </button>

            <button
                onClick={() => setCurrentExercise(300)}
                className={`sidebar-nav-item ${currentExercise === 300 ? 'active' : ''}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%',
                  padding: '0.875rem 1rem', marginBottom: '0.5rem', border: '1px solid transparent', borderRadius: '12px',
                  background: currentExercise === 300 ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                  color: currentExercise === 300 ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row'
                }}
            >
                <div style={{ background: currentExercise === 300 ? 'var(--accent-blue)' : 'var(--bg-secondary)', color: '#fff', width: '28px', height: '28px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold', flexShrink: 0 }}>🔮</div>
                <span style={{ fontSize: '0.95rem', fontWeight: currentExercise === 300 ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{isEn ? 'AI What-If Lab' : 'مختبر القرارات (AI)'}</span>
            </button>

            <button
                onClick={() => setCurrentExercise(200)}
                className={`sidebar-nav-item ${currentExercise === 200 ? 'active' : ''}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%',
                  padding: '0.875rem 1rem', marginBottom: '0.5rem', border: '1px solid transparent', borderRadius: '12px',
                  background: currentExercise === 200 ? 'rgba(62, 207, 142, 0.1)' : 'transparent',
                  color: currentExercise === 200 ? 'var(--accent-save)' : 'var(--text-secondary)',
                  cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row'
                }}
            >
                <div style={{ background: currentExercise === 200 ? 'var(--accent-save)' : 'var(--bg-secondary)', color: currentExercise === 200 ? '#000' : '#fff', width: '28px', height: '28px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold', flexShrink: 0 }}>📘</div>
                <span style={{ fontSize: '0.95rem', fontWeight: currentExercise === 200 ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{t('exTitles.tutorial')}</span>
            </button>



            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-save)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              💰 {isEn ? 'Save Money' : 'وفر المال (Save)'}
            </div>
            {exercises.filter(ex => [2, 5, 14].includes(ex.id)).map(ex => (
              <button key={ex.id} onClick={() => setCurrentExercise(ex.id)} className={`sidebar-nav-item ${currentExercise === ex.id ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem 1rem', marginBottom: '0.3rem', border: '1px solid transparent', borderRadius: '12px', background: currentExercise === ex.id ? 'rgba(62, 207, 142, 0.1)' : 'transparent', color: currentExercise === ex.id ? 'var(--accent-save)' : 'var(--text-secondary)', cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row' }}>
                <div style={{ color: currentExercise === ex.id ? 'var(--accent-save)' : 'var(--text-secondary)', fontSize: '0.6rem', flexShrink: 0 }}>🔹</div>
                <span style={{ fontSize: '0.9rem', fontWeight: currentExercise === ex.id ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{ex.title}</span>
              </button>
            ))}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-protect)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              🛡️ {isEn ? 'Protect Money' : 'احمِ المال (Protect)'}
            </div>
            {exercises.filter(ex => [8, 16, 13, 15].includes(ex.id)).map(ex => (
              <button key={ex.id} onClick={() => setCurrentExercise(ex.id)} className={`sidebar-nav-item ${currentExercise === ex.id ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem 1rem', marginBottom: '0.3rem', border: '1px solid transparent', borderRadius: '12px', background: currentExercise === ex.id ? 'rgba(99, 179, 237, 0.1)' : 'transparent', color: currentExercise === ex.id ? 'var(--accent-protect)' : 'var(--text-secondary)', cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row' }}>
                <div style={{ color: currentExercise === ex.id ? 'var(--accent-protect)' : 'var(--text-secondary)', fontSize: '0.6rem', flexShrink: 0 }}>🔹</div>
                <span style={{ fontSize: '0.9rem', fontWeight: currentExercise === ex.id ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{ex.title}</span>
              </button>
            ))}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-make)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              📈 {isEn ? 'Make Money' : 'تنمية الأموال'}
            </div>
            {exercises.filter(ex => [1, 18, 19, 20, 21, 23, 24].includes(ex.id)).map(ex => (
              <button key={ex.id} onClick={() => setCurrentExercise(ex.id)} className={`sidebar-nav-item ${currentExercise === ex.id ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem 1rem', marginBottom: '0.3rem', border: '1px solid transparent', borderRadius: '12px', background: currentExercise === ex.id ? 'rgba(246, 173, 85, 0.1)' : 'transparent', color: currentExercise === ex.id ? 'var(--accent-make)' : 'var(--text-secondary)', cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row' }}>
                <div style={{ color: currentExercise === ex.id ? 'var(--accent-make)' : 'var(--text-secondary)', fontSize: '0.6rem', flexShrink: 0 }}>🔹</div>
                <span style={{ fontSize: '0.9rem', fontWeight: currentExercise === ex.id ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{ex.title}</span>
              </button>
            ))}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              🎯 {isEn ? 'Future & Links' : 'الطموحات والروابط'}
            </div>
            {exercises.filter(ex => [11, 12, 6, 7, 25].includes(ex.id)).map(ex => (
              <button key={ex.id} onClick={() => setCurrentExercise(ex.id)} className={`sidebar-nav-item ${currentExercise === ex.id ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.6rem 1rem', marginBottom: '0.3rem', border: '1px solid transparent', borderRadius: '12px', background: currentExercise === ex.id ? 'rgba(255, 255, 255, 0.1)' : 'transparent', color: currentExercise === ex.id ? 'var(--text-primary)' : 'var(--text-secondary)', cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row' }}>
                <div style={{ color: currentExercise === ex.id ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.6rem', flexShrink: 0 }}>🔹</div>
                <span style={{ fontSize: '0.9rem', fontWeight: currentExercise === ex.id ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>{ex.title}</span>
              </button>
            ))}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-gold)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              {t('bonusNav')}
            </div>
            {bonusTools.map((bt) => (
              <button
                key={bt.id}
                onClick={() => setCurrentExercise(bt.id)}
                className={`sidebar-nav-item ${currentExercise === bt.id ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  padding: '0.875rem 1rem',
                  marginBottom: '0.5rem',
                  border: '1px solid transparent',
                  borderRadius: '12px',
                  background: currentExercise === bt.id ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                  color: currentExercise === bt.id ? 'var(--accent-green)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textAlign: isEn ? 'left' : 'right',
                  transition: 'all 0.2s ease',
                  flexDirection: 'row'
                }}
              >
                <div style={{ 
                  background: currentExercise === bt.id ? 'var(--accent-gold)' : 'var(--bg-secondary)',
                  color: currentExercise === bt.id ? '#ffffff' : 'var(--text-secondary)',
                  width: '28px', height: '28px',
                  borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.8rem', fontWeight: 'bold', flexShrink: 0
                }}>
                  ✨
                </div>
                <span style={{ fontSize: '0.95rem', fontWeight: currentExercise === bt.id ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>
                  {bt.title}
                </span>
              </button>
            ))}

          </div>
        </aside>
        
        <main className="glass-panel custom-scroll main-content" style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
          {currentObj?.component}
        </main>

        {/* MOBILE BOTTOM TAB BAR */}
        <div className="mobile-tab-bar" style={{ direction: isEn ? 'ltr' : 'rtl' }}>
           <button onClick={() => setCurrentExercise(0)} style={{ background: 'transparent', border: 'none', color: currentExercise === 0 ? 'var(--accent-dash)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '1.5rem' }}>📊</span>
              <span style={{ fontSize: '0.65rem', fontWeight: currentExercise === 0 ? 'bold' : 'normal' }}>{isEn ? 'Dash' : 'الرئيسية'}</span>
           </button>
           <button onClick={() => setCurrentExercise(5)} style={{ background: 'transparent', border: 'none', color: currentExercise === 5 ? 'var(--accent-save)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '1.5rem' }}>💰</span>
              <span style={{ fontSize: '0.65rem', fontWeight: currentExercise === 5 ? 'bold' : 'normal' }}>{isEn ? 'Save' : 'توفير'}</span>
           </button>
           <button onClick={() => setCurrentExercise(16)} style={{ background: 'transparent', border: 'none', color: currentExercise === 16 ? 'var(--accent-protect)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '1.5rem' }}>🛡️</span>
              <span style={{ fontSize: '0.65rem', fontWeight: currentExercise === 16 ? 'bold' : 'normal' }}>{isEn ? 'Protect' : 'حماية'}</span>
           </button>
           <button onClick={() => setCurrentExercise(18)} style={{ background: 'transparent', border: 'none', color: currentExercise === 18 ? 'var(--accent-make)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '1.5rem' }}>📈</span>
              <span style={{ fontSize: '0.65rem', fontWeight: currentExercise === 18 ? 'bold' : 'normal' }}>{isEn ? 'Invest' : 'استثمار'}</span>
           </button>
           <button onClick={() => setCurrentExercise(102)} style={{ background: 'transparent', border: 'none', color: currentExercise === 102 ? 'var(--text-primary)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '1.5rem' }}>⚙️</span>
              <span style={{ fontSize: '0.65rem', fontWeight: currentExercise === 102 ? 'bold' : 'normal' }}>{isEn ? 'Settings' : 'إعدادات'}</span>
           </button>
        </div>

      </div>
    );
  }

  // Wizard Mode
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '80vh' }}>
      
      <div style={{ flex: 1 }}>
        {currentObj?.component}
      </div>

      <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isEn ? 'row-reverse' : 'row' }}>
        <button 
          className="btn btn-primary"
          onClick={() => setCurrentExercise(prev => prev + 1)}
          disabled={currentExercise >= exercises.length && currentExercise < 100}
          style={{ opacity: (currentExercise >= exercises.length && currentExercise < 100) ? 0.5 : 1 }}
        >
          {isEn ? `Next ➡️` : `التالي ⬅️`}
        </button>
        
        <div style={{ color: 'var(--text-secondary)' }}>
          {isEn ? `Module ${currentExercise}` : `تمرين ${currentExercise}`}
        </div>

        <button 
          className="btn btn-secondary"
          onClick={() => setCurrentExercise(prev => prev - 1)}
          disabled={currentExercise <= 0}
          style={{ opacity: currentExercise <= 0 ? 0.5 : 1 }}
        >
          {isEn ? `⬅️ Previous` : `➡️ السابق`}
        </button>
      </div>

    </div>
  );
}
