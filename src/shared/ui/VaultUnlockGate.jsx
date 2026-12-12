"use client";
import React, { useEffect, useState } from 'react';
import PinScreen from '@/shared/ui/PinScreen';
import { useAuth } from '@/shared/lib/context/AuthContext';
import { shouldOfferVaultUnlock } from '@/shared/api/api';

/**
 * Round 9: a tab without the vault key (a second tab starts with an empty sessionStorage) writes no
 * local copy of financial data. Offer the existing account-PIN screen once per user per tab: a
 * correct PIN re-derives the vault key through the normal sign-in check (verifyPin). Users without
 * a server salt (the demo) are never offered it, because there is no key to derive.
 */
export function VaultUnlockGate() {
  const { currentUser, isAuthLoading } = useAuth();
  // Signed in = the session check has finished and returned a user.
  const isSignedIn = !isAuthLoading && Boolean(currentUser);
  const [offeredFor, setOfferedFor] = useState(null);
  const [unlockedFor, setUnlockedFor] = useState(null);
  const identity = currentUser?.id || currentUser?.name || null;

  useEffect(() => {
    if (!isSignedIn || !identity || offeredFor === identity || unlockedFor === identity) return;
    // Deferred so the check runs after the session has hydrated this tab's auth state.
    const t = setTimeout(() => {
      if (shouldOfferVaultUnlock(currentUser)) setOfferedFor(identity);
    }, 0);
    return () => clearTimeout(t);
  }, [isSignedIn, identity, currentUser, offeredFor, unlockedFor]);

  if (!isSignedIn || !identity || offeredFor !== identity || unlockedFor === identity) return null;
  return <PinScreen onUnlock={() => setUnlockedFor(identity)} />;
}

export default VaultUnlockGate;
