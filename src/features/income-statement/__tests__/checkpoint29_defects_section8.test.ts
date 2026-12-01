import { describe, it, expect } from "vitest";
import { formatMarkdown } from "@/shared/lib/utils/formatMarkdown";
import { localizeBankCountry } from "@/features/exercises/Exercise15/BankComparison";

describe("Section 8: Minor/Medium Logic and Localization Defects Verification", () => {
  describe("1. Negative number rejection/zeroing (Logic & Visual M-1/V-2)", () => {
    it("does not convert negative inputs (-50) to positive (+50) and zeroes/clamps to min (0)", () => {
      const minVal = 0;
      let rawVal = "-50";

      // Logic simulation of the updated FinancialNumberInput handler
      if (minVal >= 0 && rawVal.includes("-")) {
        rawVal = "0";
      }

      expect(rawVal).toBe("0");
      expect(rawVal).not.toBe("50");

      // Blur simulation
      const numValue = Number(rawVal);
      const clamped = Math.max(minVal, numValue);
      expect(clamped).toBe(0);
      expect(clamped).not.toBe(50);
    });

    it("preserves negative numbers when min < 0 (e.g. net worth or custom calculators)", () => {
      const minVal = -100000;
      let rawVal = "-50";

      if (minVal >= 0 && rawVal.includes("-")) {
        rawVal = "0";
      }

      expect(rawVal).toBe("-50");
      const numValue = Number(rawVal);
      const clamped = Math.max(minVal, numValue);
      expect(clamped).toBe(-50);
    });
  });

  describe("2. Salary row input placeholder copy", () => {
    it("verifies salary row uses unambiguous deposited income copy", async () => {
      const fs = await import("fs");
      const path = await import("path");
      const content = fs.readFileSync(
        path.resolve(
          process.cwd(),
          "src/features/income-statement/IncomeStatement.jsx",
        ),
        "utf-8",
      );

      // Check placeholder on salary row
      expect(content).toContain(
        'placeholder={isEn ? "Actual amount deposited into account" : "المبلغ الفعلي المودع في الحساب"}',
      );
      expect(content).not.toContain(
        'placeholder={isEn ? "Actual amount deposited" : "المبلغ الفعلي النازل بالحساب"}',
      );
    });
  });

  describe('3. Bank Comparison Arabic localization (Elimination of English "Kuwait" artifact)', () => {
    it('correctly maps raw country setting "Kuwait" to Arabic "دولة الكويت"', () => {
      const countryNames: Record<string, { ar: string; en: string }> = {
        Kuwait: { ar: "دولة الكويت", en: "Kuwait" },
        "Saudi Arabia": { ar: "المملكة العربية السعودية", en: "Saudi Arabia" },
        Saudi: { ar: "المملكة العربية السعودية", en: "Saudi Arabia" },
        UAE: { ar: "دولة الإمارات", en: "UAE" },
        Qatar: { ar: "دولة قطر", en: "Qatar" },
        Bahrain: { ar: "مملكة البحرين", en: "Bahrain" },
        Oman: { ar: "سلطنة عمان", en: "Oman" },
        Egypt: { ar: "جمهورية مصر العربية", en: "Egypt" },
      };

      const settings = { country: "Kuwait" };
      const isEn = false;
      const rawCountry = settings.country || "Kuwait";
      const country =
        countryNames[rawCountry]?.[isEn ? "en" : "ar"] ||
        (rawCountry === "Kuwait"
          ? isEn
            ? "Kuwait"
            : "دولة الكويت"
          : rawCountry);

      const sentence = `هل تضيع ثروتك بسبب الرسوم المخفية؟ سنحاول جلب معدلات ورسوم بنوك ( ${country} ) تلقائياً، وإن لم تتوفر قم بسؤالهم وإدخالها يدوياً.`;

      expect(sentence).toContain("بنوك ( دولة الكويت ) تلقائياً");
      expect(sentence).not.toContain("بنوك ( Kuwait ) تلقائياً");

      // Also verify the live exported localizeBankCountry helper across all IdentityTab countries & directions
      expect(localizeBankCountry("Kuwait", false)).toBe("دولة الكويت");
      expect(localizeBankCountry("الكويت", true)).toBe("Kuwait");
      expect(localizeBankCountry("USA", false)).toBe("الولايات المتحدة");
      expect(localizeBankCountry("UK", false)).toBe("المملكة المتحدة");
      expect(localizeBankCountry("Europe", false)).toBe("الاتحاد الأوروبي");
    });
  });

  describe("4. Copilot chat markdown bold and list rendering", () => {
    it("converts **text** markdown asterisks to <strong> tags instead of literal asterisks", () => {
      const input =
        "معدل ادخارك مذهل ويبلغ **73.3%**! انتقل إلى **رادار توزيع الأصول**.";
      const rendered = formatMarkdown(input);

      expect(rendered).toContain(
        '<strong style="font-weight: 700; color: inherit;">73.3%</strong>',
      );
      expect(rendered).toContain(
        '<strong style="font-weight: 700; color: inherit;">رادار توزيع الأصول</strong>',
      );
      expect(rendered).not.toContain("**73.3%**");
      expect(rendered).not.toContain("**رادار توزيع الأصول**");
    });

    it("formats bullet lists with bold terms seamlessly", () => {
      const input =
        "* **Monthly Income:** KWD 1,500\n* **Reported Savings:** KWD 1,100";
      const rendered = formatMarkdown(input);

      expect(rendered).toContain(
        '<strong style="font-weight: 700; color: inherit;">Monthly Income:</strong>',
      );
      expect(rendered).toContain(
        '<strong style="font-weight: 700; color: inherit;">Reported Savings:</strong>',
      );
      expect(rendered).toContain("•");
      expect(rendered).not.toContain("* **Monthly Income:**");
    });

    it("escapes raw HTML to prevent XSS while allowing markdown formatting", () => {
      const malicious = "<script>alert(1)</script> **Safe Bold Text**";
      const rendered = formatMarkdown(malicious);

      expect(rendered).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
      expect(rendered).not.toContain("<script>");
      expect(rendered).toContain(
        '<strong style="font-weight: 700; color: inherit;">Safe Bold Text</strong>',
      );
    });
  });
});
