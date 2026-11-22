import { describe, it, expect, beforeEach } from "vitest";
import { POST, PUT } from "../../../../app/api/auth/route";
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

    it("CP21 Q3: preserves custom PIN '9911' across serverless cold-start drift, blocks '0000' overwrite, and upserts PUT /api/auth cleanly", async () => {
      let serverColdDrifted = false;
      let serverRepairedPin: string | null = null;

      global.fetch = async (url: any, opts: any) => {
        const urlStr = String(url);
        if (urlStr.includes("/api/auth") && opts?.method === "POST") {
          const body = JSON.parse(opts.body || "{}");
          if (body.isRegister) {
            serverRepairedPin = body.pin;
            return {
              ok: true,
              status: 200,
              json: async () => ({
                success: true,
                name: body.name,
                email: body.email,
                id: body.id || "uuid-q3",
                salt: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
              }),
            } as any;
          }
          // Simulate serverless cold-start drift returning 401 on initial login POST
          if (serverColdDrifted && serverRepairedPin !== body.pin) {
            return {
              ok: false,
              status: 401,
              json: async () => ({ error: "الرمز السري غير صحيح" }),
            } as any;
          }
          return {
            ok: true,
            status: 200,
            json: async () => ({
              success: true,
              name: body.name,
              email: body.email,
              id: body.id || "uuid-q3",
              salt: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
            }),
          } as any;
        }
        return { ok: true, status: 200, json: async () => ({}) } as any;
      };

      // 1. Register Account A ('Audit Final QA') with PIN 9911
      const registered = await api.register({
        name: "Audit Final QA",
        email: "audit.final.2026@example.com",
        pin: "9911",
      });
      expect(registered.hasCustomPin).toBe(true);
      expect(registered.email).toBe("audit.final.2026@example.com");

      // 2. Passwordless / '0000' login attempt must be blocked locally before hitting cold server
      await expect(api.login("Audit Final QA", "0000")).rejects.toThrow(
        "الرمز السري مطلوب لتسجيل الدخول",
      );

      // 3. Simulate serverless cold-start drift: entering true PIN '9911' self-heals and logs in!
      serverColdDrifted = true;
      serverRepairedPin = null;
      const reAuthed = await api.login("Audit Final QA", "9911");
      expect(reAuthed.name).toBe("Audit Final QA");
      expect(reAuthed.email).toBe("audit.final.2026@example.com");
      expect(serverRepairedPin).toBe("9911");

      // 4. PUT /api/auth upserts PIN even for a cold-started unknown user without 404
      const putRes: any = await PUT({
        json: async () => ({
          name: `ColdStartRecovery_${Date.now()}`,
          newPin: "4321",
          id: "cold-uuid-q3",
        }),
      } as any);
      expect(putRes.status).toBe(200);
      const putData = await putRes.json();
      expect(putData.success).toBe(true);
      expect(putData.salt).toBeTruthy();
    });
  });
});
