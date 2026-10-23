import React from 'react';
import { AlertTriangle, RefreshCcw, Home } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const isEn = typeof document !== 'undefined' && document.documentElement?.lang === 'en';
      return (
        <div style={{ padding: '3rem 2rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--danger)', margin: '2rem auto', maxWidth: '600px' }}>
          <div style={{ color: 'var(--danger)', marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
            <AlertTriangle size={48} />
          </div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>
            {isEn ? 'Oops! Something went wrong.' : 'عذراً! حدث خطأ غير متوقع.'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            {isEn
              ? 'We apologize for the inconvenience. Your financial data is safe, and you can refresh or return to the dashboard.'
              : 'نعتذر عن هذا الخلل المؤقت. بياناتك المالية محفوظة بأمان، ويمكنك تحديث الصفحة أو العودة للرئيسية.'}
          </p>
          <div style={{ background: 'rgba(252,129,129,0.1)', padding: '1rem', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: '0.85rem', wordBreak: 'break-all', textAlign: 'left', direction: 'ltr' }}>
            {this.state.error?.toString()}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              style={{ background: 'var(--danger)', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <RefreshCcw size={16} />
              {isEn ? 'Refresh Page' : 'تحديث الصفحة'}
            </button>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/';
              }}
              style={{ background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Home size={16} />
              {isEn ? 'Return to Dashboard' : 'العودة للرئيسية'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
