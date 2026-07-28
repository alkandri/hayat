import React from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { Lock, Crown, CheckCircle2 } from 'lucide-react';

export default function ProPaywall({ children, featureName, featureNameAr }) {
  const { lang } = useLanguage();
  const { financialData } = useFinanceData();
  const isEn = lang === 'en';
  
  const isPro = financialData?.settings?.isProUser === true;

  if (isPro) {
    return <>{children}</>;
  }

  // Currently making it free for everyone
  return (
    <div style={{ position: 'relative' }}>
      {/* Free Trial Banner */}
      <div className="animate-fade-in-up" style={{ 
        background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(212, 175, 55, 0.05))',
        border: '1px solid var(--accent-gold)',
        borderTop: '2px solid var(--accent-gold)',
        padding: '0.6rem 1rem',
        borderRadius: '6px',
        marginBottom: '1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        color: 'var(--text-primary)',
        textAlign: 'center',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
           <Crown size={18} color="var(--accent-gold)" />
           <span style={{ fontWeight: 'bold', color: 'var(--accent-gold)', fontSize: '0.95rem' }}>
             {isEn ? `${featureName} (Free Trial)` : `${featureNameAr} (مفتوحة للتجربة)`}
           </span>
        </div>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', opacity: 0.9 }}>
          {isEn 
            ? '— Premium Pro feature unlocked temporarily for beta.'
            : '— ميزة "برو" متاحة للجميع مجاناً خلال الفترة الحالية.'}
        </span>
      </div>
      
      {/* Actual Content Unlocked */}
      {children}
    </div>
  );
}
