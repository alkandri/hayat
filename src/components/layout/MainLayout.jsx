import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Routes, Route, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';
import {
  Briefcase, Receipt, TrendingUp, Calendar, CheckSquare, Scale,
  GraduationCap, Plane, FolderOpen, CalendarDays, Building2,
  ShieldCheck, NotebookText, Building, ScrollText, Droplet,
  ShoppingBasket, ClipboardList, LayoutDashboard, 
  FlaskConical, Terminal, BookOpen, ChevronDown, Map, Circle,
  Wallet, Shield, LineChart, Target, Sparkles, Menu, Settings, Sun, Moon, Eye, EyeOff,
  MessageSquare
} from 'lucide-react';
const Exercise1 = lazy(() => import('../exercises/MakeMoneyModule/MakeMoney'));
const IncomeStatement = lazy(() => import('../exercises/Exercise2_3/IncomeStatement'));
const Ex4Analytics = lazy(() => import('../exercises/Exercise4/Ex4Analytics'));
const Meeting = lazy(() => import('../exercises/Exercise5/Meeting'));
const ChecklistVault = lazy(() => import('../exercises/Exercise6/ChecklistVault'));
const BalanceSheet = lazy(() => import('../exercises/Exercise7/BalanceSheet'));
const EducationPlanner = lazy(() => import('../exercises/Exercise11/EducationPlanner'));
const TaxAndDreams = lazy(() => import('../exercises/Exercise12/TaxAndDreams'));
const DocOrganizer = lazy(() => import('../exercises/Exercise13/DocOrganizer'));
const AnnualTracker = lazy(() => import('../exercises/Exercise14/AnnualTracker'));
const BankComparison = lazy(() => import('../exercises/Exercise15/BankComparison'));
const ProtectionAudit = lazy(() => import('../exercises/Exercise16/ProtectionAudit'));
const PortfolioJournal = lazy(() => import('../exercises/Exercise18/PortfolioJournal'));
const StockValuations = lazy(() => import('../exercises/Exercise19/StockValuations'));
const BondsDiscovery = lazy(() => import('../exercises/Exercise20/BondsDiscovery'));
const CommoditiesDiscovery = lazy(() => import('../exercises/Exercise21/CommoditiesDiscovery'));
const ReitsDiscovery = lazy(() => import('../exercises/Exercise23/ReitsDiscovery'));
const Diversification = lazy(() => import('../exercises/Exercise24/Diversification'));
const MakeChecklist = lazy(() => import('../exercises/Exercise25/MakeChecklist'));
const TimeMachine = lazy(() => import('../exercises/Exercise26/TimeMachine'));
const SelfAssessment = lazy(() => import('../exercises/SelfAssessment'));
const DebtDestroyer = lazy(() => import('../exercises/Exercise9/DebtDestroyer'));
const TickerHelp = lazy(() => import('../exercises/BonusTools/TickerHelp'));
const WhatIfLab = lazy(() => import('../../pages/WhatIfLab'));
const AdvisorMarketplace = lazy(() => import('../exercises/AdvisorMarketplace'));
const FinancialMarketplace = lazy(() => import('../exercises/FinancialMarketplace'));
const Dashboard = lazy(() => import('./Dashboard'));
const SettingsProfile = lazy(() => import('../SettingsProfile'));
const TerminalAppPlaceholder = lazy(() => import('../../features/portfolios/MyPortfolios'));
const AdvancedValuation = lazy(() => import('../../features/advanced-valuation/components/StockValuationPage'));
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
const AdminControlPanel = lazy(() => import('./AdminControlPanel'));
import ModuleGuard from '../ui/ModuleGuard';
import { useCurrentRoute } from '../../hooks/useCurrentRoute';
import PageTransitionWrapper from '../ui/PageTransitionWrapper';
import FloatingDock from './FloatingDock';
import ProTag from '../ui/ProTag';
import OnboardingTour from '../ui/OnboardingTour';
import KeyboardShortcutsModal from '../ui/KeyboardShortcutsModal';
import HayatAICopilot from '../ui/HayatAICopilot';
const HelpCenter = lazy(() => import('../ui/HelpCenter'));
const ContactCenter = lazy(() => import('../ui/ContactCenter'));

const NotFound = () => {
  const { lang } = useLanguage();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  const isStaff = currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role);
  return (
    <div className="center-content animate-fade-in-up" style={{ textAlign: 'center', padding: '6rem 2rem' }}>
      <div style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}><Map size={64} strokeWidth={1.5} /></div>
      <h2 style={{ fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
        {isEn ? '404 - Page Not Found' : '404 - الصفحة غير موجودة'}
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', fontSize: '1.1rem' }}>
        {isEn ? 'The section you are looking for does not exist or has been moved.' : 'القسم الذي تبحث عنه غير موجود أو تم نقله.'}
      </p>
      <button 
        onClick={() => navigate(isStaff ? '/control-panel' : '/')} 
        className="btn btn-primary" 
        style={{ padding: '0.75rem 2rem', fontSize: '1rem' }}
      >
        {isEn 
          ? (isStaff ? 'Return to Control Panel' : 'Return to Dashboard') 
          : (isStaff ? 'العودة للوحة التحكم' : 'العودة لمركز القيادة')}
      </button>
    </div>
  );
};

export default function MainLayout({ navMode, userName }) {
  const { t, lang } = useLanguage();
  const { financialData, privacyMode, togglePrivacyMode } = useFinanceData();
  const navStyle = financialData?.settings?.navStyle || 'sidebar';
  const { theme, toggleTheme } = useTheme();
  
  const route = useCurrentRoute();
  const hideTools = false; // Theme is no longer hidden for advanced-valuation
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const navigate = useNavigate();
  const location = useLocation();
  const isStaff = currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role);
  
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 860) return true;
    const isPinned = financialData?.settings?.sidebarPinned ?? true;
    return !isPinned;
  });
  const [prevSidebarPinned, setPrevSidebarPinned] = useState(financialData?.settings?.sidebarPinned);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 860) {
        setIsSidebarCollapsed(true);
      } else {
        const isPinned = financialData?.settings?.sidebarPinned ?? true;
        setIsSidebarCollapsed(!isPinned);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [financialData?.settings?.sidebarPinned]);

  if (financialData?.settings?.sidebarPinned !== prevSidebarPinned) {
    setPrevSidebarPinned(financialData?.settings?.sidebarPinned);
    if (financialData?.settings?.sidebarPinned !== undefined) {
      setIsSidebarCollapsed(!financialData.settings.sidebarPinned);
    }
  }

  const [showShortcuts, setShowShortcuts] = useState(false);
  const [tourActive, setTourActive] = useState(() => {
    const completed = localStorage.getItem(`hayat_${currentUser?.name || 'default'}_tour_completed`) === 'true';
    return !completed && location.pathname === '/';
  });

  const handleCloseTour = () => {
    localStorage.setItem(`hayat_${currentUser?.name || 'default'}_tour_completed`, 'true');
    setTourActive(false);
  };

  useEffect(() => {
    const handleReplayTour = () => {
      if (location.pathname !== '/') {
        navigate('/');
      }
      setTimeout(() => {
        setTourActive(true);
      }, 300);
    };

    window.addEventListener('replay-tour', handleReplayTour);
    return () => window.removeEventListener('replay-tour', handleReplayTour);
  }, [location.pathname, navigate]);

  const [collapsedSections, setCollapsedSections] = useState({
    overview: false,
    save: true,
    protect: true,
    make: true,
    future: true,
    bonus: true
  });
  const mainRef = useRef(null);

  // Scroll Restoration Logic
  useEffect(() => {
    const handleScroll = () => {
      if (location.pathname === '/' && mainRef.current) {
        sessionStorage.setItem('dashboardScrollPos', mainRef.current.scrollTop);
      }
    };
    const mainEl = mainRef.current;
    if (mainEl) mainEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (mainEl) mainEl.removeEventListener('scroll', handleScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (location.pathname === '/') {
      const savedPos = sessionStorage.getItem('dashboardScrollPos');
      if (savedPos && mainRef.current) {
        mainRef.current.scrollTop = parseInt(savedPos, 10);
      } else if (mainRef.current) {
        mainRef.current.scrollTop = 0;
      }
    } else {
      if (mainRef.current) {
        mainRef.current.scrollTop = 0;
      }
    }
  }, [location.pathname]);

  // Staff redirect guard: if a non-staff user goes to /control-panel, redirect them to dashboard '/'
  useEffect(() => {
    if (currentUser && !isStaff) {
      if (location.pathname === '/control-panel') {
        navigate('/', { replace: true });
      }
    }
  }, [currentUser, isStaff, location.pathname, navigate]);

  const toggleSection = (section) => {
    setCollapsedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Global Keydown & Navigation Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is typing in an input, textarea, or contentEditable element
      const activeEl = document.activeElement;
      if (activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.isContentEditable
      )) {
        // Allow escaping focus
        if (e.key === 'Escape') {
          activeEl.blur();
        }
        return;
      }

      if (e.key === '?' || e.key === '؟') {
        e.preventDefault();
        setShowShortcuts(prev => !prev);
      } else if (e.key === 'Escape' || e.key === 'Esc') {
        setShowShortcuts(false);
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        navigate('/');
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        navigate('/income-statement');
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        navigate('/settings');
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        navigate('/contact-center');
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleTheme();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        togglePrivacyMode();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, toggleTheme, togglePrivacyMode]);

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
    { id: 9, path: '/debt-destroyer', title: isEn ? 'Debt Destroyer' : 'خطة سداد الديون', component: <DebtDestroyer /> },
    { id: 11, path: '/education-planner', title: t('exTitles.e11'), component: <EducationPlanner /> },
    { id: 12, path: '/tax-dreams', title: t('exTitles.e12'), component: <TaxAndDreams /> },
    { id: 13, path: '/doc-organizer', title: t('exTitles.e13'), component: <DocOrganizer /> },
    { id: 14, path: '/annual-tracker', title: t('exTitles.e14'), component: <AnnualTracker /> },
    { id: 15, path: '/bank-comparison', title: t('exTitles.e15'), component: <BankComparison /> },
    { id: 16, path: '/protection-audit', title: t('exTitles.e16'), component: <ProtectionAudit /> },
    { id: 18, path: '/portfolio-journal', title: t('exTitles.e18'), component: <Navigate to="/terminal" replace /> },
    { id: 19, path: '/stock-valuations', title: t('exTitles.e19'), component: <Navigate to="/advanced-valuation" replace /> },
    { id: 20, path: '/bonds-discovery', title: t('exTitles.e20'), component: <BondsDiscovery /> },
    { id: 21, path: '/commodities', title: t('exTitles.e21'), component: <CommoditiesDiscovery /> },
    { id: 23, path: '/reits-discovery', title: t('exTitles.e23'), component: <ReitsDiscovery /> },
    { id: 24, path: '/diversification', title: t('exTitles.e24'), component: <Diversification /> },
    { id: 25, path: '/make-checklist', title: t('exTitles.e25'), component: <MakeChecklist userName={userName} /> },
    { id: 26, path: '/time-machine', title: isEn ? 'Time Machine' : 'المحاكي المالي المستقبلي', component: <TimeMachine /> },
    { id: 27, path: '/self-assessment', title: t('selfAssessment.title'), component: <SelfAssessment /> },
  ];

  const topTools = [
    { id: 400, path: '/terminal', title: isEn ? 'Pro Terminal' : 'منصة التداول (Pro)', component: <TerminalAppPlaceholder /> },
    { id: 350, path: '/advanced-valuation', title: isEn ? 'DCF Valuation' : 'التقييم المتقدم للأسهم', component: <AdvancedValuation /> },
    { id: 300, path: '/what-if', title: isEn ? 'Smart Lab' : 'المحاكي', component: <WhatIfLab /> },
    { id: 500, path: '/advisors', title: isEn ? 'Advisors' : 'المستشارين', component: <AdvisorMarketplace /> },
    { id: 250, path: '/contact-center', title: isEn ? 'Smart Support' : 'الدعم والتواصل', component: <ContactCenter /> },
    { id: 200, path: '/help-center', title: isEn ? 'Help & Glossary' : 'المساعدة والمصطلحات', component: <HelpCenter /> },
    { id: 102, path: '/settings', title: t('exTitles.settings'), component: <SettingsProfile /> },
  ];

  const bonusTools = [
    { id: 101, path: '/ticker-help', title: t('exTitles.bonus2'), component: <TickerHelp /> },
    { id: 500, path: '/advisors', title: isEn ? 'Advisors' : 'المستشارين', component: <AdvisorMarketplace /> },
    { id: 600, path: '/offers', title: isEn ? 'Exclusive Offers' : 'عروض حصرية', component: <FinancialMarketplace /> }
  ];

  const allPages = isStaff
    ? [
        { id: 999, path: '/control-panel', title: isEn ? 'Control Panel' : 'لوحة التحكم', component: <AdminControlPanel /> },
        { id: 102, path: '/settings', title: t('exTitles.settings'), component: <SettingsProfile /> }
      ]
    : [
        ...core,
        ...exercises,
        ...bonusTools,
        ...topTools,
        { id: 999, path: '/control-panel', title: isEn ? 'Control Panel' : 'لوحة التحكم', component: <AdminControlPanel /> }
      ].map(page => {
        let moduleId = page.path.replace(/^\//, '');
        if (moduleId === 'what-if') moduleId = 'simulator';
        
        const bypassList = ['control-panel', '', 'settings', 'help-center', 'contact-center'];
        if (bypassList.includes(moduleId)) {
          return page;
        }
        return {
          ...page,
          component: <ModuleGuard moduleId={moduleId}>{page.component}</ModuleGuard>
        };
      });

  const renderSectionHeader = (id, text, color) => {
    if (isSidebarCollapsed) return null;
    const isCollapsed = collapsedSections[id];
    return (
      <div
        onClick={() => toggleSection(id)}
        style={{
          marginTop: id === 'overview' ? '0' : '2rem',
          marginBottom: '1rem',
          color: color,
          fontSize: '0.85rem',
          fontWeight: 'bold',
          textAlign: isEn ? 'left' : 'right',
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          userSelect: 'none'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>{text}</span>
        <span style={{
          display: 'flex', alignItems: 'center',
          transition: 'transform 0.2s',
          transform: isCollapsed ? (isEn ? 'rotate(-90deg)' : 'rotate(90deg)') : 'rotate(0)'
        }}>
          <ChevronDown size={14} />
        </span>
      </div>
    );
  };

  // Helper for rendering NavLink with less boilerplate
  const renderSidebarLink = (path, title, emoji, activeColor, activeBg, isSmall = false, isPro = false, customStyle = null) => (
    <NavLink
      to={path}
      onClick={() => {
        if (isPro) {
          addToast(
            isEn ? 'Pro features are temporarily free right now!' : 'ميزات المحترفين (PRO) مجانية ومتاحة لك حالياً!',
            'success'
          );
        }
        window.scrollTo(0, 0);
        if (mainRef.current) {
          mainRef.current.scrollTop = 0;
        }
      }}
      className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
      aria-current={({ isActive }) => isActive ? 'page' : undefined}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: isSidebarCollapsed ? '0' : '0.75rem', width: '100%',
        padding: isSidebarCollapsed ? '0.75rem 0' : '0.75rem 1rem',
        marginBottom: '0.2rem', border: 'none', borderRadius: '100px',
        background: isActive ? activeBg : 'transparent',
        color: isActive ? activeColor : 'var(--text-secondary)',
        cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)', flexDirection: 'row',
        justifyContent: isSidebarCollapsed ? 'center' : 'flex-start',
        textDecoration: 'none',
        ...(customStyle ? (typeof customStyle === 'function' ? customStyle(isActive) : customStyle) : {})
      })}
      title={isSidebarCollapsed ? title : undefined}
    >
      {({ isActive }) => (
        <>
          <div style={{
            background: isSmall ? 'transparent' : (isActive ? activeColor : 'var(--bg-secondary)'),
            color: isSmall ? (isActive ? activeColor : 'var(--text-secondary)') : (isActive ? (theme !== 'light' ? '#000' : '#fff') : 'var(--text-secondary)'),
            width: isSmall && !isSidebarCollapsed ? 'auto' : '28px', height: isSmall && !isSidebarCollapsed ? 'auto' : '28px', borderRadius: '8px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isSmall && !isSidebarCollapsed ? '0.6rem' : '0.8rem',
            fontWeight: 'bold', flexShrink: 0
          }}>
            {emoji}
          </div>
          {!isSidebarCollapsed && (
            <span style={{ 
              fontSize: isSmall ? '0.85rem' : '0.95rem', 
              fontWeight: isActive ? 'bold' : 'normal', 
              flex: 1, 
              textAlign: isEn ? 'left' : 'right', 
              lineHeight: '1.4', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              whiteSpace: 'normal'
            }}>
              <span style={{
                flex: 1
              }} title={title}>
                {title}
              </span>
              {isPro && <ProTag />}
            </span>
          )}
        </>
      )}
    </NavLink>
  );

  const getIconForId = (id) => {
    const icons = {
      1: <Briefcase size={16} />, 2: <Receipt size={16} />, 5: <TrendingUp size={16} />, 6: <Calendar size={16} />, 7: <CheckSquare size={16} />, 8: <Scale size={16} />, 9: <Shield size={16} />, 11: <GraduationCap size={16} />, 12: <Plane size={16} />, 13: <FolderOpen size={16} />, 14: <CalendarDays size={16} />,
      15: <Building2 size={16} />, 16: <ShieldCheck size={16} />, 18: <NotebookText size={16} />, 19: <Building size={16} />, 20: <ScrollText size={16} />, 21: <Droplet size={16} />, 23: <Building2 size={16} />, 24: <ShoppingBasket size={16} />, 25: <ClipboardList size={16} />, 26: <FlaskConical size={16} />
    };
    return icons[id] || <Circle size={16} />;
  };

  if (navMode === 'admin' || navMode === 'sidebar') {
    const isFloating = navStyle === 'floating' && !isStaff;
    
    return (
      <div style={{ display: 'flex', gap: '2rem', height: '80vh', marginTop: '1rem', flexDirection: isEn ? 'row-reverse' : 'row' }}>
        {!isFloating && (
          <aside className="glass-panel desktop-sidebar" style={{
            width: isSidebarCollapsed ? '70px' : '280px',
            transition: 'width 0.3s ease, padding 0.3s ease',
            flexShrink: 0, display: 'flex', flexDirection: 'column',
            padding: isSidebarCollapsed ? '1rem 0.5rem' : '1.5rem',
            overflow: 'hidden'
          }}>
          {/* FIXED HEADER */}
          <div style={{ display: 'flex', justifyContent: isSidebarCollapsed ? 'center' : 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexShrink: 0 }}>
            {!isSidebarCollapsed && <h3 style={{ margin: 0, color: 'var(--accent-gold)', textAlign: isEn ? 'left' : 'right', fontSize: '1.15rem' }}>{t('sidebarTitle')}</h3>}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="btn btn-secondary"
              style={{ padding: '0.4rem', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title={isSidebarCollapsed ? (isEn ? "Expand" : "توسيع") : (isEn ? "Collapse" : "طي")}
              aria-label={isSidebarCollapsed ? (isEn ? "Expand sidebar" : "توسيع القائمة") : (isEn ? "Collapse sidebar" : "طي القائمة")}
            >
              <Menu size={20} />
            </button>
          </div>

          {/* SCROLLABLE MAIN CONTENT */}
          <div className="custom-scroll" style={{ 
            flex: 1, 
            overflowY: 'auto', 
            overflowX: 'hidden',
            paddingRight: (isEn || isSidebarCollapsed) ? '0' : '0.5rem', 
            paddingLeft: (!isEn || isSidebarCollapsed) ? '0' : '0.5rem',
            marginBottom: '1rem'
          }}>
            {isStaff ? (
              <>
                {renderSectionHeader('overview', isEn ? 'Administration' : 'الإدارة العامة', 'var(--accent-gold)')}
                {renderSidebarLink('/control-panel', isEn ? 'Control Panel' : 'لوحة التحكم', <Shield size={18} />, 'var(--accent-gold)', 'rgba(204, 164, 59, 0.1)')}
              </>
            ) : (
              <>
                {renderSectionHeader('overview', isEn ? 'Overview' : 'نظرة عامة', 'var(--text-secondary)')}
                {(!collapsedSections.overview || isSidebarCollapsed) && (
                  <>
                    {renderSidebarLink('/', t('exTitles.dash'), <LayoutDashboard size={18} />, 'var(--accent-dash)', 'rgba(183, 148, 244, 0.1)')}
                    {renderSidebarLink('/self-assessment', t('selfAssessment.title'), <ClipboardList size={18} />, 'var(--accent-gold)', 'rgba(204, 164, 59, 0.1)')}
                    {renderSidebarLink('/what-if', isEn ? 'Smart What-If Lab' : 'مختبر القرارات', <FlaskConical size={18} />, 'var(--accent-blue)', 'rgba(56, 189, 248, 0.1)', false, true)}
                    {renderSidebarLink('/terminal', isEn ? 'Pro Terminal' : 'منصة التداول (Pro)', <Terminal size={18} />, '#8c5000', 'rgba(140, 80, 0, 0.1)', false, true)}
                    {renderSidebarLink('/advanced-valuation', isEn ? 'DCF Valuation' : 'التقييم المتقدم للأسهم', <LineChart size={18} />, 'var(--accent-make)', 'rgba(246, 173, 85, 0.1)', false, true)}
                  </>
                )}

                {renderSectionHeader('save', <><Wallet size={16} /> {isEn ? 'Save Money' : 'وفر المال (Save)'}</>, 'var(--accent-save)')}
                {(!collapsedSections.save || isSidebarCollapsed) && exercises.filter(ex => [2, 5, 14].includes(ex.id)).map(ex =>
                  <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, getIconForId(ex.id), 'var(--accent-save)', 'rgba(62, 207, 142, 0.1)', true)}</div>
                )}

                {renderSectionHeader('protect', <><Shield size={16} /> {isEn ? 'Protect Money' : 'الأمان المالي'}</>, 'var(--accent-protect)')}
                {(!collapsedSections.protect || isSidebarCollapsed) && exercises.filter(ex => [8, 9, 16, 13, 15].includes(ex.id)).map(ex =>
                  <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, getIconForId(ex.id), 'var(--accent-protect)', 'rgba(99, 179, 237, 0.1)', true)}</div>
                )}

                {renderSectionHeader('make', <><LineChart size={16} /> {isEn ? 'Make Money' : 'تنمية الأموال'}</>, 'var(--accent-make)')}
                {(!collapsedSections.make || isSidebarCollapsed) && exercises.filter(ex => [1, 20, 21, 23, 24, 26].includes(ex.id)).map(ex =>
                  <div key={ex.id}>{renderSidebarLink(ex.path, ex.title, getIconForId(ex.id), 'var(--accent-make)', 'rgba(246, 173, 85, 0.1)', true, ex.id === 26)}</div>
                )}

                {renderSectionHeader('future', <><Target size={16} /> {isEn ? 'Future & Links' : 'الطموحات والروابط'}</>, 'var(--text-primary)')}
                {(!collapsedSections.future || isSidebarCollapsed) && exercises.filter(ex => [11, 12, 6, 7, 25].includes(ex.id)).map(ex => {
                  const isMeeting = ex.id === 6;
                  return (
                    <div key={ex.id}>
                      {renderSidebarLink(
                        ex.path, 
                        ex.title, 
                        getIconForId(ex.id), 
                        isMeeting ? 'var(--accent-gold)' : 'var(--text-primary)', 
                        isMeeting ? 'rgba(204, 164, 59, 0.2)' : 'rgba(255, 255, 255, 0.1)', 
                        true, 
                        false,
                        isMeeting ? (isActive) => ({
                          background: isActive ? 'rgba(204, 164, 59, 0.2)' : 'linear-gradient(90deg, rgba(204, 164, 59, 0.15) 0%, transparent 100%)',
                          border: '1px solid rgba(204, 164, 59, 0.4)',
                          boxShadow: '0 0 10px rgba(204, 164, 59, 0.15)',
                          color: 'var(--accent-gold)'
                        }) : null
                      )}
                    </div>
                  );
                })}

                {renderSectionHeader('bonus', <><Sparkles size={16} /> {t('bonusNav')}</>, 'var(--accent-gold)')}
                {(!collapsedSections.bonus || isSidebarCollapsed) && bonusTools.map((bt) =>
                  <div key={bt.id}>{renderSidebarLink(bt.path, bt.title, <Sparkles size={16} />, 'var(--accent-gold)', 'rgba(59, 130, 246, 0.1)', false, bt.id === 600)}</div>
                )}
              </>
            )}
          </div>

          {/* FIXED FOOTER */}
          <div data-tour="step-footer" style={{ display: 'flex', flexDirection: isSidebarCollapsed ? 'column' : 'row', gap: '0.5rem', justifyContent: 'center', alignItems: 'center', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
             <button 
                onClick={() => {
                  togglePrivacyMode();
                  window.scrollTo(0, 0);
                  if (mainRef.current) mainRef.current.scrollTop = 0;
                }} 
                className="btn btn-secondary" 
                style={{ padding: '0.5rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer' }} 
                title={isEn ? "Privacy Mode" : "وضع الخصوصية"}
                aria-label={isEn ? "Toggle Privacy Mode" : "تبديل وضع الخصوصية"}
              >
               <div style={{ pointerEvents: 'none', display: 'flex' }}>{privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}</div>
             </button>
             <button 
                onClick={() => {
                  navigate('/settings');
                  window.scrollTo(0, 0);
                  if (mainRef.current) mainRef.current.scrollTop = 0;
                }} 
                className="btn btn-secondary" 
                style={{ padding: '0.5rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer' }} 
                title={isEn ? "Settings" : "الإعدادات"}
                aria-label={isEn ? "Settings" : "الإعدادات"}
              >
               <div style={{ pointerEvents: 'none', display: 'flex' }}><Settings size={18} /></div>
             </button>
             {!hideTools && (
               <button 
                  onClick={() => {
                    toggleTheme();
                    window.scrollTo(0, 0);
                    if (mainRef.current) mainRef.current.scrollTop = 0;
                  }} 
                  className="btn btn-secondary" 
                  style={{ padding: '0.5rem', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)', zIndex: 10, cursor: 'pointer' }} 
                  title={isEn ? "Toggle Theme" : "تبديل المظهر"}
                  aria-label={isEn ? "Toggle Theme" : "تبديل المظهر"}
                >
                  <div style={{ pointerEvents: 'none', display: 'flex' }}>
                    {theme === 'dark' ? <Sun size={18} /> : 
                     theme === 'executive' ? <Briefcase size={18} /> : 
                     theme === 'glassmorph-light' ? <Droplet size={18} /> : 
                     theme === 'glassmorph-dark' ? <Droplet size={18} fill="currentColor" /> : 
                     <Moon size={18} />}
                  </div>
               </button>
             )}
             <NavLink 
               to="/contact-center" 
               onClick={() => {
                 window.scrollTo(0, 0);
                 if (mainRef.current) mainRef.current.scrollTop = 0;
               }}
               style={({ isActive }) => ({ 
                 padding: '0.5rem', 
                 borderRadius: '50%', 
                 width: '40px', 
                 height: '40px', 
                 display: 'flex', 
                 alignItems: 'center', 
                 justifyContent: 'center', 
                 color: isActive ? 'var(--accent-green)' : 'var(--text-primary)', 
                 background: isActive ? 'rgba(16, 185, 129, 0.15)' : undefined,
                 border: isActive ? '1.5px solid var(--accent-green)' : undefined,
                 zIndex: 10, 
                 cursor: 'pointer',
                 transition: 'all 0.2s ease',
                 textDecoration: 'none'
               })} 
               className="btn btn-secondary"
               title={isEn ? "Smart Support" : "الدعم والتواصل"}
               aria-label={isEn ? "Smart Support" : "الدعم والتواصل"}
             >
               <div style={{ pointerEvents: 'none', display: 'flex' }}>
                 <MessageSquare size={18} />
               </div>
             </NavLink>
          </div>
        </aside>
        )}

        <main ref={mainRef} className="glass-panel custom-scroll main-content" style={{ flex: 1, minWidth: 0, padding: '2rem', paddingBottom: isFloating ? '6rem' : '2rem', overflowY: 'auto' }}>
          <PageTransitionWrapper>
            <Suspense fallback={
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-primary)' }}>
                <div className="animate-spin" style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-gold, #cca43b)', borderRadius: '50%', marginBottom: '1rem' }} />
                <span>{isEn ? 'Loading Module...' : 'جاري تحميل القسم...'}</span>
              </div>
            }>
              <Routes>
                {allPages.map(page => (
                  <Route key={page.path} path={page.path} element={page.component} />
                ))}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageTransitionWrapper>
        </main>

        {/* MOBILE BOTTOM TAB BAR OR FLOATING DOCK */}
        {!isStaff && (
          isFloating ? (
            <FloatingDock />
          ) : (
            <div className="mobile-tab-bar" style={{ direction: isEn ? 'ltr' : 'rtl' }}>
            <NavLink to="/" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-dash)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <LayoutDashboard size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/' ? 'bold' : 'normal' }}>{isEn ? 'Dash' : 'الرئيسية'}</span>
            </NavLink>
            <NavLink to="/analytics" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-save)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <Wallet size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/analytics' ? 'bold' : 'normal' }}>{isEn ? 'Save' : 'توفير'}</span>
            </NavLink>
            <NavLink to="/protection-audit" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-protect)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <ShieldCheck size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/protection-audit' ? 'bold' : 'normal' }}>{isEn ? 'Protect' : 'حماية'}</span>
            </NavLink>
            <NavLink to="/portfolio-journal" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--accent-make)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <LineChart size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/portfolio-journal' ? 'bold' : 'normal' }}>{isEn ? 'Invest' : 'استثمار'}</span>
            </NavLink>
            <NavLink to="/settings" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={({ isActive }) => ({ background: 'transparent', border: 'none', color: isActive ? 'var(--text-primary)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' })}>
              <Settings size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/settings' ? 'bold' : 'normal' }}>{isEn ? 'Settings' : 'إعدادات'}</span>
            </NavLink>
          </div>
          )
        )}
        <OnboardingTour active={tourActive} onClose={handleCloseTour} />
        <KeyboardShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
      </div>
    );
  }

  // Wizard Mode
  const currentIndex = exercises.findIndex(ex => ex.path === location.pathname);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '80vh' }}>

      <div style={{ flex: 1 }}>
        <PageTransitionWrapper>
          <Suspense fallback={
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', color: 'var(--text-primary)' }}>
              <div className="animate-spin" style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-gold, #cca43b)', borderRadius: '50%', marginBottom: '1rem' }} />
              <span>{isEn ? 'Loading Module...' : 'جاري تحميل القسم...'}</span>
            </div>
          }>
            <Routes>
              {allPages.map(page => (
                <Route key={page.path} path={page.path} element={page.component} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </PageTransitionWrapper>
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

      <OnboardingTour active={tourActive} onClose={handleCloseTour} />
      <KeyboardShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </div>
  );
}
