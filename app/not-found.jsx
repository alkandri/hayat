"use client";

import Link from 'next/link';
import { Map, Home, MessageSquare, Compass } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';

export default function NotFoundPage() {
  const { lang } = useLanguage();
  const { currentUser } = useAuth();
  const isEn = lang === 'en';
  const isStaff = currentUser && ['superadmin', 'admin', 'employee'].includes(currentUser.role);

  return (
    <div
      className="center-content animate-fade-in-up"
      style={{
        textAlign: 'center',
        padding: '4rem 1.5rem',
        maxWidth: '640px',
        margin: '0 auto',
      }}
    >
      <div
        className="glass-panel"
        style={{
          padding: '3rem 2rem',
          width: '100%',
          borderRadius: '24px',
          border: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            padding: '1.25rem',
            borderRadius: '50%',
            background: 'rgba(85, 214, 163, 0.1)',
            color: 'var(--md-sys-color-primary)',
            marginBottom: '1.5rem',
          }}
        >
          <Map size={56} strokeWidth={1.5} />
        </div>

        <div
          style={{
            fontSize: '3.5rem',
            fontWeight: 900,
            color: 'var(--accent-gold)',
            lineHeight: 1,
            marginBottom: '0.75rem',
            fontFamily: 'var(--font-display)',
          }}
        >
          404
        </div>

        <h1
          style={{
            fontSize: '1.75rem',
            color: 'var(--text-primary)',
            marginBottom: '0.75rem',
            fontFamily: 'var(--font-display)',
          }}
        >
          {isEn ? 'Page Not Found' : 'الصفحة غير موجودة'}
        </h1>

        <p
          style={{
            color: 'var(--text-secondary)',
            marginBottom: '2rem',
            fontSize: '1rem',
            lineHeight: 1.6,
          }}
        >
          {isEn
            ? 'The page or financial tool you are looking for does not exist or may have been moved to a new address.'
            : 'عذراً، الصفحة أو الأداة المالية التي تبحث عنها غير موجودة أو ربما تم نقلها إلى مسار آخر.'}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            justifyContent: 'center',
          }}
        >
          <Link
            href={isStaff ? '/control-panel' : '/'}
            className="btn btn-primary"
            style={{
              padding: '0.75rem 1.5rem',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Home size={18} />
            {isEn
              ? isStaff
                ? 'Return to Control Panel'
                : 'Return to Dashboard'
              : isStaff
                ? 'العودة للوحة التحكم'
                : 'العودة للوحة التحكم الرئيسية'}
          </Link>

          <Link
            href="/help-center"
            className="btn btn-secondary"
            style={{
              padding: '0.75rem 1.25rem',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Compass size={18} />
            {isEn ? 'Help & Tools Guide' : 'دليل الأدوات والمساعدة'}
          </Link>

          <Link
            href="/contact-center"
            className="btn btn-secondary"
            style={{
              padding: '0.75rem 1.25rem',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <MessageSquare size={18} />
            {isEn ? 'Contact Support' : 'مركز الدعم والتواصل'}
          </Link>
        </div>
      </div>
    </div>
  );
}
