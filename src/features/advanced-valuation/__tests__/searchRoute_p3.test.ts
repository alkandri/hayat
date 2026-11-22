import { describe, it, expect, vi, afterEach } from "vitest";
import { GET } from "../../../../app/api/search/route.js";
import { GET as newsGET } from "../../../../app/api/news/route.js";
import { calculateValuation } from "../lib/calculator";
import { getStockByTicker } from "../lib/stocks";

describe("Checkpoint 16 P3 — /api/search & Advanced Stock Valuation resilience", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns HTTP 200 JSON with local catalog fallback for AAPL and MSFT when upstream fails or times out", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new Error("Upstream network failure"),
    );

    for (const ticker of ["AAPL", "MSFT"]) {
      const req = new Request(`http://localhost/api/search?q=${ticker}`);
      const res = await GET(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body.results)).toBe(true);
      expect(body.results.length).toBeGreaterThan(0);
      expect(
        body.results.some((r: { symbol: string }) => r.symbol === ticker),
      ).toBe(true);
    }
  });

  it("returns HTTP 200 JSON with local catalog fallback when upstream returns HTTP 500/429", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Internal Server Error", { status: 500 }),
    );

    const req = new Request("http://localhost/api/search?q=AAPL");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.degraded).toBe(false);
    expect(
      body.results.some(
        (r: { symbol: string; shortname: string }) =>
          r.symbol === "AAPL" && r.shortname.length > 0,
      ),
    ).toBe(true);
  });

  it("produces complete finite valuation metrics and 10-year projections for AAPL and MSFT", () => {
    const defaultAssumptions = {
      best: {
        growthY1Y5: 15,
        growthY6Y10: 10,
        requiredReturn: 10,
        exitMultiple: 22,
        probability: 25,
      },
      normal: {
        growthY1Y5: 10,
        growthY6Y10: 7,
        requiredReturn: 10,
        exitMultiple: 18,
        probability: 50,
      },
      worst: {
        growthY1Y5: 5,
        growthY6Y10: 3,
        requiredReturn: 11,
        exitMultiple: 14,
        probability: 25,
      },
    };
    const emptyOverrides = { best: null, normal: null, worst: null };

    for (const ticker of ["AAPL", "MSFT"]) {
      const stock = getStockByTicker(ticker);
      expect(stock).toBeDefined();
      expect(stock!.price).toBeGreaterThan(0);
      expect(stock!.eps).toBeGreaterThan(0);

      const val = calculateValuation(
        stock!.eps,
        defaultAssumptions,
        stock!.price,
        emptyOverrides,
      );
      expect(Number.isFinite(val.weightedPrice)).toBe(true);
      expect(val.weightedPrice).toBeGreaterThan(0);
      expect(Number.isFinite(val.upside)).toBe(true);
      expect(val.scenarios.normal.projections).toHaveLength(10);
      expect(
        val.scenarios.normal.projections.every(
          (p: { profit: number }) => Number.isFinite(p.profit) && p.profit > 0,
        ),
      ).toBe(true);
    }
  });

  it("Checkpoint 19 Step 3: short-circuits XSS payloads safely with HTTP 200 empty results and handles unknown symbols without 500", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ quotes: [] }), { status: 200 }),
      );

    const xssReq = new Request(
      "http://localhost/api/search?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
    );
    const xssRes = await GET(xssReq);
    expect(xssRes.status).toBe(200);
    const xssBody = await xssRes.json();
    expect(xssBody.results).toEqual([]);
    expect(xssBody.degraded).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    const unknownReq = new Request("http://localhost/api/search?q=ZZZQNOTREAL");
    const unknownRes = await GET(unknownReq);
    expect(unknownRes.status).toBe(200);
    const unknownBody = await unknownRes.json();
    expect(unknownBody.results).toEqual([]);
  });

  it("Checkpoint 19 Step 3: ranks company-specific headlines above broad Magnificent Seven roundups in /api/news", async () => {
    const sharedUpstream = [
      {
        title: "Magnificent Seven Stocks Mixed Ahead of Fed Decision",
        publisher: "MarketWatch",
        link: "https://example.com/mag7",
        providerPublishTime: 1720000500,
        relatedTickers: [
          "NVDA",
          "MSFT",
          "AAPL",
          "AMZN",
          "META",
          "GOOGL",
          "TSLA",
        ],
      },
      {
        title: "Generic Macro Market Wrap Without Tickers",
        publisher: "Yahoo Finance",
        link: "https://example.com/macro",
        providerPublishTime: 1720000600,
      },
      {
        title: "Apple Unveils Record Services Growth and New M4 Mac Lineup",
        publisher: "Reuters",
        link: "https://example.com/aapl-specific",
        providerPublishTime: 1720000400,
        relatedTickers: ["AAPL"],
      },
      {
        title: "Microsoft Azure AI Revenue Accelerates in Q4",
        publisher: "Bloomberg",
        link: "https://example.com/msft-specific",
        providerPublishTime: 1720000450,
        relatedTickers: ["MSFT"],
      },
    ];

    vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      return new Response(JSON.stringify({ news: sharedUpstream }), {
        status: 200,
      });
    });

    const aaplRes = await newsGET(
      new Request("http://localhost/api/news?symbol=AAPL"),
    );
    const aaplBody = await aaplRes.json();
    expect(aaplRes.status).toBe(200);
    expect(aaplBody.news[0].title).toContain("Apple Unveils Record Services");
    expect(
      aaplBody.news.some((n: { title: string }) =>
        n.title.includes("Microsoft Azure"),
      ),
    ).toBe(false);
    expect(
      aaplBody.news.some((n: { title: string }) =>
        n.title.includes("Generic Macro"),
      ),
    ).toBe(false);

    const msftRes = await newsGET(
      new Request("http://localhost/api/news?symbol=MSFT"),
    );
    const msftBody = await msftRes.json();
    expect(msftRes.status).toBe(200);
    expect(msftBody.news[0].title).toContain("Microsoft Azure AI Revenue");
    expect(
      msftBody.news.some((n: { title: string }) =>
        n.title.includes("Apple Unveils"),
      ),
    ).toBe(false);
  });
});
