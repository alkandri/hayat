// @ts-nocheck
import { useEffect, useSyncExternalStore, useCallback } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";

const lockPrefsKey = (email: string) =>
  `hayat_lock_prefs:${email.toLowerCase()}`;
const lockStateKey = "hayat_lock_state";

export interface LockPrefs {
  enabled: boolean; // opt-in: DEFAULT FALSE
  pinHash: string | null; // PBKDF2 hash
  pinSalt: string | null;
  autoLockMinutes: number; // 0 = manual only
}

export const DEFAULT_LOCK_PREFS: LockPrefs = {
  enabled: false,
  pinHash: null,
  pinSalt: null,
  autoLockMinutes: 5,
};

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
  const { isAuthenticated, currentUser } = useAuth();
  const email =
    currentUser?.email || currentUser?.id || currentUser?.name || null;
  const prefs = readLockPrefs(email);

  const isLocked = useSyncExternalStore(
    (cb) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    },
    () => sessionStorage.getItem(lockStateKey) === "1",
    () => false,
  );

  /** ✅ TRIPLE GUARD: authenticated + opted-in + PIN exists. Guests can NEVER see the lock. */
  const shouldShowLockScreen =
    isAuthenticated === true &&
    prefs.enabled === true &&
    typeof prefs.pinHash === "string" &&
    prefs.pinHash.length > 0 &&
    isLocked;

  const lock = useCallback(() => {
    if (!isAuthenticated || !prefs.enabled || !prefs.pinHash) return; // guest lock() = no-op
    sessionStorage.setItem(lockStateKey, "1");
    window.dispatchEvent(new StorageEvent("storage", { key: lockStateKey }));
  }, [isAuthenticated, prefs.enabled, prefs.pinHash]);

  const unlock = useCallback(() => {
    sessionStorage.removeItem(lockStateKey);
    window.dispatchEvent(new StorageEvent("storage", { key: lockStateKey }));
  }, []);

  // ✅ Session loss purges lock state instantly
  useEffect(() => {
    if (!isAuthenticated) sessionStorage.removeItem(lockStateKey);
  }, [isAuthenticated]);

  // Idle auto-lock: mounted ONLY when the feature is fully active
  useEffect(() => {
    if (
      !isAuthenticated ||
      !prefs.enabled ||
      !prefs.pinHash ||
      prefs.autoLockMinutes <= 0
    )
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
  }, [
    isAuthenticated,
    prefs.enabled,
    prefs.pinHash,
    prefs.autoLockMinutes,
    lock,
  ]);

  return {
    shouldShowLockScreen,
    isLockEnabled: prefs.enabled,
    lock,
    unlock,
    prefs,
  };
}
