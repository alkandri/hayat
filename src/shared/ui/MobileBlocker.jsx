import React, { useState, useEffect } from 'react';
import { Smartphone, Tablet, Monitor } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function MobileBlocker() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const ua = navigator.userAgent.toLowerCase();
      
      // 1. If it's explicitly a tablet/iPad, it is allowed (not blocked)
      const isTabletUA = /ipad|tablet|playbook|silk/i.test(ua) || 
                         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPad in Desktop mode

      if (isTabletUA) {
        setIsMobile(false);
        return;
      }

      // 2. Check for mobile phones
      const isMobileUA = /iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
                         (/android/i.test(ua) && /mobile/i.test(ua)) ||
                         /mobi/i.test(ua);

      // 3. Viewport width check (mobile phones are typically < 600px wide, tablets are >= 600px)
      const isSmallScreen = window.innerWidth < 600 || Math.min(window.screen.width, window.screen.height) < 550;

      if (isMobileUA || isSmallScreen) {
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
          <Smartphone size={40} color="var(--text-muted)" />
          <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>→</div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <Tablet size={44} color="var(--accent-blue)" />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>/</span>
            <Monitor size={48} color="var(--accent-blue)" />
          </div>
        </div>
        
        <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '1rem' }}>
          {isEn ? 'Optimized for iPad & PC Only' : 'متاح للأجهزة اللوحية والكمبيوتر فقط'}
        </h2>
        
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '1rem', marginBottom: '1.5rem' }}>
          {isEn 
            ? 'For the best financial analysis experience, please open this platform on your iPad, tablet, desktop, or laptop. We are currently developing our mobile app!' 
            : 'عذراً، يرجى فتح الموقع من جهاز آيباد، تابلت، أو كمبيوتر لضمان أفضل تجربة لتحليل بياناتك المالية. لا يمكن تصفح الموقع من الهواتف المحمولة حالياً.'}
        </p>
      </div>
    </div>
  );
}
