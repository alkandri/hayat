'use client';

import React from 'react';

interface PillButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  onClick?: () => void;
  className?: string;
  title?: string;
}

export const PillButton: React.FC<PillButtonProps> = ({
  children,
  variant = 'primary',
  onClick,
  className,
  title,
}) => (
  <button
    type="button"
    className={`btn btn-${variant} ${className || ''}`}
    onClick={onClick}
    title={title}
  >
    {children}
  </button>
);
