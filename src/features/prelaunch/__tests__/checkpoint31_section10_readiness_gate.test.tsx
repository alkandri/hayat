import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { api, setSessionKey, getSessionKey } from "@/shared/api/api";
import { purgeUserAuxiliaryStorage } from "@/shared/lib/context/FinanceContext";
import { selectMetrics } from "@/shared/lib/context/selectors";
import { detectClientTestEnv } from "@/shared/lib/utils/useIsTestEnv";
import InvestmentsTable from "@/features/portfolios/components/InvestmentsTable";
import Onboarding from "@/features/onboarding/components/Onboarding";
import { LanguageProvider } from "@/shared/lib/context/LanguageContext";
import { ThemeProvider } from "@/shared/lib/context/ThemeContext";
import { ToastProvider } from "@/shared/lib/context/ToastContext";
import { AuthProvider } from "@/shared/lib/context/AuthContext";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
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
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  };
}

describe("Checkpoint 31 — Section 10 Production Readiness Gate", () => {
  const origWindow = globalThis.window;
  const origFetch = globalThis.fetch;
  const origTestEnv = process.env.NEXT_PUBLIC_TEST_ENV;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).React = React;
    const localStorage = createMemoryStorage();
    const sessionStorage = createMemoryStorage();
    (globalThis as Record<string, unknown>).window = {
      localStorage,
      sessionStorage,
      location: { reload: vi.fn(), pathname: "/" },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      matchMedia: () => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    };
    (globalThis as Record<string, unknown>).localStorage = localStorage;
    (globalThis as Record<string, unknown>).sessionStorage = sessionStorage;
    setSessionKey(null);
  });

  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.fetch = origFetch;
    if (origTestEnv === undefined) {
      delete process.env.NEXT_PUBLIC_TEST_ENV;
    } else {
      process.env.NEXT_PUBLIC_TEST_ENV = origTestEnv;
    }
    vi.restoreAllMocks();
  });

  it("BUG-P0-TERMINALCRASH: renders AAPL holding unrealizedBase cell without ReferenceError", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <InvestmentsTable
          baseCurrency="USD"
          onDelete={() => {}}
          onAdjust={() => {}}
          onAvgCostChange={() => {}}
          rows={[
            {
              key: "p1:AAPL",
              portfolioId: "p1",
              portfolioName: "محفظة الاختبار",
              ticker: "AAPL",
              name: "Apple Inc.",
              broker: "Interactive Brokers",
              assetType: "stock",
              currency: "USD",
              quantity: 10,
              avgCost: 150,
              marketPrice: 348.22,
              marketValueBase: 3482.2,
              costBase: 1500,
              unrealizedBase: 1982.2,
              unrealizedPct: 132.15,
              weightPct: 100,
            },
          ]}
        />
      </LanguageProvider>,
    );

    expect(html).toContain("AAPL");
    expect(html).toContain("inline-block");
    expect(html).toContain("132.15%");
  });

  it("BUG-P0-SETTINGSLOSS (round 9 contract): with no vault key (Demo / second tab) a Settings edit is sent to the server at once and an instant reload restores it from the server copy; no weak local copy is written", async () => {
    let serverCopy: unknown = null;
    const posts: RequestInit[] = [];
    globalThis.fetch = vi
      .fn()
      .mockImplementation(async (url: unknown, opts: RequestInit = {}) => {
        if (String(url).includes("/api/user/data") && opts.method === "POST") {
          posts.push(opts);
          serverCopy = JSON.parse(String(opts.body));
          return {
            ok: true,
            status: 200,
            json: async () => ({ success: true }),
          };
        }
        return { ok: true, status: 200, json: async () => serverCopy };
      }) as unknown as typeof fetch;

    const demoUser = { id: "demo-uuid-1", name: "حمد (تجريبي)", role: "user" };
    window.localStorage.setItem(
      "finance_app_current_user",
      JSON.stringify(demoUser),
    );
    window.localStorage.setItem(
      "finance_app_users_list",
      JSON.stringify([demoUser]),
    );

    // No vault key: the Demo never has one, and a second tab starts without one.
    setSessionKey(null);
    expect(getSessionKey()).toBeNull();

    api.saveFinancialDataSync(demoUser.id, {
      settings: {
        firstName: "حمد",
        charity: "جمعية النجاة الخيرية",
        investReturn: 11.5,
        isProfileComplete: true,
      },
    });

    // Nothing encrypted under a key that could be reproduced from the device files.
    expect(
      window.localStorage.getItem(`finance_app_data_${demoUser.id}`),
    ).toBeNull();
    // Sent immediately, with keepalive, so it survives an instant reload.
    expect(posts.length).toBe(1);
    expect(posts[0]?.keepalive).toBe(true);

    // Simulate instant F5 reload: the edit comes back from the server copy.
    setSessionKey(null);
    const reloaded = await api.getFinancialData(demoUser.id);
    expect(reloaded).not.toBeNull();
    expect(reloaded?.settings?.charity).toBe("جمعية النجاة الخيرية");
    expect(reloaded?.settings?.investReturn).toBe(11.5);
  });

  it("BUG-P1-SYNC403: accurately tracks HTTP 403 vs 200 sync status in saveFinancialData", async () => {
    const user = { id: "u-sync-1", name: "فهد الكندري" };
    window.localStorage.setItem(
      "finance_app_current_user",
      JSON.stringify(user),
    );

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: "Forbidden" }),
    }) as unknown as typeof fetch;

    const failedSync = (await api.saveFinancialData(user.id, {
      history: [{ date: "2026-10", netWorth: 5000 }],
    })) as Record<string, unknown>;
    expect(failedSync._synced).toBe(false);
    expect(failedSync._syncStatus).toBe(403);

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    }) as unknown as typeof fetch;

    const okSync = (await api.saveFinancialData(user.id, {
      history: [{ date: "2026-10", netWorth: 5000 }],
    })) as Record<string, unknown>;
    expect(okSync._synced).toBe(true);
    expect(okSync._syncStatus).toBe(200);
  });

  it("BUG-P1-NWMISMATCH & SAVINGSMISMATCH: unified selectMetrics incorporates BS liabilities and exact savings", () => {
    const metrics = selectMetrics({
      incomeStatement: {
        income: { salary: 1500, rental: 105.5 },
        expenses: { rent: 495, carPmt: 235, groceries: 300, clothing: 200 },
      },
      balanceSheet: {
        assets: { checking: 6500, savings: 2000, stocks: 15000 },
        liabilities: { car_loan: 8000, credit_cards: 1500 },
      },
    });

    expect(metrics.mIncome).toBeCloseTo(1605.5, 2);
    expect(metrics.mExpenses).toBeCloseTo(1230, 2);
    expect(metrics.mSavings).toBeCloseTo(375.5, 2);
    expect(metrics.totalAssets).toBe(23500);
    expect(metrics.totalLiab).toBe(9500);
    expect(metrics.netWorth).toBe(14000);
  });

  it("Section 10 Test-Labelled Host Badge: hidden in production, rendered when NEXT_PUBLIC_TEST_ENV=true", () => {
    delete process.env.NEXT_PUBLIC_TEST_ENV;
    const prodHtml = renderToStaticMarkup(
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <Onboarding onComplete={() => {}} onDemoSelect={() => {}} />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>,
    );
    expect(prodHtml).not.toContain('data-testid="test-environment-badge"');

    process.env.NEXT_PUBLIC_TEST_ENV = "true";
    const testHtml = renderToStaticMarkup(
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <Onboarding onComplete={() => {}} onDemoSelect={() => {}} />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>,
    );
    expect(testHtml).toContain('data-testid="test-environment-badge"');
  });

  it("detectClientTestEnv: clean on production domain, auto-enabled on Vercel preview branch & ?qa=1", () => {
    delete process.env.NEXT_PUBLIC_TEST_ENV;

    (window as unknown as { location: Record<string, unknown> }).location = {
      hostname: "hayat.app",
      search: "",
      pathname: "/",
      reload: vi.fn(),
    };
    expect(detectClientTestEnv()).toBe(false);

    // Vercel branch preview URL (e.g. qa-test branch) auto-enables test label
    (window as unknown as { location: Record<string, unknown> }).location = {
      hostname: "hayat-git-qa-test-alkandri.vercel.app",
      search: "",
      pathname: "/",
      reload: vi.fn(),
    };
    expect(detectClientTestEnv()).toBe(true);

    // Production domain with ?qa=1 enables test label and persists in sessionStorage across navigations
    (window as unknown as { location: Record<string, unknown> }).location = {
      hostname: "hayat.app",
      search: "?qa=1",
      pathname: "/",
      reload: vi.fn(),
    };
    expect(detectClientTestEnv()).toBe(true);

    (window as unknown as { location: Record<string, unknown> }).location = {
      hostname: "hayat.app",
      search: "",
      pathname: "/settings",
      reload: vi.fn(),
    };
    expect(detectClientTestEnv()).toBe(true);

    // ?qa=0 cleanly exits QA mode
    (window as unknown as { location: Record<string, unknown> }).location = {
      hostname: "hayat.app",
      search: "?qa=0",
      pathname: "/",
      reload: vi.fn(),
    };
    expect(detectClientTestEnv()).toBe(false);
  });

  it("Checkpoint 19 Follow-up (b): Onboarding mounts the registration form synchronously on first paint when no profiles exist (zero silent mode-flip reset)", () => {
    useAuthStore.setState({ users: [], currentUser: null });
    const firstPaintHtml = renderToStaticMarkup(
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <Onboarding onComplete={() => {}} onDemoSelect={() => {}} />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>,
    );
    expect(firstPaintHtml).toContain('name="firstName"');
    expect(firstPaintHtml).toContain('name="lastName"');
    expect(firstPaintHtml).toContain('name="email"');
    expect(firstPaintHtml).toContain('data-testid="save-profile-btn"');
    expect(firstPaintHtml).not.toContain('name="username"');
  });

  it("BUG-P0-TERMINALCRASH / DEMO-RESET: purgeUserAuxiliaryStorage clears Demo myportfolios.* and valuation keys without touching registered users", () => {
    const demoUser = { id: "demo-uuid-99", name: "user" };
    const realUser = { id: "real-uuid-42", name: "سارة الفهد" };

    window.localStorage.setItem(
      "finance_app_users_list",
      JSON.stringify([demoUser, realUser]),
    );
    window.localStorage.setItem(
      `myportfolios.portfolios.v1.${demoUser.id}`,
      JSON.stringify([{ id: "pf1", name: "Demo Broker" }]),
    );
    window.localStorage.setItem(
      `myportfolios.transactions.v1.${demoUser.id}`,
      JSON.stringify([{ id: "tx1", ticker: "AAPL", quantity: 10 }]),
    );
    window.localStorage.setItem(
      `${demoUser.id}_hayatech_stockval_session`,
      JSON.stringify({ ticker: "AAPL" }),
    );
    window.localStorage.setItem(
      `myportfolios.portfolios.v1.${realUser.id}`,
      JSON.stringify([{ id: "pf_real", name: "محفظة سارة" }]),
    );

    purgeUserAuxiliaryStorage(demoUser, true);

    expect(
      window.localStorage.getItem(`myportfolios.portfolios.v1.${demoUser.id}`),
    ).toBeNull();
    expect(
      window.localStorage.getItem(
        `myportfolios.transactions.v1.${demoUser.id}`,
      ),
    ).toBeNull();
    expect(
      window.localStorage.getItem(`${demoUser.id}_hayatech_stockval_session`),
    ).toBeNull();
    // Registered user's portfolio remains completely untouched
    expect(
      window.localStorage.getItem(`myportfolios.portfolios.v1.${realUser.id}`),
    ).toContain("محفظة سارة");
  });
});
