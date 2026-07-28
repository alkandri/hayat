"use client";

import React, { useEffect, useRef } from 'react';
import FocusTrap from 'focus-trap-react';

export function Dialog({ open, onClose, titleId, children }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevFocus = document.activeElement;
    return () => {
      document.removeEventListener('keydown', onKey);
      if (prevFocus) prevFocus.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <FocusTrap>
      <div 
        role="dialog" 
        aria-modal="true" 
        aria-labelledby={titleId} 
        ref={ref} 
        dir="rtl"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <div 
          onClick={onClose} 
          aria-hidden="true" 
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
          }} 
        />
        <div 
          style={{
            position: 'relative',
            zIndex: 101,
            backgroundColor: 'var(--bg-panel)',
            padding: '2rem',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border)',
            maxWidth: '90vw',
            maxHeight: '90vh',
            overflow: 'auto',
          }}
        >
          {children}
        </div>
      </div>
    </FocusTrap>
  );
}
