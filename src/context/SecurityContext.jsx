import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import PinScreen from '../components/ui/PinScreen';
import { useFinanceData } from './FinanceContext';

const SecurityContext = createContext();

export const SecurityProvider = ({ children }) => {
  const [isLocked, setIsLocked] = useState(false);
  const timeoutRef = useRef(null);
  const { financialData } = useFinanceData();

  const lockTimeoutMinutes = financialData?.settings?.lockTimeout || 3;
  const INACTIVITY_LIMIT = lockTimeoutMinutes * 60 * 1000;

  const resetTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    if (!isLocked) {
      timeoutRef.current = setTimeout(() => {
        setIsLocked(true);
      }, INACTIVITY_LIMIT);
    }
  };

  useEffect(() => {
    // Events to track activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    events.forEach(event => document.addEventListener(event, resetTimer));
    
    // Initial timer
    resetTimer();

    return () => {
      events.forEach(event => document.removeEventListener(event, resetTimer));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [isLocked, INACTIVITY_LIMIT]);

  return (
    <SecurityContext.Provider value={{ isLocked, setIsLocked }}>
      {children}
      {isLocked && <PinScreen onUnlock={() => { setIsLocked(false); resetTimer(); }} />}
    </SecurityContext.Provider>
  );
};

export const useSecurity = () => useContext(SecurityContext);
