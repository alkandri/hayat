import React from 'react';
import { Download } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function ExportPdfButton() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  
  return (
    <button 
      disabled
      className="btn btn-secondary"
      style={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center', 
        gap: '0.5rem',
        background: 'var(--bg-hover)',
        borderColor: 'var(--glass-border)', color: 'var(--text-secondary)', opacity: 1,
        cursor: 'not-allowed',
        padding: '1rem',
        borderRadius: '16px',
        minWidth: '120px',
        textAlign: 'center'
      }}
    >
      <span style={{ fontWeight: 'bold', fontSize: '0.9rem', lineHeight: 1.2, display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
        {isEn ? 'Export Report (Coming Soon)' : 'تصدير التقرير (قريباً)'}
      </span>
      <Download size={24} color="var(--text-secondary)" />
    </button>
  );
}
