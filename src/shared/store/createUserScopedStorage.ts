import { createJSONStorage } from "zustand/middleware";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/**
 * Creates a dynamically scoped localStorage persistence object for Zustand.
 * The key will be resolved at runtime using the currently authenticated user's name.
 *
 * @param baseKey The base name for the store (e.g., 'hayat_finance_store')
 */
export function createUserScopedStorage(baseKey: string) {
  return createJSONStorage(() => ({
    getItem: (name: string) => {
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      return localStorage.getItem(`${baseKey}${userName}`);
    },
    setItem: (name: string, value: string) => {
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      localStorage.setItem(`${baseKey}${userName}`, value);
    },
    removeItem: (name: string) => {
      const user = useAuthStore.getState().currentUser;
      const userName = user?.name ? `_${user.name}` : "";
      localStorage.removeItem(`${baseKey}${userName}`);
    },
  }));
}
