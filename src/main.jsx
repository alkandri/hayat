import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { FinanceProvider } from './context/FinanceContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <LanguageProvider>
          <ThemeProvider>
            <FinanceProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </FinanceProvider>
          </ThemeProvider>
        </LanguageProvider>
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
)
