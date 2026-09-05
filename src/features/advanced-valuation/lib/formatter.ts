// Number Formatting: currency-aware (USD / SAR / KWD / AED)

const symbols: Record<string, string> = {
  USD: "$",
  SAR: "ر.س ",
  KWD: "د.ك ",
  AED: "د.إ ",
};

export function getCurrencySymbol(currency: string = "USD"): string {
  return symbols[currency] || "$";
}

export function formatCurrency(
  value: number,
  currency: string = "USD",
  isPrivacy: boolean = false,
): string {
  if (isPrivacy) return "****";
  return getCurrencySymbol(currency) + value.toFixed(2);
}

export function formatPercent(value: number): string {
  const sign = value >= 0 ? "+" : "";
  return sign + value.toFixed(1) + "%";
}

export function formatMultiple(value: number): string {
  return value.toFixed(1) + "x";
}
