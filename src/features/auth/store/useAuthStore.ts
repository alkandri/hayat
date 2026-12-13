import { create } from "zustand";

// Wait, I will use relative paths just to be safe until TS aliases are fully verified.
import { api as legacyApi, hashPin as legacyHashPin } from "@/shared/api/api";
import { useFinanceStore } from "@/shared/store/financeStore";
import { useAppStore } from "@/shared/store/useAppStore";
import { useStockStore } from "@/features/advanced-valuation/store/useStockStore";

import { purgeLegacyStorage } from "@/bootstrap/purgeLegacyKeys";
import { dropLegacyLockPin } from "@/shared/hooks/useScreenLock";

interface User {
  id?: string;
  name: string;
  email: string;
  role: string;
  status: string;
  disabledModules: Record<string, boolean>;
  created_at: string;
  last_active: string;
}

interface AuthState {
  users: User[];
  currentUser: User | null;
  isAuthLoading: boolean;

  // Actions
  initAuth: () => Promise<void>;
  register: (payload: any) => Promise<User>;
  createStaffUser: (payload: any) => Promise<User>;
  login: (name: string, pin?: string) => Promise<User>;
  logout: () => Promise<void>;
  updateUserPin: (
    name: string,
    newPin: string,
    currentPin?: string,
    recoveryCode?: string,
  ) => Promise<void>;
  updateUserName: (
    oldName: string,
    newName: string,
  ) => Promise<User | undefined>;
  refreshUsers: () => Promise<void>;
}

const getInitialCurrentUser = (): User | null => {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const stored = window.localStorage.getItem("finance_app_current_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.name || parsed.id)) {
          return {
            ...parsed,
            role: parsed.role || "user",
            status: parsed.status || "active",
            disabledModules: parsed.disabledModules || {},
          };
        }
      }
    } catch (e) {}
  }
  return null;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  users: [],
  currentUser: getInitialCurrentUser(),
  isAuthLoading: true,

  initAuth: async () => {
    try {
      set({ isAuthLoading: true });
      purgeLegacyStorage();
      // Legacy Migration
      const legacyUserName = window.localStorage.getItem(
        "finance_app_userName",
      );
      if (legacyUserName) {
        const legacyName = JSON.parse(legacyUserName);
        const legacyData = window.localStorage.getItem("finance_app_data");
        if (legacyData) {
          window.localStorage.setItem(
            `finance_app_data_${legacyName}`,
            legacyData,
          );
          window.localStorage.removeItem("finance_app_userName");
          const usersStr = window.localStorage.getItem(
            "finance_app_users_list",
          );
          let allUsers: any[] = [];
          try {
            const parsed = usersStr ? JSON.parse(usersStr) : [];
            allUsers = Array.isArray(parsed) ? parsed : [];
          } catch (e) {
            allUsers = [];
          }
          if (allUsers.length === 0) {
            const legacyUser = { name: legacyName, email: "" };
            window.localStorage.setItem(
              "finance_app_users_list",
              JSON.stringify([legacyUser]),
            );
            window.localStorage.setItem(
              "finance_app_current_user",
              JSON.stringify(legacyUser),
            );
          }
        }
      }

      // Removed seeded accounts and demo credentials injection

      const [sessionUser, fetchedUsers] = await Promise.all([
        legacyApi.getSession(),
        legacyApi.getAllUsers(),
      ]);

      const prevUser = get().currentUser;
      const sessionNorm = String(sessionUser?.name || "")
        .trim()
        .normalize("NFC")
        .toLowerCase();
      const prevNorm = String(prevUser?.name || "")
        .trim()
        .normalize("NFC")
        .toLowerCase();
      const resolvedUser = sessionUser
        ? {
            ...sessionUser,
            id:
              sessionUser.id ||
              (sessionNorm && sessionNorm === prevNorm
                ? prevUser?.id
                : undefined),
          }
        : null;

      set({ currentUser: resolvedUser, users: fetchedUsers });

      try {
        useFinanceStore.persist.rehydrate();
        useAppStore.persist.rehydrate();
      } catch (e) {
        console.error("Rehydration failed in init", e);
      }
    } catch (err) {
      console.error("Auth init failed:", err);
    } finally {
      set({ isAuthLoading: false });
    }
  },

  register: async (payload) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("hayatech_stockval_session");
        localStorage.removeItem("hayat_simulated");
        localStorage.removeItem("hayatech_stockval_session_guest");
        localStorage.removeItem("GUEST_hayatech_stockval_session");
        localStorage.removeItem("guest_hayatech_stockval_session");
        localStorage.removeItem("myportfolios.portfolios.v1");
        localStorage.removeItem("myportfolios.transactions.v1");
        localStorage.removeItem(
          "myportfolios.portfolios.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.transactions.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.targets.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.incomeTarget.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.costOverrides.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem("hayat_finance_store");
        localStorage.removeItem("hayat_finance_store_guest");
        localStorage.removeItem("hayat_lock_prefs:guest");
        localStorage.removeItem("finance_app_data_guest");
        localStorage.removeItem("hayat_debt_store");
      } catch (e) {}
    }

    if (typeof window !== "undefined") (window as any).isSwitchingUser = true;

    try {
      useFinanceStore.setState({
        assets: [],
        liabilities: [],
        debts: [],
        portfolio: [],
      });
      useAppStore.setState({ isSidebarOpen: true, activeModule: null });
      useStockStore.getState().reset();
    } catch (e) {}

    let newUser: User;
    try {
      newUser = await legacyApi.register(payload);
    } catch (err) {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;
      throw err;
    }

    set({ users: await legacyApi.getAllUsers(), currentUser: newUser });

    // Fix C-5 / Q1: Rehydrate dynamically scoped stores for new user strictly after switching completes
    try {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;

      useFinanceStore.persist.rehydrate();
      useAppStore.persist.rehydrate();
    } catch (e) {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;
      console.error("Rehydration failed during register", e);
    }

    return newUser;
  },

  createStaffUser: async (payload) => {
    const { currentUser } = get();
    const newUser = await legacyApi.createStaffUser(
      currentUser?.name || "System",
      payload,
    );
    set({ users: await legacyApi.getAllUsers() });
    return newUser;
  },

  login: async (name, pin) => {
    if (typeof window !== "undefined") (window as any).isSwitchingUser = true;

    let user: User;
    try {
      user = await legacyApi.login(name, pin);
    } catch (err) {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;
      throw err;
    }

    try {
      useFinanceStore.setState({
        assets: [],
        liabilities: [],
        debts: [],
        portfolio: [],
      });
      useAppStore.setState({ isSidebarOpen: true, activeModule: null });
      useStockStore.getState().reset();
    } catch (e) {}

    set({ currentUser: user });
    // B-04: the old local screen-lock hash is no longer used (the lock unlocks with the account PIN);
    // drop it at sign-in too, not only on the next unlock. Same key as useScreenLock.
    try {
      dropLegacyLockPin(user?.email || user?.id || user?.name || null);
    } catch (e) {}

    // Rehydrate dynamically scoped stores
    try {
      // Explicitly clear in-memory state so prior user data doesn't persist if new user has no saved data
      // Store already cleared above
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;

      useFinanceStore.persist.rehydrate();
      useAppStore.persist.rehydrate();
    } catch (e) {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;
      console.error("Rehydration failed", e);
    }

    return user;
  },

  logout: async () => {
    if (typeof window !== "undefined") (window as any).isSwitchingUser = true;
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("hayat_lock_state");
        sessionStorage.removeItem("finance_app_session_key");
        sessionStorage.removeItem("hayat_redirect_target");
        localStorage.removeItem("hayatech_stockval_session");
        localStorage.removeItem("hayat_simulated");
        localStorage.removeItem("hayatech_stockval_session_guest");
        localStorage.removeItem("GUEST_hayatech_stockval_session");
        localStorage.removeItem("guest_hayatech_stockval_session");
        localStorage.removeItem("myportfolios.portfolios.v1");
        localStorage.removeItem("myportfolios.transactions.v1");
        localStorage.removeItem(
          "myportfolios.portfolios.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.transactions.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.targets.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.incomeTarget.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem(
          "myportfolios.costOverrides.v1.unauthenticated_dummy_key",
        );
        localStorage.removeItem("hayat_finance_store");
        localStorage.removeItem("hayat_finance_store_guest");
        localStorage.removeItem("hayat_lock_prefs:guest");
        localStorage.removeItem("finance_app_data_guest");
        localStorage.removeItem("hayat_debt_store");
      } catch (e) {}
    }
    try {
      await legacyApi.logout();
    } catch (e) {}

    try {
      useFinanceStore.setState({
        assets: [],
        liabilities: [],
        debts: [],
        portfolio: [],
      });
      useAppStore.setState({ isSidebarOpen: true, activeModule: null });
      useStockStore.getState().reset();
    } catch (e) {}

    set({ currentUser: null });

    // Rehydrate dynamically scoped stores (loads default/null user state)
    try {
      // Explicitly clear in-memory state to purge current user's data on logout
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;

      useFinanceStore.persist.rehydrate();
      useAppStore.persist.rehydrate();
    } catch (e) {
      if (typeof window !== "undefined")
        (window as any).isSwitchingUser = false;
      console.error("Rehydration failed", e);
    }
  },

  updateUserPin: async (name, newPin, currentPin, recoveryCode) => {
    // A self-service PIN change must prove the current PIN, or a one-time code e-mailed to the
    // registered address (recovery flow). Both are enforced server-side.
    await legacyApi.updatePin(name, newPin, currentPin, recoveryCode);
    const { currentUser } = get();
    const users = await legacyApi.getAllUsers();
    set({ users });
    if (currentUser?.name === name) {
      const safeUser = {
        ...(currentUser as any),
        pinLength: String(newPin || "").length,
      };
      delete safeUser.pin;
      set({ currentUser: safeUser });
    }
  },

  updateUserName: async (oldName, newName) => {
    if (!oldName || !newName || oldName === newName) {
      return get().currentUser;
    }
    const updatedUser = await legacyApi.updateUserName(
      oldName,
      oldName,
      newName,
    );
    if (updatedUser && typeof updatedUser === "object") {
      const users = await legacyApi.getAllUsers();
      const { currentUser } = get();
      set({ users });
      if (
        currentUser?.name === oldName ||
        (currentUser as any)?.id === (updatedUser as any).id
      ) {
        set({ currentUser: updatedUser as any });
      }
      try {
        useFinanceStore.persist.rehydrate();
        useAppStore.persist.rehydrate();
      } catch (e) {}
    }
    return updatedUser;
  },

  refreshUsers: async () => {
    const users = await legacyApi.getAllUsers();
    const sessionUser = await legacyApi.getSession();
    const prevUser = get().currentUser as any;
    if (!sessionUser) {
      set({ users, currentUser: null });
      return;
    }
    const prevNorm = String(prevUser?.name || "")
      .trim()
      .normalize("NFC")
      .toLowerCase();
    const sessionNorm = String((sessionUser as any).name || "")
      .trim()
      .normalize("NFC")
      .toLowerCase();
    const isSameIdentity = Boolean(
      prevNorm && sessionNorm && prevNorm === sessionNorm,
    );
    const matchedUser = users.find(
      (u: any) =>
        ((sessionUser as any).id && u.id === (sessionUser as any).id) ||
        String(u.name || "")
          .trim()
          .normalize("NFC")
          .toLowerCase() === sessionNorm,
    ) as any;
    const resolvedUser: any = {
      ...(isSameIdentity ? prevUser : {}),
      ...matchedUser,
      ...sessionUser,
      id:
        (sessionUser as any).id ||
        matchedUser?.id ||
        (isSameIdentity ? prevUser?.id : undefined),
    };
    delete resolvedUser.pin;
    set({ users, currentUser: resolvedUser });
  },
}));
