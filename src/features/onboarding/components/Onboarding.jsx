import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { api } from '@/shared/api/api';
import { getDemoData } from '@/shared/lib/context/FinanceContext';
import { useIsTestEnv } from '@/shared/lib/utils/useIsTestEnv';
import { Sun, Moon, User, PlusCircle, Sparkles, Banknote, ShieldAlert, TrendingUp, MessageSquare, Mail, Phone, X, ShieldCheck, Lock, KeyRound, Trash2, ArrowRight, CheckCircle } from 'lucide-react';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" style={{ marginRight: '8px', marginLeft: '8px', flexShrink: 0 }}>
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.927h6.6v3.224c-.28 1.48-1.12 2.73-2.38 3.58v2.98h3.84c2.25-2.07 3.68-5.12 3.68-8.64Z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.84-2.98c-1.08.72-2.45 1.16-4.09 1.16-3.15 0-5.81-2.13-6.76-5.01H1.27v3.08C3.25 21.89 7.39 24 12 24Z"/>
    <path fill="#FBBC05" d="M5.24 14.26a7.17 7.17 0 0 1 0-4.52V6.66H1.27a11.97 11.97 0 0 0 0 10.68l3.97-3.08Z"/>
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.39 0 3.25 2.11 1.27 6.66l3.97 3.08c.95-2.88 3.61-5.01 6.76-5.01Z"/>
  </svg>
);

const AppleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: '8px', marginLeft: '8px', flexShrink: 0 }}>
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.2.67-2.92 1.49-.62.71-1.16 1.85-1.01 2.96 1.11.09 2.27-.58 2.94-1.39Z"/>
  </svg>
);

const normalizePinDigits = (raw) =>
  String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[^0-9]/g, '');

export default function Onboarding({ onComplete, onDemoSelect }) {
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { users, refreshUsers } = useAuth();
  const { addToast } = useToast();
  const isTestEnv = useIsTestEnv();
  const isEn = lang === 'en';

  const isDemoOrGuestProfile = (u) => {
    const lower = String(u?.name || '').trim().normalize('NFC').toLowerCase();
    const idStr = String(u?.id || '').trim().toLowerCase();
    return (
      idStr === 'demo-user' ||
      idStr.startsWith('demo-') ||
      ['حمد (تجريبي)', 'hamad (demo)', 'demo user', 'مستخدم تجريبي', 'user', 'demo-user', 'guest', 'ضيف'].includes(lower)
    );
  };

  const activeProfiles = Array.isArray(users) 
    ? users.filter(u => u && !u.hideFromLogin && !['superadmin', 'admin', 'employee'].includes(u.role) && !isDemoOrGuestProfile(u)) 
    : [];

  const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState({ name: '', firstName: '', lastName: '', email: '', pin: '' });
  const [mode, setMode] = useState(() => (activeProfiles.length > 0 ? 'login' : 'register'));
  const userInteractedRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (userInteractedRef.current) return;
    if (firstName || lastName || email || name || pin) return;
    if (activeProfiles.length > 0 && mode === 'register') {
      setMode('login');
    }
  }, [activeProfiles.length, firstName, lastName, email, name, pin, mode]);

  // Support Modal State
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showFeaturesModal, setShowFeaturesModal] = useState(false);
  const [supportName, setSupportName] = useState('');
  const [supportContact, setSupportContact] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportSuccess, setSupportSuccess] = useState(false);

  // Admin Portal & PIN Verification States
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);

  const [selectedUserForPin, setSelectedUserForPin] = useState(null);
  const [pinVerificationInput, setPinVerificationInput] = useState('');
  const [pinVerificationError, setPinVerificationError] = useState('');

  // Forgot PIN / Account Recovery Modal States (Q3)
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryIdentifier, setRecoveryIdentifier] = useState('');
  const [recoveryEmailInput, setRecoveryEmailInput] = useState('');
  const [recoveryNewPin, setRecoveryNewPin] = useState('');
  const [recoveryStage, setRecoveryStage] = useState('verify'); // 'verify' | 'reset'
  const [recoveryTargetUser, setRecoveryTargetUser] = useState(null);
  const [recoveryModalError, setRecoveryModalError] = useState('');
  const [isRecovering, setIsRecovering] = useState(false);

  const maskRegisteredEmail = (rawEmail) => {
    if (!rawEmail || typeof rawEmail !== 'string') return '';
    const trimmed = rawEmail.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null' || !trimmed.includes('@')) return '';
    const [localPart, domainPart] = trimmed.split('@');
    const prefix = localPart.slice(0, Math.min(2, localPart.length));
    return `${prefix}***@${domainPart}`;
  };

  const openForgotPinModal = (preselectedUser = null) => {
    setRecoveryModalError('');
    setRecoveryEmailInput('');
    setRecoveryNewPin('');
    setRecoveryStage('verify');
    if (preselectedUser && preselectedUser.name) {
      setRecoveryTargetUser(preselectedUser);
      setRecoveryIdentifier(preselectedUser.name);
    } else {
      const typed = (name || '').trim();
      const normTyped = typed.normalize('NFC').toLowerCase();
      const found = normTyped
        ? (users || []).find(
            (u) =>
              u &&
              ((u.name || '').trim().normalize('NFC').toLowerCase() === normTyped ||
                (u.email || '').trim().normalize('NFC').toLowerCase() === normTyped)
          )
        : null;
      setRecoveryTargetUser(found || null);
      setRecoveryIdentifier(found?.name || typed);
    }
    setShowRecoveryModal(true);
  };

  const handleAdminPortalLogin = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const uName = (adminUsername || '').trim();
    const uPin = (adminPin || '').trim();

    if (!uName) {
      setAdminAuthError(isEn ? 'Please enter administrative username or email.' : 'يرجى إدخال اسم المستخدم الإداري أو البريد.');
      return;
    }
    if (!uPin) {
      setAdminAuthError(isEn ? 'Please enter your administrative PIN.' : 'يرجى إدخال الرمز السري الإداري.');
      return;
    }

    setIsAdminSubmitting(true);
    setAdminAuthError('');
    try {
      const user = await api.login(uName, uPin);
      if (!user || !['superadmin', 'admin', 'employee'].includes(user.role)) {
        await api.logout();
        setAdminAuthError(isEn ? 'Access denied: This account does not possess administrative privileges.' : 'تم رفض الدخول: هذا الحساب لا يمتلك صلاحيات إدارية.');
        setIsAdminSubmitting(false);
        return;
      }
      setShowAdminModal(false);
      setAdminUsername('');
      setAdminPin('');
      setAdminAuthError('');
      onComplete({ name: user.name, email: user.email || '', pin: uPin, isNew: false });
      addToast(
        isEn 
          ? `Welcome to Admin Console, ${user.name}` 
          : `مرحباً بك في لوحة الإدارة، ${user.name}`, 
        'success'
      );
    } catch (err) {
      setAdminAuthError(err?.message || (isEn ? 'Authentication failed' : 'فشل تسجيل الدخول الإداري'));
    } finally {
      setIsAdminSubmitting(false);
    }
  };

  const resetForm = () => {
    setName('');
    setFirstName('');
    setLastName('');
    setEmail('');
    setPin('');
    setSubmitError('');
    setErrors({ name: '', firstName: '', lastName: '', email: '', pin: '' });
  };


  // --- Social Auth Infrastructure & Placeholders ---
  const handleGoogleAuth = async () => {
    try {
      const gName = isEn ? "Sara (Google)" : "سارة (جوجل)";
      let user;
      try {
        user = await api.login(gName);
      } catch {
        await api.register({ name: gName, email: "sara.google@example.com", pin: "0000" });
        user = await api.login(gName);
      }
      addToast(isEn ? "Successfully authenticated with Google!" : "تم تسجيل الدخول بحساب قوقل بنجاح!", "success");
      onComplete({ name: user.name, email: user.email || '', pin: '0000', isNew: false });
    } catch (err) {
      addToast(isEn ? "Google authentication failed" : "فشل تسجيل الدخول بحساب قوقل", "error");
    }
  };

  const handleAppleAuth = async () => {
    try {
      const aName = isEn ? "Ahmad (Apple)" : "أحمد (أبل)";
      let user;
      try {
        user = await api.login(aName);
      } catch {
        await api.register({ name: aName, email: "ahmad.apple@example.com", pin: "0000" });
        user = await api.login(aName);
      }
      addToast(isEn ? "Successfully authenticated with Apple!" : "تم تسجيل الدخول بحساب أبل بنجاح!", "success");
      onComplete({ name: user.name, email: user.email || '', pin: '0000', isNew: false });
    } catch (err) {
      addToast(isEn ? "Apple authentication failed" : "فشل تسجيل الدخول بحساب أبل", "error");
    }
  };

  const renderSocialLogin = () => {
    return (
      <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', margin: '0.25rem 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
            {isEn ? "Or sign in with" : "أو تسجيل الدخول بواسطة"}
          </span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
        </div>
        
        {/* Google Login Button */}
        <div 
          onClick={handleGoogleAuth}
          className="hover-card-highlight"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: '100%', 
            padding: '0.8rem 1rem', 
            borderRadius: '12px', 
            border: '1px solid var(--border)', 
            background: 'var(--bg-panel)',
            color: 'var(--text-primary)',
            fontSize: '0.95rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <GoogleIcon />
            <span>{isEn ? "Continue with Google" : "المتابعة باستخدام قوقل"}</span>
          </div>
        </div>

        {/* Apple Login Button */}
        <div 
          onClick={handleAppleAuth}
          className="hover-card-highlight"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: '100%', 
            padding: '0.8rem 1rem', 
            borderRadius: '12px', 
            border: '1px solid var(--border)', 
            background: 'var(--bg-panel)',
            color: 'var(--text-primary)',
            fontSize: '0.95rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <AppleIcon />
            <span>{isEn ? "Continue with Apple" : "المتابعة باستخدام أبل"}</span>
          </div>
        </div>
      </div>
    );
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isSubmitting) return;

    const nameRegex = /^[\p{L}\p{N}\s'\-._]+$/u;
    let newErrors = { firstName: '', lastName: '', email: '', pin: '' };
    let hasError = false;
    
    const formData =
      typeof HTMLFormElement !== 'undefined' && e?.currentTarget instanceof HTMLFormElement
        ? new FormData(e.currentTarget)
        : null;
    let fName = (firstName || String(formData?.get('firstName') || '')).trim();
    let lName = (lastName || String(formData?.get('lastName') || '')).trim();
    const eMail = (email || String(formData?.get('email') || '')).trim();
    const pIn = normalizePinDigits((pin || String(formData?.get('pin') || '')).trim());

    // Fallback: If fName is empty but name was provided (e.g. from an alternate layout variant or test script)
    if (!fName && name && typeof name === 'string' && name.trim()) {
      const parts = name.trim().split(/\s+/);
      fName = parts[0] || '';
      lName = parts.slice(1).join(' ') || parts[0] || '';
    }

    if (!fName) {
      newErrors.firstName = isEn ? 'Please enter your first name.' : 'يرجى إدخال اسمك الأول.';
      hasError = true;
    } else if (!nameRegex.test(fName)) {
      newErrors.firstName = isEn ? 'First name can only contain letters, numbers, hyphens or spaces.' : 'الاسم الأول يجب أن يحتوي على أحرف أو أرقام أو مسافات فقط.';
      hasError = true;
    }

    if (!lName) {
      newErrors.lastName = isEn ? 'Please enter your last name.' : 'يرجى إدخال اسمك الأخير.';
      hasError = true;
    } else if (!nameRegex.test(lName)) {
      newErrors.lastName = isEn ? 'Last name can only contain letters, numbers, hyphens or spaces.' : 'الاسم الأخير يجب أن يحتوي على أحرف أو أرقام أو مسافات فقط.';
      hasError = true;
    }

    const fullName = `${fName} ${lName}`.trim();
    if (fullName.length > 50) {
      newErrors.lastName = isEn ? 'Full name is too long (maximum 50 characters).' : 'الاسم بالكامل طويل جداً (الحد الأقصى 50 حرفاً).';
      hasError = true;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!eMail || !emailRegex.test(eMail)) {
      newErrors.email = isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.';
      hasError = true;
    }

    // PIN is optional on initial registration; if entered, validate 4-6 digits
    if (pIn) {
      if (pIn.length < 4 || pIn.length > 6 || !/^[0-9]{4,6}$/.test(pIn)) {
        newErrors.pin = isEn ? 'PIN must be 4 to 6 numeric digits.' : 'الرمز السري يجب أن يتكون من 4 إلى 6 أرقام.';
        hasError = true;
      }
    }
    
    setErrors(newErrors);
    
    if (hasError) {
      const firstError = newErrors.firstName || newErrors.lastName || newErrors.email || newErrors.pin;
      if (firstError) {
        addToast(firstError, 'error');
      }
      return;
    }

    const finalPin = pIn || '0000';
    setIsSubmitting(true);
    setSubmitError('');
    try {
      await onComplete({ name: fullName, email: eMail, pin: finalPin, isNew: true });
    } catch (err) {
      console.error('[Registration Onboarding Error Stack]:', err?.stack || err);
      const errMsg = err?.message || (isEn ? 'Registration failed. Please check your details and try again.' : 'فشل التسجيل. يرجى التحقق من بياناتك والمحاولة مرة أخرى.');
      setSubmitError(errMsg);
      if (errMsg.toLowerCase().includes('email') || errMsg.includes('بريد')) {
        setErrors(prev => ({ ...prev, email: errMsg }));
      } else if (errMsg.toLowerCase().includes('name') || errMsg.includes('مستخدم') || errMsg.includes('حساب')) {
        setErrors(prev => ({ ...prev, lastName: errMsg }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualLoginSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isSubmitting) return;

    let newErrors = { name: '', firstName: '', lastName: '', email: '', pin: '' };
    let hasError = false;

    const loginFormData =
      typeof HTMLFormElement !== 'undefined' && e?.currentTarget instanceof HTMLFormElement
        ? new FormData(e.currentTarget)
        : null;
    const identifier = (name || String(loginFormData?.get('username') || '')).trim();
    const pIn = normalizePinDigits((pin || String(loginFormData?.get('pin') || '')).trim());
    const isDemoInput = identifier.toLowerCase() === 'user';

    if (!identifier) {
      newErrors.name = isEn ? 'Please enter your username.' : 'يرجى إدخال اسم المستخدم.';
      hasError = true;
    }

    if (!isDemoInput && pIn && (pIn.length < 4 || pIn.length > 6 || !/^[0-9]{4,6}$/.test(pIn))) {
      newErrors.pin = isEn ? 'PIN must be 4 to 6 numeric digits.' : 'الرمز يجب أن يتكون من 4 إلى 6 أرقام.';
      hasError = true;
    }

    setErrors(newErrors);

    if (hasError) {
      const firstError = newErrors.name || newErrors.pin;
      if (firstError) addToast(firstError, 'error');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const usersStr = typeof window !== 'undefined' ? window.localStorage.getItem('finance_app_users_list') : null;
      let allUsers = [];
      try {
        const parsed = JSON.parse(usersStr || '[]');
        allUsers = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        allUsers = [];
      }

      const normIdentifier = identifier.normalize('NFC').toLowerCase();
      let matchedUser = allUsers.find(
        u =>
          u &&
          ((u.name || '').trim().normalize('NFC').toLowerCase() === normIdentifier ||
            (u.email || '').trim().normalize('NFC').toLowerCase() === normIdentifier)
      );

      if (!matchedUser) {
        try {
          const backendUser = await api.login(identifier, pIn || '0000');
          await onComplete({
            name: backendUser?.name || identifier,
            email: backendUser?.email || (identifier.includes('@') ? identifier : ''),
            pin: pIn || '0000',
            isNew: false
          });
          return;
        } catch (loginErr) {
          const msg = isEn
            ? 'Invalid username or PIN. Please check your credentials.'
            : 'اسم المستخدم أو الرمز السري غير صحيح.';
          setSubmitError(msg);
          addToast(msg, 'error');
          return;
        }
      }

      if (matchedUser.status === 'suspended') {
        const msg = isEn ? 'This account has been suspended by the administration.' : 'هذا الحساب موقوف من قبل الإدارة.';
        setSubmitError(msg);
        addToast(msg, 'error');
        return;
      }

      const financialData = await api.getFinancialData(matchedUser.id || matchedUser.name);
      const requireSessionPin = financialData?.settings?.requireSessionPin ?? false;
      const storedHash = api.getStoredPinHash(matchedUser.name, matchedUser.id) || matchedUser.pin;

      if (requireSessionPin && !pIn) {
        const msg = isEn ? 'Please enter your session PIN.' : 'يرجى إدخال الرمز السري للحساب.';
        setSubmitError(msg);
        addToast(msg, 'error');
        return;
      }

      if (requireSessionPin || storedHash) {
        const effectivePinInput = (pIn || '0000').normalize('NFC');
        const pinVerification = await api.verifyPin(effectivePinInput, storedHash, matchedUser.name, matchedUser.id);
        if (!pinVerification.matches) {
          const isDemoUser = matchedUser.name === 'حمد (تجريبي)' || matchedUser.name === 'Hamad (Demo)';
          const msg = isDemoUser
            ? (isEn ? 'Incorrect PIN. Try again or check demo instructions.' : 'كلمة المرور غير صحيحة. حاول مرة أخرى أو راجع تعليمات الحساب التجريبي.')
            : (isEn ? 'Incorrect PIN' : 'الرمز السري غير صحيح');
          setSubmitError(msg);
          addToast(msg, 'error');
          return;
        }
      }

      if (matchedUser.hideFromLogin) {
        matchedUser.hideFromLogin = false;
        window.localStorage.setItem('finance_app_users_list', JSON.stringify(allUsers));
        if (refreshUsers) {
          await refreshUsers();
        }
      }

      await onComplete({ name: matchedUser.name, email: matchedUser.email || '', pin: pIn || '0000', isNew: false });
    } catch (err) {
      let sanitizedErr = err;
      try {
        if (err && typeof err === 'object') {
          sanitizedErr = new Error(err.message || 'Login failed');
          sanitizedErr.name = err.name;
          sanitizedErr.stack = err.stack;

          if (err.config && err.config.data) {
            let safeData = err.config.data;
            try {
              const parsed = JSON.parse(err.config.data);
              if (parsed.password) parsed.password = '***';
              if (parsed.pin) parsed.pin = '***';
              safeData = JSON.stringify(parsed);
            } catch (e) {}
            sanitizedErr.config = { ...err.config, data: safeData };
          }
          if (err.response && err.response.data) {
            let safeData = err.response.data;
            try {
              if (typeof safeData === 'string') {
                const parsed = JSON.parse(safeData);
                if (parsed.password) parsed.password = '***';
                if (parsed.pin) parsed.pin = '***';
                safeData = JSON.stringify(parsed);
              } else if (typeof safeData === 'object') {
                safeData = { ...safeData };
                if (safeData.password) safeData.password = '***';
                if (safeData.pin) safeData.pin = '***';
              }
            } catch (e) {}
            sanitizedErr.response = { ...err.response, data: safeData };
          }

          console.error('Login failed. Request config:', sanitizedErr.config?.data || 'redacted');
        } else {
          console.error('Login failed.', err);
        }
      } catch (sanitizeError) {
        console.error('Login failed. (Error sanitized)');
      }

      if (typeof window !== 'undefined' && window._mockSentry) {
        window._mockSentry.captureException(sanitizedErr, { extra: { action: 'login' } });
      }
      const errMsg = err?.message || (isEn ? 'Login failed' : 'فشل تسجيل الدخول');
      setSubmitError(errMsg);
      addToast(errMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (userName) => {
    const userObj = users.find(u => u.name === userName);
    if (!userObj) {
      addToast(isEn ? 'User not found' : 'المستخدم غير موجود', 'error');
      return;
    }
    if (userObj.status === 'suspended') {
      addToast(isEn ? 'This account has been suspended by the administration.' : 'هذا الحساب موقوف من قبل الإدارة.', 'error');
      return;
    }
    
    const hasCustomPin = Boolean(userObj.hasCustomPin);
    try {
      const financialData = await api.getFinancialData(userObj.name);
      const requireSessionPin = Boolean(financialData?.settings?.requireSessionPin || hasCustomPin);
      
      if (requireSessionPin) {
        setSelectedUserForPin(userObj);
        setPinVerificationInput('');
        setPinVerificationError('');
      } else {
        onComplete({ name: userObj.name, email: userObj.email || '', pin: '0000', isNew: false });
      }
    } catch (err) {
      console.error('Failed to get settings for user:', err);
      if (hasCustomPin) {
        setSelectedUserForPin(userObj);
        setPinVerificationInput('');
        setPinVerificationError('');
      } else {
        onComplete({ name: userObj.name, email: userObj.email || '', pin: '0000', isNew: false });
      }
    }
  };

  const renderFooterLinks = () => {
    return (
      <div style={{ 
        marginTop: '1.5rem', 
        paddingTop: '1rem', 
        borderTop: '1px solid var(--border)', 
        textAlign: 'center',
        display: 'flex',
        justifyContent: 'center',
        gap: '0.4rem',
        flexWrap: 'nowrap',
        overflowX: 'auto',
        paddingBottom: '4px',
        alignItems: 'center',
        width: '100%'
      }} className="custom-scroll">
        <button 
          type="button"
          data-testid="try-demo-footer-btn"
          onClick={onDemoSelect} 
          title={isEn ? "Launch interactive demo" : "تشغيل الجولة التجريبية"}
          style={{ 
            background: 'rgba(16, 185, 129, 0.04)', 
            border: '1px solid rgba(16, 185, 129, 0.2)', 
            color: 'var(--accent-make, #10b981)', 
            cursor: 'pointer', 
            fontSize: '0.775rem', 
            fontWeight: '600',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '0.4rem 0.75rem',
            borderRadius: '50px',
            transition: 'all 0.2s',
            whiteSpace: 'nowrap',
            flexShrink: 0
          }}
        >
          <Sparkles size={12} />
          {isEn ? "Interactive Demo" : "النسخة التجريبية"}
        </button>
      </div>
    );
  };

  const renderModals = () => {
    return (
      <>
        {/* Support Modal */}
        {showSupportModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? "Contact Administration & Support" : "التواصل مع الإدارة والدعم الفني"}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(20, 18, 24, 0.85)',
              backdropFilter: 'blur(8px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div className="glass-panel animate-fade-in-up" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              maxWidth: '500px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: 'var(--md-sys-elevation-4)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              {/* Modal Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--md-sys-color-surface-container-high)'
              }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MessageSquare size={18} color="var(--accent-primary)" />
                  {isEn ? "Contact Administration & Support" : "التواصل مع الإدارة والدعم الفني"}
                </h3>
                <button 
                  onClick={() => setShowSupportModal(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: '1.5rem', maxHeight: '75vh', overflowY: 'auto' }}>
                {supportSuccess ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                    <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(85, 214, 163, 0.1)', borderRadius: '50%', color: 'var(--md-sys-color-primary)', marginBottom: '1rem' }}>
                      <ShieldCheck size={48} />
                    </div>
                    <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
                      {isEn ? "Inquiry Submitted Successfully" : "تم إرسال استفسارك بنجاح"}
                    </h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                      {isEn 
                        ? "Thank you for reaching out. We have logged your request and will contact you at your provided details shortly." 
                        : "نشكرك على تواصلك معنا. تم تسجيل استفسارك وسيقوم فريق الدعم بالتواصل معك قريباً عبر بيانات الاتصال المرفقة."}
                    </p>
                    <button 
                      onClick={() => setShowSupportModal(false)} 
                      className="btn btn-secondary" 
                      style={{ width: '100%', borderRadius: '12px' }}
                    >
                      {isEn ? "Close" : "إغلاق النافذة"}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (!supportName.trim() || !supportContact.trim() || !supportMsg.trim()) {
                      addToast(isEn ? 'All fields are required.' : 'جميع الحقول مطلوبة.', 'error');
                      return;
                    }
                    setSupportSubmitting(true);
                    try {
                      await api.addSupportInquiry(supportName.trim(), supportContact.trim(), supportMsg.trim());
                      setSupportSubmitting(false);
                      setSupportSuccess(true);
                      addToast(isEn ? 'Support request sent!' : 'تم إرسال طلب الدعم بنجاح!', 'success');
                    } catch (err) {
                      setSupportSubmitting(false);
                      addToast(err.message || 'Error sending request', 'error');
                    }
                  }} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                      {isEn 
                        ? "If you cannot login, forgot your PIN, or have general questions, please fill out the form below. Alternatively, use our direct channels." 
                        : "إذا كنت تواجه صعوبة في تسجيل الدخول، نسيت رمزك السري، أو لديك استفسار عام، يرجى ملء النموذج. أو يمكنك استخدام قنوات التواصل المباشرة بالأسفل."}
                    </p>

                    <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                        {isEn ? "Your Name" : "الاسم الكريم"}
                      </label>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder={isEn ? "e.g., Ahmed" : "مثال: أحمد"}
                        value={supportName}
                        onChange={(e) => setSupportName(e.target.value)}
                        required
                        style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border)' }}
                      />
                    </div>

                    <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                        {isEn ? "Email / Phone Number" : "البريد الإلكتروني أو رقم الهاتف"}
                      </label>
                      <input 
                        type="text" 
                        className="input-field" 
                        placeholder={isEn ? "how we can contact you" : "كيف يمكننا التواصل معك"}
                        value={supportContact}
                        onChange={(e) => setSupportContact(e.target.value)}
                        required
                        style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border)' }}
                      />
                    </div>

                    <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                        {isEn ? "Your Message or Complaint" : "تفاصيل الشكوى أو الاستفسار"}
                      </label>
                      <textarea 
                        className="input-field" 
                        rows="4"
                        placeholder={isEn ? "Describe your issue..." : "اكتب تفاصيل استفسارك أو المشكلة..."}
                        value={supportMsg}
                        onChange={(e) => setSupportMsg(e.target.value)}
                        required
                        style={{ width: '100%', resize: 'vertical', lineHeight: '1.5', borderRadius: '12px', border: '1px solid var(--border)' }}
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      disabled={supportSubmitting}
                      style={{ 
                        marginTop: '0.5rem', 
                        width: '100%', 
                        padding: '0.85rem', 
                        background: 'var(--accent-primary)', 
                        color: 'var(--text-on-primary)', 
                        fontWeight: 'bold', 
                        borderRadius: '12px',
                        cursor: 'pointer',
                        border: 'none'
                      }}
                    >
                      {supportSubmitting 
                        ? (isEn ? "Sending..." : "جاري الإرسال...") 
                        : (isEn ? "Send Support Request" : "إرسال الطلب للإدارة")}
                    </button>
                  </form>
                )}

                <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border)' }}>
                  <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: 'var(--text-primary)', textAlign: isEn ? 'left' : 'right' }}>
                    {isEn ? "Direct Contact Channels:" : "قنوات الاتصال المباشر:"}
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <a 
                      href="https://wa.me/96512345678" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      style={{ textDecoration: 'none' }}
                    >
                      <div style={{ 
                        padding: '0.75rem 1rem', 
                        background: 'rgba(37, 211, 102, 0.08)', 
                        borderRadius: '12px', 
                        border: '1px solid rgba(37, 211, 102, 0.2)',
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between',
                        cursor: 'pointer'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <MessageSquare size={16} color="#25D366" />
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: '500' }}>
                            {isEn ? "WhatsApp Fast Chat" : "محادثة سريعة عبر واتساب"}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.8rem', color: '#25D366', fontWeight: 'bold' }}>+965 1234 5678</span>
                      </div>
                    </a>

                    <div style={{ 
                      padding: '0.75rem 1rem', 
                      background: 'rgba(59, 130, 246, 0.08)', 
                      borderRadius: '12px', 
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Mail size={16} color="var(--accent-primary)" />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: '500' }}>
                          {isEn ? "Email Support" : "البريد الإلكتروني للدعم"}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>support@hayat.com</span>
                    </div>

                    <div style={{ 
                      padding: '0.75rem 1rem', 
                      background: 'rgba(246, 173, 85, 0.08)', 
                      borderRadius: '12px', 
                      border: '1px solid rgba(246, 173, 85, 0.2)',
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Phone size={16} color="var(--accent-make)" />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: '500' }}>
                          {isEn ? "Hotline Support" : "الخط الساخن للمساعدة"}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>1800-HAYAT</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* Profile PIN Verification Modal */}
        {selectedUserForPin && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? `Verify Identity: ${selectedUserForPin.name}` : `تأكيد الهوية للملف: ${selectedUserForPin.name}`}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(20, 18, 24, 0.85)',
              backdropFilter: 'blur(8px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div className="glass-panel animate-fade-in-up" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              maxWidth: '400px',
              width: '100%',
              padding: '2rem',
              boxShadow: 'var(--md-sys-elevation-4)',
              textAlign: 'center'
            }}>
              <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '60px', height: '60px', background: 'rgba(85, 214, 163, 0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-save)' }}>
                  <KeyRound size={28} />
                </div>
              </div>
              
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
                {isEn ? `Verify Identity: ${selectedUserForPin.name}` : `تأكيد الهوية للملف: ${selectedUserForPin.name}`}
              </h3>
              <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                {isEn ? "Enter the Session PIN/Code to load this profile." : "أدخل رمز قفل الجلسة الخاص بهذا الملف للمتابعة."}
              </p>

              <form onSubmit={async (e) => {
                e.preventDefault();
                const storedHash = api.getStoredPinHash(selectedUserForPin.name, selectedUserForPin.id) || selectedUserForPin.pin;
                const normalizedInput = pinVerificationInput.trim().normalize('NFC');
                const result = await api.verifyPin(normalizedInput, storedHash, selectedUserForPin.name, selectedUserForPin.id);
                
                if (result.matches) {
                  try {
                    await onComplete({ name: selectedUserForPin.name, email: selectedUserForPin.email || '', pin: normalizedInput, isNew: false });
                    setSelectedUserForPin(null);
                    addToast(isEn ? 'Identity verified successfully!' : 'تم التحقق من الهوية بنجاح!', 'success');
                  } catch (loginErr) {
                    setPinVerificationError(loginErr?.message || (isEn ? 'Sign-in failed' : 'تعذر تسجيل الدخول'));
                  }
                } else {
                  const isDemoUser = selectedUserForPin.name === 'حمد (تجريبي)' || selectedUserForPin.name === 'Hamad (Demo)';
                  const errMsg = isDemoUser 
                    ? (isEn ? 'Incorrect PIN code. Try again or check demo instructions.' : 'كلمة المرور غير صحيحة. حاول مرة أخرى أو راجع تعليمات الحساب التجريبي.')
                    : (isEn ? 'Incorrect PIN code' : 'الرمز السري غير صحيح');
                  setPinVerificationError(errMsg);
                  addToast(errMsg, 'error');
                }
              }}>
                <input
                  type="password"
                  maxLength={6}
                  inputMode="numeric"
                  value={pinVerificationInput}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' || e.key === 'Delete') {
                      setPinVerificationError('');
                      return;
                    }
                    if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
                      const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                      if (pinVerificationInput.length >= 6 && !hasSelection) {
                        setPinVerificationError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                      }
                    }
                  }}
                  onChange={(e) => {
                    const normalized = String(e.target.value || '')
                      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
                      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
                    const raw = normalized.replace(/[^a-zA-Z0-9]/g, '');
                    if (raw.length > 6) {
                      setPinVerificationError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                    } else if (pinVerificationError && pinVerificationError.includes(isEn ? 'Maximum' : 'الحد الأقصى') && raw.length < 6) {
                      setPinVerificationError('');
                    }
                    setPinVerificationInput(raw.slice(0, 6));
                  }}
                  autoFocus
                  dir="ltr"
                  placeholder="••••"
                  style={{
                    width: '100%',
                    padding: '0.8rem',
                    fontSize: '1.5rem',
                    letterSpacing: '0.4rem',
                    textAlign: 'center',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    marginBottom: '1rem'
                  }}
                />
                
                {pinVerificationError && (
                  <p style={{ color: 'var(--accent-red)', fontSize: '0.825rem', margin: '-0.5rem 0 1rem 0' }}>
                    {pinVerificationError}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setSelectedUserForPin(null)} 
                    className="btn btn-secondary" 
                    style={{ flex: 1, borderRadius: '12px' }}
                  >
                    {isEn ? "Cancel" : "إلغاء"}
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{ flex: 1, borderRadius: '12px', background: 'var(--accent-primary)', color: 'var(--text-on-primary)', fontWeight: 'bold' }}
                  >
                    {isEn ? "Verify" : "تحقق وافتح"}
                  </button>
                </div>
                <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                  <button
                    type="button"
                    data-testid="profile-pin-forgot-btn"
                    onClick={() => {
                      const target = selectedUserForPin;
                      setSelectedUserForPin(null);
                      openForgotPinModal(target);
                    }}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline', minHeight: '44px', padding: '0.4rem 0.75rem' }}
                  >
                    {isEn ? 'Forgot PIN?' : 'نسيت الرمز السري؟'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Forgot PIN / Identity Recovery Modal (Q3) */}
        {showRecoveryModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? 'Reset Session PIN' : 'استعادة الرمز السري'}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(20, 18, 24, 0.85)',
              backdropFilter: 'blur(8px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div className="glass-panel animate-fade-in-up" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              maxWidth: '420px',
              width: '100%',
              padding: '2rem',
              boxShadow: 'var(--md-sys-elevation-4)',
              textAlign: 'center'
            }}>
              <div style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '56px', height: '56px', background: 'rgba(85, 214, 163, 0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-save)' }}>
                  <Mail size={26} />
                </div>
              </div>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
                {isEn ? 'Reset Session PIN' : 'استعادة الرمز السري'}
              </h3>

              {recoveryStage === 'verify' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setRecoveryModalError('');
                    const ident = (recoveryIdentifier || '').trim().normalize('NFC').toLowerCase();
                    const emailCand = (recoveryEmailInput || '').trim().normalize('NFC').toLowerCase();
                    if (!ident || !emailCand) {
                      setRecoveryModalError(isEn ? 'Please enter both your profile name and registered email.' : 'يرجى إدخال اسم الحساب والبريد الإلكتروني المسجل.');
                      return;
                    }
                    const usersStr = typeof window !== 'undefined' ? window.localStorage.getItem('finance_app_users_list') : null;
                    let allUsers = [];
                    try {
                      const parsed = JSON.parse(usersStr || '[]');
                      allUsers = Array.isArray(parsed) ? parsed : [];
                    } catch {
                      allUsers = [];
                    }
                    const matched = allUsers.find(
                      (u) =>
                        u &&
                        ((u.name || '').trim().normalize('NFC').toLowerCase() === ident ||
                          (u.email || '').trim().normalize('NFC').toLowerCase() === ident)
                    );
                    const registeredEmail = matched?.email ? String(matched.email).trim() : '';
                    if (!matched || !registeredEmail || registeredEmail === 'undefined' || registeredEmail === 'null') {
                      setRecoveryModalError(
                        isEn
                          ? 'No matching account with a registered email was found on this device.'
                          : 'لم يتم العثور على حساب مطابق مرتبط ببريد إلكتروني مسجل.'
                      );
                      return;
                    }
                    if (registeredEmail.normalize('NFC').toLowerCase() !== emailCand) {
                      setRecoveryModalError(isEn ? 'The email entered does not match the registered email.' : 'البريد الإلكتروني المدخل غير مطابق للبريد المسجل.');
                      return;
                    }
                    setRecoveryTargetUser(matched);
                    setRecoveryStage('reset');
                  }}
                >
                  <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                    {(() => {
                      const hint = maskRegisteredEmail(recoveryTargetUser?.email);
                      if (hint) {
                        return isEn
                          ? `Confirm your registered email (${hint}) to set a new PIN.`
                          : `يرجى تأكيد بريدك الإلكتروني المسجل (${hint}) لتعيين رمز سري جديد.`;
                      }
                      return isEn
                        ? 'Enter your profile name and registered email address to verify ownership.'
                        : 'أدخل اسم الحساب وبريدك الإلكتروني المسجل للتحقق من ملكية الحساب.';
                    })()}
                  </p>
                  <input
                    type="text"
                    className="input-field"
                    aria-label={isEn ? 'Profile Name' : 'اسم الحساب'}
                    placeholder={isEn ? 'Profile Name' : 'اسم الحساب'}
                    value={recoveryIdentifier}
                    onChange={(e) => { setRecoveryIdentifier(e.target.value); setRecoveryModalError(''); }}
                    style={{ width: '100%', marginBottom: '0.75rem', borderRadius: '12px' }}
                  />
                  <input
                    type="email"
                    dir="ltr"
                    className="input-field"
                    aria-label={isEn ? 'Registered Email' : 'البريد الإلكتروني المسجل'}
                    placeholder={isEn ? 'Registered Email' : 'البريد الإلكتروني المسجل'}
                    value={recoveryEmailInput}
                    onChange={(e) => { setRecoveryEmailInput(e.target.value); setRecoveryModalError(''); }}
                    style={{ width: '100%', marginBottom: '1rem', borderRadius: '12px' }}
                  />
                  {recoveryModalError && (
                    <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.825rem', margin: '-0.25rem 0 1rem 0' }}>
                      {recoveryModalError}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button type="button" onClick={() => setShowRecoveryModal(false)} className="btn btn-secondary" style={{ flex: 1, borderRadius: '12px' }}>
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1, borderRadius: '12px', fontWeight: 'bold' }}>
                      {isEn ? 'Verify Email' : 'تحقق من البريد'}
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (isRecovering) return;
                    const cleanPin = normalizePinDigits(recoveryNewPin);
                    if (cleanPin.length < 4 || cleanPin.length > 6) {
                      setRecoveryModalError(isEn ? 'PIN must be 4 to 6 numeric digits.' : 'الرمز السري يجب أن يتكون من 4 إلى 6 أرقام.');
                      return;
                    }
                    setIsRecovering(true);
                    setRecoveryModalError('');
                    try {
                      await api.updatePin(recoveryTargetUser.name, cleanPin);
                      if (refreshUsers) await refreshUsers();
                      setShowRecoveryModal(false);
                      addToast(isEn ? 'PIN updated successfully! Signing you in...' : 'تم تحديث الرمز السري بنجاح! جاري تسجيل الدخول...', 'success');
                      await onComplete({
                        name: recoveryTargetUser.name,
                        email: recoveryTargetUser.email || '',
                        pin: cleanPin,
                        isNew: false,
                      });
                    } catch (err) {
                      setRecoveryModalError(err?.message || (isEn ? 'Failed to update PIN.' : 'تعذر تحديث الرمز السري.'));
                    } finally {
                      setIsRecovering(false);
                    }
                  }}
                >
                  <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {isEn ? 'Enter your new 4 to 6-digit numeric PIN.' : 'أدخل الرمز السري الجديد المكون من 4 إلى 6 أرقام.'}
                  </p>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    dir="ltr"
                    aria-label={isEn ? 'New PIN' : 'الرمز السري الجديد'}
                    placeholder="••••"
                    value={recoveryNewPin}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' || e.key === 'Delete') {
                        setRecoveryModalError('');
                        return;
                      }
                      if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
                        const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                        if ((recoveryNewPin || '').length >= 6 && !hasSelection) {
                          setRecoveryModalError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                        }
                      }
                    }}
                    onChange={(e) => {
                      const nextPin = normalizePinDigits(e.target.value);
                      if (nextPin.length > 6) {
                        setRecoveryModalError(isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام');
                      } else if (recoveryModalError && nextPin.length < 6) {
                        setRecoveryModalError('');
                      }
                      setRecoveryNewPin(nextPin.slice(0, 6));
                    }}
                    style={{
                      width: '100%',
                      padding: '0.8rem',
                      fontSize: '1.5rem',
                      letterSpacing: '0.4rem',
                      textAlign: 'center',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      marginBottom: '1rem'
                    }}
                  />
                  {recoveryModalError && (
                    <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.825rem', margin: '-0.25rem 0 1rem 0' }}>
                      {recoveryModalError}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button type="button" onClick={() => setShowRecoveryModal(false)} className="btn btn-secondary" style={{ flex: 1, borderRadius: '12px' }}>
                      {isEn ? 'Cancel' : 'إلغاء'}
                    </button>
                    <button type="submit" disabled={isRecovering} className="btn btn-primary" style={{ flex: 1, borderRadius: '12px', fontWeight: 'bold' }}>
                      {isRecovering ? (isEn ? 'Saving...' : 'جاري الحفظ...') : (isEn ? 'Save & Sign In' : 'حفظ ودخول')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Admin Console Portal List Modal */}
        {showAdminModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? "Admin Console Portal" : "بوابة الإدارة والموظفين"}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(20, 18, 24, 0.85)',
              backdropFilter: 'blur(8px)',
              zIndex: 99999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div className="glass-panel animate-fade-in-up" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              maxWidth: '520px',
              width: '100%',
              maxHeight: '85vh',
              overflow: 'hidden',
              boxShadow: 'var(--md-sys-elevation-4)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              {/* Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--md-sys-color-surface-container-high)'
              }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <KeyRound size={18} color="var(--accent-gold, #cca43b)" />
                  {isEn ? "Admin Console Portal" : "بوابة الإدارة والموظفين"}
                </h3>
                <button 
                  onClick={() => setShowAdminModal(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
                <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  {isEn 
                    ? "Welcome to the Administration Portal. Enter your administrative credentials and designated security PIN to authenticate."
                    : "مرحباً بك في بوابة الإدارة والمشرفين. أدخل بياناتك الإدارية والرمز السري المخصص لك لتسجيل الدخول."}
                </p>

                <form onSubmit={handleAdminPortalLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
                      {isEn ? "Administrative Username / Email" : "اسم المستخدم الإداري أو البريد الإلكتروني"}
                    </label>
                    <input 
                      type="text"
                      id="admin-portal-username"
                      data-testid="admin-portal-username"
                      value={adminUsername}
                      onChange={(e) => { setAdminUsername(e.target.value); setAdminAuthError(''); }}
                      placeholder={isEn ? "Enter staff username" : "أدخل اسم المستخدم"}
                      style={{ 
                        width: '100%', 
                        padding: '0.85rem 1rem', 
                        borderRadius: '12px', 
                        border: '1px solid var(--border)', 
                        background: 'var(--bg-input)', 
                        color: 'var(--text-primary)', 
                        fontSize: '0.95rem' 
                      }}
                      autoComplete="username"
                    />
                  </div>

                  <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
                      {isEn ? "Security PIN" : "الرمز السري الإداري"}
                    </label>
                    <input 
                      type="password"
                      id="admin-portal-pin"
                      data-testid="admin-portal-pin"
                      maxLength={6}
                      inputMode="numeric"
                      value={adminPin}
                      onChange={(e) => { setAdminPin(normalizePinDigits(e.target.value).slice(0, 6)); setAdminAuthError(''); }}
                      placeholder="••••"
                      style={{ 
                        width: '100%', 
                        padding: '0.85rem 1rem', 
                        borderRadius: '12px', 
                        border: '1px solid var(--border)', 
                        background: 'var(--bg-input)', 
                        color: 'var(--text-primary)', 
                        fontSize: '1.25rem', 
                        textAlign: 'center', 
                        letterSpacing: '0.4em' 
                      }}
                      autoComplete="current-password"
                    />
                  </div>

                  {adminAuthError && (
                    <div role="alert" style={{ color: 'var(--danger, #ef4444)', fontSize: '0.85rem', textAlign: isEn ? 'left' : 'right' }}>
                      {adminAuthError}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button 
                      type="button" 
                      onClick={() => { setShowAdminModal(false); setAdminAuthError(''); }} 
                      className="btn btn-secondary" 
                      style={{ flex: 1, borderRadius: '12px' }}
                    >
                      {isEn ? "Cancel" : "إلغاء"}
                    </button>
                    <button 
                      type="submit" 
                      id="admin-portal-submit-btn"
                      data-testid="admin-portal-submit-btn"
                      className="btn btn-primary" 
                      disabled={isAdminSubmitting}
                      style={{ 
                        flex: 1.5, 
                        borderRadius: '12px', 
                        background: 'var(--accent-gold, #cca43b)', 
                        color: '#000', 
                        fontWeight: 'bold',
                        cursor: isAdminSubmitting ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {isAdminSubmitting ? (isEn ? "Verifying..." : "جاري التحقق...") : (isEn ? "Sign In" : "تسجيل الدخول")}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Platform Features Modal */}
        {showFeaturesModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 18, 24, 0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}>
            <div className="glass-panel animate-fade-in-up" style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              maxWidth: '520px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: 'var(--md-sys-elevation-4)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              {/* Modal Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--md-sys-color-surface-container-high)'
              }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} color="var(--accent-gold)" />
                  {isEn ? "Platform Features" : "مميزات المنصة"}
                </h3>
                <button 
                  onClick={() => setShowFeaturesModal(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: '1.5rem', maxHeight: '75vh', overflowY: 'auto', textAlign: isEn ? 'left' : 'right' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                  {isEn 
                    ? "Explore the advanced tools available in Hayat to organize, protect, and grow your financial future:" 
                    : "استكشف الأدوات المتقدمة المتاحة في منصة حياة لتنظيم وحماية وتنمية مستقبلك المالي:"}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Feature 1 */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                    <div style={{ padding: '8px', background: 'rgba(85, 214, 163, 0.1)', borderRadius: '10px', color: 'var(--accent-green)', flexShrink: 0 }}>
                      <Banknote size={18} />
                    </div>
                    <div style={{ textAlign: isEn ? 'left' : 'right', flex: 1 }}>
                      <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                        {isEn ? "Cashflow & Budgeting" : "إدارة التدفقات النقدية والميزانية"}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {isEn 
                          ? "Interactive income statements, dynamic expense graphs, and monthly/annual balance sheets."
                          : "بيان دخل تفاعلي، تحليل تفصيلي للمصاريف، ومتابعة سنوية وشهرية ذكية للادخار."}
                      </p>
                    </div>
                  </div>

                  {/* Feature 2 */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                    <div style={{ padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '10px', color: 'var(--accent-red)', flexShrink: 0 }}>
                      <ShieldCheck size={18} />
                    </div>
                    <div style={{ textAlign: isEn ? 'left' : 'right', flex: 1 }}>
                      <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                        {isEn ? "Debt & Protection Audit" : "مدمّر الديون وتدقيق الحماية"}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {isEn 
                          ? "Tailored debt snowball plans, bank comparisons, safety audits, and doc vaults."
                          : "خطط سداد مخصصة (مدمّر الديون)، تدقيق ومقارنة الحسابات المصرفية، وتنظيم الأوراق الهامة."}
                      </p>
                    </div>
                  </div>

                  {/* Feature 3 */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                    <div style={{ padding: '8px', background: 'rgba(246, 173, 85, 0.1)', borderRadius: '10px', color: 'var(--accent-make)', flexShrink: 0 }}>
                      <TrendingUp size={18} />
                    </div>
                    <div style={{ textAlign: isEn ? 'left' : 'right', flex: 1 }}>
                      <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                        {isEn ? "Investment & Portfolios" : "تنمية الاستثمارات والمحفظة"}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {isEn 
                          ? "Analyze stock valuations, REITs, bonds, and measure assets diversification to minimize risks."
                          : "تقييم القيمة العادلة للأسهم، سندات استثمارية، صناديق ريت العقارية، ونسب تنويع المحفظة."}
                      </p>
                    </div>
                  </div>

                  {/* Feature 4 */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                    <div style={{ padding: '8px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '10px', color: 'var(--accent-blue)', flexShrink: 0 }}>
                      <Sparkles size={18} />
                    </div>
                    <div style={{ textAlign: isEn ? 'left' : 'right', flex: 1 }}>
                      <h4 style={{ margin: '0 0 0.2rem 0', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                        {isEn ? "Smart Lab & Time Machine" : "المحاكاة والمحاكي المالي المستقبلي "}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {isEn 
                          ? "Simulate complex financial scenarios with Smart and see compounding growth or inflation effects."
                          : "محاكاة القرارات المالية عبر النظام الذكي، وتوقع نمو الثروة وتأثير التضخم عبر المحاكي المالي المستقبلي."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pricing / Plan Clarity */}
                  <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)', textAlign: isEn ? 'left' : 'right' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: 'var(--accent-gold)', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Sparkles size={16} />
                      {isEn ? "Hayat PRO is currently 100% FREE" : "باقة البرو مجانية بالكامل حالياً"}
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                      {isEn 
                        ? "As an early Beta user, you get lifetime access to all premium features (worth $15/month) absolutely free. No credit card required. Just create your free account to unlock."
                        : "كمستخدم مبكر في النسخة التجريبية، تحصل على وصول دائم لجميع مميزات البرو (بقيمة 15 دولار/شهرياً) مجاناً. لا توجد بطاقة ائتمانية مطلوبة. أنشئ حسابك المجاني للبدء."}
                    </p>
                  </div>
                </div>

              {/* Modal Footer */}
              <div style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid var(--border)',
                background: 'var(--md-sys-color-surface-container-high)',
                display: 'flex',
                justifyContent: 'flex-end'
              }}>
                <button 
                  onClick={() => setShowFeaturesModal(false)}
                  className="btn btn-secondary"
                  style={{ borderRadius: '12px', padding: '0.5rem 1.5rem' }}
                >
                  {isEn ? "Close" : "إغلاق"}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', background: 'var(--bg-main)' }}>
      <style>{`
        .split-container {
          display: flex;
          flex-direction: row;
          width: 100%;
          max-width: 1000px;
          min-height: 600px;
          background: var(--bg-card);
          border-radius: 30px;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        }
        .split-left {
          flex: 1;
          background: linear-gradient(135deg, #059669, #10b981);
          color: white;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 3rem 2rem;
          position: relative;
          text-align: center;
        }

        .split-right {
          flex: 1.2;
          padding: 3rem 4rem;
          display: flex;
          flex-direction: column;
          justify-content: center;
          background: var(--bg-card);
          position: relative;
          z-index: 2;
        }
        .soft-input {
          width: 100%;
          padding: 1rem 1.5rem;
          border-radius: 50px;
          border: none;
          background: rgba(16, 185, 129, 0.1);
          color: var(--text-primary);
          font-size: 0.95rem;
          margin-bottom: 1rem;
          transition: all 0.2s;
        }
        .soft-input:focus {
          outline: none;
          background: rgba(16, 185, 129, 0.15);
          box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.3);
        }
        .soft-input::placeholder {
          color: var(--text-secondary);
          opacity: 0.7;
        }
        .soft-btn {
          width: 100%;
          padding: 1rem;
          border-radius: 50px;
          border: none;
          background: #10b981;
          color: white;
          font-weight: bold;
          font-size: 1.05rem;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 0.5rem;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
        }
        .soft-btn:hover {
          background: #059669;
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(16, 185, 129, 0.3);
        }
        .soft-btn-outline {
          background: transparent;
          border: 2px solid rgba(255,255,255,0.8);
          color: white;
          box-shadow: none;
        }
        .soft-btn-outline:hover {
          background: white;
          color: #059669;
          transform: translateY(-2px);
        }
        
        @media (max-width: 768px) {
          .split-container {
            flex-direction: column !important;
            border-radius: 20px;
            min-height: auto;
          }
          .split-left {
            padding: 3rem 1.5rem;
          }
          .split-right {
            padding: 2rem 1.5rem;
          }
        }
      `}</style>

      {/* Top right buttons (Language/Theme) */}
      <header style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', left: '1.5rem', display: 'flex', justifyContent: 'space-between', zIndex: 10, pointerEvents: 'none' }}>
        <div style={{ display: 'flex', gap: '0.5rem', pointerEvents: 'auto' }}>
           {isTestEnv && (<span data-testid="test-environment-badge" data-test-env="true" style={{ backgroundColor: '#FDB931', border: '1px solid #B45309', color: '#111827', padding: '0.45rem 0.85rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center' }}>{isEn ? 'TEST / QA ENVIRONMENT' : 'بيئة اختبار معتمدة (QA / Test)'}</span>)}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', pointerEvents: 'auto' }}>
          <button type="button" aria-label={isEn ? "Toggle theme" : "تغيير المظهر"} tabIndex="0" onClick={toggleTheme} style={{ background: 'rgba(128,128,128,0.1)', backdropFilter: 'blur(4px)', border: '1px solid var(--border)', padding: '0.5rem 0.8rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)' }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" aria-label={isEn ? "Switch language to Arabic" : "تغيير اللغة إلى الإنجليزية"} tabIndex="0" onClick={toggleLanguage} style={{ background: 'rgba(128,128,128,0.1)', backdropFilter: 'blur(4px)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
               {isEn ? 'عربي' : 'English'}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="split-container animate-fade-in-up">
        
        {/* LEFT / COLORED PANEL */}
        <div className="split-left">
          <div style={{ width: '70px', height: '70px', background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem', color: '#059669', zIndex: 1, boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
               <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '2.5rem', zIndex: 1, letterSpacing: '1px' }}>
            {isEn ? "hayat finance" : "منصة حياة"}
          </h2>
          
          <h1 style={{ fontSize: '2.2rem', fontWeight: '800', marginBottom: '1rem', zIndex: 1, lineHeight: '1.2' }}>
            {mode === 'register' 
              ? (isEn ? "Welcome Back!" : "أهلاً بك مجدداً!")
              : (isEn ? "New Here?" : "مستخدم جديد؟")}
          </h1>
          <p style={{ fontSize: '0.95rem', opacity: 0.9, marginBottom: '2.5rem', maxWidth: '85%', lineHeight: '1.6', zIndex: 1 }}>
            {mode === 'register'
              ? (isEn 
                  ? "To keep connected with us please login with your personal info" 
                  : "للبقاء على اتصال معنا، يرجى تسجيل الدخول بمعلوماتك الشخصية")
              : (isEn 
                  ? "Sign up and discover a great amount of new opportunities to master your wealth!" 
                  : "سجل الآن واكتشف أدوات متقدمة للتحكم بثروتك وتنمية استثماراتك بذكاء!")}
          </p>
          <button 
            type="button"
            className="soft-btn soft-btn-outline" 
            style={{ maxWidth: '200px', zIndex: 1 }}
            onClick={() => { userInteractedRef.current = true; resetForm(); setMode(mode === 'register' ? (activeProfiles.length > 0 ? 'login' : 'manual-login') : 'register'); }}
          >
            {mode === 'register' ? (isEn ? "SIGN IN" : "تسجيل الدخول") : (isEn ? "SIGN UP" : "إنشاء حساب")}
          </button>

          <div style={{ position: 'absolute', bottom: '1.5rem', fontSize: '0.7rem', opacity: 0.8, zIndex: 1, letterSpacing: '1px' }}>
            {isEn ? "POWERED BY HAYAT | SECURE PLATFORM" : "تطوير منصة حياة | بيئة مالية آمنة"}
          </div>
        </div>

        {/* RIGHT / FORM PANEL */}
        <div className="split-right" style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#059669', fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.25rem' }}>
            {mode === 'register' 
              ? (isEn ? "create account" : "حساب جديد")
              : (isEn ? "welcome" : "مرحباً")}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
            {mode === 'register'
              ? (isEn ? "Join us and master your wealth" : "انضم إلينا وابدأ بتنمية ثروتك")
              : (isEn ? "Login in to your account to continue" : "قم بتسجيل الدخول للمتابعة")}
          </p>

          {/* ACTIVE PROFILES LIST (Only show in login mode) */}
          {(mode === 'login' || mode === 'manual-login') && activeProfiles.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', padding: '0.5rem 0 1rem 0', justifyContent: 'center', marginBottom: '1rem', maxWidth: '100%' }}>
              {activeProfiles.map(u => {
                 const isDemo = u.name === 'حمد (تجريبي)' || u.name === 'Hamad (Demo)';
                 return (
                    <div 
                      key={u.name} 
                      onClick={() => handleLogin(u.name)} 
                      style={{ 
                        padding: '0.5rem 1rem', 
                        background: isDemo ? 'rgba(204,164,59,0.1)' : 'rgba(16,185,129,0.1)', 
                        borderRadius: '20px', 
                        cursor: 'pointer', 
                        border: `1px solid ${isDemo ? 'rgba(204,164,59,0.3)' : 'rgba(16,185,129,0.3)'}`, 
                        color: 'var(--text-primary)', 
                        whiteSpace: 'nowrap', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px',
                        transition: 'transform 0.1s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                      onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                    >
                      <User size={14} color={isDemo ? '#cca43b' : '#10b981'} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>{u.name}</span>
                    </div>
                 );
              })}
            </div>
          )}

          {/* FORM */}
          {mode === 'register' ? (
            <form onSubmit={handleSubmit} onFocusCapture={() => { userInteractedRef.current = true; }} noValidate style={{ width: '100%', maxWidth: '350px', margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    name="firstName"
                    required
                    autoComplete="given-name"
                    aria-label={isEn ? "First Name" : "الاسم الأول"}
                    aria-invalid={Boolean(errors.firstName)}
                    placeholder={isEn ? "First Name" : "الاسم الأول"}
                    className="soft-input"
                    value={firstName}
                    onChange={(e) => { 
                      setFirstName(e.target.value); 
                      if (errors.firstName) setErrors({ ...errors, firstName: '' }); 
                      if (submitError) setSubmitError('');
                    }}
                  />
                  {errors.firstName && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.firstName}</p>}
                </div>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    name="lastName"
                    required
                    autoComplete="family-name"
                    aria-label={isEn ? "Last Name" : "الاسم الأخير"}
                    aria-invalid={Boolean(errors.lastName)}
                    placeholder={isEn ? "Last Name" : "الاسم الأخير"}
                    className="soft-input"
                    value={lastName}
                    onChange={(e) => { 
                      setLastName(e.target.value); 
                      if (errors.lastName) setErrors({ ...errors, lastName: '' }); 
                      if (submitError) setSubmitError('');
                    }}
                  />
                  {errors.lastName && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.lastName}</p>}
                </div>
              </div>
              
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                aria-label={isEn ? "Email" : "البريد الإلكتروني"}
                aria-invalid={Boolean(errors.email)}
                placeholder={isEn ? "Email" : "البريد الإلكتروني"}
                className="soft-input"
                value={email}
                onChange={(e) => { 
                  setEmail(e.target.value); 
                  if (errors.email) setErrors({ ...errors, email: '' }); 
                  if (submitError) setSubmitError('');
                }}
                dir="ltr"
              />
              {errors.email && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.email}</p>}

              <input
                type="password"
                name="pin"
                inputMode="numeric"
                aria-label={isEn ? "Session PIN (Optional, 4-6 digits)" : "الرمز السري لحماية الحساب (اختياري، 4-6 أرقام)"}
                aria-invalid={Boolean(errors.pin)}
                placeholder={isEn ? "Session PIN (Optional, 4-6 digits)" : "الرمز السري لحماية الحساب (اختياري، 4-6 أرقام)"}
                className="soft-input"
                value={pin}
                maxLength={6}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' || e.key === 'Delete') {
                    if (errors.pin) setErrors({ ...errors, pin: '' });
                    return;
                  }
                  if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
                    const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                    if ((pin || '').length >= 6 && !hasSelection) {
                      setErrors({ ...errors, pin: isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام' });
                    }
                  }
                }}
                onChange={(e) => {
                  const val = normalizePinDigits(e.target.value);
                  if (val.length > 6) {
                    setErrors({ ...errors, pin: isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام' });
                  } else {
                    if (errors.pin && errors.pin.includes(isEn ? 'Maximum' : 'الحد الأقصى') && val.length < 6) {
                      setErrors({ ...errors, pin: '' });
                    }
                  }
                  setPin(val.slice(0, 6));
                  if (submitError) setSubmitError('');
                }}
                dir="ltr"
                autoComplete="new-password"
              />
              {errors.pin && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.pin}</p>}

              {submitError && (
                <div 
                  role="alert" 
                  style={{ 
                    color: 'var(--accent-red)', 
                    background: 'rgba(239, 68, 68, 0.08)', 
                    border: '1px solid var(--accent-red)', 
                    padding: '0.6rem 0.8rem', 
                    borderRadius: '8px', 
                    fontSize: '0.8rem', 
                    marginBottom: '0.75rem', 
                    textAlign: isEn ? 'left' : 'right' 
                  }}
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                id="save-profile-btn"
                data-testid="save-profile-btn"
                className="soft-btn"
                disabled={isSubmitting}
                style={{
                  maxWidth: '240px',
                  margin: '1rem auto 0 auto',
                  display: 'block',
                  opacity: isSubmitting ? 0.7 : 1,
                  cursor: isSubmitting ? 'not-allowed' : 'pointer'
                }}
              >
                {isSubmitting
                  ? (isEn ? "Saving..." : "جاري الحفظ...")
                  : (isEn ? "Save Profile" : "حفظ ملفي الشخصي")}
              </button>
            </form>
          ) : (
            <form onSubmit={handleManualLoginSubmit} onFocusCapture={() => { userInteractedRef.current = true; }} noValidate style={{ width: '100%', maxWidth: '350px', margin: '0 auto' }}>
              <input
                type="text"
                name="username"
                required
                autoComplete="username"
                aria-label={isEn ? "Username / Profile Name" : "اسم المستخدم"}
                aria-invalid={Boolean(errors.name)}
                placeholder={isEn ? "Username / Profile Name" : "اسم المستخدم"}
                className="soft-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({ ...errors, name: '' });
                  if (submitError) setSubmitError('');
                }}
              />
              {errors.name && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.name}</p>}

              <input
                type="password"
                name="pin"
                autoComplete="current-password"
                inputMode="numeric"
                aria-label={isEn ? "Session PIN (If Enabled)" : "الرمز السري (إن وجد)"}
                aria-invalid={Boolean(errors.pin)}
                placeholder={isEn ? "Session PIN (If Enabled)" : "الرمز السري (إن وجد)"}
                className="soft-input"
                value={pin}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' || e.key === 'Delete') {
                    if (errors.pin) setErrors({ ...errors, pin: '' });
                    return;
                  }
                  if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
                    const hasSelection = e.target.selectionStart !== e.target.selectionEnd;
                    if ((pin || '').length >= 6 && !hasSelection) {
                      setErrors({ ...errors, pin: isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام' });
                    }
                  }
                }}
                onChange={(e) => {
                  const val = normalizePinDigits(e.target.value);
                  if (val.length > 6) {
                    setErrors({ ...errors, pin: isEn ? 'Maximum PIN length is 6 digits' : 'الحد الأقصى للرمز السري هو 6 أرقام' });
                  } else {
                    if (errors.pin && errors.pin.includes(isEn ? 'Maximum' : 'الحد الأقصى') && val.length < 6) {
                      setErrors({ ...errors, pin: '' });
                    }
                  }
                  setPin(val.slice(0, 6));
                  if (submitError) setSubmitError('');
                }}
                maxLength={6}
                dir="ltr"
              />
              {errors.pin && <p role="alert" style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.pin}</p>}

              {submitError && (
                <div
                  role="alert"
                  style={{
                    color: 'var(--accent-red)',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid var(--accent-red)',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    marginBottom: '0.75rem',
                    textAlign: isEn ? 'left' : 'right'
                  }}
                >
                  {submitError}
                </div>
              )}

              <div style={{ textAlign: isEn ? 'right' : 'left', marginBottom: '1.5rem', marginTop: '-0.25rem' }}>
                <button
                  type="button"
                  data-testid="forgot-pin-btn"
                  onClick={() => openForgotPinModal(null)}
                  style={{ background: 'transparent', border: 'none', padding: '0.25rem 0', fontSize: '0.75rem', color: 'var(--text-secondary)', cursor: 'pointer', opacity: 0.9, textDecoration: 'underline', minHeight: '44px' }}
                >
                  {isEn ? "Forgot your password?" : "هل نسيت الرمز السري؟"}
                </button>
              </div>
              
              <button
                type="submit"
                id="manual-login-btn"
                data-testid="manual-login-btn"
                className="soft-btn"
                disabled={isSubmitting}
                style={{ maxWidth: '200px', margin: '0 auto', display: 'block', opacity: isSubmitting ? 0.7 : 1 }}
              >
                {isEn ? "LOG IN" : "تسجيل الدخول"}
              </button>
            </form>
          )}

          {/* Social Logins & Footer Links */}
          <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button type="button" aria-label={isEn ? "Continue with Google" : "المتابعة باستخدام قوقل"} onClick={handleGoogleAuth} style={{ minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--md-sys-elevation-1)', transition: 'transform 0.2s' }} onMouseOver={(e) => e.currentTarget.style.transform='scale(1.1)'} onMouseOut={(e) => e.currentTarget.style.transform='scale(1)'}>
                <GoogleIcon />
              </button>
              <button type="button" aria-label={isEn ? "Continue with Apple" : "المتابعة باستخدام أبل"} onClick={handleAppleAuth} style={{ minWidth: '44px', minHeight: '44px', width: '44px', height: '44px', padding: '10px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--md-sys-elevation-1)', transition: 'transform 0.2s' }} onMouseOver={(e) => e.currentTarget.style.transform='scale(1.1)'} onMouseOut={(e) => e.currentTarget.style.transform='scale(1)'}>
                <AppleIcon />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <button type="button" data-testid="try-demo-btn" onClick={() => onDemoSelect()} style={{ background: 'transparent', border: 'none', color: '#10b981', cursor: 'pointer', fontWeight: 'bold', minHeight: '44px', minWidth: '44px', padding: '0.5rem 0.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Sparkles size={12} style={{ marginInlineEnd: '4px' }} />
                {isEn ? "Try Demo" : "الجولة التجريبية"}
              </button>
              <button 
                type="button"
                id="admin-portal-link"
                data-testid="admin-portal-link"
                onClick={() => { setAdminAuthError(''); setShowAdminModal(true); }} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', minHeight: '44px', minWidth: '44px', padding: '0.5rem 0.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ShieldAlert size={12} style={{ marginInlineEnd: '4px' }} />
                {isEn ? "Admin Portal" : "بوابة الإدارة"}
              </button>
              <button type="button" onClick={() => setShowSupportModal(true)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', minHeight: '44px', minWidth: '44px', padding: '0.5rem 0.75rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <MessageSquare size={12} style={{ marginInlineEnd: '4px' }} />
                {isEn ? "Support" : "الدعم الفني"}
              </button>
            </div>
          </div>

        </div>
      </div>
      
      {renderModals()}
    </main>
  );
}
