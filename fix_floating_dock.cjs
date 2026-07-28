const fs = require('fs');

const path = 'src/components/layout/FloatingDock.jsx';
let content = fs.readFileSync(path, 'utf8');

// Fix 1: The displayed items Link
const search1 = `{displayedItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <Link
              key={index}
              to={item.path}
              title={item.title}
              onClick={() => window.scrollTo(0, 0)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isActive ? '8px' : '0',
                padding: isActive ? '0 16px' : '0',
                width: isActive ? 'auto' : '48px',
                height: '48px',
                borderRadius: '24px',
                color: isActive ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
                textDecoration: 'none',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                background: isActive ? 'rgba(204, 164, 59, 0.1)' : 'transparent',
              })}
              className={({ isActive }) => isActive ? 'dock-item active' : 'dock-item'}
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 2} style={{ flexShrink: 0 }} />
                  {isActive && (
                    <span style={{ 
                      fontSize: '0.8rem', 
                      fontWeight: 'bold', 
                      whiteSpace: 'nowrap',
                      animation: 'fadeIn 0.3s ease'
                    }}>
                      {item.title}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}`;

const replace1 = `{displayedItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = location === item.path;
          return (
            <Link
              key={index}
              href={item.path}
              title={item.title}
              onClick={() => window.scrollTo(0, 0)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isActive ? '8px' : '0',
                padding: isActive ? '0 16px' : '0',
                width: isActive ? 'auto' : '48px',
                height: '48px',
                borderRadius: '24px',
                color: isActive ? 'var(--accent-gold, #cca43b)' : 'var(--text-secondary)',
                textDecoration: 'none',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                background: isActive ? 'rgba(204, 164, 59, 0.1)' : 'transparent',
              }}
              className={isActive ? 'dock-item active' : 'dock-item'}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} style={{ flexShrink: 0 }} />
              {isActive && (
                <span style={{ 
                  fontSize: '0.8rem', 
                  fontWeight: 'bold', 
                  whiteSpace: 'nowrap',
                  animation: 'fadeIn 0.3s ease'
                }}>
                  {item.title}
                </span>
              )}
            </Link>
          );
        })}`;

content = content.replace(search1, replace1);

// Fix 2: The overflow items Link
const search2 = `{overflowItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={index}
                    to={item.path}
                    onClick={() => {`;

const replace2 = `{overflowItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                return (
                  <Link
                    key={index}
                    href={item.path}
                    onClick={() => {`;

content = content.replace(search2, replace2);

// Fix useEffect for route change
content = content.replace(
  `useEffect(() => {
    setIsMoreOpen(false);
  }, [location.pathname]);`,
  `useEffect(() => {
    setIsMoreOpen(false);
  }, [location]);`
);

fs.writeFileSync(path, content, 'utf8');
console.log('FloatingDock fixed');
