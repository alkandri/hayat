import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { api } from "@/shared/api/api";
import { getEmptyData, getDemoData } from "@/shared/lib/context/FinanceContext";
import { selectMetrics } from "@/shared/lib/context/selectors";
import { LanguageProvider } from "@/shared/lib/context/LanguageContext";
import ProTag from "@/shared/ui/ProTag";
import InvestmentsTable from "@/features/portfolios/components/InvestmentsTable";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function hexToLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Checkpoint 31 — Section 9 (U1–U16) Unverified Surfaces Hardening Suite", () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
    get length() {
      return store.size;
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  };

  beforeEach(() => {
    (globalThis as any).React = React;
    store.clear();
    vi.stubGlobal("window", {
      localStorage: mockStorage,
      sessionStorage: mockStorage,
      location: { hash: "", pathname: "/" },
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    vi.stubGlobal("localStorage", mockStorage);
    vi.stubGlobal("sessionStorage", mockStorage);
  });

  it("U1, U4, U5: registers a fresh account, starts completely empty, and persists settings changes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              role: "user",
              salt: "0123456789abcdef0123456789abcdef",
            }),
          } as any;
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, data: null }),
        } as any;
      }),
    );

    const user = await api.register({
      name: "سالم الاختباري",
      email: "salem.qa@example.com",
      pin: "48291",
    });

    expect(user.name).toBe("سالم الاختباري");
    expect(user.email).toBe("salem.qa@example.com");
    expect(user.pinLength).toBe(5);

    // U4: Fresh account starts completely empty
    const empty = getEmptyData();
    const emptyMetrics = selectMetrics(empty);
    expect(emptyMetrics.mIncome).toBe(0);
    expect(emptyMetrics.mExpenses).toBe(0);
    expect(emptyMetrics.netWorth).toBe(0);
    expect(empty.debtDestroyer.debts).toEqual([]);

    // U5: Settings persistence on a registered non-demo account
    const updatedData = {
      ...empty,
      settings: {
        ...empty.settings,
        age: 38,
        retirementAge: 58,
        currencySymbol: "USD",
        investReturn: 9.5,
      },
    };
    await api.saveFinancialData("سالم الاختباري", updatedData);
    const reloaded = await api.getFinancialData("سالم الاختباري");
    expect(reloaded?.settings?.age).toBe(38);
    expect(reloaded?.settings?.retirementAge).toBe(58);
    expect(reloaded?.settings?.currencySymbol).toBe("USD");
    expect(reloaded?.settings?.investReturn).toBe(9.5);
  });

  it("U2: enforces strict email validation and HTML5/ARIA attributes on registration inputs", () => {
    const onboarding = readSrc(
      "src/features/onboarding/components/Onboarding.jsx",
    );
    expect(onboarding).toContain(
      "const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/;",
    );
    expect(onboarding).toContain('name="firstName"');
    expect(onboarding).toContain('name="lastName"');
    expect(onboarding).toContain('name="email"');
    expect(onboarding).toContain('autoComplete="given-name"');
    expect(onboarding).toContain('autoComplete="family-name"');
    expect(onboarding).toContain('autoComplete="email"');
    expect(onboarding).toContain('autoComplete="new-password"');
    expect(onboarding).toContain("aria-invalid={Boolean(errors.email)}");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    expect(emailRegex.test("")).toBe(false);
    expect(emailRegex.test("@.")).toBe(false);
    expect(emailRegex.test("bad@domain")).toBe(false);
    expect(emailRegex.test("bad@domain.c")).toBe(false);
    expect(emailRegex.test("valid.user@hayatfinance.com")).toBe(true);
  });

  it("U3 & U7: manual login authenticates by username or email without phantom email requirement and surfaces wrong-PIN alerts", async () => {
    const onboarding = readSrc(
      "src/features/onboarding/components/Onboarding.jsx",
    );
    expect(onboarding).toContain('name="username"');
    expect(onboarding).toContain('autoComplete="username"');
    expect(onboarding).toContain('autoComplete="current-password"');
    // Must not block manual login because `email` state is empty
    expect(onboarding).not.toContain("Incorrect Email");
    expect(onboarding).toContain("Invalid username or PIN");
    expect(onboarding).toContain("اسم المستخدم أو الرمز السري غير صحيح");

    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: { body?: string }) => {
        const body = JSON.parse(init?.body || "{}");
        const ok = body.pin === "54321";
        return {
          ok,
          status: ok ? 200 : 401,
          json: async () =>
            ok
              ? { success: true, salt: "0123456789abcdef0123456789abcdef" }
              : { error: "Invalid credentials" },
        };
      }),
    );
    const hash = await api.hashPin("54321", "0123456789abcdef0123456789abcdef");
    const wrongAttempt = await api.verifyPin("99999", hash, "سالم الاختباري");
    expect(wrongAttempt.matches).toBe(false);
    const rightAttempt = await api.verifyPin("54321", hash, "سالم الاختباري");
    expect(rightAttempt.matches).toBe(true);
  });

  it("U6: ContactCenter support ticket form has accessible required attributes and safe clipboard fallback", () => {
    const contact = readSrc("src/shared/ui/ContactCenter.jsx");
    expect(contact).toContain('htmlFor="support-name"');
    expect(contact).toContain('name="name"');
    expect(contact).toContain('htmlFor="support-email"');
    expect(contact).toContain('name="email"');
    expect(contact).toContain('htmlFor="support-category"');
    expect(contact).toContain('name="category"');
    expect(contact).toContain('htmlFor="support-message"');
    expect(contact).toContain('name="message"');
    expect(contact).toContain("document.execCommand('copy')");
  });

  it("U8 & U14: Terminal InvestmentsTable renders live and offline/unavailable holdings safely without window.alert", () => {
    const myPortfolios = readSrc("src/features/portfolios/MyPortfolios.jsx");
    expect(myPortfolios).not.toContain("window.alert(");
    expect(myPortfolios).not.toMatch(/\balert\("Import failed/);
    expect(myPortfolios).toContain('aria-haspopup="menu"');
    expect(myPortfolios).toContain("aria-expanded={exportOpen}");
    expect(myPortfolios).toContain('aria-label={t("import")}');

    const html = renderToStaticMarkup(
      React.createElement(InvestmentsTable, {
        baseCurrency: "USD",
        lang: "ar",
        onDelete: () => {},
        onAdjust: () => {},
        onAvgCostChange: () => {},
        rows: [
          {
            portfolioId: "p1",
            broker: "محفظة الاختبار",
            ticker: "AAPL",
            name: "Apple Inc.",
            assetType: "Stock",
            assetCurrency: "USD",
            quantity: 10,
            avgCostAsset: 150,
            currentPriceAsset: 0,
            priceAvailable: false,
            estimated: true,
            marketValueBase: 1500,
            unrealizedBase: 0,
            unrealizedPct: 0,
            dayChangeBase: 0,
            dayChangePct: 0,
            spark: [],
          },
        ],
      }),
    );
    expect(html).toContain("AAPL");
    expect(html).toContain("1,500.00");
    expect(html).not.toContain("NaN");
  });

  it("U9: Advanced Valuation encodes Yahoo Finance ticker URL, localizes NewsFeed refresh text in EN/AR, and labels SensitivityTable selects", () => {
    const stockSearch = readSrc(
      "src/features/advanced-valuation/components/StockSearch.tsx",
    );
    expect(stockSearch).toContain(
      "https://finance.yahoo.com/quote/${encodeURIComponent(selectedStock.ticker)}/financials",
    );

    const newsFeed = readSrc(
      "src/features/advanced-valuation/components/NewsFeed.tsx",
    );
    expect(newsFeed).toContain(
      '"News refreshes automatically every 15 minutes."',
    );
    expect(newsFeed).toContain('/^https?:\\/\\//i.test(item.link || "")');

    const sensTable = readSrc(
      "src/features/advanced-valuation/components/SensitivityTable.tsx",
    );
    expect(sensTable).toContain('aria-label={t("sensitivity.variable")}');
    expect(sensTable).toContain('aria-label={t("sensitivity.scenario")}');
  });

  it("U10: Calculator inputs use numeric formatting for percentages/years, preserve 0 values, and coerce TimeMachine sliders to numbers", () => {
    const diversification = readSrc(
      "src/features/exercises/Exercise24/Diversification.jsx",
    );
    expect(diversification).toContain('formatAs="number"');
    expect(diversification).toContain("min={0} max={100}");

    const makeMoney = readSrc("src/features/make-money/MakeMoney.jsx");
    expect(makeMoney).not.toContain("=== 0 ? '' :");
    const numberFormats = makeMoney.match(/formatAs="number"/g) || [];
    expect(numberFormats.length).toBeGreaterThanOrEqual(11);

    const timeMachine = readSrc("src/features/time-machine/TimeMachine.jsx");
    expect(timeMachine).toContain("setPrincipal(Number(e.target.value))");
    expect(timeMachine).toContain("setMonthly(Number(e.target.value))");
    expect(timeMachine).toContain("setYears(Number(e.target.value))");
    expect(timeMachine).toContain("setRate(Number(e.target.value))");
    expect(timeMachine).toContain("if (y === Number(years)");

    for (const workbook of [
      "src/features/exercises/Exercise20/BondsDiscovery.jsx",
      "src/features/exercises/Exercise21/CommoditiesDiscovery.jsx",
      "src/features/exercises/Exercise23/ReitsDiscovery.jsx",
    ]) {
      const content = readSrc(workbook);
      expect(content).toContain('rel="noopener noreferrer"');
      expect(content).toContain("htmlFor=");
      expect(content).toContain("aria-label={q.text}");
    }

    const meeting = readSrc("src/features/exercises/Exercise5/Meeting.jsx");
    expect(meeting).toContain("{isEn ? '?' : '؟'}");

    const helpCenter = readSrc("src/shared/ui/HelpCenter.jsx");
    expect(helpCenter).not.toContain("=== 0 ? '' :");
    expect(helpCenter).toContain("Search financial glossary");
  });

  it("U11: DocOrganizer upload and SettingsProfile backup restore expose aria-labels and error/success feedback", () => {
    const docOrg = readSrc(
      "src/features/exercises/Exercise13/DocOrganizer.jsx",
    );
    expect(docOrg).toContain("تمت أرشفة الملف");
    expect(docOrg).toContain('type="file"');

    const settingsProfile = readSrc(
      "src/features/settings/components/SettingsProfile.jsx",
    );
    expect(settingsProfile).toContain("Restore backup file");
    expect(settingsProfile).toContain("reader.onerror");
  });

  it("U12: IncomeStatement clear uses accessible dialog modal and resets exercise2 & exercise3 fallbacks to zero", () => {
    const incStmt = readSrc(
      "src/features/income-statement/IncomeStatement.jsx",
    );
    expect(incStmt).not.toContain("window.confirm(");
    expect(incStmt).toContain('data-testid="confirm-clear-income-btn"');
    expect(incStmt).toContain('role="dialog"');
    expect(incStmt).toContain(
      "updateExerciseData('exercise2', { totalIncome: 0 })",
    );
    expect(incStmt).toContain(
      "updateExerciseData('exercise3', { expenses: [], totalExpenses: 0, totalIncome: 0 })",
    );

    // Verify selectMetrics returns 0 income & 0 expenses when cleared state is applied over demo data
    const demo = getDemoData("ar");
    const resetInc = Object.keys(demo.incomeStatement.income).reduce(
      (acc, k) => ({ ...acc, [k]: 0 }),
      {},
    );
    const resetExp = Object.keys(demo.incomeStatement.expenses).reduce(
      (acc, k) => ({ ...acc, [k]: 0 }),
      {},
    );
    const clearedState = {
      ...demo,
      incomeStatement: {
        income: resetInc,
        expenses: resetExp,
        improvedIncome: resetInc,
        improvedExpenses: resetExp,
        custom: {
          incJob: [],
          incOther: [],
          expHome: [],
          expCar: [],
          expFood: [],
          expOther: [],
        },
        targetTotalIncome: 0,
        targetTotalExpenses: 0,
        cleared: true,
      },
      exercise2: { totalIncome: 0 },
      exercise3: { expenses: [], totalExpenses: 0, totalIncome: 0 },
    };
    const clearedMetrics = selectMetrics(clearedState);
    expect(clearedMetrics.mIncome).toBe(0);
    expect(clearedMetrics.baseExpenses).toBe(0);
  });

  it("U13: TickerHelp suffix copy handles async clipboard rejection safely with textarea fallback", () => {
    const tickerHelp = readSrc("src/features/bonus-tools/TickerHelp.jsx");
    expect(tickerHelp).toContain(
      "Promise.resolve(navigator.clipboard.writeText(suffix)).catch(() => {})",
    );
    expect(tickerHelp).toContain("document.execCommand('copy')");
  });

  it("U15: index.css defines universal hover feedback for dark and light themes", () => {
    const css = readSrc("src/index.css");
    expect(css).toContain(
      ":root[data-theme='light'] .sidebar-nav-item:hover { background: rgba(0, 87, 61, 0.08); }",
    );
    expect(css).toContain("button:not(:disabled):hover");
    expect(css).toContain(
      ":root[data-theme='light'] button:not(:disabled):hover",
    );
    expect(css).toContain("a[href]:hover");
  });

  it("U16: ProTag renders explicit solid backgroundColor fallback with WCAG AAA contrast (>10:1)", () => {
    const html = renderToStaticMarkup(
      React.createElement(LanguageProvider, null, React.createElement(ProTag)),
    );
    expect(html).toContain("background-color:#FDB931");
    expect(html).toContain("color:#111827");
    const ratio = contrastRatio("#FDB931", "#111827");
    expect(ratio).toBeGreaterThan(10);
  });

  it("CP20 Isolation: fresh user never inherits orphaned Demo or Car Loan debt blobs from localStorage", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              role: "user",
              salt: "fedcba9876543210fedcba9876543210",
            }),
          } as any;
        }
        return {
          ok: false,
          status: 404,
          json: async () => ({ error: "not found" }),
        } as any;
      }),
    );

    // Seed a leftover Demo blob containing a Car Loan debt before a brand-new sole user registers
    window.localStorage.setItem(
      "finance_app_data_حمد (تجريبي)",
      JSON.stringify({
        settings: { firstName: "حمد (تجريبي)", email: "demo@financeos.com" },
        debtDestroyer: {
          debts: [
            {
              id: 2,
              name: "Car Loan",
              balance: 8000,
              rate: 5,
              minPayment: 200,
            },
          ],
          extraPayment: 0,
        },
      }),
    );
    window.localStorage.setItem(
      "finance_app_data_legacy_orphan_uuid",
      JSON.stringify({
        settings: { firstName: "Someone Else", email: "other@example.com" },
        debtDestroyer: {
          debts: [
            {
              id: 9,
              name: "Phantom Car Debt",
              balance: 12000,
              rate: 6,
              minPayment: 300,
            },
          ],
        },
      }),
    );

    const freshUser = await api.register({
      name: "Huda Nasser",
      email: "huda.nasser.cp20@example.com",
      pin: "4829",
    });

    const loaded = await api.getFinancialData(freshUser.id);
    expect(loaded).toBeNull();
  });

  it("CP21 Q6: EMPTY_DATA.education starts with zero children (children: []) so fresh accounts never pre-populate an example child", async () => {
    const { EMPTY_DATA } = await import("@/shared/lib/context/FinanceContext");
    expect(Array.isArray(EMPTY_DATA.education.children)).toBe(true);
    expect(EMPTY_DATA.education.children).toHaveLength(0);
    expect(EMPTY_DATA.education.monthlySavings).toBe(0);
    expect(EMPTY_DATA.education.goalCost).toBe(0);
  });

  it("CP21 §8: BalanceSheet, AnnualTracker, and clearFinancialData enforce active-user scoping across switches and data clears", () => {
    const bsCode = fs.readFileSync(
      path.join(ROOT, "src/features/balance-sheet/BalanceSheet.jsx"),
      "utf8",
    );
    expect(bsCode).toContain("ownerKeyRef");
    expect(bsCode).toContain("window.isSwitchingUser");

    const trackerCode = fs.readFileSync(
      path.join(ROOT, "src/features/exercises/Exercise14/AnnualTracker.jsx"),
      "utf8",
    );
    expect(trackerCode).toContain("ownerKeyRef");
    expect(trackerCode).toContain("window.isSwitchingUser");

    const financeCtxCode = fs.readFileSync(
      path.join(ROOT, "src/shared/lib/context/FinanceContext.jsx"),
      "utf8",
    );
    expect(financeCtxCode).toContain("activeId && k.endsWith(`.${activeId}`)");
    expect(financeCtxCode).not.toContain(
      "k.startsWith('myportfolios.') || k.startsWith('hayatech_stockval_session') || k.startsWith('hayat_')",
    );
  });

  it("CP23 Self-Review: SystemTab requires zero BYOK keys and destructive clear/reset paths cancel stale auto-save timers and flush synchronously", () => {
    const systemTabCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/SystemTab.jsx"),
      "utf8",
    );
    expect(systemTabCode).not.toContain("apiHelpProvider");
    expect(systemTabCode).toContain("لا يتطلب مفتاح API شخصي");

    const settingsProfileCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/SettingsProfile.jsx"),
      "utf8",
    );
    expect(settingsProfileCode).toContain(
      "pendingAutoSaveRef.current = false;\n      clearFinancialData();",
    );
    expect(settingsProfileCode).toContain(
      "pendingAutoSaveRef.current = false;\n      loadDemoFinancialData();",
    );

    const financeCtxCode = fs.readFileSync(
      path.join(ROOT, "src/shared/lib/context/FinanceContext.jsx"),
      "utf8",
    );
    expect(financeCtxCode).toContain(
      "activeId && k === `${activeId}_hayatech_stockval_session`",
    );
    expect(financeCtxCode).toContain(
      "activeId && k === `hayat_simulated_${activeId}`",
    );

    const incomeStmtCode = fs.readFileSync(
      path.join(ROOT, "src/features/income-statement/IncomeStatement.jsx"),
      "utf8",
    );
    expect(incomeStmtCode).toContain(
      "stateRef.current = { incArgs: resetInc, expArgs: resetExp",
    );
  });
});
