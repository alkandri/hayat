import React, { useState, useEffect } from 'react';
import { Smartphone, Monitor } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function MobileBlocker() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      // 1. Standard viewport width check
      if (window.innerWidth <= 768) {
        setIsMobile(true);
        return;
      }

      // 2. Standard mobile userAgent check
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobi/i.test(navigator.userAgent);
      if (isMobileUA) {
        setIsMobile(true);
        return;
      }

      // 3. Desktop Mode Request detection (Fakes User-Agent but retains touch/screen specs)
      const hasTouch = (navigator.maxTouchPoints && navigator.maxTouchPoints > 1) || 'ontouchstart' in window;
      
      // iPad/iPhone requesting desktop site on Safari (reports platform 'MacIntel' but has touch points)
      const isiOSDesktopMode = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

      // Android requesting desktop site on Chrome/Firefox (reports platform 'Linux' but has touch screen and small mobile screen specs)
      const isAndroidDesktopMode = (navigator.userAgent.includes('Linux') || (navigator.platform && navigator.platform.includes('Linux'))) && 
                                   hasTouch && 
                                   Math.min(screen.width, screen.height) <= 1024;

      // General touch device with mobile/tablet physical screens (excluding Windows NT touch laptops)
      const isSmallTouchDevice = hasTouch && 
                                 Math.min(screen.width, screen.height) <= 1024 && 
                                 !navigator.userAgent.includes('Windows NT');

      if (isiOSDesktopMode || isAndroidDesktopMode || isSmallTouchDevice) {
        setIsMobile(true);
      } else {
        setIsMobile(false);
      }
    };
    
    // Check initially
    checkMobile();
    
    // Listen for resize events
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.height = '100%';
      document.documentElement.style.overflow = 'hidden';
      document.documentElement.style.overscrollBehavior = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.height = '';
      document.documentElement.style.overflow = '';
      document.documentElement.style.overscrollBehavior = '';
    };
  }, [isMobile]);

  if (!isMobile) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'var(--bg-primary)',
      zIndex: 999999,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '2rem',
      textAlign: 'center',
      direction: isEn ? 'ltr' : 'rtl'
    }}>
      <div style={{
        background: 'rgba(56, 189, 248, 0.1)',
        border: '1px solid var(--accent-blue)',
        borderRadius: '24px',
        padding: '2rem 1.5rem',
        maxWidth: '400px',
        width: '100%',
        maxHeight: '100%',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <Smartphone size={48} color="var(--text-muted)" />
          <div style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>→</div>
          <Monitor size={56} color="var(--accent-blue)" />
        </div>
        
        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
          {isEn ? 'Desktop Only Experience' : 'متاح للكمبيوتر الشخصي فقط'}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '1.05rem', marginBottom: '1.5rem' }}>
          {isEn 
            ? 'For the best financial analysis experience, please open this platform on your desktop or laptop. We are currently developing our mobile app!' 
            : 'عذراً، يرجى فتح الموقع من جهاز الكمبيوتر الشخصي لضمان أفضل تجربة لتحليل بياناتك المالية. لا يمكن تصفح الموقع من الموبايل حالياً إلى أن ننتهي من تطوير التطبيق.'}
        </p>
      </div>
    </div>
  );
}
