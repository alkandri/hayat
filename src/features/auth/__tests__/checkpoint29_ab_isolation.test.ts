import { describe, it, expect, beforeEach, vi } from "vitest";
import { api } from "@/shared/api/api";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useFinanceStore } from "@/shared/store/financeStore";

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
  isSwitchingUser: false,
};
(globalThis as any).localStorage = mockLocal;
(globalThis as any).sessionStorage = mockSession;

describe("DEF-01: Controlled A/B Cross-Account Isolation Test (New Next.js Architecture)", () => {
  const backendUserData: Record<string, any> = {};

  let currentSessionUser: { name: string; id: string } | null = null;

  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    currentSessionUser = null;
    for (const k in backendUserData) delete backendUserData[k];
    vi.restoreAllMocks();

    // Mock API auth endpoints and user data
    global.fetch = async (url: any, opts: any) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/auth")) {
        if (opts?.method === "DELETE") {
          currentSessionUser = null;
          return { ok: true, json: async () => ({ success: true }) } as any;
        }
        if (opts?.method === "POST") {
          const body = JSON.parse(opts.body || "{}");
          const userId = body.id || `uuid-${body.name}`;
          currentSessionUser = { name: body.name, id: userId };
          return {
            ok: true,
            json: async () => ({
              success: true,
              user: {
                id: userId,
                name: body.name,
                email: body.email,
                role: "user",
              },
              salt: `salt-for-${body.name}`,
              role: "user",
            }),
          } as any;
        }
      }

      if (urlStr.includes("/api/user/data")) {
        if (!currentSessionUser) {
          return {
            ok: false,
            status: 401,
            json: async () => ({ error: "Unauthorized" }),
          } as any;
        }

        const requestedId =
          opts?.headers?.["x-user-id"] || currentSessionUser.id;
        const isOwner =
          requestedId === currentSessionUser.id ||
          requestedId === currentSessionUser.name;
        if (!isOwner) {
          return {
            ok: false,
            status: 403,
            json: async () => ({
              error: "Forbidden: Cross-account data access denied",
            }),
          } as any;
        }

        if (opts?.method === "POST") {
          backendUserData[requestedId] = JSON.parse(opts.body || "{}");
          return { ok: true, json: async () => ({ success: true }) } as any;
        }

        if (backendUserData[requestedId]) {
          return {
            ok: true,
            json: async () => backendUserData[requestedId],
          } as any;
        }
        return {
          ok: false,
          status: 404,
          json: async () => ({ error: "Not found" }),
        } as any;
      }

      return { ok: true, json: async () => ({}) } as any;
    };
  });

  it("proves zero-leakage isolation between Account A and Account B across entire lifecycle", async () => {
    // ==========================================
    // Phase 1: Account A Registration & Data Entry
    // ==========================================
    const userA = await useAuthStore.getState().register({
      name: "خالد الشمري",
      email: "khaled.qa@example.com",
      pin: "54321",
    });

    expect(userA).toBeDefined();
    expect(userA.name).toBe("خالد الشمري");
    const userAId = userA.id;

    // Account A adds debt (Debt Snowball 50,000 KWD)
    useFinanceStore.getState().updateDebts([
      {
        id: "debt-a-1",
        name: "قرض بنكي",
        balance: 50000,
        minPayment: 750,
        interestRate: 5,
      },
    ]);

    // Account A adds Balance Sheet items
    useFinanceStore.getState().setAssets([
      {
        id: "asset-a-1",
        name: "وديعة بنكية",
        value: 12000,
        category: "liquid",
      },
    ]);
    useFinanceStore.getState().setLiabilities([
      {
        id: "liab-a-1",
        name: "بطاقة ائتمان",
        value: 1500,
        category: "current",
      },
    ]);

    // Account A adds Portfolio assets
    useFinanceStore.getState().updatePortfolio([
      {
        id: "port-a-1",
        ticker: "BOUBYAN.KW",
        quantity: 5000,
        currentPrice: 0.65,
      },
    ]);

    // Verify Account A in-memory & persisted state
    expect(useFinanceStore.getState().debts).toHaveLength(1);
    expect(useFinanceStore.getState().debts[0].balance).toBe(50000);
    expect(useFinanceStore.getState().assets).toHaveLength(2);
    expect(useFinanceStore.getState().portfolio).toHaveLength(1);

    // Save encrypted financial data to storage vault for Account A
    await api.saveFinancialData(userAId, {
      debts: useFinanceStore.getState().debts,
      assets: useFinanceStore.getState().assets,
      liabilities: useFinanceStore.getState().liabilities,
      portfolio: useFinanceStore.getState().portfolio,
      salary: 2500,
    });

    // ==========================================
    // Phase 2: Account A Logs Out
    // ==========================================
    await useAuthStore.getState().logout();

    // Verify store and session are completely cleared
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().assets).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);
    expect(useFinanceStore.getState().portfolio).toEqual([]);
    expect(mockSession.getItem("finance_app_session_key")).toBeNull();

    // ==========================================
    // Phase 3: Account B Fresh Registration
    // ==========================================
    const userB = await useAuthStore.getState().register({
      name: "سارة الدوسري",
      email: "sarah.qa@example.com",
      pin: "54321", // Same PIN to stress test salt differentiation & key isolation
    });

    expect(userB).toBeDefined();
    expect(userB.name).toBe("سارة الدوسري");
    const userBId = userB.id;
    expect(userBId).not.toBe(userAId);

    // CRITICAL DEF-01 VERIFICATION:
    // Account B must see genuine empty state across all modules
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().assets).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);
    expect(useFinanceStore.getState().portfolio).toEqual([]);

    const userBStoredData = await api.getFinancialData(userBId);
    expect(userBStoredData).toBeNull(); // Fresh account has zero stored records

    // CRITICAL DEF-01 ACCESS TEST:
    // Even if Account B's client attempts to request Account A's storage ID,
    // cryptographic isolation and salt separation prevent unauthorized decryption.
    const crossAccessAttempt = await api.getFinancialData(userAId);
    expect(crossAccessAttempt).toBeNull();

    // ==========================================
    // Phase 4: Account B Enters Their Own Data
    // ==========================================
    useFinanceStore.getState().updateDebts([
      {
        id: "debt-b-1",
        name: "أقساط سيارة",
        balance: 6500,
        minPayment: 210,
        interestRate: 3.5,
      },
    ]);
    useFinanceStore.getState().setAssets([
      {
        id: "asset-b-1",
        name: "محفظة استثمارية",
        value: 8000,
        category: "investment",
      },
    ]);

    await api.saveFinancialData(userBId, {
      debts: useFinanceStore.getState().debts,
      assets: useFinanceStore.getState().assets,
      salary: 1400,
    });

    expect(useFinanceStore.getState().debts).toHaveLength(1);
    expect(useFinanceStore.getState().debts[0].balance).toBe(6500);

    // ==========================================
    // Phase 5: Account B Logs Out -> Account A Logs Back In
    // ==========================================
    await useAuthStore.getState().logout();
    expect(useFinanceStore.getState().debts).toEqual([]);

    // Account A logs back in
    await useAuthStore.getState().login("خالد الشمري");
    expect(useAuthStore.getState().currentUser?.name).toBe("خالد الشمري");

    // Retrieve and restore Account A data
    const restoredA = await api.getFinancialData(userAId);
    expect(restoredA).not.toBeNull();
    expect(restoredA.debts).toHaveLength(1);
    expect(restoredA.debts[0].balance).toBe(50000);
    expect(restoredA.debts[0].name).toBe("قرض بنكي");
    expect(restoredA.assets[0].value).toBe(12000);
    expect(restoredA.salary).toBe(2500);

    // Verify Account A does NOT have Account B's car loan (6,500 KWD)
    const hasAccountBData = restoredA.debts.some(
      (d: any) => d.name === "أقساط سيارة" || d.balance === 6500,
    );
    expect(hasAccountBData).toBe(false);

    // Rehydrate Zustand store for Account A
    useFinanceStore.getState().updateDebts(restoredA.debts);
    useFinanceStore.getState().setAssets(restoredA.assets);
    expect(useFinanceStore.getState().debts[0].balance).toBe(50000);
  });

  it("CP21 Q1: blocks stale Account A ('Audit Final QA') writes from leaking into fresh Account B ('Audit Final Two') before and after reload", async () => {
    const userA = await useAuthStore.getState().register({
      name: "Audit Final QA",
      email: "audit.final.2026@example.com",
      pin: "9911",
    });
    const userAId = userA.id!;

    useFinanceStore.getState().updateDebts([
      {
        id: "car-debt-a",
        name: "car",
        balance: 8000,
        minPayment: 200,
        rate: 5,
      },
    ]);
    await api.saveFinancialData(userAId, {
      debtDestroyer: {
        debts: useFinanceStore.getState().debts,
        extraPayment: 0,
        userEdited: true,
      },
    });

    // Account A logs out; Account B registers fresh in the same browser
    await useAuthStore.getState().logout();
    const userB = await useAuthStore.getState().register({
      name: "Audit Final Two",
      email: "audit.final2.2026@example.com",
      pin: "4321",
    });
    const userBId = userB.id!;
    expect(userBId).not.toBe(userAId);

    // Simulate a late debounced / unload write from Account A firing while Account B is active
    await api.saveFinancialData(userAId, {
      debtDestroyer: {
        debts: [
          {
            id: "car-debt-a",
            name: "car",
            balance: 8000,
            minPayment: 200,
            rate: 5,
          },
        ],
        extraPayment: 0,
        userEdited: true,
      },
    });
    api.saveFinancialDataSync(userAId, {
      debtDestroyer: {
        debts: [
          {
            id: "car-debt-a",
            name: "car",
            balance: 8000,
            minPayment: 200,
            rate: 5,
          },
        ],
        extraPayment: 0,
        userEdited: true,
      },
    });

    // Verify Account B has zero debts in memory, zero server data, and zero local data even after reload/rehydrate
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);
    useFinanceStore.persist.rehydrate();
    expect(useFinanceStore.getState().debts).toEqual([]);
    const dataB = await api.getFinancialData(userBId);
    expect(dataB).toBeNull();
  });
});
