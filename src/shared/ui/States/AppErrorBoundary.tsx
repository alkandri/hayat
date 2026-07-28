import React, { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    // Here you would typically log the error to an error reporting service like Sentry
    // captureException(error); 
  }

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div dir="rtl" role="alert" className="p-8 text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '300px', background: 'var(--bg-card)', borderRadius: '12px' }}>
          <h2 style={{ color: 'var(--danger)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>حدث خطأ غير متوقع.</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>نعتذر، واجهنا مشكلة أثناء تحميل هذا القسم.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="btn btn-primary"
            style={{ padding: '0.75rem 2rem' }}
          >
            إعادة التحميل
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
