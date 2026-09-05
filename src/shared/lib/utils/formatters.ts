// src/utils/formatters.ts

/** Yahoo returns Kuwaiti equities in KWF (fils) = 1/1000 KWD. */
export function toKwdValue(
  price: number | null,
  currency: string | null,
): number | null {
  if (price === null || !Number.isFinite(price)) return null;
  if (currency === "KWF") return price / 1000; // ✅ fils → KWD
  return price;
}

/** Display-ready price string. Kuwaiti fils are normalized to KWD first. */
export function formatPrice(
  price: number | null,
  currency: string | null,
): string {
  const value = toKwdValue(price, currency);
  if (value === null) return "-";
  const displayCurrency = currency === "KWF" ? "KWD" : (currency ?? "");
  const decimals = displayCurrency === "KWD" ? 3 : 2; // KWD conventionally 3 dp
  const formatted = value.toLocaleString("ar-KW", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return displayCurrency === "KWD"
    ? `${formatted} د.ك`
    : `${formatted} ${displayCurrency}`;
}

/** Aggregate a portfolio total in KWD, normalizing any KWF holdings first. */
export function sumPortfolioKwd(
  holdings: Array<{
    price: number | null;
    currency: string | null;
    quantity: number;
  }>,
): number {
  return holdings.reduce((total, h) => {
    const kwd = toKwdValue(h.price, h.currency);
    return kwd === null ? total : total + kwd * h.quantity;
  }, 0);
}
