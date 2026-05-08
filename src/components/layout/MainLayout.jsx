import { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom';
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

const NotFound = () => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  return (
    <div className="center-content animate-fade-in-up" style={{ textAlign: 'center', padding: '6rem 2rem' }}>
      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🗺️</div>
      <h2 style={{ fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
        {isEn ? '404 - Page Not Found' : '404 - الصفحة غير موجودة'}
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', fontSize: '1.1rem' }}>
        {isEn ? 'The section you are looking for does not exist or has been moved.' : 'القسم الذي تبحث عنه غير موجود أو تم نقله.'}
      </p>
      <button onClick={() => navigate('/')} className="btn btn-primary" style={{ padding: '0.75rem 2rem', fontSize: '1rem' }}>
        {isEn ? 'Return to Dashboard' : 'العودة لمركز القيادة'}
      </button>
    </div>
  );
};

export default function MainLayout({ navMode, userName }) {
  const { t, lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  const location = useLocation();

  // Removed forced redirect to allow free navigation

  const core = [
    { id: 0, path: '/', title: t('exTitles.dash'), component: <Dashboard /> }
  ];

  const exercises = [
    { id: 1, path: '/make-money', title: t('exTitles.e1'), component: <Exercise1 /> },
    { id: 2, path: '/income-statement', title: t('exTitles.e2'), component: <IncomeStatement /> },
    { id: 5, path: '/analytics', title: t('exTitles.e5'), component: <Ex4Analytics /> },
    { id: 6, path: '/meeting', title: t('exTitles.e6'), component: <Meeting /> },
    { id: 7, path: '/smart-habits', title: t('exTitles.e7'), component: <ChecklistVault /> },
    { id: 8, path: '/balance-sheet', title: t('exTitles.e8'), component: <BalanceSheet /> },
    { id: 11, path: '/education-planner', title: t('exTitles.e11'), component: <EducationPlanner /> },
    { id: 12, path: '/tax-dreams', title: t('exTitles.e12'), component: <TaxAndDreams /> },
    { id: 13, path: '/doc-organizer', title: t('exTitles.e13'), component: <DocOrganizer /> },
    { id: 14, path: '/annual-tracker', title: t('exTitles.e14'), component: <AnnualTracker /> },
    { id: 15, path: '/bank-comparison', title: t('exTitles.e15'), component: <BankComparison /> },
    { id: 16, path: '/protection-audit', title: t('exTitles.e16'), component: <ProtectionAudit /> },
    { id: 18, path: '/portfolio-journal', title: t('exTitles.e18'), component: <PortfolioJournal /> },
    { id: 19, path: '/stock-valuations', title: t('exTitles.e19'), component: <StockValuations /> },
    { id: 20, path: '/bonds-discovery', title: t('exTitles.e20'), component: <BondsDiscovery /> },
    { id: 21, path: '/commodities', title: t('exTitles.e21'), component: <CommoditiesDiscovery /> },
    { id: 23, path: '/reits-discovery', title: t('exTitles.e23'), component: <ReitsDiscovery /> },
    { id: 24, path: '/diversification', title: t('exTitles.e24'), component: <Diversification /> },
    { id: 25, path: '/make-checklist', title: t('exTitles.e25'), component: <MakeChecklist userName={userName} /> },
  ];

  const topTools = [
    { id: 300, path: '/what-if', title: isEn ? 'AI Lab' : 'المحاكي', component: <WhatIfSimulator /> },
    { id: 200, path: '/tutorial', title: t('exTitles.tutorial'), component: <Tutorial /> },
    { id: 102, path: '/settings', title: t('exTitles.settings'), component: <SettingsProfile /> },
  ];

  const bonusTools = [
    { id: 101, path: '/ticker-help', title: t('exTitles.bonus2'), component: <TickerHelp /> }
  ];

  const allPages = [...core, ...exercises, ...bonusTools, ...topTools];

  // Helper for rendering NavLink with less boilerplate
  const renderSidebarLink = (path, title, emoji, activeColor, activeBg, isSmall = false) => (
    <NavLink
      to={path}
      className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
      aria-current={({ isActive }) => isActive ? 'page' : undefined}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%',
        padding: '0.5rem 1rem', marginBottom: '0.3rem', border: '1px solid transparent', borderRadius: '12px',
        background: isActive ? activeBg : 'transparent',
        color: isActive ? activeColor : 'var(--text-secondary)',
        cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s ease', flexDirection: 'row',
        textDecoration: 'none'
      })}
    >
      {({ isActive }) => (
        <>
          <div style={{
            background: isSmall ? 'transparent' : (isActive ? activeColor : 'var(--bg-secondary)'),
            color: isSmall ? (isActive ? activeColor : 'var(--text-secondary)') : (isActive && activeColor === 'var(--accent-save)' ? '#000' : '#fff'),
            width: isSmall ? 'auto' : '28px', height: isSmall ? 'auto' : '28px', borderRadius: '8px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isSmall ? '0.6rem' : '0.8rem',
            fontWeight: 'bold', flexShrink: 0
          }}>
            {emoji}
          </div>
          <span style={{ fontSize: isSmall ? '0.9rem' : '0.95rem', fontWeight: isActive ? 'bold' : 'normal', flex: 1, textAlign: isEn ? 'left' : 'right' }}>
            {title}
          </span>
        </>
      )}
    </NavLink>
  );

  if (navMode === 'admin' || navMode === 'sidebar') {
    return (
      <div style={{ display: 'flex', gap: '2rem', height: '80vh', marginTop: '1rem', flexDirection: isEn ? 'row-reverse' : 'row' }}>
        <aside className="glass-panel custom-scroll desktop-sidebar" style={{ width: '280px', flexShrink: 0, display: 'flex', flexDirection: 'column', padding: '1.5rem', overflowY: 'auto' }}>
          <h3 style={{ marginBottom: '1.5rem', color: 'var(--accent-gold)', textAlign: isEn ? 'left' : 'right' }}>{t('sidebarTitle')}</h3>
          <div style={{ flex: 1, paddingRight: isEn ? '0' : '0.5rem', paddingLeft: isEn ? '0.5rem' : '0' }}>
            
            <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              {isEn ? 'Overview' : 'نظرة عامة'}
            </div>
            
            {renderSidebarLink('/', t('exTitles.dash'), '📊', 'var(--accent-dash)', 'rgba(183, 148, 244, 0.1)')}
            {renderSidebarLink('/what-if', isEn ? 'AI What-If Lab' : 'مختبر القرارات (AI)', '🔮', 'var(--accent-blue)', 'rgba(56, 189, 248, 0.1)')}
            {renderSidebarLink('/tutorial', t('exTitles.tutorial'), '📘', 'var(--accent-save)', 'rgba(62, 207, 142, 0.1)')}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-save)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              💰 {isEn ? 'Save Money' : 'وفر المال (Save)'}
            </div>
            {exercises.filter(ex => [2, 5, 14].includes(ex.id)).map(ex => 
              <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, '🔹', 'var(--accent-save)', 'rgba(62, 207, 142, 0.1)', true)}</div>
            )}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-protect)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              🛡️ {isEn ? 'Protect Money' : 'احمِ المال (Protect)'}
            </div>
            {exercises.filter(ex => [8, 16, 13, 15].includes(ex.id)).map(ex => 
              <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, '🔹', 'var(--accent-protect)', 'rgba(99, 179, 237, 0.1)', true)}</div>
            )}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-make)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              📈 {isEn ? 'Make Money' : 'تنمية الأموال'}
            </div>
            {exercises.filter(ex => [1, 18, 19, 20, 21, 23, 24].includes(ex.id)).map(ex => 
              <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, '🔹', 'var(--accent-make)', 'rgba(246, 173, 85, 0.1)', true)}</div>
            )}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              🎯 {isEn ? 'Future & Links' : 'الطموحات والروابط'}
            </div>
            {exercises.filter(ex => [11, 12, 6, 7, 25].includes(ex.id)).map(ex => 
              <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, '🔹', 'var(--text-primary)', 'rgba(255, 255, 255, 0.1)', true)}</div>
            )}

            <div style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--accent-gold)', fontSize: '0.85rem', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
              {t('bonusNav')}
            </div>
            {bonusTools.map((bt) => 
               <div key={bt.id}>{renderSidebarLink(bt.path, bt.title, '✨', 'var(--accent-gold)', 'rgba(59, 130, 246, 0.1)')}</div>
            )}

          </div>
        </aside>
        
        <main className="glass-panel custom-scroll main-content" style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
          <Routes>
            {allPages.map(page => (
               <Route key={page.path} path={page.path} element={page.component} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        {/* MOBILE BOTTOM TAB BAR */}
        <div className="mobile-tab-bar" style={{ direction: isEn ? 'ltr' : 'rtl' }}>
           <NavLink to="/" style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-dash)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <span style={{ fontSize: '1.5rem' }}>📊</span>
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/' ? 'bold' : 'normal' }}>{isEn ? 'Dash' : 'الرئيسية'}</span>
           </NavLink>
           <NavLink to="/analytics" style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-save)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <span style={{ fontSize: '1.5rem' }}>💰</span>
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/analytics' ? 'bold' : 'normal' }}>{isEn ? 'Save' : 'توفير'}</span>
           </NavLink>
           <NavLink to="/protection-audit" style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-protect)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <span style={{ fontSize: '1.5rem' }}>🛡️</span>
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/protection-audit' ? 'bold' : 'normal' }}>{isEn ? 'Protect' : 'حماية'}</span>
           </NavLink>
           <NavLink to="/portfolio-journal" style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-make)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <span style={{ fontSize: '1.5rem' }}>📈</span>
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/portfolio-journal' ? 'bold' : 'normal' }}>{isEn ? 'Invest' : 'استثمار'}</span>
           </NavLink>
           <NavLink to="/settings" style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--text-primary)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <span style={{ fontSize: '1.5rem' }}>⚙️</span>
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/settings' ? 'bold' : 'normal' }}>{isEn ? 'Settings' : 'إعدادات'}</span>
           </NavLink>
        </div>

      </div>
    );
  }

  // Wizard Mode
  const currentIndex = exercises.findIndex(ex => ex.path === location.pathname);
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '80vh' }}>
      
      <div style={{ flex: 1 }}>
        <Routes>
          {allPages.map(page => (
             <Route key={page.path} path={page.path} element={page.component} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>

      <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isEn ? 'row-reverse' : 'row' }}>
        <button 
          className="btn btn-primary"
          onClick={() => {
            if (currentIndex >= 0 && currentIndex < exercises.length - 1) {
              navigate(exercises[currentIndex + 1].path);
            }
          }}
          disabled={currentIndex === -1 || currentIndex >= exercises.length - 1}
          style={{ opacity: (currentIndex === -1 || currentIndex >= exercises.length - 1) ? 0.5 : 1 }}
        >
          {isEn ? `Next ➡️` : `التالي ⬅️`}
        </button>
        
        <div style={{ color: 'var(--text-secondary)' }}>
          {currentIndex !== -1 ? (isEn ? `Module ${currentIndex + 1}` : `تمرين ${currentIndex + 1}`) : ''}
        </div>

        <button 
          className="btn btn-secondary"
          onClick={() => {
            if (currentIndex > 0) {
              navigate(exercises[currentIndex - 1].path);
            }
          }}
          disabled={currentIndex <= 0}
          style={{ opacity: currentIndex <= 0 ? 0.5 : 1 }}
        >
          {isEn ? `⬅️ Previous` : `➡️ السابق`}
        </button>
      </div>

    </div>
  );
}
