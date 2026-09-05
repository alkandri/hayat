"use client";
import React, { createContext, useContext, useEffect } from 'react';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useLocalStorage('finance_app_theme', 'light');

  useEffect(() => {
    if (theme) {
      document.documentElement.setAttribute('data-theme', theme.replace(/['"]/g, ''));
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const safePrev = (prev || 'light').replace(/['"]/g, '');
      const themes = ['light', 'dark', 'executive', 'glassmorph-light', 'glassmorph-dark'];
      const currentIndex = themes.indexOf(safePrev) !== -1 ? themes.indexOf(safePrev) : 0;
      const newTheme = themes[(currentIndex + 1) % themes.length];
      document.documentElement.setAttribute('data-theme', newTheme);
      return newTheme;
    });
  };

  const setSpecificTheme = (newTheme) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme.replace(/['"]/g, ''));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setSpecificTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
