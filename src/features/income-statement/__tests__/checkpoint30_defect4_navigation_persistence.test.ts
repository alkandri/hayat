import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  api,
  setSessionKey,
  setVaultSessionKey,
  getSessionKey,
  hashPin,
} from "@/shared/api/api";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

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
  get length() {
    return Object.keys(this.store).length;
  }
  key(i: number) {
    return Object.keys(this.store)[i] || null;
  }
}

const mockLocal = new MockStorage();
const mockSession = new MockStorage();
(globalThis as any).window = {
  localStorage: mockLocal,
  sessionStorage: mockSession,
  scrollTo: () => {},
};
(globalThis as any).localStorage = mockLocal;
(globalThis as any).sessionStorage = mockSession;

describe("Checkpoint 30 Defect 4: Income Statement Navigation Away and Back Persistence", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
    vi.clearAllMocks();
  });

  it("1. without a vault key nothing is encrypted locally but the server copy is sent; with the vault key the local copy is written and restores", async () => {
    const userId = "9c805d6b-2361-44c5-877b-d3f4865e19e4";
    const testUser = {
      id: userId,
      name: "سلمى القحطاني",
      email: "salma@example.com",
      role: "user",
      status: "active",
      salt: "test-salt-1234",
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    };

    mockLocal.setItem("finance_app_current_user", JSON.stringify(testUser));
    mockLocal.setItem("finance_app_users_list", JSON.stringify([testUser]));

    // Ensure session key is NOT in sessionStorage
    setSessionKey(null);
    expect(getSessionKey()).toBeNull();

    const posted: string[] = [];
    global.fetch = vi
      .fn()
      .mockImplementation(async (url: any, opts: any = {}) => {
        if (String(url).includes("/api/user/data") && opts.method === "POST") {
          posted.push(String(opts.body));
        }
        return { ok: false, status: 404, json: async () => ({}) };
      }) as any;

    const populatedIncomeStatement = {
      income: {
        salary: 3200,
        commissions: 500,
        rental: 450,
        freelance: 300,
        dividends: 150,
        interest: 50,
        other1: 100,
        other2: 0,
        jobOther1: 0,
        jobOther2: 0,
      },
      expenses: {
        rent: 450,
        carPmt: 180,
        homeIns: 180,
        groceries: 220,
        dining: 150,
        mobile: 30,
        fedTax: 0,
        stateTax: 0,
        ssTax: 50,
        hcTax: 0,
        otherTax: 0,
        mortgage: 0,
        utilities: 60,
        cable: 20,
        propTax: 0,
        homeMaint: 40,
        furniture: 0,
        carIns: 50,
        carMaint: 30,
        gas: 40,
        parking: 10,
        transit: 0,
        transportOther: 0,
        coffee: 25,
        otherFood: 30,
        otherLoans: 100,
        daycare: 0,
        hobbies: 50,
        clothing: 80,
        healthIns: 60,
        gym: 35,
        otherExp1: 20,
      },
      improvedIncome: {
        salary: 3500,
        commissions: 600,
      },
      improvedExpenses: {
        rent: 400,
        carPmt: 180,
        groceries: 200,
      },
      custom: {
        incJob: [],
        incOther: [],
        expTaxes: [],
        expHousing: [],
        expCar: [],
        expFood: [],
        expOther: [],
      },
    };

    const fullData = {
      settings: { currencySymbol: "KWD", firstName: "سلمى" },
      incomeStatement: populatedIncomeStatement,
      exercise2: { totalIncome: 4650 },
      exercise3: { totalIncome: 4650, totalExpenses: 1720 },
    };

    // Round 9: with no vault key there is no fallback key (not the literal, not hashPin("0000", salt)).
    // Nothing is encrypted locally; the server copy still receives the data.
    await api.saveFinancialData(userId, fullData);
    expect(mockLocal.getItem(`finance_app_data_${userId}`)).toBeNull();
    expect(mockLocal.getItem(`finance_app_data_${testUser.name}`)).toBeNull();
    expect(posted.some((b) => b.includes('"salary":3200'))).toBe(true);

    // Signed in: the vault key derived from the PIN and the server salt encrypts the local copy.
    setVaultSessionKey(await (hashPin as any)("4829", testUser.salt));
    await api.saveFinancialData(userId, fullData);

    const storedBlob = mockLocal.getItem(`finance_app_data_${userId}`);
    expect(storedBlob).not.toBeNull();
    expect(storedBlob?.startsWith("U2FsdGVkX1")).toBe(true);

    // Verify it also synced to the display name key
    const nameBlob = mockLocal.getItem(`finance_app_data_${testUser.name}`);
    expect(nameBlob).toBe(storedBlob);

    // Decrypt and verify
    const loadedData = await api.getFinancialData(userId);
    expect(loadedData).not.toBeNull();
    expect(loadedData.incomeStatement.income.salary).toBe(3200);
    expect(loadedData.incomeStatement.income.commissions).toBe(500);
    expect(loadedData.incomeStatement.expenses.rent).toBe(450);
    expect(loadedData.incomeStatement.expenses.groceries).toBe(220);
    expect(loadedData.incomeStatement.improvedIncome.salary).toBe(3500);
    expect(loadedData.incomeStatement.improvedExpenses.rent).toBe(400);
  });

  it("2. Navigation away and back: preserves data across simulated unmount and page visits", async () => {
    const userId = "9c805d6b-2361-44c5-877b-d3f4865e19e4";
    const userName = "سلمى القحطاني";
    const testUser = {
      id: userId,
      name: userName,
      email: "salma@example.com",
      role: "user",
      status: "active",
      salt: "salt-salma-4321",
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    };

    mockLocal.setItem("finance_app_current_user", JSON.stringify(testUser));
    mockLocal.setItem("finance_app_users_list", JSON.stringify([testUser]));

    // A signed-in tab: the vault key derived from the PIN and the server salt (round 9: never "0000").
    setVaultSessionKey(await (hashPin as any)("4321", testUser.salt));

    global.fetch = vi.fn().mockImplementation(async (url: any) => {
      if (String(url).includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            name: testUser.name,
            id: testUser.id,
            salt: testUser.salt,
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;

    // Step 1: User populates Income Statement
    const incomeData = {
      income: { salary: 3200, commissions: 500 },
      expenses: { rent: 450, groceries: 220, carPmt: 180 },
      improvedIncome: { salary: 3500 },
      improvedExpenses: { rent: 400 },
      custom: {
        incJob: [],
        incOther: [],
        expTaxes: [],
        expHousing: [],
        expCar: [],
        expFood: [],
        expOther: [],
      },
    };

    const initialData = {
      incomeStatement: incomeData,
      settings: { currencySymbol: "KWD" },
    };

    // Step 2: Simulate unmount flush when navigating to /analytics
    // On unmount, updateExerciseDataSync calls saveFinancialDataSync
    api.saveFinancialDataSync(userId, initialData);

    const blobAfterUnmount = mockLocal.getItem(`finance_app_data_${userId}`);
    expect(blobAfterUnmount).not.toBeNull();
    expect(blobAfterUnmount?.startsWith("U2FsdGVkX1")).toBe(true);

    // Step 3: Simulate user visiting /analytics and /annual-tracker
    // Auth check runs: getSession() returns the exact same user ID
    const session = await api.getSession();
    expect(session.id).toBe(userId);
    expect(session.name).toBe(userName);

    // Step 4: Simulate user returning to /income-statement
    // Component fetches data for user
    const restoredData = await api.getFinancialData(userId);
    expect(restoredData).not.toBeNull();
    expect(restoredData.incomeStatement.income.salary).toBe(3200);
    expect(restoredData.incomeStatement.income.commissions).toBe(500);
    expect(restoredData.incomeStatement.expenses.rent).toBe(450);
    expect(restoredData.incomeStatement.expenses.groceries).toBe(220);
    expect(restoredData.incomeStatement.improvedIncome.salary).toBe(3500);
    expect(restoredData.incomeStatement.improvedExpenses.rent).toBe(400);

    // Verify that retrieving by display name also recovers the exact same data
    const restoredByName = await api.getFinancialData(userName);
    expect(restoredByName).not.toBeNull();
    expect(restoredByName.incomeStatement.income.salary).toBe(3200);
  });

  it("3. useAuthStore initAuth preserves user ID stability across GET /api/auth calls", async () => {
    const userId = "9c805d6b-2361-44c5-877b-d3f4865e19e4";
    const testUser = {
      id: userId,
      name: "سلمى القحطاني",
      email: "salma@example.com",
      role: "user",
      status: "active",
      salt: "salt-salma",
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    };
    mockLocal.setItem("finance_app_current_user", JSON.stringify(testUser));
    mockLocal.setItem("finance_app_users_list", JSON.stringify([testUser]));

    global.fetch = vi.fn().mockImplementation(async (url: any) => {
      if (String(url).includes("/api/auth")) {
        // Server returns user with id
        return {
          ok: true,
          json: async () => ({
            success: true,
            name: testUser.name,
            id: testUser.id,
            role: "user",
            salt: testUser.salt,
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }) as any;

    await useAuthStore.getState().initAuth();

    const curr = useAuthStore.getState().currentUser;
    expect(curr).not.toBeNull();
    expect(curr?.id).toBe(userId);
    expect(curr?.name).toBe("سلمى القحطاني");
  });
});
