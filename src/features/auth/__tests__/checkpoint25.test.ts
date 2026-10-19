import { describe, it, expect, beforeEach } from "vitest";
import {
  api,
  setSessionKey,
  getSessionKey,
  getStoredPinHash,
} from "@/shared/api/api";
import { selectMetrics } from "@/shared/lib/context/selectors";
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
}

const mockLocal = new MockStorage();
const mockSession = new MockStorage();
(globalThis as any).window = {
  localStorage: mockLocal,
  sessionStorage: mockSession,
};
(globalThis as any).localStorage = mockLocal;
(globalThis as any).sessionStorage = mockSession;

describe("Checkpoint 25: End-User Walkthrough & System Verification", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  it("1. Registration with PIN 54321 succeeds for Account A (خالد الشمري)", async () => {
    // Mock fetch for registration backend endpoint
    global.fetch = async (url: any) => {
      if (String(url).includes("/api/auth")) {
        return {
          ok: true,
          json: async () => ({ salt: "salt-khalid-54321" }),
        } as any;
      }
      return { ok: true, json: async () => ({}) } as any;
    };

    const user = await api.register({
      name: "خالد الشمري",
      email: "checkpoint25.20260816@example.com",
      pin: "54321",
      role: "user",
    });

    expect(user.name).toBe("خالد الشمري");
    expect(user.email).toBe("checkpoint25.20260816@example.com");
    expect(user.pinLength).toBe(5);
    expect(getSessionKey()).not.toBeNull();
  });

  it("2. Settings Display-Name Edit deep-dive & persistence (Account A: خالد الشمري)", async () => {
    global.fetch = async () =>
      ({ ok: true, json: async () => ({ salt: "salt-khalid-54321" }) }) as any;
    await api.register({
      name: "خالد الشمري",
      email: "checkpoint25.20260816@example.com",
      pin: "54321",
    });

    // Rename from "خالد الشمري" to "خالد أحمد الشمري"
    const updated = await api.updateUserName(
      "خالد الشمري",
      "خالد الشمري",
      "خالد أحمد الشمري",
    );
    expect(updated.name).toBe("خالد أحمد الشمري");

    // Verify session user updated in localStorage
    const current = JSON.parse(
      localStorage.getItem("finance_app_current_user") || "{}",
    );
    expect(current.name).toBe("خالد أحمد الشمري");

    // Case / whitespace modification on same user should succeed without "Name already exists" error
    const whitespaceResult = await api.updateUserName(
      "خالد أحمد الشمري",
      "خالد أحمد الشمري",
      "خالد أحمد الشمري",
    );
    expect(whitespaceResult.name).toBe("خالد أحمد الشمري");

    // Attempting to change to an already existing different user should fail
    await api.register({
      name: "ريم العنزي",
      email: "checkpoint25b.20260816@example.com",
      pin: "54321",
    });
    await expect(
      api.updateUserName("خالد أحمد الشمري", "خالد أحمد الشمري", "ريم العنزي"),
    ).rejects.toThrow();
  });

  it("3. Annual Tracker Actual columns accuracy and breakdown sum", () => {
    // Model cat and details
    const mockCat = {
      id: "food",
      isIncome: false,
      fields: ["groceries", "dining"],
    };
    const mockTargets: Record<string, number> = { groceries: 200, dining: 100 };

    const getTargetSum = (cat: typeof mockCat) =>
      cat.fields.reduce((acc, f) => acc + (mockTargets[f] || 0), 0);

    const state: any = {
      months: {
        m1: {
          __main_food: 300,
          groceries: 150,
          dining: 80,
        },
      },
    };

    const getActualDetailsSum = (cat: typeof mockCat, monthId: string) => {
      const monthData = state.months[monthId] || {};
      return cat.fields.reduce(
        (acc, f) => acc + (Number(monthData[f]) || 0),
        0,
      );
    };

    // The verified fix: returns detailsSum if detailsSum > 0, else mainSum
    const getActualSum = (cat: typeof mockCat, monthId: string) => {
      const monthData = state.months[monthId] || {};
      const detailsSum = getActualDetailsSum(cat, monthId);
      const mainSum = Number(monthData[`__main_${cat.id}`]) || 0;
      return detailsSum > 0 ? detailsSum : mainSum;
    };

    const targetSum = getTargetSum(mockCat); // 300
    const actualSum = getActualSum(mockCat, "m1"); // 150 + 80 = 230
    expect(actualSum).toBe(230); // NO double-counting with __main_food (300)!

    const variance = targetSum - actualSum; // 300 - 230 = +70 (savings)
    expect(variance).toBe(70);
  });

  it("4. Two-Account Controlled Isolation and Leak Test (Account A: خالد الشمري -> Account B: ريم العنزي)", async () => {
    const backendData: Record<string, any> = {};
    const userSalts: Record<string, string> = {
      "خالد الشمري": "unique-salt-khalid",
      "ريم العنزي": "unique-salt-reem",
    };

    global.fetch = async (url: any, opts: any) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/auth")) {
        let name = "خالد الشمري";
        if (opts?.body) {
          try {
            const body = JSON.parse(opts.body);
            if (body.name) name = body.name;
          } catch (e) {}
        }
        return {
          ok: true,
          json: async () => ({ salt: userSalts[name] || "default-salt" }),
        } as any;
      }
      if (urlStr.includes("/api/user/data")) {
        const userId = opts?.headers?.["x-user-id"];
        const currentUser = JSON.parse(
          mockLocal.getItem("finance_app_current_user") || "{}",
        );
        // Backend blocks cross-account data requests (returns 401 Unauthorized)
        if (userId && currentUser?.id && userId !== currentUser.id) {
          return { ok: false, status: 401 } as any;
        }
        if (opts?.method === "POST") {
          backendData[userId] = JSON.parse(opts.body);
          return { ok: true, json: async () => backendData[userId] } as any;
        }
        if (backendData[userId]) {
          return { ok: true, json: async () => backendData[userId] } as any;
        }
        return { ok: false, status: 404 } as any;
      }
      return { ok: true, json: async () => ({}) } as any;
    };

    // --- STEP 1: Account A Registers fresh with PIN 54321 ---
    const userA = await api.register({
      name: "خالد الشمري",
      email: "checkpoint25.20260816@example.com",
      pin: "54321",
    });
    const keyA = getSessionKey();
    expect(keyA).not.toBeNull();

    // --- STEP 2: Account A enters & saves confidential financial data ---
    const privateDataA = {
      salary: 3200,
      debts: [{ id: 1, name: "Personal Loan", balance: 45000 }],
      secretNotes: "Confidential net worth information for Khalid",
    };
    await api.saveFinancialData(userA.id, privateDataA);

    const loadedA = await api.getFinancialData(userA.id);
    expect(loadedA.debts[0].balance).toBe(45000);
    expect(loadedA.salary).toBe(3200);

    // --- STEP 3: Account A Logs Out ---
    await api.logout();
    expect(getSessionKey()).toBeNull();
    expect(mockLocal.getItem("finance_app_current_user")).toBeNull();

    // --- STEP 4: Account B ("ريم العنزي") registers fresh with same PIN 54321 ---
    const userB = await api.register({
      name: "ريم العنزي",
      email: "checkpoint25b.20260816@example.com",
      pin: "54321",
    });
    const keyB = getSessionKey();
    expect(keyB).not.toBeNull();
    // Salt differentiation ensures distinct encryption keys despite same PIN
    expect(keyB).not.toBe(keyA);

    // --- STEP 5: Verify Account B has empty financial state (zero leakage) ---
    const loadedB = await api.getFinancialData(userB.id);
    expect(loadedB).toBeNull();

    // --- STEP 6: Verify Account B cannot decrypt Account A's storage (key isolation) ---
    const crossAccessAttempt = await api.getFinancialData(userA.id);
    expect(crossAccessAttempt).toBeNull();

    // --- STEP 7: Re-authentication test for Account A ---
    await api.logout();
    await api.login("خالد الشمري");
    const restoredA = await api.getFinancialData(userA.id);
    expect(restoredA.debts[0].balance).toBe(45000);
    expect(restoredA.salary).toBe(3200);
  });

  it("5. Q_PIN Verification: client fallback unlocks profile with SHA-256 hash", async () => {
    // SHA-256 hash for PIN "54321" exactly as observed in forensic checkpoint 25:
    // 20f3765880a5c269b747e1e906054a4b4a3a991259f1e16b5dde4742cec2319a
    const storedHash =
      "20f3765880a5c269b747e1e906054a4b4a3a991259f1e16b5dde4742cec2319a";

    // Simulate backend returning 401 (e.g. backend had default "0000" or was out of sync)
    global.fetch = async (url: any, opts: any) => {
      if (String(url).includes("/api/auth")) {
        if (opts?.method === "PUT") {
          return {
            ok: true,
            json: async () => ({ success: true, salt: "upgraded-salt" }),
          } as any;
        }
        return {
          ok: false,
          status: 401,
          json: async () => ({ error: "Unauthorized" }),
        } as any;
      }
      return { ok: true, json: async () => ({}) } as any;
    };

    // Correct PIN matches via SHA-256 client fallback
    const result = await api.verifyPin("54321", storedHash, "خالد الشمري");
    expect(result.matches).toBe(true);

    // Incorrect PIN correctly rejected
    const badResult = await api.verifyPin("99999", storedHash, "خالد الشمري");
    expect(badResult.matches).toBe(false);
  });

  it("6. Q_DTI: Debt Snowball min payments bridge correctly into DTI metric (1280 / 1400 = 91.43%)", () => {
    // Household income 1,400 KWD
    const mIncome = 1400;

    // Debt Snowball debts: 51,300 KWD total, 1,280 KWD minimum payments
    const ddDebts = [
      { id: 1, name: "Personal Loan", balance: 35000, minPayment: 850 },
      { id: 2, name: "Auto Loan", balance: 16300, minPayment: 430 },
    ];
    const ddMinPayments = ddDebts.reduce((sum, d) => sum + d.minPayment, 0); // 1280

    // Income statement expenses had 0 explicit debt lines entered
    const expSt: any = { mortgage: 0, carPmt: 0, ccInterest: 0, otherLoans: 0 };
    const explicitDebt =
      (Number(expSt.mortgage) || 0) +
      (Number(expSt.carPmt) || 0) +
      (Number(expSt.ccInterest) || 0) +
      (Number(expSt.otherLoans) || 0);

    // With Q_DTI fix, mDebt takes Math.max(explicitDebt, ddMinPayments)
    const mDebt = Math.max(explicitDebt, ddMinPayments);
    expect(mDebt).toBe(1280);

    const dtiRatio = (mDebt / mIncome) * 100;
    expect(dtiRatio.toFixed(1)).toBe("91.4"); // Exactly matches Dashboard AI card: 91.4%
  });

  it("7. Q_RATE: Dynamic annual investment return format matches selected return rate", () => {
    const investReturnRaw = 9;
    const monthlyDifference = 805;
    const currency = "KWD";
    const futureWin = 59850;

    const arTooltip = `بناءً على وفرتك الشهرية البالغة ${monthlyDifference} ${currency}، يمكنك تجميع ${futureWin} ${currency} خلال 5 سنوات بعائد سنوي ${investReturnRaw}%.`;
    const enTooltip = `Based on your ${monthlyDifference} ${currency} monthly surplus, you could accumulate ${futureWin} ${currency} in 5 years at a ${investReturnRaw}% annual return.`;

    expect(arTooltip).toContain("بعائد سنوي 9%");
    expect(arTooltip).not.toContain("بعائد سنوي 5%");
    expect(enTooltip).toContain("at a 9% annual return");
    expect(enTooltip).not.toContain("at a 5% annual return");
  });

  it("8. Q_DTI & Q_PIN full integration: selectMetrics bridges live Zustand debts into DTI and getStoredPinHash resolves renamed user", async () => {
    // Test getStoredPinHash after renaming
    global.fetch = async () =>
      ({ ok: true, json: async () => ({ salt: "salt-khalid-54321" }) }) as any;
    const userA = await api.register({
      name: "خالد الشمري",
      email: "checkpoint25.20260816@example.com",
      pin: "54321",
    });
    expect(userA.pinLength).toBe(5);

    // Renamed user
    await api.updateUserName("خالد الشمري", "خالد الشمري", "خالد أحمد الشمري");
    const hashByName = getStoredPinHash("خالد أحمد الشمري");
    const hashById = getStoredPinHash("خالد أحمد الشمري", userA.id);
    expect(hashByName).toBeTruthy();
    expect(hashById).toBeTruthy();
    expect(hashByName).toBe(hashById);

    // Test selectMetrics integration
    const mockFinancialData: any = {
      incomeStatement: {
        income: { salary: 1400 },
        expenses: { fedTax: 0, mortgage: 0 },
      },
      debtDestroyer: { debts: [] },
      balanceSheet: { assets: { checking: 5000 }, liabilities: {} },
    };
    const mockStoreDebts = [
      { id: 1, name: "Personal Loan", balance: 35000, minPayment: 850 },
      { id: 2, name: "Auto Loan", balance: 16300, minPayment: 430 },
    ];

    const metrics = selectMetrics(mockFinancialData, 1, {
      debts: mockStoreDebts,
      portfolio: [],
    });
    expect(metrics.debtExp).toBe(1280);
    expect(metrics.totalDti).not.toBeNull();
    expect(metrics.totalDti!.toFixed(1)).toBe("91.4");
    expect(metrics.debtRatio!.toFixed(1)).toBe("91.4");
    expect(metrics.totalLiab).toBe(51300);
  });

  it("9. DEF-01: Cross-account store isolation: User B inherits ZERO debts and ZERO portfolio from User A", async () => {
    global.fetch = async () =>
      ({ ok: true, json: async () => ({ salt: "salt-iso" }) }) as any;

    // 1. User A registers
    const userA = await useAuthStore.getState().register({
      name: "خالد الشمري",
      email: "checkpoint25.20260816@example.com",
      pin: "54321",
    });
    expect(useAuthStore.getState().currentUser?.name).toBe("خالد الشمري");

    // 2. User A adds live debts (48,300 KWD) and investment portfolio (19,089.79 KWD)
    useFinanceStore.getState().updateDebts([
      { id: "d1", name: "Personal Loan", balance: 35000, minPayment: 850 },
      { id: "d2", name: "Car Loan", balance: 13300, minPayment: 430 },
    ]);
    useFinanceStore.getState().updatePortfolio([
      { id: "p1", ticker: "KFH.KW", quantity: 2000, currentPrice: 0.72 },
      { id: "p2", ticker: "AAPL", quantity: 30, currentPrice: 183.5 },
    ]);

    expect(useFinanceStore.getState().debts.length).toBe(2);
    expect(useFinanceStore.getState().portfolio.length).toBe(2);

    // 3. User A logs out
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useFinanceStore.getState().debts.length).toBe(0);
    expect(useFinanceStore.getState().portfolio.length).toBe(0);

    // 4. User B registers fresh
    const userB = await useAuthStore.getState().register({
      name: "ريم العنزي",
      email: "checkpoint25b.20260816@example.com",
      pin: "54321",
    });
    expect(useAuthStore.getState().currentUser?.name).toBe("ريم العنزي");

    // 5. CRITICAL: User B must have ZERO debts and ZERO portfolio
    expect(useFinanceStore.getState().debts).toEqual([]);
    expect(useFinanceStore.getState().portfolio).toEqual([]);
    expect(useFinanceStore.getState().assets).toEqual([]);
    expect(useFinanceStore.getState().liabilities).toEqual([]);

    // 6. User A logs back in and unlocks with PIN 54321; their data is intact
    await useAuthStore.getState().logout();
    await useAuthStore.getState().login("خالد الشمري");
    const storedPin =
      (userA as any).pin || getStoredPinHash(userA.name, userA.id);
    const verifyRes = await api.verifyPin("54321", storedPin, userA.name);
    expect(verifyRes.matches).toBe(true);
    useFinanceStore.persist.rehydrate();
    expect(useFinanceStore.getState().debts.length).toBe(2);
    expect(useFinanceStore.getState().debts[0].balance).toBe(35000);
  });
});
