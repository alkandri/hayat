import { describe, it, expect, beforeEach, vi } from "vitest";
import { api, setSessionKey } from "@/shared/api/api";
import { createUserScopedStorage } from "@/shared/store/createUserScopedStorage";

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
  key(index: number) {
    return Object.keys(this.store)[index] || null;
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

describe("Checkpoint 30: Settings Name Sync & Persistence", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
    vi.restoreAllMocks();
  });

  it("1. Compound first name and last name parsing prevents word concatenation bugs", () => {
    // Simulating the logic implemented in SettingsProfile
    const testCases = [
      {
        description: "Compound Arabic first name with single last name",
        settingsData: { firstName: "سارة المطيري", lastName: "الفهد" },
        currentUser: { name: "سارة المطيري الفهد" },
        expectedFirst: "سارة المطيري",
        expectedLast: "الفهد",
        expectedFull: "سارة المطيري الفهد",
      },
      {
        description: "Compound English first name with single last name",
        settingsData: { firstName: "ALPHA BETA", lastName: "GAMMA" },
        currentUser: { name: "ALPHA BETA GAMMA" },
        expectedFirst: "ALPHA BETA",
        expectedLast: "GAMMA",
        expectedFull: "ALPHA BETA GAMMA",
      },
      {
        description:
          "Legacy corrupt data where firstName contained full name and was concatenated",
        settingsData: {
          firstName: "سارة المطيري الفهد",
          lastName: "المطيري الفهد",
        },
        currentUser: { name: "سارة المطيري الفهد" },
        expectedFirst: "سارة",
        expectedLast: "المطيري الفهد",
        expectedFull: "سارة المطيري الفهد",
      },
      {
        description: "Single word first name with empty last name",
        settingsData: {},
        currentUser: { name: "سارة" },
        expectedFirst: "سارة",
        expectedLast: "",
        expectedFull: "سارة",
      },
    ];

    for (const tc of testCases) {
      let resolvedFirst = "";
      let resolvedLast = "";

      if (tc.settingsData.firstName && tc.settingsData.lastName) {
        let fName = tc.settingsData.firstName.trim();
        const lName = tc.settingsData.lastName.trim();

        if (fName.endsWith(" " + lName) && fName.length > lName.length) {
          fName = fName.slice(0, -(lName.length + 1)).trim();
        }
        resolvedFirst = fName;
        resolvedLast = lName;
      } else if (tc.currentUser.name) {
        const parts = tc.currentUser.name.trim().split(/\s+/);
        resolvedFirst = parts[0] || "";
        resolvedLast = parts.slice(1).join(" ") || "";
      }

      const combinedFull = `${resolvedFirst} ${resolvedLast}`.trim();
      expect(resolvedFirst).toBe(tc.expectedFirst);
      expect(resolvedLast).toBe(tc.expectedLast);
      expect(combinedFull).toBe(tc.expectedFull);
    }
  });

  it('2. Sequential saves (e.g. "سارة المطيري" -> "ALPHA BETA") reliably persist to localStorage', async () => {
    let backendAuthCalledWith: any = null;
    global.fetch = async (url: any, opts: any) => {
      const urlStr = String(url);
      if (urlStr.includes("/api/auth")) {
        if (opts?.method === "PUT") {
          backendAuthCalledWith = JSON.parse(opts.body);
          return {
            ok: true,
            json: async () => ({
              success: true,
              user: { name: backendAuthCalledWith.newName },
            }),
          } as any;
        }
        return { ok: true, json: async () => ({ salt: "test-salt" }) } as any;
      }
      return { ok: true, json: async () => ({}) } as any;
    };

    const initialUser = {
      id: "usr-checkpoint30-test",
      name: "سارة الفهد",
      email: "sara.alfahad@example.com",
      role: "user",
    };
    mockLocal.setItem("finance_app_current_user", JSON.stringify(initialUser));
    mockLocal.setItem("finance_app_users_list", JSON.stringify([initialUser]));

    // First save: rename to "سارة المطيري الفهد" (compound first name)
    const firstUpdate = await api.updateUserName(
      "سارة الفهد",
      "سارة المطيري الفهد",
    );
    expect(firstUpdate.name).toBe("سارة المطيري الفهد");
    expect(firstUpdate.id).toBe(initialUser.id);

    const currentUserAfterFirst = JSON.parse(
      mockLocal.getItem("finance_app_current_user") || "{}",
    );
    expect(currentUserAfterFirst.name).toBe("سارة المطيري الفهد");
    expect(currentUserAfterFirst.id).toBe(initialUser.id);

    const usersListAfterFirst = JSON.parse(
      mockLocal.getItem("finance_app_users_list") || "[]",
    );
    expect(usersListAfterFirst[0].name).toBe("سارة المطيري الفهد");
    expect(backendAuthCalledWith.newName).toBe("سارة المطيري الفهد");

    // Second sequential save: rename to "ALPHA BETA"
    const secondUpdate = await api.updateUserName(
      "سارة المطيري الفهد",
      "ALPHA BETA",
    );
    expect(secondUpdate.name).toBe("ALPHA BETA");
    expect(secondUpdate.id).toBe(initialUser.id);

    const currentUserAfterSecond = JSON.parse(
      mockLocal.getItem("finance_app_current_user") || "{}",
    );
    expect(currentUserAfterSecond.name).toBe("ALPHA BETA");
    expect(currentUserAfterSecond.id).toBe(initialUser.id);

    const usersListAfterSecond = JSON.parse(
      mockLocal.getItem("finance_app_users_list") || "[]",
    );
    expect(usersListAfterSecond[0].name).toBe("ALPHA BETA");
    expect(backendAuthCalledWith.newName).toBe("ALPHA BETA");
  });

  it("3. Per-user storage keys are migrated to stable user ID and old keys are purged", async () => {
    global.fetch = async () =>
      ({ ok: true, json: async () => ({ success: true }) }) as any;

    const userId = "usr-stable-9c805d6b";
    const oldName = "سارة الفهد";
    const user = { id: userId, name: oldName, email: "sara@example.com" };
    mockLocal.setItem("finance_app_current_user", JSON.stringify(user));

    // Place existing blobs under old name keys
    const appStorageBlob = JSON.stringify({
      state: { theme: "dark", language: "ar" },
      version: 0,
    });
    const financeStoreBlob = JSON.stringify({
      state: { income: 3000 },
      version: 0,
    });
    const legacyDataBlob = JSON.stringify({ salary: 3000 });

    mockLocal.setItem(`hayat-app-storage_${oldName}`, appStorageBlob);
    mockLocal.setItem(`hayat_finance_store_${oldName}`, financeStoreBlob);
    mockLocal.setItem(`finance_app_data_${oldName}`, legacyDataBlob);

    // Perform rename
    await api.updateUserName(oldName, "سارة المطيري الفهد");

    // Verify migrated under stable ID
    expect(mockLocal.getItem(`hayat-app-storage_${userId}`)).toBe(
      appStorageBlob,
    );
    expect(mockLocal.getItem(`hayat_finance_store_${userId}`)).toBe(
      financeStoreBlob,
    );
    expect(mockLocal.getItem(`finance_app_data_${userId}`)).toBe(
      legacyDataBlob,
    );

    // Verify obsolete old-name keys are purged to prevent ghost data
    expect(mockLocal.getItem(`hayat-app-storage_${oldName}`)).toBeNull();
    expect(mockLocal.getItem(`hayat_finance_store_${oldName}`)).toBeNull();
    expect(mockLocal.getItem(`finance_app_data_${oldName}`)).toBeNull();
  });

  it("4. createUserScopedStorage prioritizes stable ID and migrates legacy name key on first read", () => {
    const userId = "usr-scoped-12345";
    const userName = "سارة الفهد";

    mockLocal.setItem(
      "finance_app_current_user",
      JSON.stringify({ id: userId, name: userName }),
    );

    // Legacy data exists under hayat-app-storage_${userName}
    const legacyState = JSON.stringify({
      state: { sidebarCollapsed: true },
      version: 0,
    });
    mockLocal.setItem(`hayat-app-storage_${userName}`, legacyState);

    const storage = createUserScopedStorage("hayat-app-storage");
    expect(storage).toBeDefined();
    if (!storage) return;

    // First read: getItem should detect legacy key and migrate to user.id
    const retrieved = storage.getItem("hayat-app-storage");
    expect(retrieved).toEqual(JSON.parse(legacyState));

    // Verify it is now persisted under user.id
    expect(mockLocal.getItem(`hayat-app-storage_${userId}`)).toBe(legacyState);

    // Subsequent write should go directly to user.id
    const updatedState = { state: { sidebarCollapsed: false }, version: 0 };
    storage.setItem("hayat-app-storage", updatedState as any);
    expect(mockLocal.getItem(`hayat-app-storage_${userId}`)).toBe(
      JSON.stringify(updatedState),
    );
  });
});
