import { create } from "zustand";

// Wait, I will use relative paths just to be safe until TS aliases are fully verified.
import { api as legacyApi, hashPin as legacyHashPin } from "@/shared/api/api";

interface User {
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
  login: (name: string) => Promise<User>;
  logout: () => Promise<void>;
  updateUserPin: (name: string, newPin: string) => Promise<void>;
  updateUserName: (
    oldName: string,
    newName: string,
  ) => Promise<User | undefined>;
  refreshUsers: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  users: [],
  currentUser: null,
  isAuthLoading: true,

  initAuth: async () => {
    try {
      set({ isAuthLoading: true });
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
          const allUsers = usersStr ? JSON.parse(usersStr) : [];
          if (allUsers.length === 0) {
            const legacyUser = { name: legacyName, email: "", pin: "1234" };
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

      const usersStr =
        window.localStorage.getItem("finance_app_users_list") || "[]";
      let allUsers = [];
      try {
        allUsers = JSON.parse(usersStr);
      } catch {
        /* ignore */
      }
      if (!Array.isArray(allUsers)) allUsers = [];

      const defaultAdmins = [
        {
          name: "s1234",
          email: "gm@financeos.com",
          pin: await legacyHashPin("1234"),
          role: "superadmin",
          status: "active",
          disabledModules: {},
          created_at: new Date().toISOString(),
          last_active: new Date().toISOString(),
        },
        {
          name: "m1234",
          email: "manager@financeos.com",
          pin: await legacyHashPin("1234"),
          role: "admin",
          status: "active",
          disabledModules: {},
          created_at: new Date().toISOString(),
          last_active: new Date().toISOString(),
        },
        {
          name: "e1234",
          email: "employee@financeos.com",
          pin: await legacyHashPin("1234"),
          role: "employee",
          status: "active",
          disabledModules: {},
          created_at: new Date().toISOString(),
          last_active: new Date().toISOString(),
        },
        {
          name: "user",
          email: "user@hayat.com",
          pin: await legacyHashPin("1234"),
          role: "user",
          status: "active",
          disabledModules: {},
          created_at: new Date().toISOString(),
          last_active: new Date().toISOString(),
        },
      ];

      let listChanged = false;
      const oldDemoNames = [
        "المدير العام (تجريبي)",
        "General Manager (Demo)",
        "المدير (تجريبي)",
        "Manager (Demo)",
        "الموظف (تجريبي)",
        "Employee (Demo)",
      ];
      const initialLen = allUsers.length;
      allUsers = allUsers.filter((u) => !oldDemoNames.includes(u.name));
      if (allUsers.length !== initialLen) listChanged = true;

      defaultAdmins.forEach((admin) => {
        const existingIdx = allUsers.findIndex((u) => u.name === admin.name);
        if (existingIdx === -1) {
          const credsStr = window.localStorage.getItem(
            "finance_app_credentials",
          );
          const creds = credsStr ? JSON.parse(credsStr) : {};
          creds[admin.name] = admin.pin;
          window.localStorage.setItem(
            "finance_app_credentials",
            JSON.stringify(creds),
          );
          const safeAdmin = { ...admin };
          // @ts-ignore
          delete safeAdmin.pin;
          allUsers.push(safeAdmin);
          listChanged = true;
        } else {
          const existing = allUsers[existingIdx];
          // @ts-ignore
          if (existing.pin !== admin.pin) {
            allUsers[existingIdx] = { ...existing, pin: admin.pin };
            listChanged = true;
          }
        }
      });

      if (listChanged) {
        window.localStorage.setItem(
          "finance_app_users_list",
          JSON.stringify(allUsers),
        );
      }

      const [sessionUser, fetchedUsers] = await Promise.all([
        legacyApi.getSession(),
        legacyApi.getAllUsers(),
      ]);

      set({ currentUser: sessionUser, users: fetchedUsers });

      try {
        const { useFinanceStore } = await import("@/shared/store/financeStore");
        const { useAppStore } = await import("@/shared/store/useAppStore");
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
    const newUser = await legacyApi.register(payload);
    set({ users: await legacyApi.getAllUsers(), currentUser: newUser });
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

  login: async (name) => {
    const user = await legacyApi.login(name);
    set({ currentUser: user });

    // Rehydrate dynamically scoped stores
    try {
      const { useFinanceStore } = await import("@/shared/store/financeStore");
      const { useAppStore } = await import("@/shared/store/useAppStore");
      // Explicitly clear in-memory state so prior user data doesn't persist if new user has no saved data
      useFinanceStore.setState({
        assets: [],
        liabilities: [],
        debts: [],
        portfolio: [],
      });
      useAppStore.setState({ isSidebarOpen: true, activeModule: null });
      useFinanceStore.persist.rehydrate();
      useAppStore.persist.rehydrate();
    } catch (e) {
      console.error("Rehydration failed", e);
    }

    return user;
  },

  logout: async () => {
    sessionStorage.removeItem("hayat_lock_state");
    await legacyApi.logout();
    set({ currentUser: null });

    // Rehydrate dynamically scoped stores (loads default/null user state)
    try {
      const { useFinanceStore } = await import("@/shared/store/financeStore");
      const { useAppStore } = await import("@/shared/store/useAppStore");
      // Explicitly clear in-memory state to purge current user's data on logout
      useFinanceStore.setState({
        assets: [],
        liabilities: [],
        debts: [],
        portfolio: [],
      });
      useAppStore.setState({ isSidebarOpen: true, activeModule: null });
      useFinanceStore.persist.rehydrate();
      useAppStore.persist.rehydrate();
    } catch (e) {
      console.error("Rehydration failed", e);
    }
  },

  updateUserPin: async (name, newPin) => {
    await legacyApi.updatePin(name, newPin);
    const { currentUser } = get();
    const users = await legacyApi.getAllUsers();
    set({ users });
    if (currentUser?.name === name) {
      set({ currentUser: { ...currentUser, pin: newPin } as any });
    }
  },

  updateUserName: async (oldName, newName) => {
    const updatedUser = await legacyApi.updateUserName(
      oldName,
      oldName,
      newName,
    );
    if (updatedUser) {
      const users = await legacyApi.getAllUsers();
      const { currentUser } = get();
      set({ users });
      if (currentUser?.name === oldName) {
        set({ currentUser: updatedUser });
      }
    }
    return updatedUser;
  },

  refreshUsers: async () => {
    const users = await legacyApi.getAllUsers();
    const sessionUser = await legacyApi.getSession();
    set({ users, currentUser: sessionUser });
  },
}));
