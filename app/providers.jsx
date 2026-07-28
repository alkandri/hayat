"use client";

import { AuthProvider } from '../src/context/AuthContext.jsx'
import { FinanceProvider } from '../src/context/FinanceContext.jsx'
import { LanguageProvider } from '../src/context/LanguageContext.jsx'
import { ThemeProvider } from '../src/context/ThemeContext.jsx'
import { ToastProvider } from '../src/context/ToastContext.jsx'
import { SecurityProvider } from '../src/context/SecurityContext.jsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const queryClient = new QueryClient();

export function Providers({ children }) {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null; // Prevents hydration errors due to HashRouter on the server
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <FinanceProvider>
            <ToastProvider>
              <SecurityProvider>
                {children}
              </SecurityProvider>
            </ToastProvider>
          </FinanceProvider>
        </ThemeProvider>
      </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
