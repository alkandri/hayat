'use client';

import React from 'react';
import { useStockStore } from '../../store/useStockStore';

interface FinValueProps {
  value: string;
  className?: string;
  /** blur when Privacy Mode is active (currency values only) */
  privacy?: boolean;
}

/**
 * Financial number with RTL support.
 * In Arabic mode, numbers are wrapped in dir="ltr" containers so the
 * "$" sign never jumps to the wrong side of the number.
 */
export const FinValue: React.FC<FinValueProps> = ({ value, className, privacy }) => {
  const lang = useStockStore((s) => s.lang);
  const isPrivacy = useStockStore((s) => s.isPrivacy);
  const blur = privacy && isPrivacy ? ' privacy-blur' : '';
  return (
    <span
      className={`fin${blur} ${className || ''}`}
      dir={lang === 'ar' ? 'ltr' : undefined}
    >
      {value}
    </span>
  );
};
