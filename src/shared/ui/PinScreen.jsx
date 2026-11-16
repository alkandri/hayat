import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { Lock, AlertCircle, RefreshCw, Mail, CheckCircle2 } from 'lucide-react';
import { hashPin, verifyPin, getStoredPinHash } from '@/shared/api/api';

export default function PinScreen({ onUnlock }) {
  const { lang } = useLanguage();
  const { logout, updateUserPin } = useAuth();
  const isEn = lang === 'en';
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownTime, setCooldownTime] = useState(0);
  
  // Recovery Flow States
  const [recoveryStep, setRecoveryStep] = useState('none'); // 'none' | 'confirm' | 'verify-email' | 'set-new-pin' | 'success'
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  
  const inputRef = useRef(null);

  const getCurrentUser = useCallback(() => {
    try {
      const currentMetaStr = window.localStorage.getItem('finance_app_current_user') ?? '{}';
      const currentMeta = JSON.parse(currentMetaStr);
      const users = JSON.parse(window.localStorage.getItem('finance_app_users_list') ?? '[]');
      const normMetaName = (currentMeta.name || '').trim().normalize('NFC').toLowerCase();
      const matched = users.find(u => 
        (currentMeta.id && u.id && u.id === currentMeta.id) ||
        (u.name && normMetaName && (u.name || '').trim().normalize('NFC').toLowerCase() === normMetaName)
      );
      if (matched) {
        return {
          ...currentMeta,
          ...matched,
          pinLength: matched.pinLength || currentMeta.pinLength || (matched.pin && matched.pin.length !== 64 && !matched.pin.includes(':') ? matched.pin.length : undefined)
        };
      }
      return currentMeta?.name ? currentMeta : null;
    } catch {
      return null;
    }
  }, []);

  const currentUser = getCurrentUser();
  const CORRECT_PIN = (currentUser ? (getStoredPinHash(currentUser.name, currentUser.id) || currentUser.pin) : null) || '1234';
  const rawExpectedLength = currentUser?.pinLength;
  const hasKnownLength = Boolean(rawExpectedLength && rawExpectedLength >= 4 && rawExpectedLength <= 6);
  const expectedLength = hasKnownLength 
    ? rawExpectedLength 
    : ((CORRECT_PIN.length !== 64 && !CORRECT_PIN.includes(':') && CORRECT_PIN.length >= 4 && CORRECT_PIN.length <= 6) ? CORRECT_PIN.length : 4);

  const isMatch = useCallback(async (entered) => {
    const normalizedPin = entered.trim().normalize('NFC');
    const result = await verifyPin(normalizedPin, CORRECT_PIN, currentUser?.name);
    
    if (result.matches) {
      if (result.needsUpgrade && currentUser?.name) {
        await updateUserPin(currentUser.name, normalizedPin);
      }
      return true;
    }

    // Fallback ONLY for legacy local-only or demo users if the backend fails
    if (currentUser?.pin && currentUser.pin.length !== 64 && !currentUser.pin.includes(':')) {
      return entered === currentUser.pin;
    }

    // Default demo fallback if all else fails and it's the demo user
    const isDemoUser = currentUser && currentUser.name && (
      ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف'].includes(currentUser.name.toLowerCase()) || 
      currentUser.name.toLowerCase() === 'user' ||
      currentUser.name.toLowerCase() === 'demo'
    );
    if (isDemoUser) {
      return entered === '1234';
    }

    return false;
  }, [CORRECT_PIN, currentUser, updateUserPin]);

  const isDemo = currentUser && currentUser.name && (
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف'].includes(currentUser.name.toLowerCase()) || 
    currentUser.name.toLowerCase() === 'user' ||
    currentUser.name.toLowerCase() === 'demo'
  );

  const verifyAndSetPin = useCallback(async (newPinVal) => {
    setPin(newPinVal);
    setError(false);

    if (cooldownTime > 0) return;

    if (newPinVal.length >= 4) {
      const match = await isMatch(newPinVal);
      if (match) {
        setFailedAttempts(0);
        setTimeout(onUnlock, 150);
        return;
      }

      // Reached maximum allowed PIN length without a match
      const maxLen = (hasKnownLength && expectedLength > 4) ? expectedLength : 6;
      if (newPinVal.length >= maxLen) {
        setFailedAttempts(prev => {
          const newAttempts = prev + 1;
          if (newAttempts >= 5) setCooldownTime(60);
          return newAttempts;
        });
        setTimeout(() => {
          setError(true);
          setPin('');
        }, 300);
      }
    }
  }, [hasKnownLength, expectedLength, cooldownTime, isMatch, onUnlock]);

  const handleKeyPress = useCallback((num) => {
    if (cooldownTime > 0 || recoveryStep !== 'none') return;
    const maxLen = 6;
    setPin(prev => {
      if (prev.length >= maxLen) return prev;
      const next = prev + num;
      verifyAndSetPin(next);
      return next;
    });
  }, [cooldownTime, verifyAndSetPin, recoveryStep]);

  const handleBackspace = useCallback(() => {
    if (cooldownTime > 0 || recoveryStep !== 'none') return;
    setPin(prev => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      verifyAndSetPin(next);
      return next;
    });
  }, [cooldownTime, verifyAndSetPin, recoveryStep]);

  const handleSubmit = useCallback(async (e) => {
    e?.preventDefault();
    if (cooldownTime > 0 || recoveryStep !== 'none') return;
    if (pin.length < 4) return;
    
    const match = await isMatch(pin);
    if (match) {
      setFailedAttempts(0);
      onUnlock();
    } else {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      setError(true);
      setPin('');
      
      if (newAttempts >= 5) {
        setCooldownTime(60);
      }
    }
  }, [cooldownTime, pin, isMatch, failedAttempts, onUnlock, recoveryStep]);

  // Keep hidden input focused for physical keyboard & mobile soft keyboard
  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => {
      if (document.activeElement !== inputRef.current && recoveryStep === 'none') {
        inputRef.current?.focus();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [recoveryStep]);

  // Listen to physical keyboard events
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (recoveryStep !== 'none') return;
      if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length >= 4) {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, handleBackspace, handleSubmit, recoveryStep]);

  // Cooldown timer
  useEffect(() => {
    let timer;
    if (cooldownTime > 0) {
      timer = setInterval(() => {
        setCooldownTime(prev => {
          if (prev <= 1) {
            setFailedAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldownTime]);

  const handleContainerClick = () => {
    if (recoveryStep === 'none') {
      inputRef.current?.focus();
    }
  };

  // Recovery Flow Handlers
  const handleConfirmRecovery = () => {
    if (!currentUser?.email) return;
    // Simulate sending OTP
    setRecoveryStep('verify-email');
  };

  const handleVerifyEmail = () => {
    if (currentUser?.email && recoveryCode.trim().toLowerCase() === currentUser.email.toLowerCase()) {
      setRecoveryStep('set-new-pin');
      setRecoveryError('');
    } else {
      setRecoveryError(isEn ? 'Incorrect email address.' : 'البريد الإلكتروني غير صحيح.');
    }
  };

  const handleSetNewPin = async () => {
    if (!currentUser || newPin.length < 4) {
      setRecoveryError(isEn ? 'PIN must be at least 4 digits' : 'الرمز يجب أن يكون 4 أرقام على الأقل');
      return;
    }
    try {
      const normalizedPin = newPin.trim().normalize('NFC');
      
      // Call backend via the provided context method
      await updateUserPin(currentUser.name, normalizedPin);
      
      // Update local storage metadata safely
      const currentMetaStr = window.localStorage.getItem('finance_app_current_user') ?? '{}';
      const currentMeta = JSON.parse(currentMetaStr);
      window.localStorage.setItem('finance_app_current_user', JSON.stringify({
        ...currentMeta,
        pinLength: normalizedPin.length
      }));

      setRecoveryStep('success');
      setTimeout(() => {
        setRecoveryStep('none');
        setPin('');
        setRecoveryCode('');
        setNewPin('');
        setRecoveryError('');
      }, 2000);
    } catch (e) {
      console.error('Failed to set new PIN', e);
      setRecoveryError(isEn ? 'Error saving PIN' : 'خطأ في حفظ الرمز');
    }
  };

  // Render Recovery Flow
  if (recoveryStep !== 'none') {
    return (
      <div 
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.85)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, color: 'var(--text-primary)'
        }}
      >
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: '400px', width: '90%' }}>
          
          {recoveryStep === 'confirm' && (
            <div className="animate-fade-in-up">
              <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                <Mail size={30} color="var(--accent-primary)" />
              </div>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
                {isEn ? 'Reset PIN' : 'استعادة الرمز السري'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: 1.5 }}>
                {isEn 
                  ? `To reset your PIN, you must verify your identity.` 
                  : `لاستعادة الرمز السري، يجب عليك إثبات هويتك.`}
              </p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => setRecoveryStep('none')}
                  style={{ flex: 1, padding: '0.8rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer' }}
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button 
                  onClick={handleConfirmRecovery}
                  style={{ flex: 1, padding: '0.8rem', background: 'var(--accent-primary)', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer' }}
                >
                  {isEn ? 'Continue' : 'متابعة'}
                </button>
              </div>
            </div>
          )}

          {recoveryStep === 'verify-email' && (
            <div className="animate-fade-in-up">
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
                {isEn ? 'Verify Identity' : 'التحقق من الهوية'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
                {isEn ? 'Please enter your registered email address to continue.' : 'يرجى إدخال بريدك الإلكتروني المسجل للمتابعة.'}
              </p>
              <input 
                type="text" 
                value={recoveryCode}
                onChange={e => setRecoveryCode(e.target.value)}
                placeholder={isEn ? "Email Address" : "البريد الإلكتروني"}
                style={{
                  width: '100%', padding: '1rem', background: 'var(--bg-input)', border: `1px solid ${recoveryError ? 'var(--danger)' : 'var(--border)'}`,
                  borderRadius: '8px', color: 'var(--text-primary)', fontSize: '1.1rem', textAlign: 'center', letterSpacing: '2px',
                  marginBottom: '1rem'
                }}
              />
              {recoveryError && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem' }}>{recoveryError}</p>}
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => { setRecoveryStep('none'); setRecoveryCode(''); setRecoveryError(''); }}
                  style={{ flex: 1, padding: '0.8rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer' }}
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button 
                  onClick={handleVerifyEmail}
                  style={{ flex: 1, padding: '0.8rem', background: 'var(--accent-primary)', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer' }}
                >
                  {isEn ? 'Verify' : 'تحقق'}
                </button>
              </div>
            </div>
          )}

          {recoveryStep === 'set-new-pin' && (
            <div className="animate-fade-in-up">
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
                {isEn ? 'Set New PIN' : 'تعيين رمز جديد'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
                {isEn ? 'Enter your new 4 to 6-digit PIN.' : 'أدخل الرمز السري الجديد المكون من 4 إلى 6 أرقام.'}
              </p>
              <input 
                type="password" 
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="••••"
                style={{
                  width: '100%', padding: '1rem', background: 'var(--bg-input)', border: `1px solid ${recoveryError ? 'var(--danger)' : 'var(--border)'}`,
                  borderRadius: '8px', color: 'var(--text-primary)', fontSize: '1.5rem', textAlign: 'center', letterSpacing: '4px',
                  marginBottom: '1rem'
                }}
              />
              {recoveryError && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem' }}>{recoveryError}</p>}
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => { setRecoveryStep('none'); setNewPin(''); setRecoveryError(''); }}
                  style={{ flex: 1, padding: '0.8rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', cursor: 'pointer' }}
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button 
                  onClick={handleSetNewPin}
                  style={{ flex: 1, padding: '0.8rem', background: 'var(--accent-primary)', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer' }}
                >
                  {isEn ? 'Save' : 'حفظ'}
                </button>
              </div>
            </div>
          )}

          {recoveryStep === 'success' && (
            <div className="animate-fade-in-up" style={{ padding: '2rem 0' }}>
              <div style={{ background: 'rgba(62, 207, 142, 0.1)', border: '1px solid var(--accent-save)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                <CheckCircle2 size={30} color="var(--save)" />
              </div>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)', color: 'var(--save)' }}>
                {isEn ? 'PIN Updated' : 'تم تحديث الرمز'}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {isEn ? 'You can now use your new PIN to unlock.' : 'يمكنك الآن استخدام رمزك الجديد لفك القفل.'}
              </p>
            </div>
          )}

        </div>
      </div>
    );
  }

  return (
    <div 
      onClick={handleContainerClick}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0, 0, 0, 0.85)', backdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999, color: 'var(--text-primary)'
      }}
    >
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={isEn ? "Session PIN" : "رمز قفل الجلسة"}
        value={pin}
        onChange={(e) => {
          if (recoveryStep !== 'none') return;
          const val = e.target.value.replace(/[^0-9]/g, '');
          const maxLen = (hasKnownLength && expectedLength > 4) ? expectedLength : 6;
          if (val.length <= maxLen) {
            verifyAndSetPin(val);
          }
        }}
        style={{
          position: 'absolute',
          opacity: 0,
          pointerEvents: 'none',
          width: '1px',
          height: '1px',
          border: 'none',
          outline: 'none',
          background: 'transparent'
        }}
      />
      <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: '400px', width: '90%' }}>
        <div style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <Lock size={30} color="var(--accent-protect)" />
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontFamily: 'var(--font-display)' }}>
          {isEn ? 'Session Locked' : 'تم قفـل الجلسة'}
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>
          {cooldownTime > 0 
            ? (isEn ? `Too many attempts. Try again in ${cooldownTime}s.` : `محاولات كثيرة خاطئة. حاول مجدداً بعد ${cooldownTime} ثانية.`)
            : isDemo 
              ? (isEn ? 'Enter your PIN or check demo account instructions.' : 'أدخل الرمز السري أو راجع تعليمات الحساب التجريبي.')
              : (isEn ? 'Enter your PIN to resume.' : 'أدخل الرمز السري للمتابعة.')
          }
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
          {[...Array(Math.min(6, Math.max(hasKnownLength ? expectedLength : 4, pin.length)))].map((_, i) => (
            <div key={i} style={{
              width: '15px', height: '15px', borderRadius: '50%',
              background: i < pin.length ? 'var(--accent-protect)' : 'var(--bg-input)',
              transition: 'background 0.2s',
              border: error ? '1px solid var(--danger)' : 'none'
            }} />
          ))}
        </div>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            <AlertCircle size={14} /> {isDemo ? (isEn ? 'Incorrect PIN. Try again or check demo instructions.' : 'كلمة المرور غير صحيحة. حاول مرة أخرى أو راجع تعليمات الحساب التجريبي.') : (isEn ? 'Incorrect PIN' : 'الرمز غير صحيح')}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', maxWidth: '250px', margin: '0 auto' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button
              key={num}
              onClick={() => handleKeyPress(num.toString())}
              style={{
                width: '60px', height: '60px', borderRadius: '50%', border: '1px solid var(--border)',
                background: 'var(--bg-input)', color: 'var(--text-primary)', fontSize: '1.25rem', fontFamily: 'var(--font-display)', cursor: 'pointer',
                margin: 'auto'
              }}
              className="hover-effect"
            >
              {num}
            </button>
          ))}
          <div></div>
          <button
            onClick={() => handleKeyPress('0')}
            style={{
              width: '60px', height: '60px', borderRadius: '50%', border: '1px solid var(--border)',
              background: 'var(--bg-input)', color: 'var(--text-primary)', fontSize: '1.25rem', fontFamily: 'var(--font-display)', cursor: 'pointer',
              margin: 'auto'
            }}
            className="hover-effect"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            style={{
              width: '60px', height: '60px', borderRadius: '50%', border: 'none',
              background: 'transparent', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer',
              margin: 'auto'
            }}
          >
            ⌫
          </button>
        </div>

        <div style={{ marginTop: '2.5rem' }}>
          <button 
            onClick={() => setRecoveryStep('confirm')}
            style={{ 
              background: 'transparent', border: 'none', color: 'var(--text-muted)', 
              fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: '0 auto' 
            }}
            className="hover-effect"
          >
             <RefreshCw size={14} />
             {isEn ? 'Forgot PIN?' : 'نسيت الرمز السري؟'}
          </button>
        </div>
      </div>
    </div>
  );
}
