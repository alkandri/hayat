import React from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { X, Keyboard } from 'lucide-react';

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  if (!isOpen) return null;

  const shortcuts = [
    { key: '?', desc: isEn ? "Show shortcuts helper overlay" : "إظهار دليل اختصارات لوحة المفاتيح" },
    { key: 'd', desc: isEn ? "Navigate to Command Center (Dashboard)" : "الانتقال إلى لوحة التحكم الرئيسية" },
    { key: 'i', desc: isEn ? "Navigate to Income & Expenses Statement" : "الانتقال إلى قائمة الدخل والمصروفات" },
    { key: 's', desc: isEn ? "Navigate to Profile & System Settings" : "الانتقال إلى الإعدادات الشخصية للملف" },
    { key: 'c', desc: isEn ? "Navigate to Support & Smart Copilot" : "الانتقال إلى صفحة الدعم الفني والتواصل" },
    { key: 't', desc: isEn ? "Toggle theme (Dark / Light mode)" : "تبديل مظهر الموقع (داكن / مضيء)" },
    { key: 'p', desc: isEn ? "Toggle privacy mode (Hide dollar amounts)" : "تفعيل/إلغاء وضع الخصوصية (إخفاء العملات)" },
    { key: 'Esc', desc: isEn ? "Close dialog window" : "إغلاق هذه النافذة أو النوافذ النشطة" }
  ];

  return (
    <div 
      style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        width: '100%', 
        height: '100%', 
        backgroundColor: 'rgba(0, 0, 0, 0.65)', 
        backdropFilter: 'blur(4px)',
        zIndex: 11000, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div 
        className="glass-panel"
        style={{ 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border)', 
          borderRadius: 'var(--radius)', 
          width: '100%', 
          maxWidth: '520px', 
          padding: '1.75rem',
          position: 'relative',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
          animation: 'fade-in 0.2s ease'
        }}
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose} aria-label={isEn ? "Close keyboard shortcuts guide" : "إغلاق دليل اختصارات لوحة المفاتيح"}
          style={{ 
            position: 'absolute', 
            top: '15px', 
            [isEn ? 'right' : 'left']: '15px', 
            background: 'none', 
            border: 'none', 
            color: 'var(--text-muted)', 
            cursor: 'pointer', 
            display: 'flex',
            padding: '4px',
            borderRadius: '50%',
            transition: 'background 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.background = 'var(--bg-hover)'}
          onMouseOut={e => e.currentTarget.style.background = 'none'}
        >
          <X size={18} />
        </button>

        <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.25rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
          <Keyboard size={22} style={{ color: 'var(--accent-gold)' }} />
          {isEn ? "Keyboard Shortcuts Guide" : "دليل اختصارات لوحة المفاتيح"}
        </h3>

        <div style={{ maxHeight: '60vh', overflowY: 'auto' }} className="custom-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: isEn ? 'left' : 'right' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontWeight: 'bold', width: '90px' }}>{isEn ? "Shortcut" : "الاختصار"}</th>
                <th style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>{isEn ? "Action" : "الإجراء"}</th>
              </tr>
            </thead>
            <tbody>
              {shortcuts.map((sh, idx) => (
                <tr key={idx} style={{ borderBottom: idx < shortcuts.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    <kbd 
                      style={{ 
                        background: 'var(--bg-input)', 
                        border: '1px solid var(--border)', 
                        borderRadius: '4px', 
                        padding: '3px 8px', 
                        fontFamily: 'var(--font-mono)', 
                        fontSize: '0.8rem', 
                        color: 'var(--accent-gold)',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                      }}
                    >
                      {sh.key}
                    </kbd>
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)' }}>
                    {sh.desc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          {isEn 
            ? "Press these keys from anywhere to navigate instantly. Bypassed while typing in forms."
            : "اضغط على هذه الأزرار من أي مكان للتنقل الفوري. لا تفعّل أثناء الكتابة في الحقول."}
        </div>
      </div>
    </div>
  );
}
