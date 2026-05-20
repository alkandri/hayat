import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext();

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    setToasts((prev) => {
      // Prevent exact duplicate messages from showing at the same time
      if (prev.some(t => t.message === message)) return prev;
      
      const id = Date.now() + Math.random();
      
      // Auto-remove after 3 seconds
      setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 3000);
      
      return [...prev, { id, message, type }];
    });
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div style={{
        position: 'fixed',
        bottom: '80px', // Above bottom tab bar if it exists
        left: 0,
        right: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none'
      }}>
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className="animate-fade-in-up"
            style={{
              background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.9)' : 
                          toast.type === 'error' ? 'rgba(239, 68, 68, 0.9)' : 
                          'var(--bg-secondary)',
              color: '#fff',
              padding: '12px 24px',
              borderRadius: '50px',
              boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 'bold',
              fontSize: '0.9rem',
              border: '1px solid rgba(255,255,255,0.2)',
              pointerEvents: 'auto'
            }}
          >
            {toast.type === 'success' && '✅ '}
            {toast.type === 'error' && '❌ '}
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
