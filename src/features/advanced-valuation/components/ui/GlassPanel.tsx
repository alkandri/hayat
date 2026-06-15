'use client';

import React from 'react';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean; // adds .interactive-card
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  className,
  interactive,
  ...rest
}) => (
  <div
    className={`glass-panel ${interactive ? 'interactive-card' : ''} ${className || ''}`}
    {...rest}
  >
    {children}
  </div>
);
