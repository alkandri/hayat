"use client";

import { AuthProvider } from '@/shared/lib/context/AuthContext.jsx'
import { FinanceProvider } from '@/shared/lib/context/FinanceContext.jsx'
import { LanguageProvider } from '@/shared/lib/context/LanguageContext.jsx'
import { ThemeProvider } from '@/shared/lib/context/ThemeContext.jsx'
import { ToastProvider } from '@/shared/lib/context/ToastContext.jsx'
import { LockScreenOverlay } from '@/shared/ui/LockScreenOverlay.tsx'
import { VaultUnlockGate } from '@/shared/ui/VaultUnlockGate.jsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

const queryClient = new QueryClient();

export function Providers({ children }) {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
              {children}
              <LockScreenOverlay />
              <VaultUnlockGate />
            </ToastProvider>
          </FinanceProvider>
        </ThemeProvider>
      </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
