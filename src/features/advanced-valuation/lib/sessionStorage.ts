/**
 * Session Persistence — Feature 4
 * Saves/restores user session to localStorage.
 * API prices and EPS are NOT persisted — always re-fetched on restore.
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

const SESSION_BASE_KEY = "hayatech_stockval_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSessionKey(): string {
  const user = useAuthStore.getState().currentUser;
  return user?.name
    ? `${SESSION_BASE_KEY}_${user.name}`
    : `${SESSION_BASE_KEY}_GUEST`;
}

export function saveSession(data: SessionData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getSessionKey(), JSON.stringify(data));
  } catch {
    // localStorage might be full or disabled
  }
}

export function loadSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  try {
    // Wipe any legacy un-namespaced sessions to prevent cross-contamination
    if (localStorage.getItem(SESSION_BASE_KEY)) {
      localStorage.removeItem(SESSION_BASE_KEY);
    }
    const raw = localStorage.getItem(getSessionKey());
    if (!raw) return null;
    const data = JSON.parse(raw) as SessionData;
    // Expire stale sessions
    if (Date.now() - (data.savedAt ?? 0) > SESSION_TTL_MS) {
      clearSession();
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
    localStorage.removeItem(getSessionKey());
  } catch {
    // ignore
  }
}
