const fs = require('fs');

let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

// 1. Imports
c = c.replace(
  "import { Routes, Route, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom';",
  "import Link from 'next/link';\nimport { useRouter, usePathname } from 'next/navigation';"
);
c = c.replace(
  "import { Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom';",
  "import Link from 'next/link';\nimport { useRouter, usePathname } from 'next/navigation';"
);
c = c.replace(/import \{.*?\} from 'react-router-dom';/, "import Link from 'next/link';\nimport { useRouter, usePathname } from 'next/navigation';");

// 2. Hooks
c = c.replace(/const navigate = useNavigate\\(\\);/g, 'const router = useRouter();\n  const navigate = (path) => router.push(path);');
c = c.replace('const location = useLocation();', 'const pathname = usePathname();\n  const location = { pathname };');

// 3. Placeholders
c = c.replace("import('../../pages/WhatIfLab')", "import('../exercises/Simulator/WhatIfSimulator')");
c = c.replace('<Navigate to="/terminal" replace />', '<TerminalAppPlaceholder />');
c = c.replace('<Navigate to="/advanced-valuation" replace />', '<AdvancedValuation />');

// 4. renderSidebarLink
const renderSidebarLinkStart = c.indexOf('const renderSidebarLink = (path, title, emoji, activeColor, activeBg, isSmall = false, isPro = false, customStyle = null) => (');
const renderSidebarLinkEndStr = '</NavLink>\r\n  );';
const renderSidebarLinkEndStrFallback = '</NavLink>\n  );';

let renderSidebarLinkEnd = c.indexOf(renderSidebarLinkEndStr, renderSidebarLinkStart);
if (renderSidebarLinkEnd === -1) {
  renderSidebarLinkEnd = c.indexOf(renderSidebarLinkEndStrFallback, renderSidebarLinkStart);
  if (renderSidebarLinkEnd !== -1) renderSidebarLinkEnd += renderSidebarLinkEndStrFallback.length;
} else {
  renderSidebarLinkEnd += renderSidebarLinkEndStr.length;
}

if (renderSidebarLinkStart !== -1 && renderSidebarLinkEnd !== -1) {
  const newRenderSidebarLink = `const renderSidebarLink = (path, title, emoji, activeColor, activeBg, isSmall = false, isPro = false, customStyle = null) => {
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
          <span style={{ flex: 1 }} title={title}>{title}</span>
          {isPro && <ProTag />}
        </span>
      )}
    </Link>
  );
  }`;
  c = c.substring(0, renderSidebarLinkStart) + newRenderSidebarLink + c.substring(renderSidebarLinkEnd);
} else {
  console.log('Failed to find renderSidebarLink');
}

// 5. Contact Center
const contactCenterStartStr = '<NavLink';
const contactCenterHrefStr = 'to="/contact-center"';
const contactCenterEndStr = '</NavLink>';

let idx = 0;
while (true) {
  const start = c.indexOf(contactCenterStartStr, idx);
  if (start === -1) break;
  const end = c.indexOf(contactCenterEndStr, start);
  if (end === -1) break;
  
  const block = c.substring(start, end + contactCenterEndStr.length);
  if (block.includes(contactCenterHrefStr)) {
    const newContactCenter = `<Link 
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
  </Link>`;
    c = c.substring(0, start) + newContactCenter + c.substring(end + contactCenterEndStr.length);
    break; // replaced
  }
  idx = end + contactCenterEndStr.length;
}

// 6. Mobile Tab Bar
const mobileTabStart = c.indexOf('<nav className="mobile-tab-bar"');
if (mobileTabStart !== -1) {
  const mobileTabEnd = c.indexOf('</nav>', mobileTabStart);
  if (mobileTabEnd !== -1) {
    const newMobileTabBar = `<nav className="mobile-tab-bar" style={{ display: 'none', position: 'fixed', bottom: 0, left: 0, right: 0, background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderTop: '1px solid var(--border)', zIndex: 100, paddingBottom: 'env(safe-area-inset-bottom)', boxShadow: '0 -4px 20px rgba(0,0,0,0.05)' }}>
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
    </nav>`;
    c = c.substring(0, mobileTabStart) + newMobileTabBar + c.substring(mobileTabEnd + 6);
  }
}

// 7. Routes block -> {children}
const routesStart = c.indexOf('<Routes>');
if (routesStart !== -1) {
  const routesEnd = c.indexOf('</Routes>', routesStart);
  if (routesEnd !== -1) {
    c = c.substring(0, routesStart) + '{children}' + c.substring(routesEnd + 9);
  }
}

// Finally, verify we don't have stray NavLinks
if (c.includes('<NavLink')) {
  console.log('WARNING: STILL HAVE NavLinks!');
  // Just blindly replace any remaining <NavLink to= with <Link href= and </NavLink> with </Link>
  // just in case we missed some, though they shouldn't use ({isActive}) anymore.
  c = c.replace(/<NavLink/g, '<Link');
  c = c.replace(/<\/NavLink>/g, '</Link>');
  c = c.replace(/to=\{/g, 'href=\{');
  c = c.replace(/to=\"/g, 'href=\"');
}

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Safe migration completed');
