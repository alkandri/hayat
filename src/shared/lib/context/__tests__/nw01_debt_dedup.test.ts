import { describe, it, expect } from "vitest";
import { getUncountedDebtDestroyerBalance } from "../selectors";
import { computePortfolio } from "@/features/portfolios/utils/finance";

describe("NW-01: debts entered in both Balance Sheet and Debt Destroyer count once", () => {
  it("drops Debt Destroyer debts whose balance matches a Balance Sheet liability", () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { car_loan: 6000, cc1: 1200 },
      [],
      [
        { name: "car", balance: 6000 },
        { name: "visa", balance: 1200 },
      ],
    );
    expect(uncounted).toBe(0);
  });

  it("keeps Debt Destroyer debts that are not on the Balance Sheet", () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { car_loan: 6000 },
      [{ amount: 500, category: "other" }],
      [
        { name: "car", balance: 6000 },
        { name: "personal", balance: 20000 },
      ],
    );
    expect(uncounted).toBe(20000);
  });

  it("matches each Balance Sheet row at most once", () => {
    const uncounted = getUncountedDebtDestroyerBalance(
      { cc1: 1200 },
      [],
      [{ balance: 1200 }, { balance: 1200 }],
    );
    expect(uncounted).toBe(1200);
  });
});

describe("TERM-01: foreign-currency holdings use FX on cost basis", () => {
  it("values a KWD holding in a USD portfolio with FX on both cost and market value", () => {
    const portfolio = { id: "p1", baseCurrency: "USD" };
    const transactions = [
      {
        id: "t1",
        portfolioId: "p1",
        ticker: "KFH.KW",
        side: "BUY",
        quantity: 1000,
        purchasePrice: 0.7,
        currency: "KWD",
        fxRate: 1,
        purchaseDate: "2026-01-01",
      },
    ];
    const quotes = {
      "KFH.KW": {
        symbol: "KFH.KW",
        price: 0.77,
        currency: "KWD",
        previousClose: 0.77,
      },
    };
    const fxQuotes = { "KWDUSD=X": { price: 3.2307 } };
    const result = computePortfolio(portfolio, transactions, quotes, fxQuotes);
    const holding = result.holdings[0]!;
    expect(holding.costBasisBase).toBeCloseTo(700 * 3.2307, 1);
    expect(holding.unrealizedPct).toBeCloseTo(10, 1);
    expect(holding.unrealizedBase).toBeCloseTo(70 * 3.2307, 1);
  });
});

describe("TERM-02: overselling is detected", () => {
  it("reports the quantity actually held after buys and sells", async () => {
    const { heldQuantity } =
      await import("@/features/portfolios/utils/finance");
    const txs = [
      {
        portfolioId: "p1",
        ticker: "AAPL",
        side: "BUY",
        quantity: 10,
        purchasePrice: 180,
        purchaseDate: "2026-01-01",
      },
      {
        portfolioId: "p1",
        ticker: "AAPL",
        side: "SELL",
        quantity: 4,
        purchasePrice: 190,
        purchaseDate: "2026-02-01",
      },
      {
        portfolioId: "p2",
        ticker: "AAPL",
        side: "BUY",
        quantity: 50,
        purchasePrice: 180,
        purchaseDate: "2026-01-01",
      },
    ];
    expect(heldQuantity(txs, "p1", "aapl")).toBe(6);
    expect(heldQuantity(txs, "p1", "MSFT")).toBe(0);
    expect(50 > heldQuantity(txs, "p1", "AAPL")).toBe(true);
  });
});
