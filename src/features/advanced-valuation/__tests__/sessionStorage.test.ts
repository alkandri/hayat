import { describe, it, expect, beforeEach } from "vitest";
import {
  saveSession,
  loadSession,
  clearSession,
  SESSION_BASE_KEY,
  type SessionData,
} from "../lib/sessionStorage";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { DEFAULT_ASSUMPTIONS, NO_OVERRIDES } from "../lib/calculator";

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
(globalThis as any).window = { localStorage: mockLocal };
(globalThis as any).localStorage = mockLocal;

const sampleSessionData: SessionData = {
  ticker: "MSFT",
  assumptions: {
    ...DEFAULT_ASSUMPTIONS,
    normal: {
      ...DEFAULT_ASSUMPTIONS.normal,
      growthY1Y5: 18,
    },
  },
  overrideYear1: { ...NO_OVERRIDES },
  theme: "dark",
  lang: "ar",
  isPrivacy: false,
  marginOfSafety: 15,
  marketMode: "bull",
  savedAt: Date.now(),
};

describe("DEF-02: Valuation Session Namespacing & User Isolation", () => {
  beforeEach(() => {
    mockLocal.clear();
    useAuthStore.setState({ currentUser: null });
  });

  it("1. Unauthenticated / guest users do not write persistent sessions to localStorage", () => {
    useAuthStore.setState({ currentUser: null });
    saveSession(sampleSessionData);

    // Ensure no unnamespaced or guest keys were created in localStorage
    expect(mockLocal.getItem(SESSION_BASE_KEY)).toBeNull();
    expect(mockLocal.getItem(`GUEST_${SESSION_BASE_KEY}`)).toBeNull();
    expect(mockLocal.getItem(`${SESSION_BASE_KEY}_guest`)).toBeNull();

    // Guest loadSession returns null
    const loaded = loadSession();
    expect(loaded).toBeNull();
  });

  it("2. Authenticated user prefixes storage key with user identity (user.id / user.name)", () => {
    const user = {
      id: "user-uuid-12345",
      name: "خالد الشمري",
      email: "khalid@example.com",
      role: "user",
    };
    useAuthStore.setState({ currentUser: user as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(user));

    saveSession(sampleSessionData);

    // Primary key must be prefixed with user identity as mandated by DEF-02
    const prefixedKey = `${user.id}_${SESSION_BASE_KEY}`;
    expect(mockLocal.getItem(prefixedKey)).not.toBeNull();

    // The unnamespaced bare key must NEVER exist
    expect(mockLocal.getItem(SESSION_BASE_KEY)).toBeNull();

    // Loading session retrieves the user data correctly
    const loaded = loadSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.ticker).toBe("MSFT");
    expect(loaded?.marginOfSafety).toBe(15);
  });

  it("3. Existing legacy unnamespaced key is actively wiped on loadSession and never leaked", () => {
    // Simulate legacy dirty state with unnamespaced key from prior session
    mockLocal.setItem(
      SESSION_BASE_KEY,
      JSON.stringify({ ...sampleSessionData, ticker: "AAPL_LEAKED" }),
    );

    const freshUser = {
      id: "fresh-user-999",
      name: "نورة العتيبي",
      email: "noura@example.com",
      role: "user",
    };
    useAuthStore.setState({ currentUser: freshUser as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(freshUser));

    // Fresh user loads session
    const loaded = loadSession();

    // Must return null (empty valuation state), not the leaked data
    expect(loaded).toBeNull();

    // The dirty unnamespaced key must have been purged from storage
    expect(mockLocal.getItem(SESSION_BASE_KEY)).toBeNull();
  });

  it("4. Two-account controlled test: Account B never inherits Account A valuation session", () => {
    // Step A: Account A logs in and saves a custom valuation
    const accountA = {
      id: "uuid-account-a",
      name: "سلمى القحطاني",
      email: "salma@example.com",
      role: "user",
    };
    useAuthStore.setState({ currentUser: accountA as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(accountA));

    saveSession({
      ...sampleSessionData,
      ticker: "NVDA",
      marketMode: "bull",
    });

    expect(
      mockLocal.getItem(`uuid-account-a_${SESSION_BASE_KEY}`),
    ).not.toBeNull();

    // Step B: Logout Account A
    useAuthStore.setState({ currentUser: null });
    mockLocal.removeItem("finance_app_current_user");

    // Step C: Account B registers and visits /advanced-valuation
    const accountB = {
      id: "uuid-account-b",
      name: "ريم المطيري",
      email: "reem@example.com",
      role: "user",
    };
    useAuthStore.setState({ currentUser: accountB as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(accountB));

    // Account B must get null (empty valuation state)
    const loadedForB = loadSession();
    expect(loadedForB).toBeNull();

    // Step D: Account A logs back in and retains their session
    useAuthStore.setState({ currentUser: accountA as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(accountA));

    const loadedForA = loadSession();
    expect(loadedForA).not.toBeNull();
    expect(loadedForA?.ticker).toBe("NVDA");
  });

  it("5. Legacy sessions prefixed by user display-name are migrated seamlessly to user ID", () => {
    const user = {
      id: "user-uuid-migrated",
      name: "خالد الشمري",
      email: "khalid@example.com",
      role: "user",
    };
    useAuthStore.setState({ currentUser: user as any });
    mockLocal.setItem("finance_app_current_user", JSON.stringify(user));

    // Pre-populate under display name prefix
    mockLocal.setItem(
      `خالد الشمري_${SESSION_BASE_KEY}`,
      JSON.stringify({ ...sampleSessionData, ticker: "TSLA" }),
    );

    const loaded = loadSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.ticker).toBe("TSLA");

    // Migration to user-id prefixed key should have taken place
    expect(
      mockLocal.getItem(`user-uuid-migrated_${SESSION_BASE_KEY}`),
    ).not.toBeNull();
  });
});
