"use client";
import React, { useEffect, useRef, useState } from 'react';
import { clockText } from '@/shared/lib/retryWait';

/**
 * "Try again in 14:32", counted down from the server's Retry-After (seconds). Calls onDone at zero.
 * Remount it (change its key) to start a new countdown.
 */
export default function RetryCountdown({ seconds, isEn, onDone, style }) {
  const [deadline] = useState(() => Date.now() + Math.max(0, Number(seconds) || 0) * 1000);
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil(Number(seconds) || 0)));
  // Parents pass a fresh onDone on every render; keep it in a ref so a parent re-render does not
  // restart the 1 s interval (which made the display skip a second).
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const tick = () => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        onDoneRef.current?.();
      }
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadline]);

  if (left <= 0) return null;
  return (
    <p role="status" aria-live="polite" data-testid="retry-countdown" style={style}>
      {isEn ? `Try again in ${clockText(left)}` : `حاول مرة أخرى بعد ${clockText(left)}`}
    </p>
  );
}
