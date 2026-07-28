"use client";
import React, { createContext, useContext, useEffect } from 'react';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useLocalStorage('finance_app_theme', 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => {
      const themes = ['light', 'dark', 'executive', 'glassmorph-light', 'glassmorph-dark'];
      const currentIndex = themes.indexOf(prev) !== -1 ? themes.indexOf(prev) : 0;
      const newTheme = themes[(currentIndex + 1) % themes.length];
      document.documentElement.setAttribute('data-theme', newTheme);
      return newTheme;
    });
  };

  const setSpecificTheme = (newTheme) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setSpecificTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
