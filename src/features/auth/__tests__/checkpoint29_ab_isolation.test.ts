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
        if (!opts?.method || opts.method === "GET") {
          const sessionUser = currentSessionUser as {
            name: string;
            id: string;
          } | null;
          return {
            ok: true,
            json: async () =>
              sessionUser
                ? {
                    success: true,
                    name: sessionUser.name,
                    id: sessionUser.id,
                    role: "user",
                  }
                : { success: false, name: null, id: null },
          } as any;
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

  it("CP21 Self-Review Closure: proves 4-store isolation (Debt Snowball, Budget Editor, Trading Platform, Balance Sheet) across create-under-A -> hard-reload-under-B", async () => {
    const userA = await useAuthStore.getState().register({
      name: "Noura Almutairi",
      email: "noura.cp21@example.com",
      pin: "7744",
    });
    const userAId = userA.id!;

    // 1. Populate all 4 stores under Account A
    useFinanceStore.getState().updateDebts([
      {
        id: "d-a",
        name: "Auto Loan",
        balance: 11000,
        minPayment: 220,
        rate: 4.5,
      },
    ]);
    useFinanceStore.getState().setBalanceSheetAssets([
      {
        id: "bs_cash",
        name: "cash",
        amount: 25000,
        source: "balance-sheet",
      } as any,
    ]);
    useFinanceStore.getState().setBalanceSheetLiabilities([
      {
        id: "bs_margin",
        name: "margin",
        amount: 4000,
        source: "balance-sheet",
      } as any,
    ]);
    useFinanceStore.getState().setPortfolio([
      {
        id: "p-a",
        symbol: "AAPL",
        quantity: 15,
        avgPrice: 185,
        currentPrice: 192,
      } as any,
    ]);
    mockLocal.setItem(
      `myportfolios.portfolios.v1.${userAId}`,
      JSON.stringify([
        { id: "pf-a", name: "Noura Growth", baseCurrency: "USD" },
      ]),
    );
    mockLocal.setItem(
      `myportfolios.transactions.v1.${userAId}`,
      JSON.stringify([
        {
          id: "tx-a",
          portfolioId: "pf-a",
          ticker: "AAPL",
          side: "BUY",
          quantity: 15,
          purchasePrice: 185,
        },
      ]),
    );

    await api.saveFinancialData(userAId, {
      incomeStatement: {
        income: { salary: 3400 },
        expenses: { rent: 850 },
        userEdited: true,
      },
      balanceSheet: {
        assets: { cash: 25000 },
        liabilities: { margin: 4000 },
        userEdited: true,
      },
      debtDestroyer: {
        debts: useFinanceStore.getState().debts,
        extraPayment: 150,
        userEdited: true,
      },
    });

    // 2. Switch to brand-new Account B and simulate hard reload (F5)
    await useAuthStore.getState().logout();
    const userB = await useAuthStore.getState().register({
      name: "Faisal Alotaibi",
      email: "faisal.cp21@example.com",
      pin: "8822",
    });
    const userBId = userB.id!;

    // Simulate late unload writes from Account A across Budget Editor & Balance Sheet
    api.saveFinancialDataSync(userAId, {
      incomeStatement: {
        income: { salary: 3400 },
        expenses: { rent: 850 },
        userEdited: true,
      },
      balanceSheet: {
        assets: { cash: 25000 },
        liabilities: { margin: 4000 },
        userEdited: true,
      },
    });

    // Hard reload rehydration for Account B
    useFinanceStore.persist.rehydrate();
    const stateB = useFinanceStore.getState();
    expect(stateB.debts).toEqual([]);
    expect(stateB.assets).toEqual([]);
    expect(stateB.liabilities).toEqual([]);
    expect(stateB.portfolio).toEqual([]);

    expect(
      mockLocal.getItem(`myportfolios.portfolios.v1.${userBId}`),
    ).toBeNull();
    expect(
      mockLocal.getItem(`myportfolios.transactions.v1.${userBId}`),
    ).toBeNull();
    expect(await api.getFinancialData(userBId)).toBeNull();

    // Account A's own Trading Platform & encrypted profile remain intact for Account A
    expect(
      mockLocal.getItem(`myportfolios.portfolios.v1.${userAId}`),
    ).not.toBeNull();
  });

  it("CP22 Q1: 'Leak Check Three' starts at 0 KWD (never inherits 38,000 KWD / 'car' from 'Audit Final Two') and survives F5 initAuth reload without cross-identity UUID bleed", async () => {
    const userTwo = await useAuthStore.getState().register({
      name: "Audit Final Two",
      email: "audit.final2.2026@example.com",
      pin: "4321",
    });
    const userTwoId = userTwo.id!;

    // Leave "Audit Final Two" with exact CP21/CP22 state: 30,000 + 8,000 ("car") = 38,000 KWD, minPayment 750 KWD
    useFinanceStore.getState().updateDebts([
      {
        id: "car-edit",
        name: "car",
        balance: 8000,
        minPayment: 250,
        rate: 5,
      },
      {
        id: "seed-30k",
        name: "قرض شخصي",
        balance: 30000,
        minPayment: 500,
        rate: 6,
      },
    ]);
    await api.saveFinancialData(userTwoId, {
      debtDestroyer: {
        debts: useFinanceStore.getState().debts,
        extraPayment: 0,
        userEdited: true,
      },
    });

    // Register "Leak Check Three" (PIN 5678) directly
    await useAuthStore.getState().logout();
    const userThree = await useAuthStore.getState().register({
      name: "Leak Check Three",
      email: "leak.check3.2026@example.com",
      pin: "5678",
    });
    const userThreeId = userThree.id!;
    expect(userThreeId).not.toBe(userTwoId);
    expect(useFinanceStore.getState().debts).toEqual([]);

    // Simulate F5 hard reload where prevUser in memory transiently held userTwo OR sessionStorage lost key
    useAuthStore.setState({ currentUser: userTwo });
    await useAuthStore.getState().initAuth();

    const reloadedUser = useAuthStore.getState().currentUser;
    expect(reloadedUser?.name).toBe("Leak Check Three");
    expect(reloadedUser?.id).toBe(userThreeId);
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);

    const currMeta = JSON.parse(
      mockLocal.getItem("finance_app_current_user") || "{}",
    );
    expect(currMeta.name).toBe("Leak Check Three");
    expect(currMeta.hasCustomPin).toBe(true);
    expect(currMeta.pin).toBeUndefined();
    expect(await api.getFinancialData(userThreeId)).toBeNull();
  });

  it("CP23 Resume: verifies Q1 + downstream Balance Sheet/Net Worth/DTI rollup + Q9 hayatech_stockval_session isolation together ('نورة العتيبي' PIN 7429 <-> fresh Account B)", async () => {
    const { saveSession, loadSession } =
      await import("@/features/advanced-valuation/lib/sessionStorage");
    const { DEFAULT_ASSUMPTIONS, NO_OVERRIDES } =
      await import("@/features/advanced-valuation/lib/calculator");
    const { useStockStore } =
      await import("@/features/advanced-valuation/store/useStockStore");
    const { selectMetrics } = await import("@/shared/lib/context/selectors");
    const { EMPTY_DATA } = await import("@/shared/lib/context/FinanceContext");

    // 1. Register Noura ("نورة العتيبي" / PIN 7429) and populate multi-section data + MSFT Stock Valuation
    const noura = await useAuthStore.getState().register({
      name: "نورة العتيبي",
      email: "audit.user.20260807@example.com",
      pin: "7429",
    });
    const nouraId = noura.id!;

    useFinanceStore.getState().updateDebts([
      {
        id: "noura-debt-1",
        name: "تمويل أجهزة",
        balance: 2500,
        minPayment: 80,
        rate: 4,
      },
    ]);
    const nouraFinancialData = {
      ...EMPTY_DATA,
      incomeStatement: {
        ...EMPTY_DATA.incomeStatement,
        income: { salary: 1200, commission: 100 },
        expenses: { rent: 350, elec: 15, water: 20, groceries: 385 },
        userEdited: true,
      },
      balanceSheet: {
        ...EMPTY_DATA.balanceSheet,
        assets: {
          checking: 800,
          savings: 1500,
          cash: 100,
          stocks: 3000,
          ret_acct: 4500,
        },
        liabilities: {},
        userEdited: true,
      },
      debtDestroyer: {
        debts: useFinanceStore.getState().debts,
        extraPayment: 50,
        userEdited: true,
      },
    };
    await api.saveFinancialData(nouraId, nouraFinancialData);

    saveSession(
      {
        ticker: "MSFT",
        assumptions: DEFAULT_ASSUMPTIONS,
        overrideYear1: { ...NO_OVERRIDES },
        theme: "dark",
        lang: "ar",
        isPrivacy: false,
        marginOfSafety: 15,
        marketMode: "bull",
        savedAt: Date.now(),
      },
      nouraId,
    );

    const nouraMetrics = selectMetrics(
      nouraFinancialData,
      1,
      useFinanceStore.getState(),
    );
    expect(nouraMetrics.totalAssets).toBe(9900);
    expect(nouraMetrics.totalLiab).toBe(2500);
    expect(nouraMetrics.netWorth).toBe(7400);
    expect(loadSession()?.ticker).toBe("MSFT");
    expect(mockLocal.getItem("hayatech_stockval_session")).toBeNull();

    // 2. Logout Noura and register a brand-new Account B
    await useAuthStore.getState().logout();
    const freshB = await useAuthStore.getState().register({
      name: "CP23 Fresh Verifier",
      email: "cp23.fresh.verifier@example.com",
      pin: "6194",
    });
    const freshBId = freshB.id!;

    // Simulate a delayed / stale saveSession closure from Noura firing after Fresh B is active
    saveSession(
      {
        ticker: "MSFT",
        assumptions: DEFAULT_ASSUMPTIONS,
        overrideYear1: { ...NO_OVERRIDES },
        theme: "dark",
        lang: "ar",
        isPrivacy: false,
        marginOfSafety: 15,
        marketMode: "bull",
        savedAt: Date.now(),
      },
      nouraId,
    );

    await useAuthStore.getState().initAuth();
    useFinanceStore.persist.rehydrate();

    // Verify Q1 + Downstream Rollup (Balance Sheet / Net Worth / DTI) on Fresh B
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);
    const freshBMetrics = selectMetrics(
      EMPTY_DATA,
      1,
      useFinanceStore.getState(),
    );
    expect(freshBMetrics.totalLiab).toBe(0);
    expect(freshBMetrics.netWorth).toBe(0);
    expect(freshBMetrics.totalDti).toBeNull();

    // Verify Q9 on Fresh B
    expect(useStockStore.getState().selectedStock).toBeNull();
    expect(loadSession()).toBeNull();
    expect(
      mockLocal.getItem(`${freshBId}_hayatech_stockval_session`),
    ).toBeNull();
    expect(mockLocal.getItem("hayatech_stockval_session")).toBeNull();

    // 3. Log back into Noura ("نورة العتيبي" / PIN 7429) and confirm her multi-section data + MSFT session remain intact
    await useAuthStore.getState().logout();
    await useAuthStore.getState().login("نورة العتيبي", "7429");
    useFinanceStore.persist.rehydrate();

    expect(useFinanceStore.getState().debts).toHaveLength(1);
    expect(useFinanceStore.getState().debts[0].balance).toBe(2500);
    expect(loadSession()?.ticker).toBe("MSFT");
    const restoredNouraData = await api.getFinancialData(nouraId);
    expect(restoredNouraData?.balanceSheet?.assets?.ret_acct).toBe(4500);
  });

  it("CP24 §2 Controlled A->B Forensic Leak Test: 'سلمى القحطاني' (48,300 KWD debt / 16,200 KWD assets) -> Logout -> 'ريم المطيري' starts at 0 debt, 0 assets, 0 net worth, no finance_app_data_guest, and no phantom 6,040-char blob", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const { selectMetrics } = await import("@/shared/lib/context/selectors");
    const { EMPTY_DATA } = await import("@/shared/lib/context/FinanceContext");
    const { purgeLegacyStorage } = await import("@/bootstrap/purgeLegacyKeys");

    // Pre-seed a stale 9,344-char finance_app_data_guest artifact to verify purge
    mockLocal.setItem(
      "finance_app_data_guest",
      "U2FsdGVkX1" + "x".repeat(9334),
    );
    purgeLegacyStorage();
    expect(mockLocal.getItem("finance_app_data_guest")).toBeNull();

    // Verify FinanceContext never falls back to uName = 'guest' -> getDemoData when !currentUser
    const financeCtxSrc = fs.readFileSync(
      path.join(process.cwd(), "src/shared/lib/context/FinanceContext.jsx"),
      "utf8",
    );
    expect(financeCtxSrc).toContain(
      "if (!currentUser) {\n        if (mounted) {",
    );
    expect(financeCtxSrc).not.toContain(
      "const uName = currentUser ? (currentUser.id || currentUser.name) : 'guest';",
    );

    // 1. Register Account A ("سلمى القحطاني") and populate exact CP24 state (48,300 KWD debt, 16,200 KWD assets)
    const salma = await useAuthStore.getState().register({
      name: "سلمى القحطاني",
      email: "checkpoint24.a.20260809@example.com",
      pin: "7182",
    });
    const salmaId = salma.id!;

    useFinanceStore.getState().updateDebts([
      {
        id: "d1",
        name: "قرض شخصي - بنك الخليج",
        balance: 2500,
        rate: 24,
        minPayment: 80,
      },
      { id: "d2", name: "car", balance: 8000, rate: 6, minPayment: 250 },
      {
        id: "d3",
        name: "تمويل عقاري",
        balance: 37800,
        rate: 35,
        minPayment: 500,
      },
    ]);
    const salmaData = {
      ...EMPTY_DATA,
      balanceSheet: {
        ...EMPTY_DATA.balanceSheet,
        assets: { checking: 4200, savings: 6000, stocks: 6000 },
        liabilities: {},
        userEdited: true,
      },
      debtDestroyer: {
        debts: useFinanceStore.getState().debts,
        extraPayment: 0,
        userEdited: true,
      },
    };
    await api.saveFinancialData(salmaId, salmaData);

    // Account A's data MUST be persisted under BOTH her UUID and her display name ("سلمى القحطاني")
    expect(mockLocal.getItem(`finance_app_data_${salmaId}`)).not.toBeNull();
    expect(mockLocal.getItem("finance_app_data_سلمى القحطاني")).not.toBeNull();
    const salmaMetrics = selectMetrics(
      salmaData,
      1,
      useFinanceStore.getState(),
    );
    expect(salmaMetrics.totalAssets).toBe(16200);
    expect(salmaMetrics.totalLiab).toBe(48300);
    expect(salmaMetrics.netWorth).toBe(-32100);

    // 2. Logout Account A -> register Account B ("ريم المطيري") without entering any value
    await useAuthStore.getState().logout();
    expect(mockLocal.getItem("finance_app_data_guest")).toBeNull();
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);

    const reem = await useAuthStore.getState().register({
      name: "ريم المطيري",
      email: "checkpoint24.b.20260809@example.com",
      pin: "9351",
    });
    const reemId = reem.id!;

    // Account B has NO phantom 6,040-char finance_app_data_ريم المطيري blob and NO leaked debts or liabilities
    expect(mockLocal.getItem("finance_app_data_ريم المطيري")).toBeNull();
    expect(mockLocal.getItem(`finance_app_data_${reemId}`)).toBeNull();
    expect(mockLocal.getItem("finance_app_data_guest")).toBeNull();
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);
    expect(useFinanceStore.getState().assets).toEqual([]);

    const reemMetrics = selectMetrics(
      EMPTY_DATA,
      1,
      useFinanceStore.getState(),
    );
    expect(reemMetrics.totalAssets).toBe(0);
    expect(reemMetrics.totalLiab).toBe(0);
    expect(reemMetrics.netWorth).toBe(0);
  });
});
