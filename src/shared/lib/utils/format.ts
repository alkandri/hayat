/** Yahoo returns Kuwaiti prices in KWF (fils = 1/1000 KWD). Convert for display
 *  or portfolio totals will be inflated ×1000. */
export function toDisplayPrice(
  price: number | null,
  currency: string | null,
): { value: number | null; currency: string } {
  if (price === null) return { value: null, currency: currency ?? "" };
  if (currency === "KWF") return { value: price / 1000, currency: "KWD" };
  if (currency === "GBp" || currency === "GBX")
    return { value: price / 100, currency: "GBP" };
  return { value: price, currency: currency ?? "" };
}
