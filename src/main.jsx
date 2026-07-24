import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import './terminal.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { FinanceProvider } from './context/FinanceContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import { SecurityProvider } from './context/SecurityContext.jsx'
import { registerSW } from 'virtual:pwa-register'
import { initErrorMonitoring } from './utils/sentry-mock.js'
import { LockScreenOverlay } from './components/LockScreenOverlay.tsx'

if ('serviceWorker' in navigator) {
  registerSW({ immediate: true })
}

// Initialize error monitoring with secrets scrubber (OWASP A02:2021)
initErrorMonitoring();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <LanguageProvider>
          <ThemeProvider>
            <FinanceProvider>
              <ToastProvider>
                <SecurityProvider>
                  <App />
                  <LockScreenOverlay />
                </SecurityProvider>
              </ToastProvider>
            </FinanceProvider>
          </ThemeProvider>
        </LanguageProvider>
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
)
