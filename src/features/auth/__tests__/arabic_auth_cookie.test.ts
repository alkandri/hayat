import { describe, it, expect } from "vitest";
import { POST, GET } from "../../../../app/api/auth/route";

describe("Arabic Auth Cookie and Registration Integrity", () => {
  it("successfully sets and decodes session cookie for Arabic names without ByteString crash", async () => {
    const arabicName = "منيرة الشمري";
    const req = {
      json: async () => ({
        name: arabicName,
        pin: "54321",
        id: "test-uuid-arabic-1",
        isRegister: true,
      }),
    };

    const res: any = await POST(req as any);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.name).toBe(arabicName);

    const cookie = res.cookies.get("finance_session");
    expect(cookie).toBeDefined();
    expect(cookie.value).toBe(encodeURIComponent(arabicName));

    // Test GET /api/auth can decode the cookie correctly
    const getReq = {
      cookies: {
        get: (cookieName: string) =>
          cookieName === "finance_session" ? cookie : null,
      },
    };
    const getRes: any = await GET(getReq as any);
    const getData = await getRes.json();
    expect(getData.success).toBe(true);
    expect(getData.name).toBe(arabicName);
  });
});
