"use client";
import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info } from 'lucide-react';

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



  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div 
        aria-live="polite"
        aria-atomic="true"
        style={{
        position: 'fixed',
        top: '20px', // Moved from bottom to top to avoid overlapping action buttons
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
              background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 
                          toast.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 
                          toast.type === 'warning' ? 'rgba(245, 158, 11, 0.95)' : 
                          toast.type === 'info' ? 'rgba(59, 130, 246, 0.95)' : 
                          'rgba(30, 41, 59, 0.95)',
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
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          >
            {toast.type === 'success' && <CheckCircle2 size={18} />}
            {toast.type === 'error' && <XCircle size={18} />}
            {toast.type === 'warning' && <AlertTriangle size={18} />}
            {toast.type === 'info' && <Info size={18} />}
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
