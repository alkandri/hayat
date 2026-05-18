import React from 'react';
import { Download } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function ExportPdfButton() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  
  return (
    <button 
      disabled
      className="btn btn-secondary"
      style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '0.5rem',
        background: 'var(--bg-panel)',
        borderColor: 'var(--glass-border)',
        opacity: 0.6,
        cursor: 'not-allowed'
      }}
    >
      <Download size={16} color="var(--text-muted)" />
      <span style={{ fontWeight: 'bold', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)' }}>
        {isEn ? 'Export Report (Coming Soon)' : 'تصدير التقرير (قريباً)'}
      </span>
    </button>
  );
}
