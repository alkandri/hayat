import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { createUserScopedStorage } from "./createUserScopedStorage";

interface AppState {
  isSidebarOpen: boolean;
  activeModule: string | null;
  toggleSidebar: () => void;
  setActiveModule: (module: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isSidebarOpen: true,
      activeModule: null,
      toggleSidebar: () =>
        set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setActiveModule: (module) => set({ activeModule: module }),
    }),
    {
      name: "hayat-app-storage",
      storage: createUserScopedStorage("hayat-app-storage"),
    },
  ),
);
