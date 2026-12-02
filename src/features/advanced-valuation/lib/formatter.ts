// Number Formatting: currency-aware (USD / SAR / KWD / AED)

const symbols: Record<string, string> = {
  USD: "$",
  SAR: "ر.س ",
  KWD: "د.ك ",
  AED: "د.إ ",
  EUR: "€",
  GBP: "£",
  $: "$",
  "ر.س": "ر.س ",
  "د.ك": "د.ك ",
  "د.إ": "د.إ ",
  دينار: "د.ك ",
  ريال: "ر.س ",
  درهم: "د.إ ",
};

export function getCurrencySymbol(currency: string = "USD"): string {
  if (!currency) return "$";
  const trimmed = currency.trim();
  return symbols[trimmed] || (symbols[trimmed.toUpperCase()] ?? `${trimmed} `);
}

const THREE_DECIMAL_CURRENCIES = new Set(["KWD", "BHD", "OMR", "د.ك", "دينار"]);

export function formatCurrency(
  value: number,
  currency: string = "USD",
  isPrivacy: boolean = false,
): string {
  if (isPrivacy) return "****";
  const num = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const trimmed = (currency || "").trim();
  const dp =
    THREE_DECIMAL_CURRENCIES.has(trimmed) ||
    THREE_DECIMAL_CURRENCIES.has(trimmed.toUpperCase())
      ? 3
      : 2;
  return getCurrencySymbol(currency) + num.toFixed(dp);
}

export function formatPercent(value: number): string {
  const num = typeof value === "number" && !isNaN(value) ? value : 0;
  const sign = num >= 0 ? "+" : "";
  return sign + num.toFixed(1) + "%";
}

export function formatMultiple(value: number): string {
  const num = typeof value === "number" && !isNaN(value) ? value : 0;
  return num.toFixed(1) + "x";
}
