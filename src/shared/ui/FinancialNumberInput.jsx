import React, { useState, useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { useLanguage } from '@/shared/lib/context/LanguageContext';

export default function FinancialNumberInput(props) {
  const { style, value, onChange, onBlur, className, currency = 'KWD', formatAs = 'currency', ...rest } = props;
  const { lang } = useLanguage();
  const [isFocused, setIsFocused] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [validationMsg, setValidationMsg] = useState(null);
  const timerRef = useRef(null);
  const validationTimerRef = useRef(null);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
    };
  }, []);

  const handleFocus = (e) => {
    setIsFocused(true);
    if (props.onFocus) props.onFocus(e);
  };

  const handleKeyDown = (e) => {
    const minVal = rest.min !== undefined ? Number(rest.min) : 0;
    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
    if (e.key === '-' && minVal >= 0) {
      e.preventDefault();
      
      const isEn = lang === 'en';
      setValidationMsg(isEn ? 'Negative not allowed' : 'السالب غير مسموح');
      if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
      validationTimerRef.current = setTimeout(() => {
        setValidationMsg(null);
      }, 2000);
    }
    if (props.onKeyDown) {
      props.onKeyDown(e);
    }
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    
    // Show "Saved" micro-interaction temporarily
    setShowSaved(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setShowSaved(false);
    }, 1500);

    // Enforce bounds on blur
    let numValue = Number(value);
    if (!isNaN(numValue) && value !== '') {
      const minVal = rest.min !== undefined ? Number(rest.min) : 0;
      const maxVal = rest.max !== undefined ? Number(rest.max) : 9999999;
      
      let changed = false;
      if (numValue < minVal) {
        numValue = minVal;
        changed = true;
      } else if (numValue > maxVal) {
        numValue = maxVal;
        changed = true;
      }
      
      if (changed && onChange) {
        // Create a synthetic event
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            value: numValue.toString(),
            name: e.target.name
          }
        };
        onChange(syntheticEvent);
      }
    }

    if (onBlur) onBlur(e);
  };

  const handleChange = (e) => {
    let val = e.target.value;
    const minVal = rest.min !== undefined ? Number(rest.min) : 0;
    
    // Reject negative
    if (minVal >= 0 && val.includes('-')) {
      val = val.replace(/-/g, ''); // Strip minus sign instead of clearing
      
      const isEn = lang === 'en';
      setValidationMsg(isEn ? 'Negative not allowed' : 'السالب غير مسموح');
      if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
      validationTimerRef.current = setTimeout(() => {
        setValidationMsg(null);
      }, 2000);
    }
    
    // Strip scientific notation chars that might be pasted
    val = val.replace(/[eE]/g, '');

    // Prevent massive pasting exceeding max length (15 digits)
    if (val.replace(/[^0-9]/g, '').length > 15) {
      return; // Ignore the change
    }

    if (onChange) {
      const syntheticEvent = { ...e, target: { ...e.target, value: val, name: e.target.name } };
      onChange(syntheticEvent);
    }
  };

  // Formatting logic
  const getDisplayValue = () => {
    if (isFocused || value === '' || value === null || value === undefined) {
      return value;
    }
    
    const numValue = Number(value);
    if (isNaN(numValue)) return value;

    try {
      // Use decimal style if formatAs is 'number', else use currency
      if (formatAs === 'number') {
        return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ar-KW', { 
          style: 'decimal',
          minimumFractionDigits: 0,
          maximumFractionDigits: 3
        }).format(numValue);
      }
      
      // Using Intl.NumberFormat for currency
      return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ar-KW', { 
        style: 'currency', 
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 3
      }).format(numValue);
    } catch (e) {
      return value;
    }
  };

  const mergedStyle = {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s var(--ease-standard)',
    ...style
  };

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: style?.width || '100%' }}>
      <input
        type={isFocused ? "number" : "text"}
        min={rest.min !== undefined ? rest.min : "0"}
        max={rest.max !== undefined ? rest.max : "9999999"}
        style={{ ...mergedStyle, width: '100%' }}
        className={className}
        value={getDisplayValue()}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        {...rest}
      />
      {validationMsg && (
        <span 
          style={{ 
            position: 'absolute', 
            right: '8px', 
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.75rem',
            animation: 'fadeInOut 1.5s forwards',
            pointerEvents: 'none'
          }}
        >
          {validationMsg}
        </span>
      )}
      {!validationMsg && showSaved && (
        <span 
          style={{ 
            position: 'absolute', 
            right: '8px', 
            color: 'var(--primary-a11y)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.75rem',
            animation: 'fadeInOut 1.5s forwards',
            pointerEvents: 'none'
          }}
        >
          تم الحفظ <Check size={12} strokeWidth={3} />
        </span>
      )}
      <style>{`
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translateY(2px); }
          15% { opacity: 1; transform: translateY(0); }
          85% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-2px); }
        }
      `}</style>
    </div>
  );
}
