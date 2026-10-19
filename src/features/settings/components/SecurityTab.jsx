import React from 'react';
import { SecuritySettings } from '../SecuritySettings';
import { ShieldAlert } from 'lucide-react';

export default function SecurityTab({ isEn }) {
  return (
    <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <ShieldAlert style={{ color: 'var(--accent-red)' }} size={24} />
        <h3 style={{ fontSize: '1.5rem', margin: 0, color: 'var(--text-primary)' }}>
          {isEn ? 'Security Settings' : 'إعدادات الأمان'}
        </h3>
      </div>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
        {isEn 
          ? 'Manage your PIN, screen lock, and session timeouts to keep your financial data secure.'
          : 'إدارة الرمز السري، قفل الشاشة، وجلسات الأمان لحماية بياناتك المالية.'}
      </p>
      
      <SecuritySettings />
    </div>
  );
}
