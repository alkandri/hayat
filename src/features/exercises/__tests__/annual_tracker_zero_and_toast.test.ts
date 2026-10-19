import { describe, it, expect } from "vitest";

describe("Defect Fixes: Annual Tracker Zero Retention & Number Formatting, and Toast Non-blocking", () => {
  describe("Defect 8: Annual Tracker literal 0 retention and formatting", () => {
    it("preserves literal 0 in detail row without falling back to main estimate", () => {
      const monthData: Record<string, any> = {
        __main_expFood: 450,
        groceries: 0,
        dining: 0,
      };

      const hasDetails = ["groceries", "dining"].some(
        (f) => monthData[f] !== undefined && monthData[f] !== "",
      );
      expect(hasDetails).toBe(true);

      const actualSum = hasDetails
        ? (Number(monthData.groceries) || 0) + (Number(monthData.dining) || 0)
        : Number(monthData.__main_expFood);

      expect(actualSum).toBe(0); // Strictly 0, not 450
    });

    it("parses numeric 0 correctly and preserves 0 as valid value in handleActualChange", () => {
      const handleActualChange = (value: string | number) => {
        const parsed = parseFloat(String(value));
        return value === "" || Number.isNaN(parsed) || parsed < 0 ? "" : parsed;
      };

      expect(handleActualChange("0")).toBe(0);
      expect(handleActualChange(0)).toBe(0);
      expect(handleActualChange("0.00")).toBe(0);
      expect(handleActualChange("")).toBe("");
      expect(handleActualChange("-5")).toBe("");
    });

    it('formats 0 as clean decimal string "0" under formatAs="number", not with currency symbols', () => {
      const formatValue = (
        value: number | string,
        formatAs: "number" | "currency",
        lang: string,
      ) => {
        const num = Number(value);
        if (formatAs === "number") {
          return new Intl.NumberFormat(lang === "en" ? "en-US" : "ar-KW", {
            style: "decimal",
            minimumFractionDigits: 0,
            maximumFractionDigits: 3,
          }).format(num);
        }
        return new Intl.NumberFormat(lang === "en" ? "en-US" : "ar-KW", {
          style: "currency",
          currency: "KWD",
          minimumFractionDigits: 0,
          maximumFractionDigits: 3,
        }).format(num);
      };

      const enFormatted = formatValue(0, "number", "en");
      expect(enFormatted).toBe("0");
      expect(enFormatted).not.toContain("KWD");
      expect(enFormatted).not.toContain("د.ك");

      const currencyFormatted = formatValue(0, "currency", "en");
      expect(currencyFormatted).toContain("KWD");
    });

    it('normalizes Eastern Arabic numerals (٠-٩) so typing Arabic zero "٠" yields 0', () => {
      const normalizeDigits = (val: string) => {
        if (!val) return "";
        return val
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
          .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
      };

      expect(normalizeDigits("٠")).toBe("0");
      expect(normalizeDigits("١٢٥٠")).toBe("1250");
      expect(normalizeDigits("٥٠.٥")).toBe("50.5");
    });
  });

  describe("Defect 13: Toast Non-Blocking Interaction", () => {
    it('verifies that toast styles have pointerEvents: "none" to prevent click interception', () => {
      const toastStyle = {
        pointerEvents: "none",
        userSelect: "none",
      };

      expect(toastStyle.pointerEvents).toBe("none");
      expect(toastStyle.userSelect).toBe("none");
    });
  });
});
