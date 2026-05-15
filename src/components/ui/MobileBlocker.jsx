import React, { useState, useEffect } from 'react';
import { Smartphone, Monitor } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function MobileBlocker() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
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
