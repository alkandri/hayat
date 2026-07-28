import React from 'react';

type EmptyProps = {
  title: string;
  cta?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
};

export const EmptyState = ({ title, cta, onAction, icon }: EmptyProps) => (
  <div dir="rtl" className="text-center py-12" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem', background: 'var(--bg-card)', borderRadius: '12px' }}>
    {icon && <div style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.7 }}>{icon}</div>}
    <h3 className="font-bold mt-4" style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>{title}</h3>
    {cta && onAction && (
      <button className="btn btn-primary mt-3" onClick={onAction} style={{ padding: '0.75rem 1.5rem' }}>
        {cta}
      </button>
    )}
  </div>
);
