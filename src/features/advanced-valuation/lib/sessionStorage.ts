/**
 * Session Persistence: Feature 4
 * Saves/restores user session to localStorage.
 * API prices and EPS are NOT persisted: always re-fetched on restore.
 */

import type { Assumptions, OverrideYear1 } from "./calculator";
import type { Theme } from "@/features/advanced-valuation/store/useStockStore";
import type { Lang } from "./i18n";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export interface SessionData {
  ticker: string | null;
  assumptions: Assumptions;
  overrideYear1: OverrideYear1;
  theme: Theme;
  lang: Lang;
  isPrivacy: boolean;
  marginOfSafety: number;
  marketMode: "bear" | "normal" | "bull";
  savedAt: number; // timestamp
}

export const SESSION_BASE_KEY = "hayatech_stockval_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getCurrentUser() {
  let user = useAuthStore.getState().currentUser;
  if (!user && typeof window !== "undefined") {
    try {
      const storedUser = localStorage.getItem("finance_app_current_user");
      if (storedUser) user = JSON.parse(storedUser);
    } catch (e) {}
  }
  return user;
}

/**
 * Resolves user-scoped session keys.
 * Checkpoint 23 directive: prefix with user identity (e.g., `${userId}_${SESSION_BASE_KEY}`).
 */
export function getSessionKeys(): {
  primaryKey: string | null;
  legacyKeys: string[];
} {
  const user = getCurrentUser();
  if (!user) {
    return { primaryKey: null, legacyKeys: [] };
  }

  const keys: string[] = [];
  const primaryId = user.id || user.name;
  // Primary key follows DEF-02 directive: prefix with user identity
  const primaryKey = `${primaryId}_${SESSION_BASE_KEY}`;

  if (user.id) {
    keys.push(`${user.id}_${SESSION_BASE_KEY}`);
    keys.push(`${SESSION_BASE_KEY}_${user.id}`);
  }
  if (user.name) {
    keys.push(`${user.name}_${SESSION_BASE_KEY}`);
    keys.push(`${SESSION_BASE_KEY}_${user.name}`);
  }

  const uniqueKeys = Array.from(new Set(keys));
  const legacyKeys = uniqueKeys.filter((k) => k !== primaryKey);

  return { primaryKey, legacyKeys };
}

export function getSessionKey(): string {
  const { primaryKey } = getSessionKeys();
  return primaryKey || `GUEST_${SESSION_BASE_KEY}`;
}

export function saveSession(
  data: SessionData,
  expectedOwnerKey?: string,
): void {
  if (typeof window === "undefined") return;
  if ((window as any).isSwitchingUser) return;

  const user = getCurrentUser();
  if (!user) return;
  if (expectedOwnerKey !== undefined) {
    const uid = String(user.id || "");
    const uname = String(user.name || "");
    if (
      !expectedOwnerKey ||
      (expectedOwnerKey !== uid && expectedOwnerKey !== uname)
    ) {
      return;
    }
  }

  const { primaryKey, legacyKeys } = getSessionKeys();
  // Prevent unauthenticated or guest sessions from polluting persistent storage
  if (!primaryKey) return;

  // Don't save empty/trivial sessions with no selected stock and default parameters
  if (
    !data.ticker &&
    data.marketMode === "normal" &&
    data.marginOfSafety === 0
  ) {
    return;
  }

  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(primaryKey, serialized);
    // Mirror to other user-specific key variants to maintain backward compatibility
    for (const key of legacyKeys) {
      localStorage.setItem(key, serialized);
    }
    // Proactively purge any unnamespaced or guest keys
    localStorage.removeItem(SESSION_BASE_KEY);
    localStorage.removeItem(`${SESSION_BASE_KEY}_guest`);
    localStorage.removeItem(`${SESSION_BASE_KEY}_GUEST`);
    localStorage.removeItem(`guest_${SESSION_BASE_KEY}`);
    localStorage.removeItem(`GUEST_${SESSION_BASE_KEY}`);
  } catch {
    // localStorage might be full or disabled
  }
}

export function loadSession(): SessionData | null {
  if (typeof window === "undefined") return null;

  try {
    // Wipe any legacy un-namespaced or guest sessions to prevent cross-contamination
    localStorage.removeItem(SESSION_BASE_KEY);
    localStorage.removeItem(`${SESSION_BASE_KEY}_guest`);
    localStorage.removeItem(`${SESSION_BASE_KEY}_GUEST`);
    localStorage.removeItem(`guest_${SESSION_BASE_KEY}`);
    localStorage.removeItem(`GUEST_${SESSION_BASE_KEY}`);

    const { primaryKey, legacyKeys } = getSessionKeys();
    // Guests or unauthenticated sessions never load persistent state
    if (!primaryKey) return null;

    let raw = localStorage.getItem(primaryKey);

    // Fall back to alternate / legacy namespaced keys if primary hasn't been written yet
    if (!raw) {
      for (const legacyKey of legacyKeys) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          try {
            localStorage.setItem(primaryKey, legacyRaw);
          } catch {}
          break;
        }
      }
    }

    if (!raw) return null;

    const data = JSON.parse(raw) as SessionData;

    // Expire stale sessions
    if (Date.now() - (data.savedAt ?? 0) > SESSION_TTL_MS) {
      clearSession();
      return null;
    }

    // If it's a trivial session (no ticker, default mode), don't treat it as a "restored session"
    if (
      !data.ticker &&
      data.marketMode === "normal" &&
      data.marginOfSafety === 0
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    const { primaryKey, legacyKeys } = getSessionKeys();
    if (primaryKey) localStorage.removeItem(primaryKey);
    for (const k of legacyKeys) {
      localStorage.removeItem(k);
    }
    localStorage.removeItem(SESSION_BASE_KEY);
    localStorage.removeItem(`${SESSION_BASE_KEY}_guest`);
    localStorage.removeItem(`${SESSION_BASE_KEY}_GUEST`);
    localStorage.removeItem(`guest_${SESSION_BASE_KEY}`);
    localStorage.removeItem(`GUEST_${SESSION_BASE_KEY}`);
  } catch {
    // ignore
  }
}
