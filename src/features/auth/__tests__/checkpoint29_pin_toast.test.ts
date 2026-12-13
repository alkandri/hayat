import { describe, it, expect, beforeEach } from "vitest";
import { POST, PUT, GET } from "../../../../app/api/auth/route";
import { buildSessionCookieHeader } from "../../../../app/api/_lib/session";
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

const post = (body: Record<string, unknown>) =>
  POST({ json: async () => body } as any) as Promise<any>;

const cookieRequest = (header: string, body: Record<string, unknown> = {}) => {
  const values: Record<string, string> = Object.fromEntries(
    header.split("; ").map((pair) => {
      const index = pair.indexOf("=");
      return [pair.slice(0, index), pair.slice(index + 1)];
    }),
  );
  return {
    json: async () => body,
    cookies: {
      get: (name: string) =>
        values[name] ? { value: values[name] } : undefined,
    },
  } as any;
};

describe("AUTH-01 / AUTH-03: every account needs a secret PIN", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    setSessionKey(null);
  });

  describe("Backend /api/auth route handling", () => {
    it("rejects registration without a PIN or with the old 0000 default", async () => {
      const username = "No PIN User " + Date.now();
      const noPin = await post({
        name: username,
        email: `a${Date.now()}@example.com`,
        isRegister: true,
      });
      expect(noPin.status).toBe(400);
      expect((await noPin.json()).code).toBe("pinRequired");

      const zeroPin = await post({
        name: username,
        pin: "0000",
        isRegister: true,
      });
      expect(zeroPin.status).toBe(400);
      expect((await zeroPin.json()).code).toBe("pinTooWeak");
    });

    it("never logs in by name alone and never auto-creates unknown usernames", async () => {
      const username = "Name Only " + Date.now();
      await post({ name: username, pin: "78901", isRegister: true });

      const nameOnly = await post({ name: username });
      expect(nameOnly.status).toBe(401);
      expect(nameOnly.cookies.get("finance_session")).toBeUndefined();

      const unknown = await post({ name: "Ghost " + Date.now(), pin: "1234" });
      expect(unknown.status).toBe(401);
      expect((await unknown.json()).code).toBe("invalidCredentials");
      const unknownAgain = await post({
        name: "Ghost " + Date.now(),
        pin: "1234",
      });
      expect(unknownAgain.status).toBe(401);
    });

    it("accepts the right PIN, rejects a wrong PIN, and refuses to overwrite an existing account", async () => {
      const username = "حساب محمي برمز " + Date.now();
      const reg = await post({
        name: username,
        pin: "78901",
        isRegister: true,
      });
      expect(reg.status).toBe(200);

      const wrong = await post({ name: username, pin: "12345" });
      expect(wrong.status).toBe(401);
      expect((await wrong.json()).error).toBe(
        "اسم المستخدم أو الرمز السري غير صحيح",
      );

      const takeover = await post({
        name: username,
        pin: "36912",
        isRegister: true,
      });
      expect(takeover.status).toBe(409);

      const correct = await post({ name: username, pin: "78901" });
      expect(correct.status).toBe(200);
      const data = await correct.json();
      expect(data.success).toBe(true);
      expect(correct.cookies.get("finance_session_sig")?.value).toBeTruthy();
    });

    it("ignores forged, unsigned session cookies", async () => {
      const res: any = await GET({
        cookies: {
          get: (name: string) =>
            name === "finance_session" ? { value: "victim" } : undefined,
        },
      } as any);
      expect((await res.json()).success).toBe(false);
    });

    it("PUT /api/auth requires a signed session that owns the account", async () => {
      const username = "Pin Owner " + Date.now();
      const reg = await post({
        name: username,
        pin: "24680",
        isRegister: true,
      });
      const { id } = await reg.json();

      const anonymous: any = await PUT({
        json: async () => ({ name: username, newPin: "4381" }),
      } as any);
      expect(anonymous.status).toBe(401);

      const other = await post({
        name: "Other " + Date.now(),
        pin: "13579",
        isRegister: true,
      });
      const otherData = await other.json();
      const foreign: any = await PUT(
        cookieRequest(
          buildSessionCookieHeader({ name: otherData.name, id: otherData.id }),
          {
            name: username,
            id,
            newPin: "4381",
          },
        ),
      );
      expect(foreign.status).toBe(403);

      const own: any = await PUT(
        cookieRequest(buildSessionCookieHeader({ name: username, id }), {
          name: username,
          id,
          newPin: "4381",
          currentPin: "24680",
        }),
      );
      expect(own.status).toBe(200);
      expect((await post({ name: username, pin: "4381" })).status).toBe(200);

      const noCurrentPin: any = await PUT(
        cookieRequest(buildSessionCookieHeader({ name: username, id }), {
          name: username,
          id,
          newPin: "24680",
        }),
      );
      expect(noCurrentPin.status).toBe(401);
    });
  });

  describe("Client api.register and api.login session key derivation", () => {
    it("sets AES session key after registering with a PIN", async () => {
      global.fetch = async (url: any) => {
        if (String(url).includes("/api/auth")) {
          return {
            ok: true,
            json: async () => ({
              salt: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
              id: "u-sara-1",
            }),
          } as any;
        }
        return { ok: true, json: async () => ({}) } as any;
      };

      const user = await api.register({
        name: "سارة خالد",
        email: "sara@example.com",
        pin: "4821",
      });
      expect(user.name).toBe("سارة خالد");
      expect(user.id).toBe("u-sara-1");
      expect(getSessionKey()).not.toBeNull();
      expect(mockLocal.getItem("finance_app_users_list")).not.toContain(
        "pbkdf2:",
      );
    });

    it("surfaces the server error and never self-heals a rejected login", async () => {
      const calls: any[] = [];
      global.fetch = async (url: any, opts: any) => {
        calls.push(JSON.parse(opts?.body || "{}"));
        return {
          ok: false,
          status: 401,
          json: async () => ({ error: "Invalid username or PIN" }),
        } as any;
      };
      mockLocal.setItem(
        "finance_app_users_list",
        JSON.stringify([
          { id: "u-1", name: "Audit Final QA", pin: "pbkdf2:aa:bb" },
        ]),
      );

      await expect(api.login("Audit Final QA", "9911")).rejects.toThrow(
        "Invalid username or PIN",
      );
      expect(calls).toHaveLength(1);
      expect(calls[0].isRegister).toBeUndefined();
      expect(calls[0].existingHash).toBeUndefined();
    });
  });
});
