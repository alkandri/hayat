import React from 'react';
import { AlertTriangle } from 'lucide-react';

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
      return (
        <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius)', border: '1px solid var(--danger)', margin: '2rem auto', maxWidth: '600px' }}>
          <div style={{ color: 'var(--danger)', marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
            <AlertTriangle size={48} />
          </div>
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>Oops! Something went wrong.</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>We apologize for the inconvenience. A technical error occurred while loading this module.</p>
          <div style={{ background: 'rgba(252,129,129,0.1)', padding: '1rem', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: '0.85rem', wordBreak: 'break-all', textAlign: 'left' }}>
            {this.state.error?.toString()}
          </div>
          <button 
            onClick={() => window.location.reload()} 
            style={{ marginTop: '1.5rem', background: 'var(--danger)', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children; 
  }
}
