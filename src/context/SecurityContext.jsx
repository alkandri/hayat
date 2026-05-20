import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import PinScreen from '../components/ui/PinScreen';
import { useFinanceData } from './FinanceContext';
import { useAuth } from './AuthContext';

const SecurityContext = createContext();

export const SecurityProvider = ({ children }) => {
  const [isLocked, setIsLocked] = useState(false);
  const timeoutRef = useRef(null);
  const { financialData } = useFinanceData();
  const { currentUser } = useAuth();

  const userName = currentUser?.name || '';
  const isDemoUser = ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(userName.toLowerCase()) || userName.toLowerCase().includes('demo') || userName.includes('تجريب');

  const lockTimeoutMinutes = financialData?.settings?.lockTimeout || 3;
  const INACTIVITY_LIMIT = lockTimeoutMinutes * 60 * 1000;

  const resetTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (isDemoUser) {
      return;
    }
    if (!isLocked) {
      timeoutRef.current = setTimeout(() => {
        setIsLocked(true);
      }, INACTIVITY_LIMIT);
    }
  }, [isLocked, INACTIVITY_LIMIT, isDemoUser]);

  useEffect(() => {
    if (isDemoUser) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setIsLocked(false);
      return;
    }

    // Events to track activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    events.forEach(event => document.addEventListener(event, resetTimer));
    
    // Initial timer
    resetTimer();

    return () => {
      events.forEach(event => document.removeEventListener(event, resetTimer));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isLocked, INACTIVITY_LIMIT, isDemoUser, resetTimer]);

  return (
    <SecurityContext.Provider value={{ isLocked, setIsLocked }}>
      {children}
      {isLocked && !isDemoUser && <PinScreen onUnlock={() => { setIsLocked(false); resetTimer(); }} />}
    </SecurityContext.Provider>
  );
};

export const useSecurity = () => useContext(SecurityContext);
