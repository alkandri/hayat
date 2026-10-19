import { describe, it, expect, beforeEach } from "vitest";
import { POST } from "../../../../app/api/auth/route";
import { api, setSessionKey, getSessionKey } from "@/shared/api/api";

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

describe('Defect 4: Spurious "incorrect PIN" error fix on registration & login', () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  describe("Backend /api/auth route handling", () => {
    it("registers without PIN, then logs in without PIN cleanly with no 401 error", async () => {
      const username = "مستخدم تجريبي جديد " + Date.now();

      // 1. Register with no PIN field
      const regReq = {
        json: async () => ({
          name: username,
          email: "newuser@example.com",
          id: "test-uuid-no-pin",
          isRegister: true,
        }),
      };

      const regRes: any = await POST(regReq as any);
      expect(regRes.status).toBe(200);
      const regData = await regRes.json();
      expect(regData.success).toBe(true);

      // 2. Login without PIN (as happens during passwordless login or post-registration)
      const loginReq = {
        json: async () => ({
          name: username,
        }),
      };

      const loginRes: any = await POST(loginReq as any);
      expect(loginRes.status).toBe(200);
      const loginData = await loginRes.json();
      expect(loginData.success).toBe(true);
      expect(loginData.name).toBe(username);
    });

    it("registers without PIN, and fails if wrong custom PIN is explicitly supplied", async () => {
      const username = "مستخدم افتراضي " + Date.now();

      await POST({
        json: async () => ({
          name: username,
          email: "defaultpin@example.com",
          id: "test-uuid-default",
          isRegister: true,
        }),
      } as any);

      // Wrong PIN
      const loginRes: any = await POST({
        json: async () => ({
          name: username,
          pin: "9999",
        }),
      } as any);

      expect(loginRes.status).toBe(401);
      const loginData = await loginRes.json();
      expect(loginData.error).toBe("الرمز السري غير صحيح");
    });

    it("requires PIN for custom-PIN account and differentiates missing PIN vs wrong PIN", async () => {
      const username = "حساب محمي برمز " + Date.now();

      // Register with custom PIN
      await POST({
        json: async () => ({
          name: username,
          pin: "78901",
          email: "custompin@example.com",
          id: "test-uuid-custom",
          isRegister: true,
        }),
      } as any);

      // Missing PIN -> should return "الرمز السري مطلوب لتسجيل الدخول" (not "الرمز السري غير صحيح")
      const missingRes: any = await POST({
        json: async () => ({
          name: username,
        }),
      } as any);

      expect(missingRes.status).toBe(401);
      const missingData = await missingRes.json();
      expect(missingData.error).toBe("الرمز السري مطلوب لتسجيل الدخول");

      // Wrong PIN -> should return "الرمز السري غير صحيح"
      const wrongRes: any = await POST({
        json: async () => ({
          name: username,
          pin: "12345",
        }),
      } as any);

      expect(wrongRes.status).toBe(401);
      const wrongData = await wrongRes.json();
      expect(wrongData.error).toBe("الرمز السري غير صحيح");

      // Correct PIN -> should succeed
      const correctRes: any = await POST({
        json: async () => ({
          name: username,
          pin: "78901",
        }),
      } as any);

      expect(correctRes.status).toBe(200);
      const correctData = await correctRes.json();
      expect(correctData.success).toBe(true);
    });
  });

  describe("Client api.register and api.login session key derivation", () => {
    it("sets AES session key when registering without a PIN", async () => {
      global.fetch = async (url: any) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            json: async () => ({ salt: "mock-salt-default-pin" }),
          } as any;
        }
        return { ok: true, json: async () => ({}) } as any;
      };

      const user = await api.register({
        name: "سارة خالد",
        email: "sara@example.com",
      });

      expect(user).toBeDefined();
      expect(user.name).toBe("سارة خالد");
      expect(getSessionKey()).not.toBeNull();
    });

    it("sets AES session key when logging in without a PIN for default account", async () => {
      // First save user in local storage
      const user = {
        id: "u-sara-1",
        name: "سارة خالد",
        email: "sara@example.com",
      };
      mockLocal.setItem("finance_app_users_list", JSON.stringify([user]));
      mockLocal.setItem(
        "finance_app_user_salt_u-sara-1",
        "mock-salt-default-pin",
      );

      global.fetch = async (url: any) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            json: async () => ({
              success: true,
              salt: "mock-salt-default-pin",
            }),
          } as any;
        }
        return { ok: true, json: async () => ({}) } as any;
      };

      const loggedIn = await api.login("سارة خالد");
      expect(loggedIn).toBeDefined();
      expect(loggedIn.name).toBe("سارة خالد");
      expect(getSessionKey()).not.toBeNull();
    });
  });
});
