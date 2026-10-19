const SUBUNITS: Record<string, { factor: number; major: string }> = {
  KWF: { factor: 1000, major: "KWD" },
  GBp: { factor: 100, major: "GBP" },
  GBX: { factor: 100, major: "GBP" },
  ZAc: { factor: 100, major: "ZAR" },
  ILA: { factor: 100, major: "ILS" },
};

/** Yahoo returns Kuwaiti prices in KWF (fils = 1/1000 KWD) or .KW tickers in fils.
 *  Convert for display or portfolio totals and day changes will be inflated ×1000. */
export function toDisplayPrice(
  price: number | null,
  currency: string | null,
  symbol?: string | null,
): { value: number | null; currency: string } {
  if (price === null || price === undefined)
    return { value: null, currency: currency ?? "" };

  const ccy = currency ?? "";
  if (SUBUNITS[ccy]) {
    return {
      value: price / SUBUNITS[ccy].factor,
      currency: SUBUNITS[ccy].major,
    };
  }

  // Symbol-based detection when upstream returns raw fils/pence under major currency labels
  if (symbol && typeof symbol === "string") {
    if (symbol.toUpperCase().endsWith(".KW") && price > 5) {
      return { value: price / 1000, currency: "KWD" };
    }
    if (symbol.toUpperCase().endsWith(".L") && price > 100) {
      return { value: price / 100, currency: "GBP" };
    }
  }

  return { value: price, currency: ccy };
}
