import { describe, it, expect, beforeEach, vi } from "vitest";
import { purgeLegacyStorage } from "@/bootstrap/purgeLegacyKeys";
import { api } from "@/shared/api/api";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { POST } from "../../../../app/api/auth/route";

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
  key(i: number) {
    return Object.keys(this.store)[i] || null;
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

describe("Defect 6: Security - Seeded Admin/Employee Credentials & Storage Purge", () => {
  beforeEach(() => {
    mockLocal.clear();
    mockSession.clear();
    vi.restoreAllMocks();
  });

  describe("1. Proactive localStorage Purge", () => {
    it("purges residual finance_app_credentials and finance_app_admin_key on invocation", () => {
      // Simulate residual credentials from legacy build
      const residualCreds = {
        s1234: "pbkdf2:salt1:hash1",
        m1234: "pbkdf2:salt2:hash2",
        e1234: "pbkdf2:salt3:hash3",
      };
      mockLocal.setItem(
        "finance_app_credentials",
        JSON.stringify(residualCreds),
      );
      mockLocal.setItem("finance_app_admin_key", "admin");

      expect(mockLocal.getItem("finance_app_credentials")).not.toBeNull();
      expect(mockLocal.getItem("finance_app_admin_key")).not.toBeNull();

      purgeLegacyStorage();

      expect(mockLocal.getItem("finance_app_credentials")).toBeNull();
      expect(mockLocal.getItem("finance_app_admin_key")).toBeNull();
    });

    it("filters out seeded privileged accounts (s1234, m1234, e1234, @financeos.com) from users_list while preserving legitimate users", () => {
      const mixedUsers = [
        { name: "s1234", email: "gm@financeos.com", role: "superadmin" },
        { name: "m1234", email: "manager@financeos.com", role: "admin" },
        { name: "e1234", email: "employee@financeos.com", role: "employee" },
        {
          name: "خالد السالم",
          email: "khaled@example.com",
          role: "user",
          id: "uuid-123",
        },
      ];
      mockLocal.setItem("finance_app_users_list", JSON.stringify(mixedUsers));

      purgeLegacyStorage();

      const cleanedList = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      expect(cleanedList).toHaveLength(1);
      expect(cleanedList[0].name).toBe("خالد السالم");
      expect(cleanedList[0].email).toBe("khaled@example.com");
      expect(
        cleanedList.some((u: any) =>
          ["s1234", "m1234", "e1234"].includes(u.name),
        ),
      ).toBe(false);
      expect(
        cleanedList.some(
          (u: any) => u.email && u.email.includes("@financeos.com"),
        ),
      ).toBe(false);
    });

    it("proactively clears finance_app_current_user if pointing to a seeded staff profile", () => {
      mockLocal.setItem(
        "finance_app_current_user",
        JSON.stringify({
          name: "s1234",
          email: "gm@financeos.com",
          role: "superadmin",
        }),
      );

      purgeLegacyStorage();

      expect(mockLocal.getItem("finance_app_current_user")).toBeNull();
    });

    it("purges financial data and store caches associated with seeded staff usernames", () => {
      mockLocal.setItem("finance_app_data_s1234", '{"assets":[1,2,3]}');
      mockLocal.setItem("hayat_finance_store_m1234", '{"debts":[]}');
      mockLocal.setItem("finance_app_navMode_e1234", "sidebar");

      purgeLegacyStorage();

      expect(mockLocal.getItem("finance_app_data_s1234")).toBeNull();
      expect(mockLocal.getItem("hayat_finance_store_m1234")).toBeNull();
      expect(mockLocal.getItem("finance_app_navMode_e1234")).toBeNull();
    });
  });

  describe("2. Auth Store Startup Sweep", () => {
    it("executes purgeLegacyStorage on useAuthStore.initAuth", async () => {
      mockLocal.setItem(
        "finance_app_credentials",
        JSON.stringify({ s1234: "hash" }),
      );
      mockLocal.setItem("finance_app_admin_key", "admin");

      // Mock getSession and getAllUsers to avoid network call in unit test
      vi.spyOn(api, "getSession").mockResolvedValue(null);
      vi.spyOn(api, "getAllUsers").mockResolvedValue([]);

      await useAuthStore.getState().initAuth();

      expect(mockLocal.getItem("finance_app_credentials")).toBeNull();
      expect(mockLocal.getItem("finance_app_admin_key")).toBeNull();
    });
  });

  describe("3. Server-side Role Authority & Registration Protection", () => {
    it("rejects unauthenticated attempts to register elevated roles via POST /api/auth", async () => {
      const maliciousReq = new Request("http://localhost:3000/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "HackerAdmin",
          pin: "1234",
          role: "superadmin",
          isRegister: true,
        }),
      });

      const res = await POST(maliciousReq);
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toContain("غير مصرح");
    });

    it("binds role from server response on getSession and login", async () => {
      // Mock fetch for /api/auth GET and POST returning verified role
      vi.spyOn(globalThis, "fetch").mockImplementation(
        async (url: any, options: any) => {
          if (typeof url === "string" && url.includes("/api/auth")) {
            if (!options || options.method === "GET") {
              return new Response(
                JSON.stringify({
                  success: true,
                  name: "سارة المشرف",
                  role: "admin",
                  salt: "0123456789abcdef",
                }),
                {
                  status: 200,
                  headers: { "Content-Type": "application/json" },
                },
              );
            }
            if (options.method === "POST") {
              return new Response(
                JSON.stringify({
                  success: true,
                  name: "سارة المشرف",
                  role: "admin",
                  salt: "0123456789abcdef",
                }),
                {
                  status: 200,
                  headers: { "Content-Type": "application/json" },
                },
              );
            }
          }
          return new Response(JSON.stringify({}), { status: 200 });
        },
      );

      const sessionUser = await api.getSession();
      expect(sessionUser).not.toBeNull();
      expect(sessionUser?.name).toBe("سارة المشرف");
      expect(sessionUser?.role).toBe("admin");

      const loggedUser = await api.login("سارة المشرف", "54321");
      expect(loggedUser).not.toBeNull();
      expect(loggedUser.role).toBe("admin");
    });

    it("api.createStaffUser registers credentials server-side without storing hash in localStorage users_list", async () => {
      let registeredPayload: any = null;
      vi.spyOn(globalThis, "fetch").mockImplementation(
        async (url: any, options: any) => {
          if (
            typeof url === "string" &&
            url.includes("/api/auth") &&
            options?.method === "POST"
          ) {
            registeredPayload = JSON.parse(options.body);
            return new Response(
              JSON.stringify({ success: true, salt: "abcdef" }),
              { status: 200 },
            );
          }
          return new Response(JSON.stringify({}), { status: 200 });
        },
      );

      const newStaff = await api.createStaffUser("AdminSuper", {
        name: "موظف مالي 1",
        email: "staff1@company.com",
        pin: "9876",
        role: "employee",
      });

      expect(newStaff.name).toBe("موظف مالي 1");
      expect(newStaff.role).toBe("employee");
      expect(registeredPayload).not.toBeNull();
      expect(registeredPayload.name).toBe("موظف مالي 1");
      expect(registeredPayload.role).toBe("employee");

      // Verify users_list in localStorage does NOT contain raw or hashed pin
      const usersList = JSON.parse(
        mockLocal.getItem("finance_app_users_list") || "[]",
      );
      const storedStaff = usersList.find((u: any) => u.name === "موظف مالي 1");
      expect(storedStaff).toBeDefined();
      expect(storedStaff.pin).toBeUndefined();

      // Verify updateAdminKey / getAdminKey never write or expose 'admin' in localStorage
      await api.updateAdminKey("AdminSuper");
      expect(mockLocal.getItem("finance_app_admin_key")).toBeNull();
      expect(await api.getAdminKey()).toBe("");
    });
  });
});
