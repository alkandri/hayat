import React from 'react';

export const CardSkeleton = () => (
  <div className="card animate-pulse" aria-hidden="true" style={{ padding: '1.5rem', background: 'var(--bg-card)', borderRadius: '12px' }}>
    <div style={{ height: '1rem', width: '33%', background: 'var(--bg-input)', borderRadius: '4px', marginBottom: '0.75rem' }} />
    <div style={{ height: '2rem', width: '66%', background: 'var(--bg-input)', borderRadius: '4px' }} />
  </div>
);
