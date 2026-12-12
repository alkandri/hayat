import { createJSONStorage } from "zustand/middleware";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import CryptoJS from "crypto-js";
import {
  getLocalVaultKey,
  getSessionKey,
  resolveVaultKey,
} from "@/shared/api/api";

/**
 * Creates a dynamically scoped localStorage persistence object for Zustand.
 * The key will be resolved at runtime using the currently authenticated user's name.
 * Data is AES encrypted using a session key derived from the user's PIN.
 *
 * @param baseKey The base name for the store (e.g., 'hayat_finance_store')
 */
export function createUserScopedStorage(baseKey: string) {
  return createJSONStorage(() => ({
    getItem: (name: string) => {
      let user = useAuthStore.getState().currentUser;

      if (!user && typeof window !== "undefined") {
        try {
          const storedUser = localStorage.getItem("finance_app_current_user");
          if (storedUser) user = JSON.parse(storedUser);
        } catch (e) {}
      }
      const isFinanceStore = baseKey === "hayat_finance_store";
      const EMPTY_STATE = isFinanceStore
        ? JSON.stringify({
            state: { assets: [], liabilities: [], debts: [], portfolio: [] },
            version: 0,
          })
        : null;

      const userKey = user ? user.id || user.name : null;
      if (!userKey || userKey === "guest") return EMPTY_STATE;

      // Strictly prioritize stable user ID
      let raw = user?.id ? localStorage.getItem(`${baseKey}_${user.id}`) : null;
      if (!raw && user?.name) {
        // Fallback to legacy key using name and migrate to stable ID
        const legacyRaw = localStorage.getItem(`${baseKey}_${user.name}`);
        if (legacyRaw) {
          raw = legacyRaw;
          if (user?.id) {
            localStorage.setItem(`${baseKey}_${user.id}`, legacyRaw);
          }
        }
      }
      if (!raw && !user?.id && user?.name) {
        raw = localStorage.getItem(`${baseKey}_${user.name}`);
      }

      if (!raw) return EMPTY_STATE;
      // Prefer the vault key that belongs to *this* user; getSessionKey() is only the active one.
      const key =
        resolveVaultKey(userKey) ||
        resolveVaultKey(user?.id) ||
        resolveVaultKey(user?.name) ||
        getSessionKey();
      try {
        if (raw.startsWith("U2FsdGVkX1")) {
          const tryDecrypt = (k: string | null) => {
            if (!k) return "";
            try {
              const bytes = CryptoJS.AES.decrypt(raw as string, k);
              const out = bytes.toString(CryptoJS.enc.Utf8);
              return out && out.trim().startsWith("{") ? out : "";
            } catch {
              return "";
            }
          };
          const decrypted =
            tryDecrypt(key) || tryDecrypt("hayat_finance_local_secret_key");
          if (!decrypted) {
            if (!key) return EMPTY_STATE;
            console.warn(
              "Security Block: Decryption yielded empty content for user store:",
              userKey,
            );
            return EMPTY_STATE;
          }
          return decrypted;
        }
        return raw;
      } catch (e) {
        return EMPTY_STATE;
      }
    },
    setItem: (name: string, value: string) => {
      if (typeof window !== "undefined" && (window as any).isSwitchingUser)
        return;
      const authUser = useAuthStore.getState().currentUser;
      let storedUserObj: any = null;
      if (typeof window !== "undefined") {
        try {
          const storedUser = localStorage.getItem("finance_app_current_user");
          if (storedUser) storedUserObj = JSON.parse(storedUser);
        } catch (e) {}
      }
      // Q1 Cross-Account Isolation Guard:
      // Never persist store state if in-memory authUser and localStorage currentUser disagree (mid-switch race).
      if (authUser && storedUserObj) {
        const authKey = String(authUser.id || authUser.name || "")
          .trim()
          .toLowerCase();
        const localId = String(storedUserObj.id || "")
          .trim()
          .toLowerCase();
        const localName = String(storedUserObj.name || "")
          .trim()
          .toLowerCase();
        if (authKey && authKey !== localId && authKey !== localName) {
          return;
        }
      }
      const user = authUser || storedUserObj;
      const userKey = user ? user.id || user.name : null;
      if (!userKey || userKey === "guest") return;

      const activeUser = useAuthStore.getState().currentUser;
      let storedValue = value;
      if (baseKey === "hayat_finance_store") {
        // Only the vault key derived at sign-in may encrypt the finance store. In a tab without one
        // (e.g. a second tab) nothing is written, so the existing copy is never re-encrypted under a
        // key that can be reproduced from the device files.
        const key = getLocalVaultKey(
          activeUser?.id,
          activeUser?.name,
          user?.id,
          user?.name,
        );
        if (!key) return;
        storedValue = CryptoJS.AES.encrypt(value, key).toString();
      }

      if (user?.id) {
        localStorage.setItem(`${baseKey}_${user.id}`, storedValue);
      } else if (user?.name) {
        localStorage.setItem(`${baseKey}_${user.name}`, storedValue);
      }
    },
    removeItem: (name: string) => {
      if (typeof window !== "undefined" && (window as any).isSwitchingUser)
        return;
      let user = useAuthStore.getState().currentUser;
      if (!user && typeof window !== "undefined") {
        try {
          const storedUser = localStorage.getItem("finance_app_current_user");
          if (storedUser) user = JSON.parse(storedUser);
        } catch (e) {}
      }
      if (user?.id) localStorage.removeItem(`${baseKey}_${user.id}`);
      if (user?.name) localStorage.removeItem(`${baseKey}_${user.name}`);
    },
  }));
}
