import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { Lock, AlertCircle, RefreshCw, Mail, CheckCircle2 } from 'lucide-react';
import { verifyPin, getStoredPinHash, api } from '@/shared/api/api';
import { clockText } from '@/shared/lib/retryWait';

const normalizePinDigits = (raw) =>
  String(raw || '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[^0-9]/g, '');

/**
 * Race-free PIN entry controller (O3): accumulates digits synchronously via internal
 * state and sequences async verification so rapid 0ms digit bursts never read stale
 * closures or trigger false "Incorrect PIN" rejections.
 */
export function createRapidSafePinController({
  hasKnownLength = true,
  expectedLength = 4,
  isMatch,
  onPinChange,
  onErrorChange,
  onUnlock,
  onFailedAttempt,
  unlockDelayMs = 150,
  resetDelayMs = 300,
}) {
  let currentPin = '';
  let verifySeq = 0;
  let isUnlocking = false;

  const evaluate = async (candidatePin, seq) => {
    if (seq !== verifySeq || isUnlocking) return;
    const minTriggerLen = hasKnownLength ? expectedLength : 4;
    if (candidatePin.length < minTriggerLen) return;

    const match = await isMatch(candidatePin);
    if (seq !== verifySeq || isUnlocking) return;

    if (match) {
      isUnlocking = true;
      onErrorChange?.(false);
      if (unlockDelayMs <= 0) {
        onUnlock?.();
      } else {
        setTimeout(() => onUnlock?.(), unlockDelayMs);
      }
      return;
    }

    const maxLen = hasKnownLength ? expectedLength : 6;
    if (candidatePin.length >= maxLen) {
      onFailedAttempt?.();
      const applyError = () => {
        if (seq !== verifySeq || isUnlocking) return;
        onErrorChange?.(true);
        currentPin = '';
        onPinChange?.('');
      };
      if (resetDelayMs <= 0) {
        applyError();
      } else {
        setTimeout(applyError, resetDelayMs);
      }
    }
  };

  const setValue = (nextVal) => {
    if (isUnlocking) return currentPin;
    const maxLen = hasKnownLength ? expectedLength : 6;
    const clean = normalizePinDigits(nextVal).slice(0, maxLen);
    currentPin = clean;
    onPinChange?.(clean);
    onErrorChange?.(false);
    const seq = ++verifySeq;
    queueMicrotask(() => {
      evaluate(clean, seq);
    });
    return currentPin;
  };

  return {
    getPin: () => currentPin,
    pressDigit: (d) => {
      if (isUnlocking) return currentPin;
      const maxLen = hasKnownLength ? expectedLength : 6;
      if (currentPin.length >= maxLen) return currentPin;
      return setValue(currentPin + normalizePinDigits(d));
    },
    backspace: () => {
      if (isUnlocking || currentPin.length === 0) return currentPin;
      return setValue(currentPin.slice(0, -1));
    },
    setValue,
    reset: () => {
      verifySeq++;
      isUnlocking = false;
      currentPin = '';
      onPinChange?.('');
      onErrorChange?.(false);
    },
  };
}

export default function PinScreen({ onUnlock }) {
  const { lang } = useLanguage();
  const { updateUserPin } = useAuth();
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
    const result = await verifyPin(normalizedPin, CORRECT_PIN, currentUser?.name, currentUser?.id);

    if (result.error === 'locked') {
      // The server locked the account: wait as long as it says (Retry-After), not the local 60 s.
      if (result.retryAfter) setCooldownTime((c) => Math.max(c, result.retryAfter));
      return false;
    }
    
    if (result.matches) {
      if (result.needsUpgrade && currentUser?.name) {
        // Unlocking with the correct PIN already proves ownership: the PIN just entered is the
        // current PIN for the purpose of this change.
        await updateUserPin(currentUser.name, normalizedPin, entered);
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

  const pinRef = useRef('');
  const verifySeqRef = useRef(0);
  const isUnlockingRef = useRef(false);

  const evaluatePin = useCallback(async (candidatePin, seq) => {
    if (seq !== verifySeqRef.current || isUnlockingRef.current) return;
    if (cooldownTime > 0) return;

    const minTriggerLen = hasKnownLength ? expectedLength : 4;
    if (candidatePin.length < minTriggerLen) return;

    const match = await isMatch(candidatePin);
    if (seq !== verifySeqRef.current || isUnlockingRef.current) return;

    if (match) {
      isUnlockingRef.current = true;
      setFailedAttempts(0);
      setError(false);
      setTimeout(onUnlock, 150);
      return;
    }

    // Reached maximum allowed PIN length without a match
    const maxLen = hasKnownLength ? expectedLength : 6;
    if (candidatePin.length >= maxLen) {
      setFailedAttempts(prev => {
        const newAttempts = prev + 1;
        if (newAttempts >= 5) setCooldownTime((c) => Math.max(c, 60));
        return newAttempts;
      });
      setTimeout(() => {
        if (seq !== verifySeqRef.current || isUnlockingRef.current) return;
        setError(true);
        pinRef.current = '';
        setPin('');
      }, 300);
    }
  }, [hasKnownLength, expectedLength, cooldownTime, isMatch, onUnlock]);

  const verifyAndSetPin = useCallback((newPinVal) => {
    pinRef.current = newPinVal;
    setPin(newPinVal);
    setError(false);
    const seq = ++verifySeqRef.current;
    queueMicrotask(() => {
      evaluatePin(newPinVal, seq);
    });
  }, [evaluatePin]);

  const handleKeyPress = useCallback((num) => {
    if (cooldownTime > 0 || recoveryStep !== 'none' || isUnlockingRef.current) return;
    const maxLen = hasKnownLength ? expectedLength : 6;
    const prev = pinRef.current;
    if (prev.length >= maxLen) return;
    const next = prev + num;
    verifyAndSetPin(next);
  }, [cooldownTime, recoveryStep, hasKnownLength, expectedLength, verifyAndSetPin]);

  const handleBackspace = useCallback(() => {
    if (cooldownTime > 0 || recoveryStep !== 'none' || isUnlockingRef.current) return;
    const prev = pinRef.current;
    if (prev.length === 0) return;
    const next = prev.slice(0, -1);
    verifyAndSetPin(next);
  }, [cooldownTime, recoveryStep, verifyAndSetPin]);

  const handleSubmit = useCallback(async (e) => {
    e?.preventDefault();
    if (cooldownTime > 0 || recoveryStep !== 'none' || isUnlockingRef.current) return;
    const currentPin = pinRef.current;
    if (currentPin.length < 4) return;
    
    const seq = ++verifySeqRef.current;
    const match = await isMatch(currentPin);
    if (seq !== verifySeqRef.current || isUnlockingRef.current) return;
    if (match) {
      isUnlockingRef.current = true;
      setFailedAttempts(0);
      setError(false);
      onUnlock();
    } else {
      setFailedAttempts(prev => {
        const newAttempts = prev + 1;
        if (newAttempts >= 5) setCooldownTime((c) => Math.max(c, 60));
        return newAttempts;
      });
      setError(true);
      pinRef.current = '';
      setPin('');
    }
  }, [cooldownTime, isMatch, onUnlock, recoveryStep]);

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
      if (e.key === 'Backspace' && document.activeElement !== inputRef.current) {
        handleBackspace();
      } else if (e.key === 'Enter' && pinRef.current.length >= 4) {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBackspace, handleSubmit, recoveryStep]);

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
  const resolvedEmail = (() => {
    const raw = currentUser?.email;
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return '';
    return trimmed;
  })();

  const maskedEmailHint = (() => {
    if (!resolvedEmail || !resolvedEmail.includes('@')) return '';
    const [localPart, domainPart] = resolvedEmail.split('@');
    const prefix = localPart.slice(0, Math.min(2, localPart.length));
    return `${prefix}***@${domainPart}`;
  })();

  const handleConfirmRecovery = async () => {
    setRecoveryError('');
    if (!resolvedEmail || !currentUser?.name) {
      setRecoveryError(
        isEn
          ? 'No registered email address was found for this profile. Please contact support to recover access.'
          : 'لا يوجد بريد إلكتروني مسجل لهذا الحساب. يرجى التواصل مع الدعم الفني لاستعادة الدخول.'
      );
      return;
    }
    // Ask the server to e-mail a one-time code: only someone who can read that inbox can continue.
    try {
      await api.startPinRecovery({ name: currentUser.name, email: resolvedEmail });
      setRecoveryCode('');
      setRecoveryStep('verify-email');
    } catch (err) {
      setRecoveryError(err?.message || (isEn ? 'Could not send a recovery code.' : 'تعذر إرسال رمز الاستعادة.'));
    }
  };

  const handleVerifyEmail = () => {
    // The code itself is checked by the server when the new PIN is saved.
    if (/^[0-9]{6}$/.test(normalizePinDigits(recoveryCode))) {
      setRecoveryCode(normalizePinDigits(recoveryCode));
      setRecoveryStep('set-new-pin');
      setRecoveryError('');
    } else {
      setRecoveryError(isEn ? 'Enter the 6-digit code from your e-mail.' : 'أدخل الرمز المكوّن من 6 أرقام المرسل إلى بريدك.');
    }
  };

  const handleSetNewPin = async () => {
    const cleanNewPin = normalizePinDigits(newPin);
    if (!currentUser || cleanNewPin.length < 4 || cleanNewPin.length > 6) {
      setRecoveryError(isEn ? 'PIN must be 4 to 6 numeric digits' : 'الرمز يجب أن يتكون من 4 إلى 6 أرقام');
      return;
    }
    try {
      const normalizedPin = cleanNewPin.normalize('NFC');
      
      // Call backend via the provided context method. Proof of ownership is the e-mailed code,
      // verified server-side.
      await updateUserPin(currentUser.name, normalizedPin, undefined, recoveryCode);
      
      // Update local storage metadata safely
      const currentMetaStr = window.localStorage.getItem('finance_app_current_user') ?? '{}';
      const currentMeta = JSON.parse(currentMetaStr);
      window.localStorage.setItem('finance_app_current_user', JSON.stringify({
        ...currentMeta,
        pinLength: normalizedPin.length,
        hasCustomPin: normalizedPin !== '0000'
      }));

      setRecoveryStep('success');
      setTimeout(() => {
        setRecoveryStep('none');
        pinRef.current = '';
        setPin('');
        setRecoveryCode('');
        setNewPin('');
        setRecoveryError('');
      }, 1500);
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
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                {maskedEmailHint
                  ? (isEn
                      ? `We will e-mail a one-time code to ${maskedEmailHint} so you can set a new PIN.`
                      : `سنرسل رمزاً لمرة واحدة إلى ${maskedEmailHint} لتتمكن من تعيين رمز سري جديد.`)
                  : (isEn
                      ? 'To reset your PIN, we e-mail a one-time code to your registered address.'
                      : 'لاستعادة الرمز السري، نرسل رمزاً لمرة واحدة إلى بريدك الإلكتروني المسجل.')}
              </p>
              {recoveryError && (
                <p role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                  {recoveryError}
                </p>
              )}
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={() => { setRecoveryStep('none'); setRecoveryError(''); }}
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
                {isEn ? 'Enter the 6-digit code we sent to your registered e-mail.' : 'أدخل الرمز المكوّن من 6 أرقام المرسل إلى بريدك المسجل.'}
              </p>
              <input 
                type="text" 
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                dir="ltr"
                aria-label={isEn ? 'Code from e-mail' : 'الرمز المرسل إلى البريد'}
                value={recoveryCode}
                onChange={e => setRecoveryCode(normalizePinDigits(e.target.value).slice(0, 6))}
                placeholder={isEn ? '6-digit code' : 'رمز من 6 أرقام'}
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
                onChange={e => setNewPin(normalizePinDigits(e.target.value).slice(0, 6))}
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
          const val = normalizePinDigits(e.target.value);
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
            ? (cooldownTime > 60
              ? (isEn ? `Too many attempts. Try again in ${clockText(cooldownTime)}.` : `محاولات كثيرة خاطئة. حاول مجدداً بعد ${clockText(cooldownTime)}.`)
              : (isEn ? `Too many attempts. Try again in ${cooldownTime}s.` : `محاولات كثيرة خاطئة. حاول مجدداً بعد ${cooldownTime} ثانية.`))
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
              type="button"
              key={num}
              onClick={(e) => { e.stopPropagation(); handleKeyPress(num.toString()); }}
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
            type="button"
            onClick={(e) => { e.stopPropagation(); handleKeyPress('0'); }}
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
            type="button"
            aria-label={isEn ? 'Backspace' : 'مسح رقم'}
            onClick={(e) => { e.stopPropagation(); handleBackspace(); }}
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
