import { createJSONStorage } from "zustand/middleware";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import CryptoJS from "crypto-js";
import { getSessionKey } from "@/shared/api/api";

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
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      const raw = localStorage.getItem(`${baseKey}${userName}`);
      if (!raw) return null;
      const key = getSessionKey();
      if (!key) return raw; // Fallback if no session key (e.g. guest mode)
      try {
        const bytes = CryptoJS.AES.decrypt(raw, key);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);
        return decrypted || raw; // Fallback to raw if decryption yields empty (e.g. legacy plaintext data)
      } catch (e) {
        return raw;
      }
    },
    setItem: (name: string, value: string) => {
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      const key = getSessionKey();
      let storedValue = value;
      if (key) {
        storedValue = CryptoJS.AES.encrypt(value, key).toString();
      }
      localStorage.setItem(`${baseKey}${userName}`, storedValue);
    },
    removeItem: (name: string) => {
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      localStorage.removeItem(`${baseKey}${userName}`);
    },
  }));
}
