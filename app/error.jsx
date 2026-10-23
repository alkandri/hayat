"use client";

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function ErrorPage({ error, reset }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  useEffect(() => {
    console.error('[Route Error Boundary]:', error);
  }, [error]);

  return (
    <div
      className="center-content animate-fade-in-up"
      style={{
        textAlign: 'center',
        padding: '4rem 1.5rem',
        maxWidth: '600px',
        margin: '0 auto',
      }}
    >
      <div
        className="glass-panel"
        style={{
          padding: '2.5rem 2rem',
          width: '100%',
          borderRadius: '24px',
          border: '1px solid var(--danger)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            padding: '1rem',
            borderRadius: '50%',
            background: 'rgba(255, 180, 171, 0.12)',
            color: 'var(--danger)',
            marginBottom: '1.25rem',
          }}
        >
          <AlertTriangle size={48} />
        </div>

        <h2
          style={{
            color: 'var(--text-primary)',
            marginBottom: '0.75rem',
            fontFamily: 'var(--font-display)',
          }}
        >
          {isEn ? 'Something went wrong!' : 'عذراً، حدث خطأ غير متوقع!'}
        </h2>

        <p
          style={{
            color: 'var(--text-secondary)',
            marginBottom: '1.5rem',
            lineHeight: 1.6,
          }}
        >
          {isEn
            ? 'Your financial data is safe. A temporary issue occurred while rendering this section.'
            : 'بياناتك المالية محفوظة بأمان، ولكن حدث خطأ تقني مؤقت أثناء تحميل هذا القسم.'}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            justifyContent: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => reset?.()}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <RefreshCcw size={16} />
            {isEn ? 'Try Again' : 'إعادة المحاولة'}
          </button>

          <Link
            href="/"
            className="btn btn-secondary"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Home size={16} />
            {isEn ? 'Return to Dashboard' : 'العودة للرئيسية'}
          </Link>
        </div>
      </div>
    </div>
  );
}
