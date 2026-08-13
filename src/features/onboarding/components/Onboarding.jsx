import { useState } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { api } from '@/shared/api/api';
import { getDemoData } from '@/shared/lib/context/FinanceContext';
import { Sun, Moon, User, PlusCircle, Sparkles, Banknote, ShieldAlert, TrendingUp, MessageSquare, Mail, Phone, X, ShieldCheck, Lock, KeyRound, Trash2, ArrowRight } from 'lucide-react';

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

export default function Onboarding({ onComplete, onDemoSelect }) {
  const { lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { users, refreshUsers } = useAuth();
  const { addToast } = useToast();
  const isEn = lang === 'en';

  const activeProfiles = users ? users.filter(u => !u.hideFromLogin && !['superadmin', 'admin', 'employee'].includes(u.role) && u.name !== 'حمد (تجريبي)' && u.name !== 'Hamad (Demo)') : [];

  const [name, setName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState({ name: '', firstName: '', lastName: '', email: '', pin: '' });
  const [mode, setMode] = useState('landing');
  const [prevUsers, setPrevUsers] = useState(null);

  if (users !== prevUsers) {
    setPrevUsers(users);
    if (users) {
      setMode(activeProfiles.length > 0 ? 'login' : 'register');
    }
  }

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

  const [selectedUserForPin, setSelectedUserForPin] = useState(null);
  const [pinVerificationInput, setPinVerificationInput] = useState('');
  const [pinVerificationError, setPinVerificationError] = useState('');

  const resetForm = () => {
    setName('');
    setEmail('');
    setPin('');
    setErrors({ name: '', email: '', pin: '' });
  };


  // --- Social Auth Infrastructure & Placeholders ---
  const handleGoogleAuth = async () => {
    try {
      const gName = isEn ? "Sara (Google)" : "سارة (جوجل)";
      let user;
      try {
        user = await api.login(gName);
      } catch {
        await api.register(gName, "sara.google@example.com", "0000");
        user = await api.login(gName);
      }
      addToast(isEn ? "Successfully authenticated with Google!" : "تم تسجيل الدخول بحساب قوقل بنجاح!", "success");
      onComplete(user);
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
        await api.register(aName, "ahmad.apple@example.com", "0000");
        user = await api.login(aName);
      }
      addToast(isEn ? "Successfully authenticated with Apple!" : "تم تسجيل الدخول بحساب أبل بنجاح!", "success");
      onComplete(user);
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const nameRegex = /^[\p{L}\s]+$/u;
    let newErrors = { firstName: '', lastName: '', email: '', pin: '' };
    let hasError = false;
    
    if (!firstName.trim()) {
      newErrors.firstName = isEn ? 'Please enter your first name.' : 'يرجى إدخال اسمك الأول.';
      hasError = true;
    } else if (!nameRegex.test(firstName.trim())) {
      newErrors.firstName = isEn ? 'First name can only contain letters.' : 'الاسم الأول يجب أن يحتوي على أحرف فقط.';
      hasError = true;
    }

    if (!lastName.trim()) {
      newErrors.lastName = isEn ? 'Please enter your last name.' : 'يرجى إدخال اسمك الأخير.';
      hasError = true;
    } else if (!nameRegex.test(lastName.trim())) {
      newErrors.lastName = isEn ? 'Last name can only contain letters.' : 'الاسم الأخير يجب أن يحتوي على أحرف فقط.';
      hasError = true;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    if (fullName.length > 50) {
      newErrors.lastName = isEn ? 'Full name is too long (maximum 50 characters).' : 'الاسم بالكامل طويل جداً (الحد الأقصى 50 حرفاً).';
      hasError = true;
    }

    if (!email || !email.trim() || !email.includes('@') || !email.includes('.')) {
      newErrors.email = isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.';
      hasError = true;
    }
    
    if (!hasError) {
      onComplete({ name: fullName, email: email.trim(), pin: pin.trim(), isNew: true });
    }
  };

  const handleManualLoginSubmit = async (e) => {
    e.preventDefault();
    let newErrors = { name: '', email: '', pin: '' };
    let hasError = false;

    const isDemoInput = name.trim().toLowerCase() === 'user';

    if (!name.trim()) {
      newErrors.name = isEn ? 'Please enter your username.' : 'يرجى إدخال اسم المستخدم.';
      hasError = true;
    }
    
    if (!isDemoInput) {
      if (!email.trim() || !email.includes('@') || !email.includes('.')) {
        newErrors.email = isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.';
        hasError = true;
      }
      
      if (pin && (pin.trim().length < 4 || pin.trim().length > 5 || !/^[a-zA-Z0-9]{4,5}$/.test(pin))) {
        newErrors.pin = isEn ? 'PIN/Code must be 4 or 5 characters (letters & numbers allowed).' : 'الرمز يجب أن يتكون من 4 أو 5 خانات (أرقام وحروف).';
        hasError = true;
      }
    } else {
      if (email.trim() !== '1234') {
        newErrors.email = isEn ? 'Incorrect password. Try again or review the demo account instructions.' : 'كلمة المرور غير صحيحة. حاول مرة أخرى أو راجع تعليمات الحساب التجريبي.';
        hasError = true;
      }
    }

    setErrors(newErrors);

    if (!hasError) {
      try {
        const usersStr = window.localStorage.getItem('finance_app_users_list');
        const allUsers = usersStr ? JSON.parse(usersStr) : [];
        let matchedUser = allUsers.find(u => u.name.toLowerCase() === name.trim().toLowerCase());
        
        if (isDemoInput) {
          const demoData = getDemoData(lang);
          const demoUserObj = { name: 'user', email: 'user@hayat.com', pin: '1234', role: 'user', status: 'active', disabledModules: {} };
          if (!matchedUser) {
            allUsers.push(demoUserObj);
            matchedUser = demoUserObj;
          } else {
            matchedUser.role = 'user';
            matchedUser.pin = '1234';
          }
          window.localStorage.setItem('finance_app_users_list', JSON.stringify(allUsers));
          window.localStorage.setItem(`finance_app_data_user`, JSON.stringify(demoData));
          window.localStorage.setItem(`finance_app_navMode_user`, JSON.stringify('sidebar'));
        }

        if (!matchedUser) {
          addToast(isEn ? 'User not found' : 'المستخدم غير موجود', 'error');
          return;
        }
        
        if (!isDemoInput && matchedUser.email !== email.trim()) {
          addToast(isEn ? 'Incorrect Email' : 'البريد الإلكتروني غير صحيح', 'error');
          return;
        }

        const financialData = await api.getFinancialData(matchedUser.name);
        const requireSessionPin = financialData?.settings?.requireSessionPin ?? false;

        if (!isDemoInput && requireSessionPin && matchedUser.pin !== pin.trim()) {
          addToast(isEn ? 'Incorrect PIN' : 'الرمز السري غير صحيح', 'error');
          return;
        }

        if (matchedUser.status === 'suspended') {
          addToast(isEn ? 'This account has been suspended by the administration.' : 'هذا الحساب موقوف من قبل الإدارة.', 'error');
          return;
        }

        if (matchedUser.hideFromLogin) {
          matchedUser.hideFromLogin = false;
          window.localStorage.setItem('finance_app_users_list', JSON.stringify(allUsers));
          if (refreshUsers) {
            await refreshUsers();
          }
        }

        onComplete({ name: matchedUser.name, email: matchedUser.email || '', isNew: false });
        addToast(isEn ? 'Logged in successfully' : 'تم تسجيل الدخول بنجاح', 'success');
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
              } catch(e) {}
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
              } catch(e) {}
              sanitizedErr.response = { ...err.response, data: safeData };
            }
            
            console.error('Login failed. Request config:', sanitizedErr.config?.data || 'redacted');
          } else {
            console.error('Login failed.', err);
          }
        } catch (sanitizeError) {
          console.error('Login failed. (Error sanitized)');
        }
        
        if (window._mockSentry) {
           window._mockSentry.captureException(sanitizedErr, { extra: { action: 'login' } });
        }
        addToast(isEn ? 'Login failed' : 'فشل تسجيل الدخول', 'error');
      }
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
    
    const isDemo = userName === 'حمد (تجريبي)' || userName === 'Hamad (Demo)' || userName.toLowerCase().includes('demo') || userName.includes('تجريب') || userName.toLowerCase() === 'user';
    if (isDemo) {
      onComplete({ name: userObj.name, email: userObj.email || '', isNew: false });
      return;
    }
    
    try {
      const financialData = await api.getFinancialData(userObj.name);
      const requireSessionPin = financialData?.settings?.requireSessionPin ?? false;
      
      if (requireSessionPin) {
        setSelectedUserForPin(userObj);
        setPinVerificationInput('');
        setPinVerificationError('');
      } else {
        onComplete({ name: userObj.name, email: userObj.email || '', isNew: false });
      }
    } catch (err) {
      console.error('Failed to get settings for user:', err);
      // Fallback to no pin as per new default
      onComplete({ name: userObj.name, email: userObj.email || '', isNew: false });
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
          onClick={() => {
            setSupportSuccess(false);
            setSupportName('');
            setSupportContact('');
            setSupportMsg('');
            setShowSupportModal(true);
          }} 
          style={{ 
            background: 'rgba(59, 130, 246, 0.04)', 
            border: '1px solid rgba(59, 130, 246, 0.2)', 
            color: 'var(--accent-primary)', 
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
          <MessageSquare size={12} />
          {isEn ? "Support" : "الدعم والتواصل"}
        </button>
        <button 
          type="button"
          onClick={onDemoSelect} 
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
        <button 
          type="button"
          onClick={() => setShowFeaturesModal(true)} 
          style={{ 
            background: 'rgba(0, 106, 108, 0.04)', 
            border: '1px solid rgba(0, 106, 108, 0.2)', 
            color: 'var(--accent-teal, #006a6c)', 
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
          {isEn ? "Features" : "مميزات الموقع"}
        </button>
        <button 
          type="button"
          onClick={() => {
            setShowAdminModal(true);
          }} 
          style={{ 
            background: 'rgba(204, 164, 59, 0.04)', 
            border: '1px solid rgba(204, 164, 59, 0.2)', 
            color: 'var(--accent-gold, #cca43b)', 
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
          <KeyRound size={12} />
          {isEn ? "Admin Console" : "بوابة الإدارة"}
        </button>
      </div>
    );
  };

  const renderModals = () => {
    return (
      <>
        {/* Support Modal */}
        {showSupportModal && (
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
                if (pinVerificationInput === selectedUserForPin.pin) {
                  onComplete({ name: selectedUserForPin.name, email: selectedUserForPin.email || '', isNew: false });
                  setSelectedUserForPin(null);
                  addToast(isEn ? 'Identity verified successfully!' : 'تم التحقق من الهوية بنجاح!', 'success');
                } else {
                  setPinVerificationError(isEn ? 'Incorrect PIN code' : 'الرمز السري غير صحيح');
                  addToast(isEn ? 'Incorrect PIN code' : 'الرمز السري غير صحيح', 'error');
                }
              }}>
                <input
                  type="password"
                  maxLength={5}
                  value={pinVerificationInput}
                  onChange={(e) => {
                    setPinVerificationInput(e.target.value.replace(/[^a-zA-Z0-9]/g, ''));
                    setPinVerificationError('');
                  }}
                  autoFocus
                  dir="ltr"
                  placeholder="•••••"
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
              </form>
            </div>
          </div>
        )}

        {/* Admin Console Portal List Modal */}
        {showAdminModal && (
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
                    ? "Welcome to the Administration Portal. Select a staff profile below to log in directly. For manual login, use the username with PIN \"1234\"."
                    : "مرحباً بك في بوابة الإدارة والمشرفين. اضغط على أي حساب للدخول مباشرة، أو سجل الدخول يدوياً برمز المرور الموحد \"1234\"."}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 'bold', textAlign: isEn ? 'left' : 'right' }}>
                    {isEn ? "Select Administrative Account:" : "الملفات الإدارية المتوفرة:"}
                  </h4>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '250px', overflowY: 'auto', padding: '2px' }}>
                    {users.filter(u => ['superadmin', 'admin', 'employee'].includes(u.role)).length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', border: '1px dashed var(--border)', borderRadius: '12px', color: 'var(--text-muted)' }}>
                        {isEn ? "No staff profiles exist. General Manager must seed initial staff." : "لا توجد أي حسابات إدارية. يجب على المدير العام إنشاء الحساب الأول."}
                      </div>
                    ) : (
                      users.filter(u => ['superadmin', 'admin', 'employee'].includes(u.role)).map(u => (
                        <div 
                          key={u.name} 
                          onClick={() => {
                            setShowAdminModal(false);
                            handleLogin(u.name);
                          }}
                          style={{
                            padding: '0.85rem 1rem',
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--border)',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            transition: 'all 0.2s'
                          }}
                          className="hover-card-highlight"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ padding: '6px', background: 'rgba(204, 164, 59, 0.1)', borderRadius: '50%', color: 'var(--accent-gold, #cca43b)' }}>
                              <User size={16} />
                            </div>
                            <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                              <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{u.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {u.email} {isEn ? `| PIN: ${u.pin || '1234'}` : `| الرمز: ${u.pin || '1234'}`}
                              </div>
                            </div>
                          </div>
                          <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '100px', background: 'rgba(204, 164, 59, 0.15)', color: 'var(--accent-gold, #cca43b)', fontWeight: 'bold' }}>
                            {u.role === 'superadmin' ? (isEn ? 'Super Admin' : 'مدير عام') : u.role === 'admin' ? (isEn ? 'Admin' : 'مدير') : (isEn ? 'Employee' : 'موظف')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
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
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', flexDirection: 'column' }}>
        <header style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
          <button tabIndex="0" aria-label={isEn ? "Toggle Theme" : "تبديل المظهر"} onClick={toggleTheme} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.5rem 0.8rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '1rem' }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button tabIndex="0" aria-label={isEn ? "Toggle Language" : "تغيير اللغة"} onClick={toggleLanguage} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
               {isEn ? 'عربي' : 'English'}
          </button>
        </header>
        <div className="glass-panel animate-fade-in-up" style={{ padding: '2rem', maxWidth: '600px', width: '100%', textAlign: 'center', background: 'var(--bg-card)' }}>
          <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <div style={{ 
              width: '80px', height: '80px', 
              background: 'linear-gradient(135deg, var(--accent-save), #059669)', 
              borderRadius: '24px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 20px rgba(52, 211, 153, 0.25)',
              transform: 'rotate(-5deg)'
            }}>
               <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                 <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
               </svg>
            </div>
          </div>
          
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.3rem 0.75rem', background: 'rgba(52, 211, 153, 0.1)', borderRadius: '20px', color: 'var(--accent-green)', fontWeight: '600', fontSize: '0.75rem' }}>
                <ShieldCheck size={14} />
                {isEn ? "Bank-Grade Security" : "أمان بمستوى بنكي"}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.3rem 0.75rem', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '20px', color: 'var(--accent-blue)', fontWeight: '600', fontSize: '0.75rem' }}>
                <Lock size={14} />
                {isEn ? "100% Data Privacy" : "خصوصية بيانات 100%"}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0.3rem 0.75rem', background: 'rgba(204, 164, 59, 0.1)', borderRadius: '20px', color: 'var(--accent-gold)', fontWeight: '600', fontSize: '0.75rem' }}>
                <Sparkles size={14} />
                {isEn ? "Free PRO Beta" : "برو مجاني (نسخة تجريبية)"}
              </div>
            </div>
            
            <h1 style={{ marginBottom: '1rem', color: 'var(--text-primary)', fontSize: '1.85rem', fontWeight: '800', lineHeight: '1.3' }}>
               {isEn ? (mode === 'login' ? 'Welcome Back to Hayat' : 'Master Your Wealth, Secure Your Future') : (mode === 'login' ? 'أهلاً بك مجدداً في حياة' : 'تحكم بثروتك، وأمّن مستقبلك المالي')}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.6', maxWidth: '500px', margin: '0 auto' }}>
               {isEn ? "Join thousands tracking budgets, auditing protection, and intelligently growing investments. Create your free account today." : "انضم للآلاف في تتبع الميزانية، حماية الأصول، وتنمية الاستثمارات بذكاء. أنشئ حسابك المجاني اليوم."}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
              <button 
                onClick={() => setShowFeaturesModal(true)}
                style={{ background: 'transparent', border: '1px solid var(--accent-gold)', color: 'var(--accent-gold)', padding: '0.5rem 1rem', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Sparkles size={16} /> {isEn ? "Why Go PRO?" : "لماذا الترقية للبرو؟"}
              </button>
            </div>
          </div>

          {mode === 'login' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <button onClick={() => setMode('register')} className="btn btn-primary" style={{ padding: '0.85rem', width: '100%', fontSize: '1.05rem', fontWeight: 'bold' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Mail size={20} /> {isEn ? "Continue with Email" : "المتابعة عبر البريد الإلكتروني"}</span>
              </button>
              
              {renderSocialLogin()}

              <div style={{ height: '1px', background: 'var(--border)', margin: '0.5rem 0' }}></div>

              <div style={{ textAlign: isEn ? 'left' : 'right', marginBottom: '1rem' }}>
                <p style={{ marginBottom: '0.5rem', fontWeight: '500', color: 'var(--text-primary)' }}>
                  {isEn ? "Or select an existing profile:" : "أو اختر ملفك المحلي:"}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {activeProfiles.map(u => {
                    const isDemo = u.name === 'حمد (تجريبي)' || u.name === 'Hamad (Demo)';
                    return (
                      <div key={u.name} style={{ display: 'flex', gap: '0.5rem', width: '100%', alignItems: 'stretch' }}>
                        <div 
                          onClick={() => handleLogin(u.name)} 
                          className="hover-card-highlight" 
                          style={{ 
                            padding: '0.75rem 1.25rem', 
                            flex: 1, 
                            background: 'var(--bg-panel)', 
                            border: '1px solid var(--border)',
                            borderRadius: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            cursor: 'pointer',
                            flexDirection: isEn ? 'row' : 'row-reverse'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexDirection: isEn ? 'row' : 'row-reverse' }}>
                            <div style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '50%',
                              background: isDemo ? 'rgba(204, 164, 59, 0.12)' : 'rgba(85, 214, 163, 0.12)',
                              color: isDemo ? 'var(--accent-gold, #cca43b)' : 'var(--accent-green, #10b981)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                              fontSize: '1rem',
                              flexShrink: 0
                            }}>
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                              <div style={{ fontSize: '0.925rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{u.name}</div>
                              <div style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{u.email || (isEn ? 'Local Profile' : 'ملف محلي')}</div>
                            </div>
                          </div>
                          {isDemo && (
                            <span style={{
                              fontSize: '0.625rem',
                              padding: '2px 8px',
                              borderRadius: '100px',
                              background: 'rgba(204, 164, 59, 0.15)',
                              color: 'var(--accent-gold, #cca43b)',
                              fontWeight: 'bold'
                            }}>
                              {isEn ? 'DEMO' : 'تجريبي'}
                            </span>
                          )}
                        </div>
                        {!isDemo && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              const confirmMsg = isEn 
                                ? `Are you sure you want to remove profile "${u.name}" from this screen? Your financial data will remain intact, but you will need to enter your email and PIN to restore it later.` 
                                : `هل أنت متأكد من إزالة الملف الشخصي "${u.name}" من هذه الشاشة؟ ستظل بياناتك المالية محفوظة، ولكن سيتعين عليك إدخال البريد الإلكتروني والرمز السري لاستعادتها لاحقاً.`;
                              if (window.confirm(confirmMsg)) {
                                await api.deleteUser('UserSelf', u.name, true);
                                if (refreshUsers) {
                                  await refreshUsers();
                                }
                                addToast(isEn ? 'Profile removed' : 'تم إزالة الملف الشخصي', 'success');
                              }
                            }}
                            className="btn"
                            style={{
                              padding: 0,
                              width: '48px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderColor: 'rgba(239, 68, 68, 0.4)',
                              color: '#ef4444',
                              background: 'rgba(239, 68, 68, 0.06)',
                              border: '1px solid rgba(239, 68, 68, 0.15)',
                              borderRadius: '16px',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              flexShrink: 0
                            }}
                            title={isEn ? "Delete Profile" : "حذف الملف الشخصي"}
                            aria-label={isEn ? "Delete Profile" : "حذف الملف الشخصي"}
                            onMouseOver={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                              e.currentTarget.style.borderColor = '#ef4444';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.06)';
                              e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.15)';
                            }}
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <button 
                onClick={() => {
                  setName('');
                  setFirstName('');
                  setLastName('');
                  setEmail('');
                  setPin('');
                  setErrors({ name: '', firstName: '', lastName: '', email: '', pin: '' });
                  setMode('manual-login');
                }} 
                className="btn btn-secondary" 
                style={{ 
                  padding: '0.85rem', 
                  width: '100%', 
                  borderColor: 'var(--accent-primary)', 
                  color: 'var(--accent-primary)', 
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <KeyRound size={18} /> {isEn ? "Log In to Existing Profile" : "تسجيل الدخول لحساب موجود"}
              </button>
            </div>
          ) : mode === 'register' ? (
            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
              <div style={{ display: 'flex', gap: '1rem', textAlign: isEn ? 'left' : 'right' }}>
                <div style={{ flex: 1 }}>
                  <label htmlFor="firstName" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {isEn ? "First Name" : "الاسم الأول"}
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    className="input-field"
                    placeholder={isEn ? "Ahmed" : "أحمد"}
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if(errors.firstName) setErrors({...errors, firstName: ''});
                    }}
                    dir={isEn ? 'ltr' : 'rtl'}
                    autoComplete="given-name"
                    maxLength={25}
                    style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                    autoFocus
                  />
                  {errors.firstName && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.firstName}</p>}
                </div>
                
                <div style={{ flex: 1 }}>
                  <label htmlFor="lastName" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {isEn ? "Last Name" : "الاسم الأخير"}
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    className="input-field"
                    placeholder={isEn ? "Ali" : "علي"}
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if(errors.lastName) setErrors({...errors, lastName: ''});
                    }}
                    dir={isEn ? 'ltr' : 'rtl'}
                    autoComplete="family-name"
                    maxLength={25}
                    style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                  />
                  {errors.lastName && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.lastName}</p>}
                </div>
              </div>

              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="email" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {isEn ? "Email Address" : "البريد الإلكتروني للتسجيل"}
                </label>
                <input
                  id="email"
                  type="email"
                  className="input-field"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if(errors.email) setErrors({...errors, email: ''});
                  }}
                  dir="ltr"
                  autoComplete="email"
                  maxLength={50}
                  style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                />
                {errors.email && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.email}</p>}
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem', fontSize: '1.05rem', background: '#0f172a', color: '#fff' }}>
                {isEn ? "Save my profile (in this browser)" : "حفظ ملفي الشخصي (في هذا المتصفح)"}
              </button>
              {activeProfiles.length > 0 ? (
                <button type="button" onClick={() => setMode('login')} className="btn btn-secondary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem' }}>
                  {isEn ? "Back to Login Options" : "العودة لخيارات الدخول"}
                </button>
              ) : (
                <button 
                  type="button" 
                  onClick={() => {
                    setName('');
                    setFirstName('');
                    setLastName('');
                    setEmail('');
                    setPin('');
                    setErrors({ name: '', firstName: '', lastName: '', email: '', pin: '' });
                    setMode('manual-login');
                  }} 
                  className="btn btn-secondary" 
                  style={{ 
                    marginTop: '0.5rem', 
                    width: '100%', 
                    padding: '0.85rem',
                    borderColor: 'var(--accent-primary)', 
                    color: 'var(--accent-primary)', 
                    background: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <KeyRound size={18} /> {isEn ? "Log In to Existing Account" : "تسجيل الدخول لحساب موجود"}
                </button>
              )}
              {renderSocialLogin()}
              <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {isEn ? "Your data stays in this browser only. Don't clear cookies, or your information will be lost." : "بياناتك تُحفظ في هذا المتصفح فقط. لا تقم بمسح الكوكيز لتجنب فقدان معلوماتك."}
              </p>
            </form>
          ) : (
            <form onSubmit={handleManualLoginSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="manualName" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {isEn ? "Username / Profile Name" : "اسم المستخدم"}
                </label>
                <input
                  id="manualName"
                  type="text"
                  className="input-field"
                  placeholder={isEn ? "Enter your username" : "أدخل اسم المستخدم"}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if(errors.name) setErrors({...errors, name: ''});
                  }}
                  dir={isEn ? 'ltr' : 'rtl'}
                  autoComplete="username"
                  maxLength={50}
                  style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                  autoFocus
                />
                {errors.name && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.name}</p>}
              </div>

              <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                <label htmlFor="manualEmail" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  {name.trim().toLowerCase() === 'user' 
                    ? (isEn ? "Demo Password" : "كلمة مرور الحساب التجريبي") 
                    : (isEn ? "Email Address / Password" : "البريد الإلكتروني / كلمة المرور")}
                </label>
                <input
                  id="manualEmail"
                  type={name.trim().toLowerCase() === 'user' ? "password" : "email"}
                  className="input-field"
                  placeholder={name.trim().toLowerCase() === 'user' ? "••••" : "example@email.com"}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if(errors.email) setErrors({...errors, email: ''});
                  }}
                  dir="ltr"
                  autoComplete={name.trim().toLowerCase() === 'user' ? "current-password" : "email"}
                  maxLength={50}
                  style={{ width: '100%', fontSize: '0.95rem', padding: '0.8rem 1rem' }}
                />
                {errors.email && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.email}</p>}
              </div>

              {name.trim().toLowerCase() !== 'user' && (
                <div style={{ textAlign: isEn ? 'left' : 'right' }}>
                  <label htmlFor="manualPin" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {isEn ? "Session PIN (If Enabled)" : "رمز قفل الجلسة (إن وجد)"}
                  </label>
                  <input
                    id="manualPin"
                    type="password"
                    className="input-field"
                    placeholder="•••••"
                    value={pin}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
                      if (val.length <= 5) {
                        setPin(val);
                        if(errors.pin) setErrors({...errors, pin: ''});
                      }
                    }}
                    dir="ltr"
                    maxLength={5}
                    style={{ width: '100%', fontSize: '1.2rem', padding: '0.8rem 1rem', letterSpacing: '0.5rem', textAlign: 'center' }}
                  />
                  {errors.pin && <p style={{ color: 'var(--accent-red)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{errors.pin}</p>}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem', fontSize: '1.05rem', background: '#0f172a', color: '#fff' }}>
                {isEn ? "Log In" : "تسجيل الدخول"}
              </button>
              
              <button 
                type="button" 
                onClick={() => {
                  resetForm();
                  setMode('login');
                }} 
                className="btn btn-secondary" 
                style={{ marginTop: '0.5rem', width: '100%', padding: '0.85rem' }}
              >
                {isEn ? "Back to Login Options" : "العودة لخيارات الدخول"}
              </button>
            </form>
          )}
          {/* Social Proof */}
          <div style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <div style={{ display: 'flex' }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} style={{ width: '28px', height: '28px', borderRadius: '50%', background: `var(--accent-primary)`, border: '2px solid var(--bg-card)', marginInlineStart: i > 1 ? '-10px' : '0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                  <User size={14} />
                </div>
              ))}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
              {isEn ? "Trusted by over 10,000+ users" : "موثوق من قبل أكثر من 10,000 مستخدم"}
            </div>
          </div>
          
          {/* Trust Signals */}
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldCheck size={14} color="var(--accent-save)" />
                <span>{isEn ? "Bank-Level Security" : "تشفير بنكي آمن"}</span>
              </div>
              <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--border)' }}></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Lock size={14} color="var(--accent-save)" />
                <span>{isEn ? "100% Local Privacy" : "خصوصية محلية 100%"}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem' }}>
              <a href="#" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{isEn ? "Privacy Policy" : "سياسة الخصوصية"}</a>
              <a href="#" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{isEn ? "Terms of Service" : "شروط الخدمة"}</a>
            </div>
          </div>
          {renderFooterLinks()}
        </div>
        {renderModals()}
      </main>
    );
}
