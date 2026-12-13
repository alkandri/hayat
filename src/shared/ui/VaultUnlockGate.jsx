"use client";
import React, { useEffect, useState } from 'react';
import PinScreen from '@/shared/ui/PinScreen';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { shouldOfferVaultUnlock } from '@/shared/api/api';

// Per-tab memory of "Continue without PIN": sessionStorage, so it lasts for this tab only.
const DISMISSED_KEY = 'hayat_vault_unlock_dismissed';
const readDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISSED_KEY);
  } catch (e) {
    return null;
  }
};

/**
 * Round 9: a tab without the vault key (a second tab starts with an empty sessionStorage) writes no
 * local copy of financial data. Offer the existing account-PIN screen once per user per tab: a
 * correct PIN re-derives the vault key through the normal sign-in check (verifyPin). Users without
 * a server salt (the demo) are never offered it, because there is no key to derive.
 */
export function VaultUnlockGate() {
  const { currentUser, isAuthLoading } = useAuth();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  // Signed in = the session check has finished and returned a user.
  const isSignedIn = !isAuthLoading && Boolean(currentUser);
  const [offeredFor, setOfferedFor] = useState(null);
  const [unlockedFor, setUnlockedFor] = useState(null);
  const identity = currentUser?.id || currentUser?.name || null;
  const [dismissedFor, setDismissedFor] = useState(readDismissed);

  useEffect(() => {
    if (!isSignedIn || !identity || offeredFor === identity || unlockedFor === identity || dismissedFor === identity) return;
    // Deferred so the check runs after the session has hydrated this tab's auth state.
    const t = setTimeout(() => {
      if (shouldOfferVaultUnlock(currentUser)) setOfferedFor(identity);
    }, 0);
    return () => clearTimeout(t);
  }, [isSignedIn, identity, currentUser, offeredFor, unlockedFor, dismissedFor]);

  if (!isSignedIn || !identity || offeredFor !== identity || unlockedFor === identity || dismissedFor === identity) return null;

  // Without the PIN this tab keeps working in server-only mode: nothing is written to this device
  // (writeLocalFinancialCopy needs the vault key), and saves go to the server as usual.
  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISSED_KEY, identity);
    } catch (e) {}
    setDismissedFor(identity);
  };
  return (
    <>
      <PinScreen onUnlock={() => setUnlockedFor(identity)} />
      <button
        type="button"
        onClick={dismiss}
        dir={isEn ? 'ltr' : 'rtl'}
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10000,
          padding: '0.6rem 1.25rem',
          borderRadius: '999px',
          border: '1px solid var(--glass-border)',
          background: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
          fontSize: '0.9rem',
          cursor: 'pointer',
        }}
      >
        {isEn ? 'Continue without PIN (nothing is saved on this device)' : 'المتابعة بدون الرمز (لن يُحفظ شيء على هذا الجهاز)'}
      </button>
    </>
  );
}

export default VaultUnlockGate;
