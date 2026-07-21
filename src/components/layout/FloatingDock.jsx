import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { getNavItems } from '../../utils/navigationConfig';
import { useLanguage } from '../../context/LanguageContext';
import { useFinanceData } from '../../context/FinanceContext';
import { Menu, X } from 'lucide-react';

export default function FloatingDock() {
  const { t, lang } = useLanguage();
  const isEn = lang === 'en';
  const { financialData } = useFinanceData();
  const location = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreMenuRef = useRef(null);

  const navItems = getNavItems(t, isEn);
  const selectedPaths = financialData?.settings?.floatingDockItems || ['/', '/analytics', '/terminal', '/advanced-valuation', '/settings'];

  // Close more menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
    };
    if (isMoreOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMoreOpen]);

  // Close more menu on route change
  useEffect(() => {
    setIsMoreOpen(false);
  }, [location.pathname]);

  const displayedItems = selectedPaths.map(path => navItems.find(item => item.path === path)).filter(Boolean);
  const overflowItems = navItems.filter(item => !selectedPaths.includes(item.path));

  return (
    <>
      <div 
        className="floating-dock-container"
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          background: 'rgba(255, 255, 255, 0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderRadius: '100px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0,0,0,0.05)',
          border: '1px solid rgba(255, 255, 255, 0.4)',
          direction: isEn ? 'ltr' : 'rtl'
        }}
      >
        {displayedItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <NavLink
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
            </NavLink>
          );
        })}

        {/* More Button */}
        <div style={{ width: '1px', height: '32px', background: 'rgba(0,0,0,0.1)', margin: '0 4px' }} />
        
        <div style={{ position: 'relative' }} ref={moreMenuRef}>
          {/* More Options Button */}
          <button
            onClick={() => setIsMoreOpen(!isMoreOpen)}
            title={isEn ? 'More Options' : 'المزيد من الخيارات'}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isMoreOpen ? '8px' : '0',
              padding: isMoreOpen ? '0 16px' : '0',
              width: isMoreOpen ? 'auto' : '48px',
              height: '48px',
              borderRadius: '24px',
              color: isMoreOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none',
              background: isMoreOpen ? 'rgba(0,0,0,0.05)' : 'transparent',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            {isMoreOpen ? <X size={20} style={{ flexShrink: 0 }} /> : <Menu size={20} style={{ flexShrink: 0 }} />}
            {isMoreOpen && (
              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                {isEn ? 'Close' : 'إغلاق'}
              </span>
            )}
          </button>

          {/* Overflow Menu */}
          {isMoreOpen && (
            <div 
              style={{
                position: 'absolute',
                bottom: '80px',
                [isEn ? 'right' : 'left']: 0,
                width: '320px',
                maxHeight: '60vh',
                overflowY: 'auto',
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                borderRadius: '24px',
                boxShadow: '0 12px 48px rgba(0, 0, 0, 0.15), 0 4px 12px rgba(0,0,0,0.1)',
                border: '1px solid rgba(255, 255, 255, 0.5)',
                padding: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                zIndex: 1001,
                direction: isEn ? 'ltr' : 'rtl'
              }}
              className="custom-scroll"
            >
              {overflowItems.map((item, index) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <NavLink
                    key={index}
                    to={item.path}
                    onClick={() => {
                      window.scrollTo(0, 0);
                      setIsMoreOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      gap: '8px',
                      padding: '12px 8px',
                      borderRadius: '16px',
                      color: isActive ? 'var(--accent-gold)' : 'var(--text-primary)',
                      background: isActive ? 'rgba(204, 164, 59, 0.1)' : 'transparent',
                      textDecoration: 'none',
                      transition: 'all 0.2s',
                      textAlign: 'center'
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'rgba(0,0,0,0.03)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <Icon size={24} strokeWidth={isActive ? 2.5 : 1.5} />
                    <span style={{ fontSize: '0.7rem', fontWeight: isActive ? 'bold' : 'normal', lineHeight: '1.2' }}>
                      {item.title}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeIn {
          from { opacity: 0; width: 0; }
          to { opacity: 1; width: auto; }
        }
        [data-theme='dark'] .floating-dock-container {
          background: rgba(30, 30, 30, 0.75) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5) !important;
        }
        [data-theme='dark'] .floating-dock-container [ref] > div {
          background: rgba(30, 30, 30, 0.95) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }
        @media (max-width: 600px) {
          .floating-dock-container {
            width: calc(100% - 32px);
            justify-content: space-between;
          }
        }
      `}} />
    </>
  );
}
