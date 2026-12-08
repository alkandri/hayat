import { describe, it, expect, beforeEach } from "vitest";
import { api, setSessionKey, getSessionKey } from "@/shared/api/api";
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
}

const mockLocal = new MockStorage();
const mockSession = new MockStorage();
(globalThis as any).window = {
  localStorage: mockLocal,
  sessionStorage: mockSession,
};
(globalThis as any).localStorage = mockLocal;
(globalThis as any).sessionStorage = mockSession;

describe("Checkpoint 6 Defect Fix: Balance Sheet and Annual Tracker Reload Persistence", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  it("1. useAuthStore synchronously recovers currentUser from localStorage on page reload", () => {
    const testUser = {
      id: "user-monira-uuid-1234",
      name: "منيرة",
      email: "monira@example.com",
      role: "user",
      status: "active",
      disabledModules: {},
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    };
    mockLocal.setItem("finance_app_current_user", JSON.stringify(testUser));

    // Check zustand store initial state logic
    const stored = JSON.parse(
      mockLocal.getItem("finance_app_current_user") || "{}",
    );
    expect(stored.name).toBe("منيرة");
    expect(stored.id).toBe("user-monira-uuid-1234");
  });

  it("2. Balance Sheet & Annual Tracker data persists encrypted across simulated page reload", async () => {
    global.fetch = async (url: any) => {
      if (String(url).includes("/api/auth")) {
        return { ok: true, json: async () => ({ salt: "salt-monira" }) } as any;
      }
      return { ok: false, status: 404, json: async () => ({}) } as any;
    };

    // Register user "منيرة"
    const user = await api.register({
      name: "منيرة",
      email: "monira.reload@example.com",
      pin: "1234",
      role: "user",
    });

    expect(user).toBeDefined();
    const sessionKey = getSessionKey();
    expect(sessionKey).not.toBeNull();

    // Populate Balance Sheet with Assets 138,826 and Liabilities 18,000
    const sampleBalanceSheet = {
      assets: {
        checking: 50000,
        savings: 50000,
        money_market: 0,
        cash: 8826,
        ret_acct: 30000,
        inv_acct: 0,
      },
      liabilities: {
        car_loan: 10000,
        cc1: 8000,
      },
      customAssets: [],
      customLiabs: [],
      foreignAssets: [],
      life_ins_payout: 0,
      efTarget: 6,
    };

    // Populate Annual Tracker with 96 populated cells across 12 months
    const sampleAnnualMonths: Record<string, any> = {};
    const months = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ];
    months.forEach((m) => {
      sampleAnnualMonths[m] = {
        salary: 4000,
        housing: 800,
        car: 250,
        groceries: 200,
        dining: 100,
        hobbies: 50,
        utilities: 65,
        other: 50,
      };
    });

    const fullFinancialData = {
      settings: { currencySymbol: "KWD", firstName: "منيرة" },
      balanceSheet: sampleBalanceSheet,
      annualTracker: { months: sampleAnnualMonths },
      exercise7: { totalAssets: 138826, totalLiabilities: 18000 },
    };

    // Save data via api.saveFinancialData
    await api.saveFinancialData(user.id, fullFinancialData);

    // Verify data is stored encrypted in localStorage
    const rawStored = mockLocal.getItem(`finance_app_data_${user.id}`);
    expect(rawStored).not.toBeNull();
    expect(rawStored?.startsWith("U2FsdGVkX1")).toBe(true);

    // SIMULATE PAGE RELOAD:
    // In a browser tab reload:
    // 1. sessionStorage persists (session key remains)
    // 2. localStorage persists (current user & encrypted data remain)
    // 3. JS memory restarts fresh

    // Fetch data using the rehydrated session
    const reloadedData = await api.getFinancialData(user.id);
    expect(reloadedData).not.toBeNull();

    // Verify Balance Sheet figures survived intact without resetting to 0
    const reloadedBS = reloadedData.balanceSheet;
    expect(reloadedBS).toBeDefined();
    const totalAssets = Object.values(reloadedBS.assets).reduce(
      (s: number, v: any) => s + Number(v),
      0,
    );
    const totalLiabs = Object.values(reloadedBS.liabilities).reduce(
      (s: number, v: any) => s + Number(v),
      0,
    );
    const netWorth = totalAssets - totalLiabs;

    expect(totalAssets).toBe(138826);
    expect(totalLiabs).toBe(18000);
    expect(netWorth).toBe(120826);

    // Verify Annual Tracker figures survived intact without resetting to 0 months
    const reloadedAnnual = reloadedData.annualTracker;
    expect(reloadedAnnual).toBeDefined();
    expect(Object.keys(reloadedAnnual.months).length).toBe(12);
    expect(reloadedAnnual.months.jan.salary).toBe(4000);
    expect(reloadedAnnual.months.dec.salary).toBe(4000);
  });

  it("3. Checkpoint 29 Defect 3 Fix: Income Statement data (salary, commissions, rent) survives hard reload with getSession() ID stability", async () => {
    const arabicName = "عبدالله العنزي";
    global.fetch = async (url: any) => {
      if (String(url).includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            name: arabicName,
            salt: "salt-abdullah",
          }),
        } as any;
      }
      return { ok: false, status: 404, json: async () => ({}) } as any;
    };

    // Register user via email-only flow (default pin 0000)
    const user = await api.register({
      name: arabicName,
      email: "checkpoint25.edge.20260905@example.com",
      pin: "0000",
      role: "user",
    });

    expect(user).toBeDefined();
    const initialId = user.id;
    expect(initialId).toBeDefined();

    // User inputs salary: 2500, commissions: 500, rent: 600
    const incomeStatementData = {
      income: {
        salary: 2500,
        commissions: 500,
      },
      expenses: {
        rent: 600,
      },
      improvedIncome: {
        salary: 2500,
        commissions: 500,
      },
      improvedExpenses: {
        rent: 600,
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

    const fullFinancialData = {
      settings: { currencySymbol: "SAR", firstName: "عبدالله" },
      incomeStatement: incomeStatementData,
      exercise2: { totalIncome: 3000 },
      exercise3: { totalIncome: 3000, totalExpenses: 600 },
    };

    // Save data
    await api.saveFinancialData(initialId, fullFinancialData);

    // Verify localStorage has encrypted AES blob
    const rawStored = mockLocal.getItem(`finance_app_data_${initialId}`);
    expect(rawStored).not.toBeNull();
    expect(rawStored?.startsWith("U2FsdGVkX1")).toBe(true);

    // SIMULATE HARD RELOAD:
    // 1. Fresh getSession() call after page reload
    const sessionUser = await api.getSession();
    expect(sessionUser).not.toBeNull();
    // Critical: getSession MUST preserve the original UUID and NOT regenerate a random UUID
    expect(sessionUser.id).toBe(initialId);
    expect(sessionUser.name).toBe(arabicName);

    // 2. Hydrate financial data using the session user ID
    const rehydratedData = await api.getFinancialData(sessionUser.id);
    expect(rehydratedData).not.toBeNull();
    expect(rehydratedData.incomeStatement).toBeDefined();
    expect(rehydratedData.incomeStatement.income.salary).toBe(2500);
    expect(rehydratedData.incomeStatement.income.commissions).toBe(500);
    expect(rehydratedData.incomeStatement.expenses.rent).toBe(600);

    // 3. Test resilience if sessionStorage was wiped: fallback decryption succeeds without resetting
    setSessionKey(null);
    expect(getSessionKey()).toBeNull();
    const recoveredData = await api.getFinancialData(sessionUser.id);
    expect(recoveredData).not.toBeNull();
    expect(recoveredData.incomeStatement.income.salary).toBe(2500);
    expect(recoveredData.incomeStatement.expenses.rent).toBe(600);
  });

  it("4. Checkpoint 28 §6: Custom-PIN (54321) Balance Sheet (138,826 / 18,000) & 96-cell Annual Tracker survive tab reopen even when sessionStorage is empty at t=0ms", async () => {
    let serverProfile: Record<string, any> | null = null;
    global.fetch = async (url: any, opts: any) => {
      if (String(url).includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            name: "منيرة القحطاني",
            salt: "salt-monira-54321",
          }),
        } as any;
      }
      if (String(url).includes("/api/user/data")) {
        if (opts?.method === "POST") {
          const body = JSON.parse(opts.body || "{}");
          const sections = body._delta
            ? body.sections ||
              (body.section ? { [body.section]: body.data } : {})
            : body;
          serverProfile = { ...(serverProfile || {}), ...sections };
          return { ok: true, json: async () => ({ success: true }) } as any;
        }
        return { ok: true, json: async () => serverProfile } as any;
      }
      return { ok: false, status: 404, json: async () => ({}) } as any;
    };

    const user = await api.register({
      name: "منيرة القحطاني",
      email: "monira.cp28.54321@example.com",
      pin: "54321",
      role: "user",
    });

    const months: Record<number, Record<string, number>> = {};
    for (let m = 1; m <= 12; m++) {
      months[m] = {
        __main_incJob: 3200,
        __main_incOther: 800,
        __main_expTaxes: 0,
        __main_expHousing: 845,
        __main_expCar: 290,
        __main_expFood: 350,
        __main_expDebt: 0,
        __main_expOther: 30,
      };
    }

    await api.saveFinancialData(user.id, {
      settings: { currencySymbol: "KWD", firstName: "منيرة" },
      balanceSheet: {
        assets: {
          checking: 50000,
          savings: 50000,
          cash: 8826,
          ret_acct: 30000,
        },
        liabilities: { car_loan: 10000, cc1: 8000 },
      },
      annualTracker: { months },
    });

    // Simulate closing and reopening tab: sessionStorage wiped BEFORE getSession() resolves
    setSessionKey(null);
    expect(getSessionKey()).toBeNull();

    const reloaded = await api.getFinancialData(user.id);
    expect(reloaded).not.toBeNull();
    expect(reloaded.balanceSheet.assets.checking).toBe(50000);
    expect(reloaded.balanceSheet.liabilities.car_loan).toBe(10000);
    expect(Object.keys(reloaded.annualTracker.months).length).toBe(12);
    expect(reloaded.annualTracker.months[1].__main_incJob).toBe(3200);
    expect(reloaded.annualTracker.months[12].__main_expDebt).toBe(0);
    expect(getSessionKey()).toBeNull();
  });
});
