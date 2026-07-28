const fs = require('fs');

let c = fs.readFileSync('src/components/layout/MainLayout.jsx', 'utf8');

// 1. Replace the second <Routes> block with {children}
const routesStart = c.indexOf('<Routes>');
if (routesStart !== -1) {
  const routesEnd = c.indexOf('</Routes>', routesStart);
  if (routesEnd !== -1) {
    c = c.substring(0, routesStart) + '{children}' + c.substring(routesEnd + 9);
    console.log('Replaced second Routes block');
  }
}

// 2. Replace all remaining {({ isActive }) => ...} styles in the mobile tab bar
c = c.replace(/style=\{\(\{ isActive \}\) => \(\{([^{}]+?isActive[^{}]+?)\}\)\}/g, (match, innerProps) => {
  // innerProps contains something like:
  // background: 'transparent', border: 'none', color: isActive ? 'var(--accent-dash)' : 'var(--text-muted)'
  // We can just replace `isActive` with `(location.pathname === href)`
  // But href is not directly available to the regex easily.
  // Actually, we can just replace the whole mobile tab bar.
  return match;
});

// Since the mobile tab bar is easy to find, let's just replace the whole <div> block
const mobileTabBarStartStr = '<div className="mobile-tab-bar"';
let mobileTabBarStart = c.indexOf(mobileTabBarStartStr);
if (mobileTabBarStart !== -1) {
  const mobileTabBarEnd = c.indexOf('</div>', mobileTabBarStart);
  if (mobileTabBarEnd !== -1) {
    const newMobileTabBar = `<div className="mobile-tab-bar" style={{ direction: isEn ? 'ltr' : 'rtl' }}>
            <Link href="/" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={{ background: 'transparent', border: 'none', color: location.pathname === '/' ? 'var(--accent-dash)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
              <LayoutDashboard size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/' ? 'bold' : 'normal' }}>{isEn ? 'Dash' : 'الرئيسية'}</span>
            </Link>
            <Link href="/analytics" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={{ background: 'transparent', border: 'none', color: location.pathname === '/analytics' ? 'var(--accent-save)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
              <Wallet size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/analytics' ? 'bold' : 'normal' }}>{isEn ? 'Save' : 'توفير'}</span>
            </Link>
            <Link href="/protection-audit" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={{ background: 'transparent', border: 'none', color: location.pathname === '/protection-audit' ? 'var(--accent-protect)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
              <ShieldCheck size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/protection-audit' ? 'bold' : 'normal' }}>{isEn ? 'Protect' : 'حماية'}</span>
            </Link>
            <Link href="/portfolio-journal" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={{ background: 'transparent', border: 'none', color: location.pathname === '/portfolio-journal' ? 'var(--accent-make)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
              <LineChart size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/portfolio-journal' ? 'bold' : 'normal' }}>{isEn ? 'Invest' : 'استثمار'}</span>
            </Link>
            <Link href="/settings" onClick={() => { window.scrollTo(0, 0); if (mainRef.current) mainRef.current.scrollTop = 0; }} style={{ background: 'transparent', border: 'none', color: location.pathname === '/settings' ? 'var(--text-primary)' : 'var(--text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
              <Settings size={24} />
              <span style={{ fontSize: '0.65rem', fontWeight: location.pathname === '/settings' ? 'bold' : 'normal' }}>{isEn ? 'Settings' : 'إعدادات'}</span>
            </Link>
          </div>`;
    c = c.substring(0, mobileTabBarStart) + newMobileTabBar + c.substring(mobileTabBarEnd + 6);
    console.log('Replaced mobile tab bar');
  }
}

fs.writeFileSync('src/components/layout/MainLayout.jsx', c);
console.log('Done fixing the rest of MainLayout.jsx');
