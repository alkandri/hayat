// @ts-nocheck
import { useEffect, useSyncExternalStore, useCallback } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";

export const lockPrefsKey = (email: string) =>
  `hayat_lock_prefs:${email.toLowerCase()}`;
const lockStateKey = "hayat_lock_state";

export interface LockPrefs {
  enabled: boolean; // opt-in: DEFAULT FALSE
  autoLockMinutes: number; // 0 = manual only ("Lock now")
  // Legacy (before batch 1): a second, local PIN hash. No longer used to unlock (the screen lock now
  // unlocks with the ACCOUNT PIN through the server); dropped on the next successful unlock.
  pinHash?: string | null;
  pinSalt?: string | null;
}

export const DEFAULT_LOCK_PREFS: LockPrefs = {
  enabled: false,
  autoLockMinutes: 5,
};

/** Removes the legacy local lock-PIN hash, keeping the user's other lock preferences. */
export function dropLegacyLockPin(email: string | null) {
  if (!email) return;
  try {
    const raw = localStorage.getItem(lockPrefsKey(email));
    if (!raw) return;
    const { pinHash: _h, pinSalt: _s, ...rest } = JSON.parse(raw);
    if (_h !== undefined || _s !== undefined)
      localStorage.setItem(lockPrefsKey(email), JSON.stringify(rest));
  } catch {}
}

const subscribeStorage = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readRawPrefs = (email: string | null) => {
  if (!email) return null;
  try {
    return localStorage.getItem(lockPrefsKey(email));
  } catch {
    return null;
  }
};

/** Saves the lock preferences and tells every mounted useScreenLock (the overlay's too) to re-read them. */
export function writeLockPrefs(email: string | null, next: LockPrefs) {
  if (!email) return;
  localStorage.setItem(lockPrefsKey(email), JSON.stringify(next));
  window.dispatchEvent(
    new StorageEvent("storage", { key: lockPrefsKey(email) }),
  );
}

export function readLockPrefs(email: string | null): LockPrefs {
  if (!email) return DEFAULT_LOCK_PREFS;
  try {
    const raw = localStorage.getItem(lockPrefsKey(email));
    return raw
      ? { ...DEFAULT_LOCK_PREFS, ...JSON.parse(raw) }
      : DEFAULT_LOCK_PREFS;
  } catch {
    return DEFAULT_LOCK_PREFS;
  }
}

export function useScreenLock() {
  // The auth store has no `isAuthenticated` field (reading it made every guard below false, so the
  // lock never engaged). Signed in = the session check finished and returned a user.
  const { isAuthLoading, currentUser } = useAuth();
  const isAuthenticated = !isAuthLoading && Boolean(currentUser);
  const email =
    currentUser?.email || currentUser?.id || currentUser?.name || null;
  // Re-render when the preferences change in Settings, so enabling the lock arms the idle timer at once.
  useSyncExternalStore(
    subscribeStorage,
    () => readRawPrefs(email),
    () => null,
  );
  const prefs = readLockPrefs(email);

  const isLocked = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    },
    () => sessionStorage.getItem(lockStateKey) === "1",
    () => false,
  );

  /** Guard: signed in + opted in. Unlocking uses the account PIN, so no separate PIN is required. Guests never see the lock. */
  const shouldShowLockScreen =
    isAuthenticated === true && prefs.enabled === true && isLocked;

  const lock = useCallback(() => {
    if (!isAuthenticated || !prefs.enabled) return; // guest lock() = no-op
    sessionStorage.setItem(lockStateKey, "1");
    window.dispatchEvent(new StorageEvent("storage", { key: lockStateKey }));
  }, [isAuthenticated, prefs.enabled]);

  const unlock = useCallback(() => {
    sessionStorage.removeItem(lockStateKey);
    window.dispatchEvent(new StorageEvent("storage", { key: lockStateKey }));
  }, []);

  // ✅ Session loss purges lock state instantly
  // (only once the session check has finished: while it is still loading, a reload must not unlock)
  useEffect(() => {
    if (!isAuthLoading && !currentUser) sessionStorage.removeItem(lockStateKey);
  }, [isAuthLoading, currentUser]);

  // Idle auto-lock: mounted ONLY when the feature is fully active
  useEffect(() => {
    if (!isAuthenticated || !prefs.enabled || prefs.autoLockMinutes <= 0)
      return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(lock, prefs.autoLockMinutes * 60_000);
    };
    const events = ["mousedown", "keydown", "touchstart", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [isAuthenticated, prefs.enabled, prefs.autoLockMinutes, lock]);

  return {
    shouldShowLockScreen,
    isLockEnabled: prefs.enabled,
    lock,
    lockNow: lock, // the trigger for "Manual only"
    unlock,
    prefs,
    email,
  };
}
