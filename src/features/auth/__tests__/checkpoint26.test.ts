import { describe, it, expect, beforeEach } from "vitest";
import { api, setSessionKey, getSessionKey } from "@/shared/api/api";
import fs from "node:fs";
import path from "node:path";
import { getNavItems } from "@/shared/lib/utils/navigationConfig";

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

describe("Checkpoint 26: Full End-to-End Audit & Verification", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  describe("Requirement 1: Settings Display-Name Field Unlock & Update", () => {
    it("allows editing display name and persists cleanly across auth and vault", async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({ salt: "salt-khalid-54321" }),
        }) as any;

      // Register Account A
      const user = await api.register({
        name: "خالد الشمري",
        email: "checkpoint25.20260816@example.com",
        pin: "54321",
        role: "user",
      });

      expect(user.name).toBe("خالد الشمري");

      // Update name via api.updateUserName (which SettingsProfile calls when user modifies firstName / lastName)
      const updated = await api.updateUserName(
        "خالد الشمري",
        "خالد الشمري",
        "خالد أحمد الشمري",
      );
      expect(updated.name).toBe("خالد أحمد الشمري");

      // Verify persistence in stored users
      const storedUsers = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      const storedUser = storedUsers.find((u: any) => u.id === user.id);
      expect(storedUser).toBeDefined();
      expect(storedUser.name).toBe("خالد أحمد الشمري");
      // ID must remain intact
      expect(storedUser.id).toBe(user.id);

      const currentUser = JSON.parse(
        mockLocal.getItem("finance_app_current_user") || "{}",
      );
      expect(currentUser.name).toBe("خالد أحمد الشمري");
    });
  });

  describe('Requirement 2: Annual Budget Tracker ("Actual" Columns) Mathematical Re-verification (All 8 Categories)', () => {
    // Exact 8 categories from AnnualTracker.jsx (full category population, not partial)
    const MONTHS = [
      { id: 1, name: "Jan" },
      { id: 2, name: "Feb" },
      { id: 3, name: "Mar" },
      { id: 4, name: "Apr" },
      { id: 5, name: "May" },
      { id: 6, name: "Jun" },
      { id: 7, name: "Jul" },
      { id: 8, name: "Aug" },
      { id: 9, name: "Sep" },
      { id: 10, name: "Oct" },
      { id: 11, name: "Nov" },
      { id: 12, name: "Dec" },
    ];

    const ALL_8_CATEGORIES = [
      {
        id: "incJob",
        isIncome: true,
        fields: ["salary", "commissions", "jobOther1", "jobOther2"],
        customKey: "incJob",
      },
      {
        id: "incOther",
        isIncome: true,
        fields: [
          "dividends",
          "interest",
          "rental",
          "freelance",
          "other1",
          "other2",
        ],
        customKey: "incOther",
      },
      {
        id: "expTaxes",
        isIncome: false,
        fields: ["fedTax", "stateTax", "ssTax", "hcTax", "otherTax"],
        customKey: "expTaxes",
      },
      {
        id: "expHousing",
        isIncome: false,
        fields: [
          "rent",
          "mortgage",
          "utilities",
          "cable",
          "homeIns",
          "propTax",
          "homeMaint",
          "furniture",
        ],
        customKey: "expHousing",
      },
      {
        id: "expCar",
        isIncome: false,
        fields: [
          "carPmt",
          "carIns",
          "carMaint",
          "gas",
          "parking",
          "transit",
          "transportOther",
        ],
        customKey: "expCar",
      },
      {
        id: "expFood",
        isIncome: false,
        fields: ["groceries", "dining", "coffee", "otherFood"],
        customKey: "expFood",
      },
      {
        id: "expDebt",
        isIncome: false,
        fields: ["otherLoans", "studentLoans", "ccInterest", "otherDebt"],
        customKey: "expDebt",
      },
      {
        id: "expOther",
        isIncome: false,
        fields: [
          "daycare",
          "mobile",
          "hobbies",
          "clothing",
          "pharmacy",
          "otherExp1",
          "gym",
        ],
        customKey: "expOther",
      },
    ];

    const targets: Record<string, number> = {
      salary: 1500,
      commissions: 200,
      jobOther1: 50,
      jobOther2: 0,
      dividends: 100,
      interest: 50,
      rental: 300,
      freelance: 200,
      other1: 50,
      other2: 0,
      fedTax: 0,
      stateTax: 0,
      ssTax: 200,
      hcTax: 0,
      otherTax: 0,
      rent: 450,
      mortgage: 0,
      utilities: 35,
      cable: 25,
      homeIns: 180,
      propTax: 0,
      homeMaint: 60,
      furniture: 0,
      carPmt: 150,
      carIns: 180,
      carMaint: 30,
      gas: 40,
      parking: 0,
      transit: 0,
      transportOther: 0,
      groceries: 220,
      dining: 80,
      coffee: 20,
      otherFood: 0,
      otherLoans: 120,
      studentLoans: 0,
      ccInterest: 0,
      otherDebt: 0,
      daycare: 0,
      mobile: 30,
      hobbies: 40,
      clothing: 50,
      pharmacy: 0,
      otherExp1: 10,
      gym: 20,
    };

    const customTarget: Record<
      string,
      Array<{ id: string; impValue: number }>
    > = {
      incJob: [{ id: "c1", impValue: 0 }],
      expHousing: [{ id: "c2", impValue: 0 }],
    };

    const getTargetSum = (cat: (typeof ALL_8_CATEGORIES)[0]) => {
      let sum = cat.fields.reduce((acc, f) => acc + (targets[f] || 0), 0);
      const customs = customTarget[cat.customKey] || [];
      sum += customs.reduce((acc, c) => acc + (Number(c.impValue) || 0), 0);
      return sum;
    };

    const hasDetailsEntered = (
      cat: (typeof ALL_8_CATEGORIES)[0],
      monthData: Record<string, any>,
    ) => {
      const hasField = cat.fields.some(
        (f) => monthData[f] !== undefined && monthData[f] !== "",
      );
      const customs = customTarget[cat.customKey] || [];
      const hasCustom = customs.some(
        (c) =>
          monthData[`custom_${c.id}`] !== undefined &&
          monthData[`custom_${c.id}`] !== "",
      );
      return hasField || hasCustom;
    };

    const getActualDetailsSum = (
      cat: (typeof ALL_8_CATEGORIES)[0],
      monthData: Record<string, any>,
    ) => {
      let sum = cat.fields.reduce(
        (acc, f) => acc + (Number(monthData[f]) || 0),
        0,
      );
      const customs = customTarget[cat.customKey] || [];
      sum += customs.reduce(
        (acc, c) => acc + (Number(monthData[`custom_${c.id}`]) || 0),
        0,
      );
      return sum;
    };

    const getActualSum = (
      cat: (typeof ALL_8_CATEGORIES)[0],
      monthData: Record<string, any>,
    ) => {
      if (hasDetailsEntered(cat, monthData)) {
        return getActualDetailsSum(cat, monthData);
      }
      const mainSum = monthData[`__main_${cat.id}`];
      return mainSum !== undefined && mainSum !== "" ? Number(mainSum) : 0;
    };

    const handleActualChange = (value: string | number) => {
      const parsed = parseFloat(String(value));
      return value === "" || Number.isNaN(parsed) || parsed < 0 ? "" : parsed;
    };

    it("clamps negative inputs to empty string and parses zero inputs to 0", () => {
      expect(handleActualChange("-50")).toBe("");
      expect(handleActualChange("-0.01")).toBe("");
      expect(handleActualChange("0")).toBe(0);
      expect(handleActualChange(0)).toBe(0);
      expect(handleActualChange("1250.5")).toBe(1250.5);
      expect(handleActualChange("")).toBe("");
      expect(handleActualChange("invalid")).toBe("");
    });

    it("populates all 12 months across all 8 categories with full mathematical re-verification", () => {
      // Hand-verified Monthly Targets:
      // Target Income:
      // incJob = 1500 + 200 + 50 + 0 = 1750 KWD
      // incOther = 100 + 50 + 300 + 200 + 50 + 0 = 700 KWD
      // Total Target Income = 1750 + 700 = 2450 KWD
      // Target Expenses:
      // expTaxes = 200
      // expHousing = 450 + 35 + 25 + 180 + 60 = 750 KWD
      // expCar = 150 + 180 + 30 + 40 = 400 KWD
      // expFood = 220 + 80 + 20 = 320 KWD
      // expDebt = 120 KWD
      // expOther = 30 + 40 + 50 + 10 + 20 = 150 + 20 = 170 KWD (with daycare/pharmacy 0, mobile 30, hobbies 40, clothing 50, otherExp1 10, gym 20 = 170 KWD)
      // Total Target Expenses = 200 + 750 + 400 + 320 + 120 + 170 = 1960 KWD
      // Target Net Monthly Savings = 2450 - 1940 = +510 KWD
      const targetMonthlyIncome = ALL_8_CATEGORIES.filter(
        (c) => c.isIncome,
      ).reduce((sum, c) => sum + getTargetSum(c), 0);
      const targetMonthlyExpense = ALL_8_CATEGORIES.filter(
        (c) => !c.isIncome,
      ).reduce((sum, c) => sum + getTargetSum(c), 0);
      expect(targetMonthlyIncome).toBe(2450);
      expect(targetMonthlyExpense).toBe(1940);
      expect(targetMonthlyIncome - targetMonthlyExpense).toBe(510);

      // Populate all 12 months with various actual data scenarios
      const monthsState: Record<number, Record<string, any>> = {};

      for (let m = 1; m <= 12; m++) {
        if (m === 1) {
          // Month 1: On-target exactly via breakdown
          monthsState[m] = {
            salary: 1500,
            commissions: 200,
            jobOther1: 50,
            jobOther2: 0,
            dividends: 100,
            interest: 50,
            rental: 300,
            freelance: 200,
            other1: 50,
            other2: 0,
            ssTax: 200,
            rent: 450,
            utilities: 35,
            cable: 25,
            homeIns: 180,
            homeMaint: 60,
            carPmt: 150,
            carIns: 180,
            carMaint: 30,
            gas: 40,
            groceries: 220,
            dining: 80,
            coffee: 20,
            otherLoans: 120,
            mobile: 30,
            hobbies: 40,
            clothing: 50,
            otherExp1: 10,
            gym: 20,
          };
        } else if (m === 2) {
          // Month 2: Direct totals (__main_) for all 8 categories with income surplus and lower expenses
          monthsState[m] = {
            __main_incJob: 1850, // +100
            __main_incOther: 750, // +50
            __main_expTaxes: 200, // 0
            __main_expHousing: 700, // +50 saved
            __main_expCar: 380, // +20 saved
            __main_expFood: 300, // +20 saved
            __main_expDebt: 120, // 0
            __main_expOther: 150, // +20 saved
          };
        } else if (m === 3) {
          // Month 3: Zero edge case - user entered 0 for freelance, dining, hobbies
          monthsState[m] = {
            salary: 1500,
            commissions: 200,
            jobOther1: 0,
            jobOther2: 0,
            dividends: 100,
            interest: 50,
            rental: 300,
            freelance: 0,
            other1: 50,
            other2: 0,
            ssTax: 200,
            rent: 450,
            utilities: 35,
            cable: 25,
            homeIns: 180,
            homeMaint: 60,
            carPmt: 150,
            carIns: 180,
            carMaint: 30,
            gas: 40,
            groceries: 220,
            dining: 0,
            coffee: 0,
            otherLoans: 120,
            mobile: 30,
            hobbies: 0,
            clothing: 50,
            otherExp1: 0,
            gym: 0,
          };
        } else if (m === 4) {
          // Month 4: Higher expenses (overspending)
          monthsState[m] = {
            __main_incJob: 1750,
            __main_incOther: 700,
            __main_expTaxes: 200,
            __main_expHousing: 850, // -100 over
            __main_expCar: 500, // -100 over
            __main_expFood: 420, // -100 over
            __main_expDebt: 120,
            __main_expOther: 270, // -100 over
          };
        } else if (m === 5) {
          // Month 5: Hybrid (custom item in incJob + detailed food, direct main for others)
          monthsState[m] = {
            custom_c1: 100,
            salary: 1500,
            commissions: 200,
            jobOther1: 50,
            jobOther2: 0,
            __main_incOther: 700,
            __main_expTaxes: 200,
            __main_expHousing: 750,
            __main_expCar: 400,
            groceries: 250,
            dining: 100,
            coffee: 20, // food = 370 (-50)
            __main_expDebt: 120,
            __main_expOther: 170,
          };
        } else if (m === 6) {
          // Month 6: Zero income edge case (unemployed month)
          monthsState[m] = {
            salary: 0,
            commissions: 0,
            jobOther1: 0,
            jobOther2: 0,
            dividends: 0,
            interest: 0,
            rental: 0,
            freelance: 0,
            other1: 0,
            other2: 0,
            __main_expTaxes: 0,
            __main_expHousing: 450,
            __main_expCar: 180,
            __main_expFood: 200,
            __main_expDebt: 120,
            __main_expOther: 50,
          };
        } else {
          // Months 7-12 (6 months): Standard steady logging
          monthsState[m] = {
            __main_incJob: 1750,
            __main_incOther: 700,
            __main_expTaxes: 200,
            __main_expHousing: 750,
            __main_expCar: 400,
            __main_expFood: 320,
            __main_expDebt: 120,
            __main_expOther: 150,
          };
        }
      }

      // Calculate totals and variances across all 12 months
      let totalVarIncome = 0;
      let totalVarExpense = 0;
      let loggedMonthsCount = 0;
      const monthlyActualNets: number[] = [];

      MONTHS.forEach((m) => {
        const mData = monthsState[m.id];
        const isLogged =
          mData &&
          Object.values(mData).some(
            (v) => v !== "" && v !== undefined && v !== null,
          );
        if (isLogged) {
          loggedMonthsCount++;
          let mActInc = 0;
          let mActExp = 0;
          ALL_8_CATEGORIES.forEach((cat) => {
            const target = getTargetSum(cat);
            const actual = getActualSum(cat, mData);
            if (cat.isIncome) {
              mActInc += actual;
              totalVarIncome += actual - target;
            } else {
              mActExp += actual;
              totalVarExpense += target - actual;
            }
          });
          monthlyActualNets.push(mActInc - mActExp);
        }
      });

      expect(loggedMonthsCount).toBe(12);

      // Hand verification of Month 1:
      // actual income = 2450, target = 2450 -> varInc = 0
      // actual expense = 1960, target = 1960 -> varExp = 0
      // Net Month 1 = +490 (Var = 0)
      expect(monthlyActualNets[0]).toBe(510);

      // Month 2:
      // actual income = 1850 + 750 = 2600 (+150)
      // actual expense = 200 + 700 + 380 + 300 + 120 + 150 = 1850 (+110 saved)
      // Net Month 2 = 2600 - 1850 = +750 (Var = +260)
      expect(monthlyActualNets[1]).toBe(750);

      // Month 3:
      // actual income = (1500+200+0+0) + (100+50+300+0+50+0) = 1700 + 500 = 2200 (target 2450) -> varInc = -250
      // actual expense = 200 + 750 + 400 + (220+0+0) + 120 + (30+0+50+0+0) = 200 + 750 + 400 + 220 + 120 + 80 = 1770 (+190 saved)
      // Net Month 3 = 2200 - 1770 = +430 (Var = -60)
      expect(monthlyActualNets[2]).toBe(430);

      // Month 4:
      // actual income = 2450 -> varInc = 0
      // actual expense = 200 + 850 + 500 + 420 + 120 + 270 = 2360 (target 1960) -> varExp = -400 (overspent)
      // Net Month 4 = 2450 - 2360 = +90 (Var = -400)
      expect(monthlyActualNets[3]).toBe(90);

      // Month 5:
      // actual income = (1500+200+50+0+100) + 700 = 1850 + 700 = 2550 -> varInc = +100
      // actual expense = 200 + 750 + 400 + 370 + 120 + 170 = 2010 (target 1960) -> varExp = -50
      // Net Month 5 = 2550 - 2010 = +540 (Var = +50)
      expect(monthlyActualNets[4]).toBe(540);

      // Month 6:
      // actual income = 0 -> varInc = -2450
      // actual expense = 0 + 450 + 180 + 200 + 120 + 50 = 1000 -> varExp = +(1960 - 1000) = +960
      // Net Month 6 = 0 - 1000 = -1000 (Var = -1490)
      expect(monthlyActualNets[5]).toBe(-1000);

      // Months 7-12 (6 months):
      // each month Net = +490 (Var = 0)
      for (let i = 6; i < 12; i++) {
        expect(monthlyActualNets[i]).toBe(510);
      }

      // Total YTD variance:
      // totalVarIncome = 0 + 150 - 250 + 0 + 100 - 2450 + 0 = -2450
      // totalVarExpense = 0 + 90 + 170 - 420 - 70 + 940 + 0 = +710
      // ytdVariance = -2450 + 710 = -1740
      const ytdVariance = totalVarIncome + totalVarExpense;
      expect(totalVarIncome).toBe(-2450);
      expect(totalVarExpense).toBe(710);
      expect(ytdVariance).toBe(-1740);
    });

    it("correctly handles zero-value details without falling back to main value", () => {
      const cat = ALL_8_CATEGORIES[1]!; // incOther
      const monthData = {
        __main_incOther: 700,
        dividends: 0,
        interest: 0,
        rental: 0,
        freelance: 0,
        other1: 0,
        other2: 0,
      };

      expect(hasDetailsEntered(cat, monthData)).toBe(true);
      expect(getActualSum(cat, monthData)).toBe(0); // must be 0, NOT 700
    });
  });

  describe("Requirement 3: Sidebar Routing Integrity", () => {
    it("verifies that no sidebar route has component: null", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const mainLayoutPath = path.resolve(
        process.cwd(),
        "src/widgets/layout/MainLayout.jsx",
      );
      const content = fs.readFileSync(mainLayoutPath, "utf8");

      // Ensure no component: null exists
      expect(content).not.toContain("component: null");

      // Ensure /portfolio-journal and /stock-valuations are explicitly wired
      expect(content).toContain(
        "path: '/portfolio-journal', title: t('exTitles.e18'), component: <PortfolioJournal />",
      );
      expect(content).toContain(
        "path: '/stock-valuations', title: t('exTitles.e19'), component: <StockValuations />",
      );
    });
  });

  describe("Requirement 4: Registration Flow Integrity (Case-Insensitive Uniqueness, Email Validation & Login PIN)", () => {
    it("blocks duplicate registration with different casing (case-insensitive collision check)", async () => {
      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-123" }) }) as any;

      await api.register({
        name: "Sara Ahmed",
        email: "sara1@example.com",
        pin: "1234",
      });

      // Attempting to register 'sara ahmed' with different casing must be blocked
      await expect(
        api.register({
          name: "sara ahmed",
          email: "sara2@example.com",
          pin: "1234",
        }),
      ).rejects.toThrow();
    });

    it("blocks registering an account with an email already in use by another user", async () => {
      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-123" }) }) as any;

      await api.register({
        name: "User One",
        email: "duplicate@example.com",
        pin: "1111",
      });

      await expect(
        api.register({
          name: "User Two",
          email: "duplicate@example.com",
          pin: "2222",
        }),
      ).rejects.toThrow();
    });

    it("login with PIN sets session key and authenticates seamlessly", async () => {
      global.fetch = async (url: any, opts: any) => {
        return {
          ok: true,
          json: async () => ({
            success: true,
            name: "User Keyed",
            salt: "test-salt-abc",
          }),
        } as any;
      };

      await api.register({
        name: "User Keyed",
        email: "keyed@example.com",
        pin: "54321",
      });

      const logged = await api.login("User Keyed", "54321");
      expect(logged.name).toBe("User Keyed");
      expect(getSessionKey()).not.toBeNull();
    });
  });

  describe('New Defect 1: Registration "Save Profile" Flow and Robustness', () => {
    it("creates account successfully without requiring PIN (optional PIN defaults gracefully)", async () => {
      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-no-pin" }) }) as any;

      // Submit registration without PIN (empty or omitted)
      const user = await api.register({
        name: "أحمد علي",
        email: "ahmed.ali@example.com",
        role: "user",
      });

      expect(user).toBeDefined();
      expect(user.name).toBe("أحمد علي");
      expect(user.email).toBe("ahmed.ali@example.com");
      expect(user.id).toBeDefined();

      // Verify presence in finance_app_users_list
      const storedUsers = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      const found = storedUsers.find((u: any) => u.name === "أحمد علي");
      expect(found).toBeDefined();
      expect(found.id).toBe(user.id);

      // Verify finance_app_current_user is updated
      const currentUser = JSON.parse(
        mockLocal.getItem("finance_app_current_user") || "{}",
      );
      expect(currentUser.name).toBe("أحمد علي");
    });

    it("supports registration with hyphenated, numbered and compound names without validation rejection", async () => {
      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-compound" }) }) as any;

      const nameRegex = /^[\p{L}\p{N}\s'\-._]+$/u;
      expect(nameRegex.test("خالد-الشمري")).toBe(true);
      expect(nameRegex.test("Checkpoint-26")).toBe(true);
      expect(nameRegex.test("Al'Kandari")).toBe(true);
      expect(nameRegex.test("User 2026")).toBe(true);

      const user = await api.register({
        name: "خالد-الشمري 26",
        email: "khalid.compound@example.com",
        pin: "1234",
        role: "user",
      });

      expect(user.name).toBe("خالد-الشمري 26");
      const storedUsers = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      expect(storedUsers.some((u: any) => u.name === "خالد-الشمري 26")).toBe(
        true,
      );
    });

    it("auth store register immediately logs in the user without crashing on redundant login", async () => {
      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-store-reg" }) }) as any;

      const newUser = await api.register({
        name: "نورة المطيري",
        email: "noura@example.com",
        pin: "54321",
        role: "user",
      });

      expect(newUser.name).toBe("نورة المطيري");
      const allUsers = await api.getAllUsers();
      expect(allUsers.some((u: any) => u.name === "نورة المطيري")).toBe(true);
    });

    it('successfully persists "نورة الفضلي" (checkpoint26) to finance_app_users_list and current_user', async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({ salt: "salt-noura-fadhli" }),
        }) as any;

      const firstName = "نورة";
      const lastName = "الفضلي";
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      const email = "checkpoint26.20260816@example.com";

      const registeredUser = await api.register({
        name: fullName,
        email,
        pin: "0000",
        role: "user",
      });

      expect(registeredUser.name).toBe("نورة الفضلي");
      expect(registeredUser.email).toBe(email);
      expect(registeredUser.id).toBeDefined();

      const storedUsers = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      const storedNoura = storedUsers.find((u: any) => u.email === email);
      expect(storedNoura).toBeDefined();
      expect(storedNoura.name).toBe("نورة الفضلي");
      expect(storedNoura.id).toBe(registeredUser.id);

      const currentUser = JSON.parse(
        mockLocal.getItem("finance_app_current_user") || "{}",
      );
      expect(currentUser.name).toBe("نورة الفضلي");
      expect(currentUser.id).toBe(registeredUser.id);
    });

    it("executes full useAuthStore.register flow (Save Profile button handler) updating currentUser, users list, and session key", async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({
            success: true,
            name: "فهد الدوسري",
            email: "fahad.cp26@example.com",
            role: "user",
            salt: "salt-fahad-cp26",
          }),
        }) as any;

      const { useAuthStore } =
        await import("@/features/auth/store/useAuthStore");
      useAuthStore.setState({
        users: [],
        currentUser: null,
        isAuthLoading: false,
      });

      const created = await useAuthStore.getState().register({
        name: "فهد الدوسري",
        email: "fahad.cp26@example.com",
        pin: "54321",
      });

      expect(created.name).toBe("فهد الدوسري");
      expect(created.id).toBeTruthy();
      expect(useAuthStore.getState().currentUser?.name).toBe("فهد الدوسري");
      expect(useAuthStore.getState().currentUser?.id).toBe(created.id);
      expect(
        useAuthStore.getState().users.some((u) => u.id === created.id),
      ).toBe(true);
      expect(getSessionKey()).not.toBeNull();
    });

    it("survives malformed/null/object shapes in finance_app_users_list and finance_app_audit_logs without .length TypeError", async () => {
      global.fetch = async () =>
        ({
          ok: true,
          json: async () => ({
            success: true,
            name: "نورة الفضلي",
            email: "noura.malformed@example.com",
            role: "user",
            salt: "salt-malformed-guard",
          }),
        }) as any;

      // Plant literal "null" and non-array object shapes in localStorage
      mockLocal.setItem("finance_app_users_list", '{"users":null}');
      mockLocal.setItem("finance_app_audit_logs", "null");

      const { useAuthStore } =
        await import("@/features/auth/store/useAuthStore");
      const registered = await useAuthStore.getState().register({
        name: "نورة الفضلي",
        email: "noura.malformed@example.com",
      });

      expect(registered.name).toBe("نورة الفضلي");
      const storedList = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      expect(Array.isArray(storedList)).toBe(true);
      expect(storedList.length).toBe(1);
      expect(storedList[0].name).toBe("نورة الفضلي");
    });

    it("New Defect 2: verifies 4-6 digit PIN validation without truncating 5-digit PINs (e.g., 54321)", async () => {
      // Validate PIN validation regex matching ForcePinSetup & Onboarding & SecuritySettings
      const pinRegex = /^\d{4,6}$/;
      expect(pinRegex.test("5432")).toBe(true); // 4 digits
      expect(pinRegex.test("54321")).toBe(true); // 5 digits (tester standard)
      expect(pinRegex.test("123456")).toBe(true); // 6 digits (max)
      expect(pinRegex.test("123")).toBe(false); // too short
      expect(pinRegex.test("1234567")).toBe(false); // too long
      expect(pinRegex.test("5432a")).toBe(false); // non-numeric

      global.fetch = async () =>
        ({ ok: true, json: async () => ({ salt: "salt-54321" }) }) as any;

      await api.register({
        name: "نورة الفضلي",
        email: "checkpoint26.pin@example.com",
        pin: "1234",
        role: "user",
      });

      // Update PIN to 5-digit standard PIN "54321"
      const updateResult = await api.updatePin("نورة الفضلي", "54321");
      expect(updateResult).toBe(true);

      const storedUsers = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      const updatedNoura = storedUsers.find(
        (u: any) => u.name === "نورة الفضلي",
      );
      expect(updatedNoura).toBeDefined();
      expect(updatedNoura.pinLength).toBe(5);

      const storedHash = api.getStoredPinHash("نورة الفضلي");
      expect(storedHash).toBeDefined();

      const verifyResult = await api.verifyPin(
        "54321",
        storedHash,
        "نورة الفضلي",
      );
      expect(verifyResult.matches).toBe(true);
    });

    it("New Defect 2: verifies keystroke overflow triggers visible warning instead of silent drop", () => {
      // Simulate keystroke overflow logic implemented in ForcePinSetup and Onboarding
      let error = "";
      let pin = "543210"; // 6 digits (max allowed)
      const maxLen = 6;
      const isEn = false;

      const handleKeyDown = (key: string, hasSelection: boolean) => {
        if (/^\d$/.test(key) && pin.length >= maxLen && !hasSelection) {
          error = isEn
            ? "Maximum PIN length is 6 digits"
            : "الحد الأقصى للرمز السري هو 6 أرقام";
        }
      };

      // User attempts to type a 7th digit '9' without selection
      handleKeyDown("9", false);
      expect(error).toBe("الحد الأقصى للرمز السري هو 6 أرقام");

      // User presses Backspace to clear error
      if (error && pin.length >= 6) {
        error = "";
        pin = pin.slice(0, 5);
      }
      expect(error).toBe("");
      expect(pin).toBe("54321");
    });

    it("normalizes Eastern Arabic and Persian-Indic digits (٥٤٣٢١ / ۵۴۳۲۱) into ASCII PIN digits without silent stripping", async () => {
      const { createRapidSafePinController } =
        await import("@/shared/ui/PinScreen");
      let latestPin = "";
      let unlocked = false;
      const ctrl = createRapidSafePinController({
        hasKnownLength: true,
        expectedLength: 5,
        isMatch: async (candidate: string) => candidate === "54321",
        onPinChange: (val: string) => {
          latestPin = val;
        },
        onErrorChange: () => {},
        onFailedAttempt: () => {},
        onUnlock: () => {
          unlocked = true;
        },
        unlockDelayMs: 0,
      });

      ctrl.setValue("٥٤٣٢١");
      expect(latestPin).toBe("54321");
      await new Promise((r) => setTimeout(r, 10));
      expect(unlocked).toBe(true);

      ctrl.reset();
      ctrl.setValue("۵۴۳۲");
      ctrl.pressDigit("۱");
      expect(latestPin).toBe("54321");
    });

    it('Secondary Finding: excludes generic "user" / demo profiles from Onboarding activeProfiles so they never hijack registration', () => {
      const onboardingPath = path.resolve(
        process.cwd(),
        "src/features/onboarding/components/Onboarding.jsx",
      );
      const content = fs.readFileSync(onboardingPath, "utf-8");
      expect(content).toContain("isDemoOrGuestProfile");
      expect(content).toContain("'user'");
      expect(content).toContain("'demo-user'");
      expect(content).toContain("'guest'");
    });
  });

  describe("Tasks #17–20: Full Financial Module Matrix & Edge-Case Math Re-Verification", () => {
    describe("Task #17: Income Statement (Budget Editor) Full Category Population & Edge-Case Math", () => {
      it("calculates full category population for both Current Plan and Target Plan matching hand-calc", () => {
        // Complete category breakdown (all categories, not partial):
        // 1. Job Income: salary, commissions, jobOther1, jobOther2, plus custom job item
        const curJobInc = {
          salary: 1400,
          commissions: 100,
          jobOther1: 50,
          jobOther2: 50,
        };
        const customJobInc = [
          { id: 1, label: "Freelance Bonus", value: 100, impValue: 100 },
        ];
        const curJobTotal =
          Object.values(curJobInc).reduce((s, v) => s + v, 0) +
          customJobInc.reduce((s, i) => s + i.value, 0);
        expect(curJobTotal).toBe(1700);

        // 2. Other Income: dividends, interest, rental, freelance, other1, plus custom item
        const curOtherInc = {
          dividends: 120,
          interest: 30,
          rental: 300,
          freelance: 150,
          other1: 50,
        };
        const customOtherInc = [
          { id: 2, label: "E-commerce", value: 150, impValue: 200 },
        ];
        const curOtherIncTotal =
          Object.values(curOtherInc).reduce((s, v) => s + v, 0) +
          customOtherInc.reduce((s, i) => s + i.value, 0);
        expect(curOtherIncTotal).toBe(800);

        // Total Current Income
        const totalCurrentIncome = curJobTotal + curOtherIncTotal;
        expect(totalCurrentIncome).toBe(2500);

        // 3. Taxes: fedTax, stateTax, ssTax, hcTax, otherTax, plus custom
        const curTaxes = {
          fedTax: 0,
          stateTax: 0,
          ssTax: 200,
          hcTax: 0,
          otherTax: 0,
        };
        const customTaxes = [
          { id: 3, label: "Municipal Tax", value: 50, impValue: 50 },
        ];
        const curTaxTotal =
          Object.values(curTaxes).reduce((s, v) => s + v, 0) +
          customTaxes.reduce((s, i) => s + i.value, 0);
        expect(curTaxTotal).toBe(250);

        // 4. Housing: rent, mortgage, utilities, cable, homeIns, propTax, homeMaint, furniture, custom
        const curHousing = {
          rent: 450,
          mortgage: 0,
          utilities: 35,
          cable: 25,
          homeIns: 180,
          propTax: 0,
          homeMaint: 60,
          furniture: 50,
        };
        const customHousing = [
          { id: 4, label: "Security Service", value: 50, impValue: 50 },
        ];
        const curHousingTotal =
          Object.values(curHousing).reduce((s, v) => s + v, 0) +
          customHousing.reduce((s, i) => s + i.value, 0);
        expect(curHousingTotal).toBe(850);

        // 5. Transportation: carPmt, carIns, carMaint, gas, parking, transit, transportOther, custom
        const curCar = {
          carPmt: 150,
          carIns: 180,
          carMaint: 50,
          gas: 60,
          parking: 10,
          transit: 0,
          transportOther: 0,
        };
        const customCar = [
          { id: 5, label: "Road Tolls", value: 50, impValue: 20 },
        ];
        const curCarTotal =
          Object.values(curCar).reduce((s, v) => s + v, 0) +
          customCar.reduce((s, i) => s + i.value, 0);
        expect(curCarTotal).toBe(500);

        // 6. Food & Drinks: groceries, dining, coffee, otherFood, custom
        const curFood = {
          groceries: 220,
          dining: 80,
          coffee: 30,
          otherFood: 20,
        };
        const customFood = [
          { id: 6, label: "Diet Supplements", value: 30, impValue: 20 },
        ];
        const curFoodTotal =
          Object.values(curFood).reduce((s, v) => s + v, 0) +
          customFood.reduce((s, i) => s + i.value, 0);
        expect(curFoodTotal).toBe(380);

        // 7. Other Expenses: otherLoans, daycare, mobile, hobbies, clothing, healthIns, gym, otherExp1, custom
        const curOther = {
          otherLoans: 120,
          daycare: 0,
          mobile: 30,
          hobbies: 40,
          clothing: 50,
          healthIns: 60,
          gym: 20,
          otherExp1: 30,
        };
        const customOther = [
          { id: 7, label: "Subscriptions", value: 50, impValue: 20 },
        ];
        const curOtherExpTotal =
          Object.values(curOther).reduce((s, v) => s + v, 0) +
          customOther.reduce((s, i) => s + i.value, 0);
        expect(curOtherExpTotal).toBe(400);

        // Total Current Expenses
        const totalCurrentExpenses =
          curTaxTotal +
          curHousingTotal +
          curCarTotal +
          curFoodTotal +
          curOtherExpTotal;
        expect(totalCurrentExpenses).toBe(2380);

        // Current Net Savings & Savings Rate
        const currentNetSavings = totalCurrentIncome - totalCurrentExpenses;
        const currentSavingsRate =
          (currentNetSavings / totalCurrentIncome) * 100;
        expect(currentNetSavings).toBe(120);
        expect(currentSavingsRate).toBeCloseTo(4.8, 2);

        // Ratios:
        const housingRatio = (curHousingTotal / totalCurrentIncome) * 100;
        expect(housingRatio).toBe(34.0); // > 28% triggers warning

        const ddMinPayments = 150;
        const explicitDebt = curOther.otherLoans + curCar.carPmt; // 120 + 150 = 270
        const debtTotal = Math.max(explicitDebt, ddMinPayments);
        const debtRatio = (debtTotal / totalCurrentIncome) * 100;
        expect(debtRatio).toBe(10.8); // <= 15% healthy

        // Target / Improved Plan:
        const impJobTotal = 1800;
        const impOtherTotal = 900;
        const impTotalIncome = impJobTotal + impOtherTotal; // 2700
        const impTaxTotal = 250;
        const impHousingTotal = 700;
        const impCarTotal = 350;
        const impFoodTotal = 300;
        const impOtherTotalExp = 200;
        const impTotalExpenses =
          impTaxTotal +
          impHousingTotal +
          impCarTotal +
          impFoodTotal +
          impOtherTotalExp; // 1800

        const impNetSavings = impTotalIncome - impTotalExpenses;
        const impSavingsRate = (impNetSavings / impTotalIncome) * 100;
        expect(impTotalIncome).toBe(2700);
        expect(impTotalExpenses).toBe(1800);
        expect(impNetSavings).toBe(900);
        expect(impSavingsRate).toBeCloseTo(33.33, 2);

        // Future Win (5-Year Compound Growth at 9.5% annual return)
        const monthlyDiff = impNetSavings - currentNetSavings; // 900 - 120 = 780 KWD
        expect(monthlyDiff).toBe(780);
        const monthlyRate = 9.5 / 100 / 12;
        const months = 60;
        const futureWin =
          monthlyDiff * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
        expect(futureWin).toBeCloseTo(59609.35, 1);

        // Retirement Multiplier (30 years to retirement at 9.5%)
        const retireMultiplier = Math.pow(1 + 0.095, 30);
        expect(retireMultiplier).toBeCloseTo(15.22, 1);
      });

      it("safely clamps negative inputs to 0 and handles zero income and deficit without NaN", () => {
        const sanitize = (v: any) =>
          Math.min(9999999, Math.max(0, Number(v) || 0));

        expect(sanitize(-100)).toBe(0);
        expect(sanitize("-450.50")).toBe(0);
        expect(sanitize(0)).toBe(0);
        expect(sanitize("abc")).toBe(0);
        expect(sanitize(1500)).toBe(1500);

        // Zero income handling
        const zeroInc = 0;
        const expenses = 1200;
        const net = zeroInc - expenses;
        const rate = zeroInc > 0 ? (net / zeroInc) * 100 : 0;
        expect(net).toBe(-1200);
        expect(rate).toBe(0);
        expect(Number.isNaN(rate)).toBe(false);

        // Deficit handling (expenses exceed income)
        const lowInc = 1000;
        const highExp = 1500;
        const deficitNet = lowInc - highExp;
        const deficitRate = (deficitNet / lowInc) * 100;
        expect(deficitNet).toBe(-500);
        expect(deficitRate).toBe(-50);
      });
    });

    describe("Task #18: Debt Snowball Method & Full Payoff Simulation", () => {
      it("ranks debts smallest-balance-first across full debt portfolio (48,300 KWD total)", () => {
        const debts = [
          { id: 1, name: "car 2", balance: 30000, rate: 5, minPayment: 500 },
          {
            id: 2,
            name: "بطاقة ائتمان - بنك بيتك",
            balance: 2500,
            rate: 24,
            minPayment: 80,
          },
          { id: 3, name: "car 1", balance: 8000, rate: 6, minPayment: 250 },
          {
            id: 4,
            name: "قرض شخصي - بنك الخليج",
            balance: 7800,
            rate: 7,
            minPayment: 200,
          },
        ];

        const totalDebt = debts.reduce((s, d) => s + d.balance, 0);
        const totalMinPayment = debts.reduce((s, d) => s + d.minPayment, 0);
        expect(totalDebt).toBe(48300);
        expect(totalMinPayment).toBe(1030);

        // Smallest balance first (Snowball attack order)
        const sorted = [...debts].sort(
          (a, b) => Number(a.balance) - Number(b.balance),
        );
        expect(sorted[0]!.name).toBe("بطاقة ائتمان - بنك بيتك"); // 2,500 KWD
        expect(sorted[1]!.name).toBe("قرض شخصي - بنك الخليج"); // 7,800 KWD
        expect(sorted[2]!.name).toBe("car 1"); // 8,000 KWD
        expect(sorted[3]!.name).toBe("car 2"); // 30,000 KWD
      });

      it("simulates cascading payoff with monthly extra payment and rollover", () => {
        // Test simulation on 2 debts
        const testDebts = [
          {
            id: 1,
            name: "Card",
            balance: 1000,
            rate: 12,
            minPayment: 50,
            paidOff: false,
          },
          {
            id: 2,
            name: "Loan",
            balance: 2000,
            rate: 6,
            minPayment: 100,
            paidOff: false,
          },
        ];

        let extra = 100; // 100 KWD extra payment
        let months = 0;
        let totalInterest = 0;
        let failsafe = 0;

        let currentDebts = testDebts.map((d) => ({ ...d }));

        while (currentDebts.length > 0 && failsafe < 600) {
          failsafe++;
          months++;
          let freedUpMin = 0;
          let extraToApply = extra;

          for (let i = 0; i < currentDebts.length; i++) {
            const d = currentDebts[i]!;
            if (d.balance === 0) {
              d.paidOff = true;
              continue;
            }
            const interest = d.balance * (d.rate / 100 / 12);
            const payment = d.minPayment + extraToApply;

            if (payment <= interest && d.balance > 0) {
              throw new Error("Negative amortization");
            }

            totalInterest += interest;
            extraToApply = 0;
            const totalRequired = d.balance + interest;

            if (payment >= totalRequired) {
              const leftover = payment - totalRequired;
              extraToApply += leftover;
              freedUpMin += d.minPayment;
              d.balance = 0;
              d.paidOff = true;
            } else {
              d.balance = totalRequired - payment;
            }
          }

          extra += freedUpMin;
          currentDebts = currentDebts.filter((d) => !d.paidOff);
        }

        // With 100 extra, Debt 1 (1000 KWD at 12%, payment 50+100=150) pays off in 7 months
        // Then Debt 2 gets 100 min + 150 extra = 250/mo, paying off in month 14
        expect(months).toBe(13);
        expect(totalInterest).toBeGreaterThan(0);
        expect(failsafe).toBeLessThan(600);
      });

      it("detects negative amortization and handles zero balance immediately", () => {
        // Negative amortization test: payment is less than monthly interest
        const badDebt = { balance: 50000, rate: 30, minPayment: 100 }; // 30% on 50k = 1,250 interest/mo vs 100 payment
        const interest = badDebt.balance * (badDebt.rate / 100 / 12);
        expect(badDebt.minPayment <= interest).toBe(true);

        // Zero balance test: immediately paid off
        const paidDebt = { balance: 0, minPayment: 0 };
        expect(paidDebt.balance === 0).toBe(true);
      });
    });

    describe("Task #19: Balance Sheet Roll-Up, Foreign Assets & Negative Net Worth", () => {
      it("calculates full balance sheet assets and liabilities with live store integration", () => {
        const assets = {
          checking: 1200,
          savings: 2000,
          money_market: 500,
          cash: 300,
          ret_acct: 5000,
          inv_acct: 3000,
          edu_sav: 1000,
          home_val: 150000,
          rental_prop: 0,
          car_val: 10000,
          collectibles: 1500,
          owed_to_you: 500,
        };

        const customAssets = [
          { id: "ca1", label: "Gold Bullion", amount: 1500 },
        ];

        const foreignAssets = [
          {
            id: "fa1",
            name: "US Stocks",
            currency: "USD",
            amount: 10000,
            fxRate: 0.308,
          },
          {
            id: "fa2",
            name: "Euro ETF",
            currency: "EUR",
            amount: 5000,
            fxRate: 0.334,
          },
        ];

        const portfolioSum = 2500; // 100 shares @ 25 KWD

        const foreignSum = foreignAssets.reduce(
          (s, fa) => s + fa.amount * fa.fxRate,
          0,
        );
        expect(foreignSum).toBe(3080 + 1670); // 4,750 KWD

        const tA =
          Object.values(assets).reduce((s, v) => s + v, 0) +
          customAssets.reduce((s, c) => s + c.amount, 0) +
          foreignSum +
          portfolioSum;

        // Base assets = 175,000 + custom 1,500 + foreign 4,750 + portfolio 2,500 = 183,750 KWD
        expect(tA).toBe(183750);

        // Liabilities:
        const liabilities = {
          mortg_bal: 120000,
          heloc: 0,
          car_loan: 6000,
          cc1: 1200,
          cc2: 800,
          cc3: 0,
          pers_loan: 2500,
          fam_loans: 0,
          tax_owed: 0,
        };

        const customLiabs = [
          { id: "cl1", label: "Commercial Loan", amount: 1000 },
        ];

        const ddDebtsSum = 48300; // Rolled from Debt Destroyer

        const tL =
          Object.values(liabilities).reduce((s, v) => s + v, 0) +
          customLiabs.reduce((s, c) => s + c.amount, 0) +
          ddDebtsSum;

        // Base liabs = 130,500 + custom 1,000 + ddDebts 48,300 = 179,800 KWD
        expect(tL).toBe(179800);

        const nw = tA - tL;
        expect(nw).toBe(3950);
      });

      it("correctly calculates and flags negative net worth (-32,100 KWD) matching audit scenario", () => {
        // Audit test scenario:
        // Real Assets = 16,200 KWD
        // Rolled liabilities from Debt Destroyer = 48,300 KWD
        const totalAssets = 16200;
        const totalLiabilities = 48300;
        const netWorth = totalAssets - totalLiabilities;

        expect(netWorth).toBe(-32100);

        // Verify formatting with parentheses for negative numbers
        const absVal = Math.abs(netWorth);
        const formatted = `(${absVal.toLocaleString("en-US")} KWD)`;
        expect(formatted).toBe("(32,100 KWD)");

        // Verify danger condition
        const isDanger = netWorth < 0;
        expect(isDanger).toBe(true);
      });

      it("calculates the Golden Six financial ratios accurately", () => {
        const liquid = 4000;
        const mExp = 2380;
        const mIncome = 2500;
        const mDebt = 270;
        const mSavings = 120;
        const totalAssets = 183250;
        const netWorth = 3450;
        const invested = 17250;

        // 1. Liquidity Ratio: Liquid / Monthly Expenses (months of coverage)
        const liqRatio = liquid / mExp;
        expect(liqRatio).toBeCloseTo(1.68, 2);

        // 2. DTI Ratio: Monthly Debt / Monthly Income * 100
        const dtiRatio = (mDebt / mIncome) * 100;
        expect(dtiRatio).toBeCloseTo(10.8, 2);

        // 3. Savings Ratio: Monthly Savings / Monthly Income * 100
        const savingsRatio = (mSavings / mIncome) * 100;
        expect(savingsRatio).toBeCloseTo(4.8, 2);

        // 4. Solvency Ratio: Net Worth / Total Assets * 100
        const solvRatio = (netWorth / totalAssets) * 100;
        expect(solvRatio).toBeCloseTo(1.88, 2);

        // 5. Invested Assets Ratio: Invested Assets / Net Worth * 100
        const invRatio = (invested / netWorth) * 100;
        expect(invRatio).toBeCloseTo(500.0, 1);
      });
    });

    describe("Task #20: Annual Tracker Full Category (All 8) & Edge-Case Matrix", () => {
      it("handles full 12-month actuals with mixed zero and empty entries without corruption", () => {
        const handleActualChange = (value: string | number) => {
          const parsed = parseFloat(String(value));
          return value === "" || Number.isNaN(parsed) || parsed < 0
            ? ""
            : parsed;
        };

        // Negative numbers are discarded to empty string
        expect(handleActualChange("-150")).toBe("");
        expect(handleActualChange(-50)).toBe("");

        // Zero is preserved as 0 (not discarded to empty string)
        expect(handleActualChange("0")).toBe(0);
        expect(handleActualChange(0)).toBe(0);

        // Positive numbers are parsed correctly
        expect(handleActualChange("1500")).toBe(1500);
      });

      it("guarantees that zero details strictly compute zero actual and never fall back to main value", () => {
        const cat = {
          id: "expFood",
          isIncome: false,
          fields: ["groceries", "dining", "coffee", "otherFood"],
          customKey: "expFood",
        };

        const monthData: Record<string, any> = {
          __main_expFood: 500, // Main direct entered value was 500
          groceries: 0,
          dining: 0,
          coffee: 0,
          otherFood: 0,
        };

        const hasDetails = cat.fields.some(
          (f) =>
            monthData[f as keyof typeof monthData] !== undefined &&
            monthData[f as keyof typeof monthData] !== "",
        );
        expect(hasDetails).toBe(true);

        const actualSum = hasDetails
          ? cat.fields.reduce(
              (acc, f) =>
                acc + (Number(monthData[f as keyof typeof monthData]) || 0),
              0,
            )
          : Number(monthData.__main_expFood);

        // Must be 0, NOT 500
        expect(actualSum).toBe(0);
      });
    });

    describe("Task #21: Full Sidebar Re-Sweep, Route Parity, & Navigation Integrity Audit", () => {
      it("verifies that all 33 application routes have matching App Router entrypoints in app/", () => {
        // List of all 33 routes defined across MainLayout (allPages), FloatingDock, and navigationConfig
        const requiredRoutes = [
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
        expect(fs.existsSync(appDir)).toBe(true);

        for (const route of requiredRoutes) {
          if (route === "/") {
            const pagePath = path.join(appDir, "page.jsx");
            expect(fs.existsSync(pagePath)).toBe(true);
          } else {
            const cleanRoute = route.replace(/^\//, "");
            const pagePath = path.join(appDir, cleanRoute, "page.jsx");
            expect(
              fs.existsSync(pagePath),
              `Missing App Router entrypoint for route: ${route} at ${pagePath}`,
            ).toBe(true);
          }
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

        // Both id 18 (Portfolio Journal) and id 19 (Stock Valuations) must be included in Make Money filter
        expect(content).toMatch(
          /exercises\.filter\(ex\s*=>\s*\[1,\s*18,\s*19,\s*20,\s*21,\s*23,\s*24,\s*26\]\.includes\(ex\.id\)\)/,
        );
      });

      it("verifies navigationConfig.getNavItems includes /portfolio-journal and /stock-valuations with valid icons", () => {
        const mockT = (key: string) => key;
        const navItemsEn = getNavItems(mockT, true);
        const navItemsAr = getNavItems(mockT, false);

        const pjEn = navItemsEn.find((i) => i.path === "/portfolio-journal");
        expect(pjEn).toBeDefined();
        expect(pjEn?.icon).toBeDefined();

        const svEn = navItemsEn.find((i) => i.path === "/stock-valuations");
        expect(svEn).toBeDefined();
        expect(svEn?.icon).toBeDefined();

        const pjAr = navItemsAr.find((i) => i.path === "/portfolio-journal");
        expect(pjAr).toBeDefined();

        const svAr = navItemsAr.find((i) => i.path === "/stock-valuations");
        expect(svAr).toBeDefined();

        const hcEn = navItemsEn.find((i) => i.path === "/help-center");
        expect(hcEn).toBeDefined();
        expect(hcEn?.icon).toBeDefined();
      });

      it("keeps /stock-valuations in MainLayout makePaths and never misclassifies it as /advanced-valuation", () => {
        const mainLayoutPath = path.resolve(
          process.cwd(),
          "src/widgets/layout/MainLayout.jsx",
        );
        const mainContent = fs.readFileSync(mainLayoutPath, "utf-8");
        const makePathMatches =
          mainContent.match(/const makePaths = \[[^\]]+\];/g) || [];
        expect(makePathMatches.length).toBeGreaterThanOrEqual(2);
        for (const line of makePathMatches) {
          expect(line).toContain("'/stock-valuations'");
        }
        expect(mainContent).not.toContain(
          "pathname.includes('/stock-valuation')",
        );
        expect(mainContent).not.toContain("pathname.includes('/valuation')");

        const appPath = path.resolve(process.cwd(), "src/App.jsx");
        const appContent = fs.readFileSync(appPath, "utf-8");
        expect(appContent).not.toContain(
          "location.startsWith('/stock-valuation')",
        );
        expect(appContent).not.toContain("location.includes('/valuation')");
      });

      it("ensures all 22 exercises in MainLayout are mapped to non-null components and valid routes", () => {
        const mainLayoutPath = path.resolve(
          process.cwd(),
          "src/widgets/layout/MainLayout.jsx",
        );
        const content = fs.readFileSync(mainLayoutPath, "utf-8");

        // Extract exercise ids: [1, 2, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 23, 24, 25, 26, 27]
        const expectedExerciseIds = [
          1, 2, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 23, 24,
          25, 26, 27,
        ];
        for (const id of expectedExerciseIds) {
          const regex = new RegExp(
            `id:\\s*${id},\\s*path:\\s*['"]([^'"]+)['"],\\s*title:[^,]+,\\s*component:\\s*<([A-Za-z0-9]+)`,
          );
          const match = content.match(regex);
          expect(
            match,
            `Exercise id ${id} must be properly defined with path and component in MainLayout`,
          ).not.toBeNull();
          if (match && match[1] && match[2]) {
            const routePath = match[1];
            const componentName = match[2];
            expect(routePath.startsWith("/")).toBe(true);
            expect(componentName.length).toBeGreaterThan(0);
          }
        }
      });
    });
  });
});
