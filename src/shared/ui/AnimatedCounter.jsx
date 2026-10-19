import React, { useState, useEffect } from 'react';

const AnimatedCounter = ({ value, formatCurrencyFn, currency, isDanger, style = {}, className = '' }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;
    let startTime = null;
    const duration = 1000;

    const animate = (currTime) => {
      if (!startTime) startTime = currTime;
      const elapsed = currTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4); // easeOutQuart
      const current = start + (end - start) * ease;
      setDisplayValue(current);
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setDisplayValue(end);
      }
    };
    requestAnimationFrame(animate);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={className} style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', fontWeight: 800, color: isDanger ? 'var(--danger)' : (className ? undefined : 'var(--accent-save)'), lineHeight: 1, ...style }}>
      {formatCurrencyFn(displayValue, currency)}
    </div>
  );
};

export default AnimatedCounter;
