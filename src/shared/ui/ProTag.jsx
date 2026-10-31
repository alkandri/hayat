import React from 'react';
import { Crown } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function ProTag() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  
  return (
    <span style={{ 
      display: 'inline-flex', 
      alignItems: 'center', 
      gap: '4px', 
      backgroundColor: '#FDB931',
      backgroundImage: 'linear-gradient(135deg, #FFD700 0%, #FDB931 100%)', 
      color: '#111827', 
      fontSize: '0.65rem', 
      fontWeight: 'bold', 
      padding: '2px 6px', 
      borderRadius: 'var(--radius-sm)',
      marginLeft: isEn ? '8px' : '0',
      marginRight: isEn ? '0' : '8px',
      boxShadow: '0 2px 4px rgba(253, 185, 49, 0.3)',
      letterSpacing: '0.5px'
    }}>
      <Crown size={10} strokeWidth={3} />
      PRO
    </span>
  );
}
