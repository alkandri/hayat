"use client";

import React from "react";
import { useStockStore } from "@/features/advanced-valuation/store/useStockStore";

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
export const FinValue: React.FC<FinValueProps> = ({
  value,
  className,
  privacy,
}) => {
  const lang = useStockStore((s: any) => s.lang);
  const isPrivacy = useStockStore((s: any) => s.isPrivacy);
  const masked = Boolean(privacy && isPrivacy);
  const blur = masked ? " privacy-blur" : "";
  return (
    <span
      className={`fin${blur} ${className || ""}`}
      dir={lang === "ar" ? "ltr" : undefined}
      data-privacy-masked={masked ? "true" : undefined}
    >
      {masked ? "••••" : value}
    </span>
  );
};
