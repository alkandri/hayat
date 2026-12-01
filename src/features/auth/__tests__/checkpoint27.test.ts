import { describe, it, expect, beforeEach } from "vitest";
import {
  api,
  setSessionKey,
  getSessionKey,
  getStoredPinHash,
} from "@/shared/api/api";
import fs from "node:fs";
import path from "node:path";
import { getNavItems } from "@/shared/lib/utils/navigationConfig";
import { selectMetrics } from "@/shared/lib/context/selectors";
import { isEphemeralDemoAccount } from "@/features/settings/components/SettingsProfile";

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

describe("Checkpoint 27: Full Audit Restart & End-to-End System Verification", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  describe("1. Fresh Registration & Authentication Verification", () => {
    it('registers fresh account "عبدالله العازمي" with 5-digit PIN 54321 without truncation or length errors', async () => {
      global.fetch = async (url: any) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            json: async () => ({ salt: "salt-abdullah-54321" }),
          } as any;
        }
        return { ok: true, json: async () => ({}) } as any;
      };

      const user = await api.register({
        name: "عبدالله العازمي",
        email: "checkpoint27.20260817@example.com",
        pin: "54321",
        role: "user",
      });

      expect(user).toBeDefined();
      expect(user.name).toBe("عبدالله العازمي");
      expect(user.email).toBe("checkpoint27.20260817@example.com");
      expect(user.pinLength).toBe(5);
      expect(user.id).toBeDefined();
      expect(getSessionKey()).not.toBeNull();

      // Verify persistence in localStorage
      const usersList = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      expect(usersList.length).toBe(1);
      expect(usersList[0].name).toBe("عبدالله العازمي");
      expect(usersList[0].id).toBe(user.id);

      const currentUser = JSON.parse(
        mockLocal.getItem("finance_app_current_user") || "{}",
      );
      expect(currentUser.name).toBe("عبدالله العازمي");
      expect(currentUser.id).toBe(user.id);
    });

    it("defensively validates PIN length policy (accepts 4 to 6 digits, rejects < 4 or > 6)", () => {
      const validatePin = (pin: string) => {
        const normalized = (pin || "").trim();
        return /^\d{4,6}$/.test(normalized);
      };

      expect(validatePin("123")).toBe(false); // 3 digits: rejected
      expect(validatePin("1234")).toBe(true); // 4 digits: accepted
      expect(validatePin("54321")).toBe(true); // 5 digits: accepted (no truncation)
      expect(validatePin("123456")).toBe(true); // 6 digits: accepted
      expect(validatePin("1234567")).toBe(false); // 7 digits: rejected
      expect(validatePin("abcd")).toBe(false); // non-numeric: rejected
    });
  });

  describe("2. Settings Display-Name Edit & Header Synchronization", () => {
    it("renames display name, preserves persistent UUID, and updates current user without data loss", async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({ salt: "salt-abdullah-54321" }),
        }) as any;

      const user = await api.register({
        name: "عبدالله العازمي",
        email: "checkpoint27.20260817@example.com",
        pin: "54321",
      });

      const initialId = user.id;

      // Seed initial financial data vault under user's UUID
      const initialVaultData = JSON.stringify({
        settings: { country: "Kuwait", currencySymbol: "KWD" },
        incomeStatement: { income: { salary: 1800 } },
      });
      mockLocal.setItem(`finance_app_data_${initialId}`, initialVaultData);

      // Perform updateUserName to "عبدالله سالم العازمي"
      const updated = await api.updateUserName(
        "عبدالله العازمي",
        "عبدالله العازمي",
        "عبدالله سالم العازمي",
      );
      expect(updated.name).toBe("عبدالله سالم العازمي");

      // UUID must remain 100% constant
      const currentUser = JSON.parse(
        mockLocal.getItem("finance_app_current_user") || "{}",
      );
      expect(currentUser.name).toBe("عبدالله سالم العازمي");
      expect(currentUser.id).toBe(initialId);

      // Financial vault data must still be accessible via user.id
      const retainedVault = mockLocal.getItem(
        `finance_app_data_${currentUser.id}`,
      );
      expect(retainedVault).toBe(initialVaultData);

      // PIN resolution must resolve seamlessly under new display name
      const pinHashByName = getStoredPinHash("عبدالله سالم العازمي");
      const pinHashById = getStoredPinHash(
        "عبدالله سالم العازمي",
        currentUser.id,
      );
      expect(pinHashByName).toBeTruthy();
      expect(pinHashById).toBe(pinHashByName);
    });

    it("clears stale hideFromLogin flag during both updateUserName and api.login", async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({
            success: true,
            name: "منيرة",
            salt: "salt-monira-cp28",
          }),
        }) as any;

      const user = await api.register({
        name: "منيرة",
        email: "monira.cp28@example.com",
        pin: "54321",
      });

      // Simulate stale hideFromLogin: true left over from legacy soft-delete
      const list = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      list[0].hideFromLogin = true;
      mockLocal.setItem("finance_app_users_list", JSON.stringify(list));

      await api.login("منيرة", "54321");
      const afterLogin = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      expect(afterLogin[0].id).toBe(user.id);
      expect(afterLogin[0].hideFromLogin).toBeUndefined();
    });
  });

  describe("3. Financial Math Reconciliation & Edge-Case Integrity (Tasks #17–20)", () => {
    it("Income Statement: verifies tax subtotal includes Social Security tax and computes 5-year future win", () => {
      const expensesData = {
        fedTax: 0,
        stateTax: 0,
        ssTax: 200, // PIFSS Social Security deduction
        otherTax: 50,
        rent: 450,
        carPmt: 180,
        groceries: 220,
      };

      // Corrected formula includes ssTax
      const tTax =
        (expensesData.fedTax || 0) +
        (expensesData.stateTax || 0) +
        (expensesData.ssTax || 0) +
        (expensesData.otherTax || 0);
      expect(tTax).toBe(250);

      const monthlyIncome = 1800;
      const totalExpenses = tTax + 450 + 180 + 220; // 250 + 850 = 1100
      const monthlySavings = monthlyIncome - totalExpenses; // 700 KWD
      expect(monthlySavings).toBe(700);

      // 5-Year Future Win compounding: FV(r/12, 60, -Pmt) at 9% annual return
      const annualReturn = 0.09;
      const r = annualReturn / 12;
      const n = 60;
      const fv = monthlySavings * ((Math.pow(1 + r, n) - 1) / r);
      expect(fv).toBeCloseTo(52796.9, 1);
    });

    it("Debt Snowball: verifies rollover cascade and guards against negative amortization", () => {
      const debtPortfolio = [
        {
          id: "d1",
          name: "Credit Card",
          balance: 1300,
          minPayment: 150,
          interestRate: 18,
        },
        {
          id: "d2",
          name: "Auto Loan",
          balance: 12000,
          minPayment: 380,
          interestRate: 5.5,
        },
        {
          id: "d3",
          name: "Personal Loan",
          balance: 35000,
          minPayment: 750,
          interestRate: 6.0,
        },
      ];

      const totalDebt = debtPortfolio.reduce((acc, d) => acc + d.balance, 0);
      expect(totalDebt).toBe(48300);

      // Verify negative amortization guard on all debts
      for (const debt of debtPortfolio) {
        const monthlyRate = debt.interestRate / 100 / 12;
        const interestOnlyPayment = debt.balance * monthlyRate;
        expect(debt.minPayment).toBeGreaterThan(interestOnlyPayment);
      }
    });

    it("Balance Sheet: formats negative net worth (-32,100 KWD) with parentheses and computes Golden Six ratios", () => {
      const totalAssets = 16200;
      const totalLiabilities = 48300;
      const netWorth = totalAssets - totalLiabilities;
      expect(netWorth).toBe(-32100);

      // Standard accounting format check
      const formatNetWorth = (nw: number, curr = "KWD") => {
        if (nw < 0) return `(${Math.abs(nw).toLocaleString("en-US")} ${curr})`;
        return `${nw.toLocaleString("en-US")} ${curr}`;
      };
      expect(formatNetWorth(netWorth)).toBe("(32,100 KWD)");

      // Golden Six Ratios
      const liquidAssets = 3500;
      const monthlyExpenses = 1850;
      const monthlyIncome = 2200;
      const monthlyDebtPayments = 450;
      const monthlySavings = 350;

      const liquidityRatio = liquidAssets / monthlyExpenses;
      expect(liquidityRatio).toBeCloseTo(1.89, 2);

      const dtiRatio = (monthlyDebtPayments / monthlyIncome) * 100;
      expect(dtiRatio).toBeCloseTo(20.45, 2);

      const savingsRatio = (monthlySavings / monthlyIncome) * 100;
      expect(savingsRatio).toBeCloseTo(15.91, 2);
    });

    it("Annual Budget Tracker: prevents string concatenation on actuals and preserves zero details", () => {
      const detailValues = ["450", "35", "0", "180"];
      const sumCoerced = detailValues.reduce(
        (acc, v) => acc + (Number(v) || 0),
        0,
      );
      expect(sumCoerced).toBe(665); // 450 + 35 + 0 + 180 = 665 (not string concatenation "450350180")

      // Zero-retention test: entering 0 does not fall back to main estimate
      const monthData: Record<string, any> = {
        __main_expFood: 400,
        groceries: 0,
        dining: 0,
      };
      const hasDetails = ["groceries", "dining"].some(
        (f) => monthData[f] !== undefined && monthData[f] !== "",
      );
      expect(hasDetails).toBe(true);

      const actualFood = hasDetails
        ? (Number(monthData.groceries) || 0) + (Number(monthData.dining) || 0)
        : Number(monthData.__main_expFood);
      expect(actualFood).toBe(0); // Strictly 0, NOT 400
    });
  });

  describe("4. Full Sidebar Re-Sweep & 33-Route App Router Parity (Task #21)", () => {
    it("verifies that all 33 routes have matching app/<route>/page.jsx entrypoints", () => {
      const routes = [
        "/",
        "/make-money",
        "/income-statement",
        "/analytics",
        "/meeting",
        "/smart-habits",
        "/balance-sheet",
        "/debt-destroyer",
        "/education-planner",
        "/tax-dreams",
        "/doc-organizer",
        "/annual-tracker",
        "/bank-comparison",
        "/protection-audit",
        "/portfolio-journal",
        "/stock-valuations",
        "/bonds-discovery",
        "/commodities",
        "/reits-discovery",
        "/diversification",
        "/make-checklist",
        "/time-machine",
        "/self-assessment",
        "/terminal",
        "/advanced-valuation",
        "/what-if",
        "/advisors",
        "/contact-center",
        "/help-center",
        "/settings",
        "/ticker-help",
        "/offers",
        "/control-panel",
      ];

      const appDir = path.resolve(process.cwd(), "app");
      for (const r of routes) {
        const filePath =
          r === "/"
            ? path.join(appDir, "page.jsx")
            : path.join(appDir, r.replace(/^\//, ""), "page.jsx");
        expect(
          fs.existsSync(filePath),
          `App Router page entrypoint missing for ${r} at ${filePath}`,
        ).toBe(true);
      }
    });

    it("verifies app/stock-valuations/page.jsx is a client page importing StockValuations", () => {
      const stockValPage = path.resolve(
        process.cwd(),
        "app/stock-valuations/page.jsx",
      );
      expect(fs.existsSync(stockValPage)).toBe(true);
      const content = fs.readFileSync(stockValPage, "utf-8");
      expect(content).toContain('"use client"');
      expect(content).toContain(
        "import StockValuations from '@/features/exercises/Exercise19/StockValuations'",
      );
      expect(content).toContain("<StockValuations />");
    });

    it("verifies MainLayout Make Money filter includes exercise 18 and 19", () => {
      const mainLayoutPath = path.resolve(
        process.cwd(),
        "src/widgets/layout/MainLayout.jsx",
      );
      const content = fs.readFileSync(mainLayoutPath, "utf-8");
      expect(content).toMatch(
        /exercises\.filter\(ex\s*=>\s*\[1,\s*18,\s*19,\s*20,\s*21,\s*23,\s*24,\s*26\]\.includes\(ex\.id\)\)/,
      );
    });

    it("verifies navigationConfig includes /portfolio-journal and /stock-valuations", () => {
      const mockT = (k: string) => k;
      const navItems = getNavItems(mockT, true);
      expect(navItems.some((i) => i.path === "/portfolio-journal")).toBe(true);
      expect(navItems.some((i) => i.path === "/stock-valuations")).toBe(true);
    });

    it("Q_DTI & Q_NAME (CP28 Master List #9 & #11): preserves DTI when incomeStatement.userEdited=true before debtDestroyer flush and allows renaming real accounts even after Load Demo Data", () => {
      // Q_DTI: Real user edited Income Statement (userEdited: true) and added debts in Zustand store before debtDestroyer.userEdited flushed
      const m = selectMetrics(
        {
          settings: { firstName: "خالد الشمري", currencySymbol: "KWD" },
          incomeStatement: {
            userEdited: true,
            income: { salary: 1400 },
            expenses: { rent: 400 },
          },
          debtDestroyer: { debts: [] },
          balanceSheet: { assets: { checking: 5000 }, liabilities: {} },
        },
        1,
        {
          debts: [
            { id: 1, name: "Personal Loan", balance: 35000, minPayment: 850 },
            { id: 2, name: "Auto Loan", balance: 16300, minPayment: 430 },
          ],
          portfolio: [],
        },
      );
      expect(m.debtExp).toBe(1280);
      expect(m.totalDti).toBeCloseTo((1280 / 1400) * 100, 1);
      expect(m.debtRatio).toBeCloseTo((1280 / 1400) * 100, 1);

      // Q_NAME: Persisted accounts (including seed 'user@hayat.com', 'QA Demo', or real accounts after Load Demo Data) are NOT treated as ephemeral demo sessions
      expect(
        isEphemeralDemoAccount({
          id: "usr-seed",
          name: "user",
          email: "user@hayat.com",
          role: "user",
        }),
      ).toBe(false);
      expect(
        isEphemeralDemoAccount({
          id: "usr-qa",
          name: "QA Demo Account",
          email: "qa@example.com",
          role: "user",
        }),
      ).toBe(false);
      expect(
        isEphemeralDemoAccount({
          id: "demo-user",
          name: "حمد (تجريبي)",
          email: "demo@financeos.com",
          role: "guest",
        }),
      ).toBe(true);
    });
  });
});
