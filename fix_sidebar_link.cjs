const fs = require('fs');

let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

// 1. Fix renderSidebarLink (which we just wrote in the previous attempt but let's do it clean)
c = c.replace(
  /const renderSidebarLink = \(path, title, emoji, activeColor, activeBg, isSmall = false, isPro = false, customStyle = null\) => \([\s\S]*?<\/Link>\n  \);/,
  `const renderSidebarLink = (path, title, emoji, activeColor, activeBg, isSmall = false, isPro = false, customStyle = null) => {
    const isActive = location.pathname === path;
    return (
    <Link
      href={path}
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
      className={\`sidebar-nav-item \${isActive ? 'active' : ''}\`}
      aria-current={isActive ? 'page' : undefined}
      style={{
        display: 'flex', alignItems: 'center', gap: isSidebarCollapsed ? '0' : '0.75rem', width: '100%',
        padding: isSidebarCollapsed ? '0.75rem 0' : '0.75rem 1rem',
        marginBottom: '0.2rem', border: 'none', borderRadius: '100px',
        background: isActive ? activeBg : 'transparent',
        color: isActive ? activeColor : 'var(--text-secondary)',
        cursor: 'pointer', textAlign: isEn ? 'left' : 'right', transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)', flexDirection: 'row',
        justifyContent: isSidebarCollapsed ? 'center' : 'flex-start',
        textDecoration: 'none',
        ...(customStyle ? (typeof customStyle === 'function' ? customStyle(isActive) : customStyle) : {})
      }}
      title={isSidebarCollapsed ? title : undefined}
    >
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
    </Link>
  );
  }`
);

// 2. Fix the manual <Link> usages that use {({isActive})} functions
// These include Contact Center at the bottom of the sidebar, and the 5 mobile tab bar links.
// It's safest to manually replace them with known strings.

// Contact Center:
c = c.replace(/<Link[\s\S]*?href="\/contact-center"[\s\S]*?<\/Link>/, 
  `<Link 
    href="/contact-center"
    onClick={() => {
      window.scrollTo(0, 0);
      if (mainRef.current) mainRef.current.scrollTop = 0;
    }}
    style={{ 
      padding: '0.5rem', 
      borderRadius: '50%', 
      width: '40px', 
      height: '40px', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      color: location.pathname === '/contact-center' ? 'var(--accent-green)' : 'var(--text-primary)', 
      background: location.pathname === '/contact-center' ? 'rgba(16, 185, 129, 0.15)' : undefined,
      border: location.pathname === '/contact-center' ? '1.5px solid var(--accent-green)' : undefined,
      zIndex: 10, 
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      textDecoration: 'none'
    }} 
    className="btn btn-secondary"
    title={isEn ? "Smart Support" : "الدعم والتواصل"}
    aria-label={isEn ? "Smart Support" : "الدعم والتواصل"}
  >
    <div style={{ pointerEvents: 'none', display: 'flex' }}>
      <MessageSquare size={18} />
    </div>
  </Link>`
);

// 3. Mobile Tab Bar
c = c.replace(/<nav className="mobile-tab-bar"[\s\S]*?<\/nav>/,
  `<nav className="mobile-tab-bar" style={{ display: 'none', position: 'fixed', bottom: 0, left: 0, right: 0, background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderTop: '1px solid var(--border)', zIndex: 100, paddingBottom: 'env(safe-area-inset-bottom)', boxShadow: '0 -4px 20px rgba(0,0,0,0.05)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', height: '60px', padding: '0 0.5rem' }}>
        <Link href="/" className={location.pathname === '/' ? 'mobile-tab active' : 'mobile-tab'} onClick={() => window.scrollTo(0, 0)}>
          <LayoutDashboard size={22} className="mobile-tab-icon" />
          <span className="mobile-tab-label">{isEn ? 'Dashboard' : 'الرئيسية'}</span>
        </Link>
        <Link href="/analytics" className={location.pathname === '/analytics' ? 'mobile-tab active' : 'mobile-tab'} onClick={() => window.scrollTo(0, 0)}>
          <TrendingUp size={22} className="mobile-tab-icon" />
          <span className="mobile-tab-label">{isEn ? 'Wealth' : 'الثروة'}</span>
        </Link>
        <Link href="/protection-audit" className={location.pathname === '/protection-audit' ? 'mobile-tab active' : 'mobile-tab'} onClick={() => window.scrollTo(0, 0)}>
          <ShieldCheck size={22} className="mobile-tab-icon" />
          <span className="mobile-tab-label">{isEn ? 'Protect' : 'الحماية'}</span>
        </Link>
        <Link href="/portfolio-journal" className={location.pathname === '/portfolio-journal' ? 'mobile-tab active' : 'mobile-tab'} onClick={() => window.scrollTo(0, 0)}>
          <Terminal size={22} className="mobile-tab-icon" />
          <span className="mobile-tab-label">{isEn ? 'Trade' : 'التداول'}</span>
        </Link>
        <Link href="/settings" className={location.pathname === '/settings' ? 'mobile-tab active' : 'mobile-tab'} onClick={() => window.scrollTo(0, 0)}>
          <Settings size={22} className="mobile-tab-icon" />
          <span className="mobile-tab-label">{isEn ? 'Settings' : 'الإعدادات'}</span>
        </Link>
      </div>
    </nav>`
);

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Fixed renderSidebarLink');
