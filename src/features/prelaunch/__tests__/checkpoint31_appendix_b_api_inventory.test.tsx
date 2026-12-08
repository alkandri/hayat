import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";

const mockDbState = vi.hoisted(() => ({
  creds: {} as Record<string, string>,
  users: {} as Record<string, Record<string, unknown>>,
  data: {} as Record<string, Record<string, unknown>>,
}));

vi.mock("../../../../backend/db", () => ({
  getCredentials: vi.fn(async () => ({ ...mockDbState.creds })),
  saveCredentials: vi.fn(async (next: Record<string, string>) => {
    mockDbState.creds = { ...next };
  }),
  getUsers: vi.fn(async () => ({ ...mockDbState.users })),
  saveUsers: vi.fn(async (next: Record<string, Record<string, unknown>>) => {
    mockDbState.users = { ...next };
  }),
  getUserData: vi.fn(async (key: string) => mockDbState.data[key] ?? null),
  saveUserData: vi.fn(async (key: string, val: Record<string, unknown>) => {
    mockDbState.data[key] = val;
  }),
}));

import {
  POST as authPOST,
  GET as authGET,
} from "../../../../app/api/auth/route";
import {
  GET as userDataGET,
  POST as userDataPOST,
  DELETE as userDataDELETE,
  PUT as userDataPUT,
} from "../../../../app/api/user/data/route";
import { GET as quoteGET } from "../../../../app/api/quote/route";
import { GET as searchGET } from "../../../../app/api/search/route";
import { GET as fundamentalsGET } from "../../../../app/api/fundamentals/route";
import { GET as newsGET } from "../../../../app/api/news/route";
import { GET as aiGET, POST as rawAiPOST } from "../../../../app/api/ai/route";
import { hashPin as serverHashPin } from "../../../../app/api/auth/authUtils";
import { buildSessionCookieHeader } from "../../../../app/api/_lib/session";

import { api, setSessionKey } from "@/shared/api/api";
import {
  clearQuoteCache,
  fetchQuote,
} from "@/features/portfolios/services/quoteService";
import { clearFundamentalsCache } from "@/features/portfolios/services/fundamentalsService";
import { hydrateStockMarketData } from "@/features/advanced-valuation/lib/marketData";
import { getStockByTicker } from "@/features/advanced-valuation/lib/stocks";
import { useStockStore } from "@/features/advanced-valuation/store/useStockStore";
import { KPIStrip } from "@/features/advanced-valuation/components/KPIStrip";

const sessionCookieValues: Record<string, string> = Object.fromEntries(
  buildSessionCookieHeader({ name: "Copilot Tester", id: "copilot-tester-id" })
    .split("; ")
    .map((pair: string) => {
      const index = pair.indexOf("=");
      return [pair.slice(0, index), pair.slice(index + 1)];
    }),
);
const withSession = async (req: any) => {
  if (req instanceof Request) {
    const headers = new Headers(req.headers);
    headers.set(
      "cookie",
      Object.entries(sessionCookieValues)
        .map(([key, value]) => `${key}=${value}`)
        .join("; "),
    );
    if (req.method === "GET")
      return new NextRequest(req.url, { method: req.method, headers });
    return new NextRequest(req.url, {
      method: req.method,
      headers,
      body: await req.text(),
    });
  }
  return {
    json: req.json,
    headers: req.headers ?? { get: () => null },
    cookies: {
      get: (name: string) =>
        sessionCookieValues[name]
          ? { value: sessionCookieValues[name] }
          : undefined,
    },
  };
};
const aiPOST = async (req: any) => rawAiPOST(await withSession(req));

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

describe("Checkpoint 31 — Appendix B API Inventory Contract & UI Alignment", () => {
  const origWindow = globalThis.window;
  const origFetch = globalThis.fetch;

  beforeEach(async () => {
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

    mockDbState.creds = {
      // Exact production state that previously yielded `id: null`:
      // `user` exists in credentials.json, while users.json has NO `user` entry.
      user: await serverHashPin("1234"),
    };
    mockDbState.users = {};
    mockDbState.data = {};

    setSessionKey(null);
    clearQuoteCache();
    clearFundamentalsCache();
    useStockStore.getState().reset();
  });

  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("Row 1 (/api/auth): Try Demo POST & GET never return id: null and always set finance_session_id cookie", async () => {
    const postReq = new NextRequest("http://localhost:3000/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "user", pin: "1234" }),
    });

    const postRes = await authPOST(postReq);
    expect(postRes.status).toBe(200);
    const postJson = await postRes.json();

    expect(postJson.success).toBe(true);
    expect(postJson.name).toBe("user");
    expect(postJson.id).toBe("demo-user");
    expect(postJson.id).not.toBeNull();
    expect(postRes.cookies.get("finance_session")?.value).toBe("user");
    expect(postRes.cookies.get("finance_session_id")?.value).toBe("demo-user");

    // Simulate GET /api/auth when only finance_session cookie was present on a fresh serverless cold start
    mockDbState.users = {};
    const getReq = new NextRequest("http://localhost:3000/api/auth", {
      method: "GET",
      headers: {
        Cookie: buildSessionCookieHeader({ name: "user", id: "demo-user" }),
      },
    });
    const getRes = await authGET(getReq);
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.success).toBe(true);
    expect(getJson.id).toBe("demo-user");
  });

  it("Row 1 + Row 2 (/api/user/data): Demo login syncs 34-module profile with 200 OK (no GET 404 or POST 403), while blocking cross-account access", async () => {
    // 1. Fresh Demo GET returns 200 null (never 404)
    const getInitialReq = new NextRequest(
      "http://localhost:3000/api/user/data",
      {
        method: "GET",
        headers: {
          Cookie: buildSessionCookieHeader({ name: "user", id: "demo-user" }),
          "x-user-id": "demo-user",
        },
      },
    );
    const getInitialRes = await userDataGET(getInitialReq);
    expect(getInitialRes.status).toBe(200);
    expect(await getInitialRes.json()).toBeNull();

    // 2. Full profile POST succeeds with 200 OK even on cold start or unclaimed client UUID
    const wholeProfile = {
      settings: { currencySymbol: "KWD", fxRate: 1 },
      incomeStatement: { income: { salary: 1500 }, expenses: { rent: 450 } },
      balanceSheet: { assets: {}, liabilities: {} },
    };
    const postReq = new NextRequest("http://localhost:3000/api/user/data", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: buildSessionCookieHeader({ name: "user", id: "demo-user" }),
        "x-user-id": "demo-user",
      },
      body: JSON.stringify(wholeProfile),
    });
    const postRes = await userDataPOST(postReq);
    expect(postRes.status).toBe(200);
    const postBody = await postRes.json();
    expect(postBody.success).toBe(true);

    // 3. Cross-account isolation remains strictly enforced (403 when requesting another user's claimed ID)
    mockDbState.users["victim-uuid"] = {
      id: "victim-uuid",
      name: "أحمد السالم",
      role: "user",
    };
    const crossPostReq = new NextRequest(
      "http://localhost:3000/api/user/data",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: buildSessionCookieHeader({ name: "user", id: "demo-user" }),
          "x-user-id": "victim-uuid",
        },
        body: JSON.stringify(wholeProfile),
      },
    );
    const crossPostRes = await userDataPOST(crossPostReq);
    expect(crossPostRes.status).toBe(403);
  });

  it("CP21 Q1 (/api/user/data): blocks unclaimed foreign UUID cross-account POST/GET (403) and enforces auth/ownership on DELETE/PUT (401/403)", async () => {
    const accountAUuid = "11111111-1111-4111-8111-111111111111"; // unclaimed on cold-start server
    const accountBUuid = "22222222-2222-4222-8222-222222222222";
    const cookieB = buildSessionCookieHeader({
      name: "Audit Final Two",
      id: accountBUuid,
    });

    // Stale POST from Account A arriving under Account B's active session cookie must be rejected (403)
    const stalePostReq = new NextRequest(
      "http://localhost:3000/api/user/data",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieB,
          "x-user-id": accountAUuid,
        },
        body: JSON.stringify({
          debtDestroyer: { debts: [{ id: 1, name: "car", balance: 8000 }] },
        }),
      },
    );
    expect((await userDataPOST(stalePostReq)).status).toBe(403);
    expect(mockDbState.data["Audit Final Two"]).toBeUndefined();
    expect(mockDbState.data[accountBUuid]).toBeUndefined();

    // Cross-account GET for unclaimed foreign UUID must also return 403
    const staleGetReq = new NextRequest("http://localhost:3000/api/user/data", {
      method: "GET",
      headers: { Cookie: cookieB, "x-user-id": accountAUuid },
    });
    expect((await userDataGET(staleGetReq)).status).toBe(403);

    // Unauthenticated DELETE and PUT must return 401
    expect(
      (
        await userDataDELETE(
          new NextRequest("http://localhost:3000/api/user/data", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetName: accountBUuid }),
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await userDataPUT(
          new NextRequest("http://localhost:3000/api/user/data", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              oldName: "Audit Final QA",
              newName: "Hijacked",
            }),
          }),
        )
      ).status,
    ).toBe(401);

    // Cross-account DELETE and PUT from Account B targeting Account A must return 403
    expect(
      (
        await userDataDELETE(
          new NextRequest("http://localhost:3000/api/user/data", {
            method: "DELETE",
            headers: { "Content-Type": "application/json", Cookie: cookieB },
            body: JSON.stringify({ targetName: accountAUuid }),
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await userDataPUT(
          new NextRequest("http://localhost:3000/api/user/data", {
            method: "PUT",
            headers: { "Content-Type": "application/json", Cookie: cookieB },
            body: JSON.stringify({
              oldName: "Audit Final QA",
              newName: "Audit Final Two",
            }),
          }),
        )
      ).status,
    ).toBe(403);
  });

  it("Row 2 UI Contract: api.saveFinancialData marks _synced=false on 403 so UI never falsely reports cloud sync success", async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 }),
    ) as unknown as typeof fetch;

    const saved = (await api.saveFinancialData("demo-user", {
      settings: { currencySymbol: "KWD" },
    })) as Record<string, unknown>;

    expect(saved._synced).toBe(false);
    expect(saved._syncStatus).toBe(403);
  });

  it("Row 3 (/api/quote): changePercent is mathematically consistent with price & previousClose even with trailing intraday null closes", async () => {
    globalThis.fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            chart: {
              result: [
                {
                  meta: {
                    regularMarketPrice: 348.22,
                    chartPreviousClose: 330.0, // 5-day-old close that previously skewed changePercent
                    currency: "USD",
                    marketState: "REGULAR",
                  },
                  indicators: {
                    quote: [
                      {
                        // Trailing null during live trading session; yesterday's close is 343.24
                        close: [332.1, 336.5, 340.0, 343.24, null],
                      },
                    ],
                  },
                },
              ],
            },
          }),
          { status: 200 },
        ),
    ) as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/quote?symbols=AAPL");
    const res = await quoteGET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    const q = json.quotes[0];

    expect(q.symbol).toBe("AAPL");
    expect(q.price).toBe(348.22);
    expect(q.previousClose).toBe(343.24);
    const expectedPct = Number((((348.22 - 343.24) / 343.24) * 100).toFixed(4));
    expect(q.changePercent).toBe(expectedPct);
  });

  it("Row 3 + Row 5 (/advanced-valuation): hydrates AAPL from static 213.25 to live 348.22 via /api/quote AND consumes /api/fundamentals", async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/quote")) {
        return new Response(
          JSON.stringify({
            quotes: [
              {
                symbol: "AAPL",
                price: 348.22,
                currency: "USD",
                previousClose: 343.24,
                changePercent: 1.4509,
                marketState: "REGULAR",
              },
            ],
            ts: Date.now(),
          }),
          { status: 200 },
        );
      }
      if (url.includes("/api/fundamentals")) {
        return new Response(
          JSON.stringify({
            fundamentals: [
              {
                symbol: "AAPL",
                price: 348.22,
                currency: "USD",
                dividends: [
                  { amount: 0.25, date: 1700000000000 },
                  { amount: 0.25, date: 1708000000000 },
                  { amount: 0.25, date: 1716000000000 },
                  { amount: 0.25, date: 1724000000000 },
                ],
                ttmDividend: 1.0,
                dividendYieldPct: 0.2872,
              },
            ],
            ts: Date.now(),
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;

    // Verify case-insensitive fetchQuote lookup ("aapl" -> "AAPL")
    const lowerLookup = await fetchQuote("aapl", { force: true });
    expect(lowerLookup.quote?.price).toBe(348.22);

    // Select static AAPL (213.25 in local DB) and verify onQuoteReady updates price IMMEDIATELY
    // even while /api/fundamentals is still settling
    const staticAapl = getStockByTicker("AAPL")!;
    expect(staticAapl.price).toBe(213.25);
    useStockStore.getState().setSelectedStock(staticAapl);

    let immediateQuotePrice: number | undefined;
    const patch = await hydrateStockMarketData("AAPL", {
      forceQuote: true,
      onQuoteReady: (quotePatch) => {
        immediateQuotePrice = quotePatch.price;
      },
    });
    expect(immediateQuotePrice).toBe(348.22);
    expect(patch).not.toBeNull();
    useStockStore.getState().updateSelectedStock(patch!);

    const updated = useStockStore.getState().selectedStock!;
    expect(updated.price).toBe(348.22);
    expect(updated.changePercent).toBe(1.4509);
    expect(updated.ttmDividend).toBe(1.0);
    expect(updated.dividendYieldPct).toBeCloseTo(0.2872, 3);

    // Render KPIStrip and confirm UI matches live payload (348.22, +1.45%, dividend yield, NOT 213.25)
    useStockStore.getState().setLang("en");
    const initialRef = useStockStore.getInitialState();
    const savedInitial = { ...initialRef };
    Object.assign(initialRef, useStockStore.getState());
    let html = "";
    try {
      html = renderToStaticMarkup(<KPIStrip />);
    } finally {
      Object.assign(initialRef, savedInitial);
    }
    expect(html).toContain("348.22");
    expect(html).not.toContain("213.25");
    expect(html).toContain("+1.45%");
    expect(html).toContain("Div Yield: 0.29%");
  });

  it("Row 4 + Row 5 + Row 6 (/api/search, /api/fundamentals, /api/news): preserve exact Appendix B schemas and status codes", async () => {
    // /api/fundamentals without symbols -> 400 {"error":"symbols required"}
    const missingSymRes = await fundamentalsGET(
      new NextRequest("http://localhost:3000/api/fundamentals"),
    );
    expect(missingSymRes.status).toBe(400);
    expect(await missingSymRes.json()).toEqual({ error: "symbols required" });

    // Mock upstream Yahoo responses for fundamentals, search, and news
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("events=div")) {
        return new Response(
          JSON.stringify({
            chart: {
              result: [
                {
                  meta: { regularMarketPrice: 770, currency: "KWF" },
                  events: {
                    dividends: {
                      d1: { amount: 0.035, date: 1710000000 },
                    },
                  },
                },
              ],
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes("quotesCount=15")) {
        return new Response(
          JSON.stringify({
            quotes: [
              {
                symbol: "AAPL",
                shortname: "Apple Inc.",
                longname: "Apple Incorporated",
                exchange: "NMS",
                typeDisp: "Equity",
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          news: [
            {
              title: "Apple posts record services revenue",
              publisher: "Reuters",
              link: "https://example.com/aapl",
              providerPublishTime: 1720000000,
              relatedTickers: ["AAPL"],
            },
          ],
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const fundRes = await fundamentalsGET(
      new NextRequest("http://localhost:3000/api/fundamentals?symbols=KFH.KW"),
    );
    expect(fundRes.status).toBe(200);
    const fundJson = await fundRes.json();
    expect(fundJson.fundamentals[0].symbol).toBe("KFH.KW");
    expect(fundJson.fundamentals[0].currency).toBe("KWD");
    expect(fundJson.fundamentals[0].price).toBeCloseTo(0.77, 4);
    expect(fundJson.fundamentals[0].ttmDividend).toBeCloseTo(0.035, 4);

    const searchRes = await searchGET(
      new NextRequest("http://localhost:3000/api/search?q=AAPL"),
    );
    expect(searchRes.status).toBe(200);
    const searchJson = await searchRes.json();
    expect(searchJson.results[0]).toEqual({
      symbol: "AAPL",
      shortname: "Apple Inc.",
      longname: "Apple Incorporated",
      exchange: "NMS",
      typeDisp: "Equity",
    });

    const newsRes = await newsGET(
      new NextRequest("http://localhost:3000/api/news?symbol=AAPL"),
    );
    expect(newsRes.status).toBe(200);
    const newsJson = await newsRes.json();
    expect(newsJson.symbol).toBe("AAPL");
    expect(newsJson.news[0].title).toBe("Apple posts record services revenue");
  });

  it("Row 7 (/api/ai): GET returns 405, api.askAI never sends a system prompt, and POST handles fallback cleanly", async () => {
    const getRes = await aiGET();
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get("Allow")).toBe("POST");

    let capturedBody: Record<string, unknown> | null = null;
    globalThis.fetch = vi.fn(
      async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedBody = JSON.parse(String(init?.body || "{}"));
        return new Response(
          JSON.stringify({
            text: null,
            unavailable: true,
            userMessage: "خدمة الذكاء الاصطناعي غير متوفرة حالياً",
          }),
          { status: 200 },
        );
      },
    ) as unknown as typeof fetch;

    const aiReply = await api.askAI(
      [{ role: "user", content: "ما هو معدل ادخاري؟" }],
      "أنت مستشار مالي كويتي",
      "ما هو معدل ادخاري؟",
      { netWorth: 12000 },
    );

    expect(capturedBody).toMatchObject({
      text: "ما هو معدل ادخاري؟",
      userProfile: { netWorth: 12000 },
    });
    expect(capturedBody).not.toHaveProperty("systemInstruction");
    expect(aiReply.unavailable).toBe(true);
    expect(aiReply.userMessage).toContain("غير متوفرة");

    // Direct route POST returns 200 { text } via deterministic local fallback when API key is absent
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const postReq = new NextRequest("http://localhost:3000/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [],
          systemInstruction: "مستشار مالي",
          text: "كيف أبني صندوق الطوارئ؟",
          userProfile: null,
        }),
      });
      const postRes = await aiPOST(postReq);
      expect(postRes.status).toBe(200);
      const postJson = await postRes.json();
      expect(typeof postJson.text).toBe("string");
      expect(postJson.text.length).toBeGreaterThan(0);
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
