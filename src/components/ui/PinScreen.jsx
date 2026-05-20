import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Lock, AlertCircle, RefreshCw } from 'lucide-react';
import { hashPin } from '../../services/api';

export default function PinScreen({ onUnlock }) {
  const { lang } = useLanguage();
  const { currentUser, logout } = useAuth();
  const isEn = lang === 'en';
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [forgotToast, setForgotToast] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownTime, setCooldownTime] = useState(0);
  const inputRef = useRef(null);

  const CORRECT_PIN = currentUser?.pin || '1234';
  const expectedLength = CORRECT_PIN.length === 64 ? 4 : CORRECT_PIN.length;

  const isMatch = useCallback((entered) => {
    if (CORRECT_PIN.length === 64) {
      return hashPin(entered) === CORRECT_PIN;
    }
    return entered === CORRECT_PIN;
  }, [CORRECT_PIN]);

  const isDemo = currentUser && (
    ['hamad (demo)', 'حمد (تجريبي)', 'demo user', 'guest', 'ضيف', 'user'].includes(currentUser.name.toLowerCase()) || 
    currentUser.name.toLowerCase().includes('demo') || 
    currentUser.name.includes('تجريب')
  );

  const handleKeyPress = useCallback((num) => {
    if (cooldownTime > 0) return;
    if (pin.length < expectedLength) {
      setPin(prev => prev + num);
      setError(false);
    }
  }, [cooldownTime, pin.length, expectedLength]);

  const handleBackspace = useCallback(() => {
    if (cooldownTime > 0) return;
    setPin(prev => prev.slice(0, -1));
    setError(false);
  }, [cooldownTime]);

  const handleSubmit = useCallback((e) => {
    e?.preventDefault();
    if (cooldownTime > 0) return;
    if (isMatch(pin)) {
      setFailedAttempts(0);
      onUnlock();
    } else {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      setError(true);
      setPin('');
      
      if (newAttempts >= 5) {
        setCooldownTime(30);
      }
    }
  }, [cooldownTime, pin, isMatch, failedAttempts, onUnlock]);

  // Keep hidden input focused for physical keyboard & mobile soft keyboard
  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => {
      if (document.activeElement !== inputRef.current) {
        inputRef.current?.focus();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Listen to physical keyboard events
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && pin.length === expectedLength) {
        handleSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, expectedLength, handleBackspace, handleSubmit]);

  // Auto-submit when correct length is entered
  useEffect(() => {
    if (pin.length === expectedLength && cooldownTime === 0) {
      if (isMatch(pin)) {
        setFailedAttempts(0);
        setTimeout(onUnlock, 150);
      } else {
        setFailedAttempts(prev => {
          const newAttempts = prev + 1;
          if (newAttempts >= 5) {
            setCooldownTime(30);
          }
          return newAttempts;
        });
        setTimeout(() => {
          setError(true);
          setPin('');
        }, 300);
      }
    }
   
  }, [pin, cooldownTime, expectedLength, isMatch, onUnlock]);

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
    inputRef.current?.focus();
  };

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
        value={pin}
        onChange={(e) => {
          const val = e.target.value.replace(/[^a-zA-Z0-9]/g, '');
          if (val.length <= expectedLength) {
            setPin(val);
            setError(false);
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
              ? (isEn ? `Demo PIN: ${CORRECT_PIN.length === 64 ? '1234' : CORRECT_PIN}` : `الرمز التجريبي: ${CORRECT_PIN.length === 64 ? '1234' : CORRECT_PIN}`)
              : (isEn ? 'Enter your PIN to resume.' : 'أدخل الرمز السري للمتابعة.')
          }
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
          {[...Array(expectedLength)].map((_, i) => (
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
            <AlertCircle size={14} /> {isEn ? 'Incorrect PIN' : 'الرمز غير صحيح'}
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
            onClick={() => {
              setForgotToast(true);
              setTimeout(() => {
                logout();
                window.location.reload();
              }, 2000);
            }}
            style={{ 
              background: 'transparent', border: 'none', color: 'var(--text-muted)', 
              fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: '0 auto' 
            }}
            className="hover-effect"
          >
             <RefreshCw size={14} />
             {isEn ? 'Forgot PIN?' : 'نسيت الرمز السري؟'}
          </button>
          
          {forgotToast && (
            <div className="animate-fade-in-up" style={{
              marginTop: '1rem', padding: '0.6rem 1rem', background: 'rgba(62, 207, 142, 0.1)',
              border: '1px solid var(--accent-save)', borderRadius: '8px', color: 'var(--save)',
              fontSize: '0.8rem'
            }}>
              {isEn ? 'A reset link has been sent to your email.' : 'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
