import { describe, it, expect, beforeEach } from "vitest";
import { api, setSessionKey, getSessionKey } from "@/shared/api/api";

class MockStorage {
  store: Record<string, string> = {};
  getItem(key: string) {
    return this.store[key] !== undefined ? this.store[key] : null;
  }
  setItem(key: string, val: string) {
    this.store[key] = String(val);
  }
  removeItem(key: string) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

const mockLocal = new MockStorage();
const mockSession = new MockStorage();
(globalThis as any).window = {
  localStorage: mockLocal,
  sessionStorage: mockSession,
};
(globalThis as any).localStorage = mockLocal;
(globalThis as any).sessionStorage = mockSession;

describe("Q_NAME: User Storage Key Decoupling & ID Persistence", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  it("1. getSession and getAllUsers backfill and persist missing user IDs to localStorage", async () => {
    // Simulate legacy state where user was created without an id
    const legacyUser = {
      name: "خالد الشمري",
      email: "khalid@example.com",
      role: "user",
      status: "active",
    };
    mockLocal.setItem("finance_app_current_user", JSON.stringify(legacyUser));
    mockLocal.setItem("finance_app_users_list", JSON.stringify([legacyUser]));

    // Fetching session must generate and persist UUID
    const session = await api.getSession();
    expect(session).not.toBeNull();
    expect(session.id).toBeDefined();
    expect(typeof session.id).toBe("string");

    // Direct localStorage inspection confirms id is now saved in finance_app_current_user
    const persistedCurrent = JSON.parse(
      mockLocal.getItem("finance_app_current_user") || "{}",
    );
    expect(persistedCurrent.id).toBe(session.id);

    // getAllUsers must ensure all users in finance_app_users_list have id persisted
    const allUsers = await api.getAllUsers();
    expect(allUsers[0].id).toBe(session.id);

    const persistedList = JSON.parse(
      mockLocal.getItem("finance_app_users_list") || "[]",
    );
    expect(persistedList[0].id).toBe(session.id);
  });

  it("2. Legacy data under user display name is seamlessly migrated to user ID", async () => {
    global.fetch = async (url: any) => {
      if (String(url).includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({ salt: "salt-salem-1234" }),
        } as any;
      }
      return { ok: false, status: 404 } as any;
    };

    // Register user
    const user = await api.register({
      name: "سالم الكندري",
      email: "salem@example.com",
      pin: "1234",
    });
    const key = getSessionKey();
    expect(key).not.toBeNull();

    // Simulate legacy data saved under literal display name
    const sampleFinancialData = {
      salary: 2000,
      debts: [{ id: 1, name: "Car Loan", balance: 5000 }],
    };
    await api.saveFinancialData(user.name, sampleFinancialData);

    // Now query financial data using user.id (UUID)
    const loadedById = await api.getFinancialData(user.id);
    expect(loadedById).not.toBeNull();
    expect(loadedById.salary).toBe(2000);
    expect(loadedById.debts[0].balance).toBe(5000);

    // Verify it is now migrated under user.id in localStorage
    expect(mockLocal.getItem(`finance_app_data_${user.id}`)).not.toBeNull();
  });

  it("3. Renaming display name preserves stable user ID and does not orphan financial data", async () => {
    const backendData: Record<string, any> = {};
    global.fetch = async (url: any, opts: any) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({ salt: "salt-fatima-9876" }),
        } as any;
      }
      if (urlStr.includes("/api/user/data")) {
        const userId = opts?.headers?.["x-user-id"];
        if (opts?.method === "POST") {
          backendData[userId] = JSON.parse(opts.body);
          return { ok: true, json: async () => backendData[userId] } as any;
        }
        if (backendData[userId]) {
          return { ok: true, json: async () => backendData[userId] } as any;
        }
        return { ok: false, status: 404 } as any;
      }
      return { ok: false, status: 404 } as any;
    };

    const user = await api.register({
      name: "فاطمة العلي",
      email: "fatima@example.com",
      pin: "9876",
    });
    const stableId = user.id;

    // Save confidential financial data under stableId
    const data = {
      salary: 3500,
      savings: 15000,
    };
    await api.saveFinancialData(stableId, data);

    // Rename display name
    const renamed = await api.updateUserName(
      "فاطمة العلي",
      "فاطمة العلي",
      "فاطمة أحمد العلي",
    );
    expect(renamed.name).toBe("فاطمة أحمد العلي");
    expect(renamed.id).toBe(stableId); // Stable ID unchanged

    // User data is still retrievable via stableId without orphaning
    const loadedData = await api.getFinancialData(stableId);
    expect(loadedData.salary).toBe(3500);
    expect(loadedData.savings).toBe(15000);

    // Also accessible via new display name
    const loadedByNewName = await api.getFinancialData("فاطمة أحمد العلي");
    expect(loadedByNewName.salary).toBe(3500);
  });
});
