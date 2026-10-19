import { describe, it, expect } from "vitest";
import { formatCurrency, getCurrencySymbol } from "../lib/formatter";
import { getStockByTicker } from "../lib/stocks";
import { useStockStore } from "../store/useStockStore";

describe("DEF-11: Stock Valuation Currency Label Consistency", () => {
  it("formats USD stocks (like MSFT) with $ and never site currency (د.ك)", () => {
    const msft = getStockByTicker("MSFT");
    expect(msft).toBeDefined();
    expect(msft?.currency).toBe("USD");

    // Even if global store has siteCurrency set to KWD (user's home currency in Kuwait)
    useStockStore.setState({ siteCurrency: "KWD", selectedStock: msft! });

    const selectedStock = useStockStore.getState().selectedStock;
    const currency = selectedStock?.currency || "USD";

    // Current price formatting
    const formattedPrice = formatCurrency(
      selectedStock!.price,
      selectedStock!.currency,
    );
    expect(formattedPrice).toContain("$");
    expect(formattedPrice).not.toContain("د.ك");

    // Estimated value formatting (fair value)
    const mockWeightedPrice = 445.5;
    const formattedFairValue = formatCurrency(mockWeightedPrice, currency);
    expect(formattedFairValue).toContain("$");
    expect(formattedFairValue).not.toContain("د.ك");

    // Both must use identical currency prefixes
    const pricePrefix = formattedPrice.replace(/[0-9.]/g, "");
    const fairValuePrefix = formattedFairValue.replace(/[0-9.]/g, "");
    expect(fairValuePrefix).toBe(pricePrefix);
    expect(pricePrefix).toBe("$");
  });

  it("formats KWD stocks (like KFIN.KW / Zain) with د.ك", () => {
    const kfin = getStockByTicker("KFIN.KW");
    expect(kfin).toBeDefined();
    expect(kfin?.currency).toBe("KWD");

    useStockStore.setState({ selectedStock: kfin! });
    const selectedStock = useStockStore.getState().selectedStock;
    const currency = selectedStock?.currency || "USD";

    const formattedPrice = formatCurrency(
      selectedStock!.price,
      selectedStock!.currency,
    );
    const formattedFairValue = formatCurrency(0.85, currency);

    expect(formattedPrice).toContain("د.ك");
    expect(formattedFairValue).toContain("د.ك");
    expect(formattedPrice).not.toContain("$");
    expect(formattedFairValue).not.toContain("$");
  });

  it("formats SAR stocks with ر.س", () => {
    const aramco = getStockByTicker("2222.SR");
    expect(aramco).toBeDefined();
    expect(aramco?.currency).toBe("SAR");

    useStockStore.setState({ selectedStock: aramco! });
    const selectedStock = useStockStore.getState().selectedStock;
    const currency = selectedStock?.currency || "USD";

    const formattedPrice = formatCurrency(
      selectedStock!.price,
      selectedStock!.currency,
    );
    const formattedFairValue = formatCurrency(35.0, currency);

    expect(formattedPrice).toContain("ر.س");
    expect(formattedFairValue).toContain("ر.س");
  });

  it("handles privacy mode and edge values gracefully", () => {
    expect(formatCurrency(100, "USD", true)).toBe("****");
    expect(formatCurrency(NaN, "USD")).toBe("$0.00");
    expect(getCurrencySymbol("USD")).toBe("$");
    expect(getCurrencySymbol("KWD")).toBe("د.ك ");
    expect(getCurrencySymbol("SAR")).toBe("ر.س ");
    expect(getCurrencySymbol("AED")).toBe("د.إ ");
    expect(getCurrencySymbol("$")).toBe("$");
  });
});
