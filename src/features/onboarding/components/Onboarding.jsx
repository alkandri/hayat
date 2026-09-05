import { useState } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { api } from '@/shared/api/api';
import { getDemoData } from '@/shared/lib/context/FinanceContext';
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
        await api.register({ name: gName, email: "sara.google@example.com", pin: "0000" });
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
        await api.register({ name: aName, email: "ahmad.apple@example.com", pin: "0000" });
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
    
    setErrors(newErrors);
    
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
      
      if (pin && (pin.trim().length < 4 || pin.trim().length > 5 || !/^[0-9]{4,5}$/.test(pin))) {
        newErrors.pin = isEn ? 'PIN must be 4 or 5 numeric digits.' : 'الرمز يجب أن يتكون من 4 أو 5 أرقام.';
        hasError = true;
      }
    }

    setErrors(newErrors);

    if (!hasError) {
      try {
        const usersStr = window.localStorage.getItem('finance_app_users_list');
        let allUsers = [];
        try {
          const parsed = JSON.parse(usersStr || '[]');
          allUsers = Array.isArray(parsed) ? parsed : [];
        } catch(e) {
          allUsers = [];
        }
        let matchedUser = allUsers.find(u => u.name.toLowerCase() === name.trim().toLowerCase());
        
        if (!matchedUser) {
          addToast(isEn ? 'User not found' : 'المستخدم غير موجود', 'error');
          return;
        }
        
        if (matchedUser.email !== email.trim()) {
          addToast(isEn ? 'Incorrect Email' : 'البريد الإلكتروني غير صحيح', 'error');
          return;
        }

        const financialData = await api.getFinancialData(matchedUser.name);
        const requireSessionPin = financialData?.settings?.requireSessionPin ?? false;

        if (requireSessionPin) {
          const storedHash = api.getStoredPinHash(matchedUser.name);
          const normalizedInput = pin.trim().normalize('NFC');
          const pinVerification = await api.verifyPin(normalizedInput, storedHash);
          if (!pinVerification.matches) {
            addToast(isEn ? 'Incorrect PIN' : 'الرمز السري غير صحيح', 'error');
            return;
          }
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
                const storedHash = api.getStoredPinHash(selectedUserForPin.name) || selectedUserForPin.pin;
                const normalizedInput = pinVerificationInput.trim().normalize('NFC');
                const result = await api.verifyPin(normalizedInput, storedHash);
                
                if (result.matches) {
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
                    ? "Welcome to the Administration Portal. Select a staff profile below to authenticate. You will need your designated secure PIN."
                    : "مرحباً بك في بوابة الإدارة والمشرفين. اضغط على أي حساب للمصادقة وتأكيد هويتك بالرمز السري المخصص لك."}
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
                            setName(u.name);
                            setEmail(u.email);
                            setPin('');
                            setMode('manual-login');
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
                                {u.email} {isEn ? '| Requires Secure PIN' : '| يتطلب الرمز السري'}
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
           {/* Can place something on the left side of the screen if needed */}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', pointerEvents: 'auto' }}>
          <button tabIndex="0" onClick={toggleTheme} style={{ background: 'rgba(128,128,128,0.1)', backdropFilter: 'blur(4px)', border: '1px solid var(--border)', padding: '0.5rem 0.8rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)' }}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button tabIndex="0" onClick={toggleLanguage} style={{ background: 'rgba(128,128,128,0.1)', backdropFilter: 'blur(4px)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '20px', cursor: 'pointer', color: 'var(--text-primary)', fontSize: '0.85rem' }}>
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
            className="soft-btn soft-btn-outline" 
            style={{ maxWidth: '200px', zIndex: 1 }}
            onClick={() => { resetForm(); setMode(mode === 'register' ? (activeProfiles.length > 0 ? 'login' : 'manual-login') : 'register'); }}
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
            <form onSubmit={handleSubmit} noValidate style={{ width: '100%', maxWidth: '350px', margin: '0 auto' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    placeholder={isEn ? "First Name" : "الاسم الأول"}
                    className="soft-input"
                    value={firstName}
                    onChange={(e) => { setFirstName(e.target.value); if(errors.firstName) setErrors({...errors, firstName: ''}); }}
                  />
                  {errors.firstName && <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.firstName}</p>}
                </div>
                <div style={{ flex: 1 }}>
                  <input
                    type="text"
                    placeholder={isEn ? "Last Name" : "الاسم الأخير"}
                    className="soft-input"
                    value={lastName}
                    onChange={(e) => { setLastName(e.target.value); if(errors.lastName) setErrors({...errors, lastName: ''}); }}
                  />
                  {errors.lastName && <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.lastName}</p>}
                </div>
              </div>
              
              <input
                type="email"
                placeholder={isEn ? "Email" : "البريد الإلكتروني"}
                className="soft-input"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if(errors.email) setErrors({...errors, email: ''}); }}
                dir="ltr"
              />
              {errors.email && <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.email}</p>}

              <button type="submit" className="soft-btn" style={{ maxWidth: '200px', margin: '1rem auto 0 auto', display: 'block' }}>
                {isEn ? "SIGN UP" : "تسجيل"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleManualLoginSubmit} noValidate style={{ width: '100%', maxWidth: '350px', margin: '0 auto' }}>
              <input
                type="text"
                placeholder={isEn ? "Username / Profile Name" : "اسم المستخدم"}
                className="soft-input"
                value={name}
                onChange={(e) => { setName(e.target.value); if(errors.name) setErrors({...errors, name: ''}); }}
              />
              {errors.name && <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.name}</p>}

              <input
                type="password"
                placeholder={isEn ? "Session PIN (If Enabled)" : "الرمز السري (إن وجد)"}
                className="soft-input"
                value={pin}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  if (val.length <= 5) {
                    setPin(val);
                    if(errors.pin) setErrors({...errors, pin: ''});
                  }
                }}
                maxLength={5}
                dir="ltr"
              />
              {errors.pin && <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '-0.75rem', marginBottom: '0.5rem', textAlign: isEn ? 'left' : 'right' }}>{errors.pin}</p>}

              <div style={{ textAlign: isEn ? 'right' : 'left', marginBottom: '1.5rem', marginTop: '-0.25rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', cursor: 'pointer', opacity: 0.8 }}>
                  {isEn ? "Forgot your password?" : "هل نسيت الرمز السري؟"}
                </span>
              </div>
              
              <button type="submit" className="soft-btn" style={{ maxWidth: '200px', margin: '0 auto', display: 'block' }}>
                {isEn ? "LOG IN" : "تسجيل الدخول"}
              </button>
            </form>
          )}

          {/* Social Logins & Footer Links */}
          <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={handleGoogleAuth} style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--md-sys-elevation-1)', transition: 'transform 0.2s' }} onMouseOver={(e) => e.currentTarget.style.transform='scale(1.1)'} onMouseOut={(e) => e.currentTarget.style.transform='scale(1)'}>
                <GoogleIcon />
              </button>
              <button onClick={handleAppleAuth} style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: 'var(--md-sys-elevation-1)', transition: 'transform 0.2s' }} onMouseOver={(e) => e.currentTarget.style.transform='scale(1.1)'} onMouseOut={(e) => e.currentTarget.style.transform='scale(1)'}>
                <AppleIcon />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <button onClick={() => onDemoSelect()} style={{ background: 'transparent', border: 'none', color: '#10b981', cursor: 'pointer', fontWeight: 'bold' }}>
                <Sparkles size={12} style={{ marginInlineEnd: '4px' }} />
                {isEn ? "Try Demo" : "الجولة التجريبية"}
              </button>
              <button onClick={() => setMode('admin')} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <ShieldAlert size={12} style={{ marginInlineEnd: '4px' }} />
                {isEn ? "Admin Portal" : "بوابة الإدارة"}
              </button>
              <button onClick={() => setShowSupportModal(true)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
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
