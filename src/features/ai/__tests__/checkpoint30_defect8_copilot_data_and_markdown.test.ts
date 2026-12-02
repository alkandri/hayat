import { describe, it, expect } from "vitest";
import { generateFinancialIntelligence } from "@/../app/api/ai/aiEngine";
import { selectMetrics } from "@/shared/lib/context/selectors";
import { formatMarkdown } from "@/shared/lib/utils/formatMarkdown";

describe("Checkpoint 30 Defect #8: AI Copilot Live Financial Data & Markdown Rendering Parity", () => {
  const userEnteredData = {
    incomeStatement: {
      income: {
        salary: 2000,
        commissions: 495, // Total income = 2,495 KWD
      },
      expenses: {
        rent: 400,
        groceries: 300,
        utilities: 75,
        carPmt: 200,
        dining: 150,
        mobile: 50,
        clothing: 100,
        gym: 50,
        otherExp1: 50, // Total expenses = 1,375 KWD
      },
    },
    settings: {
      currency: "KWD",
      primaryGoal: "Financial Freedom",
    },
  };

  it("1. Parity: selectMetrics correctly derives exact 44.9% savings rate (1,120 saved / 2,495 income)", () => {
    const metrics = selectMetrics(userEnteredData, 1, {});

    expect(metrics.rawIncome).toBe(2495);
    expect(metrics.mExpenses).toBe(1375);
    expect(metrics.mSavings).toBe(1120); // 2495 - 1375 = 1,120 KWD
    expect(metrics.savRate).toBeCloseTo(44.889, 1);
    expect(Number(metrics.savRate).toFixed(1)).toBe("44.9");
  });

  it('2. Parity: Copilot answers "ما هو معدل ادخاري الشهري الحالي؟" with 44.9% and never 0%', () => {
    const question = "ما هو معدل ادخاري الشهري الحالي؟";
    const profile = {
      name: "سلمى",
      currency: "KWD",
      monthlyIncome: 2495,
      monthlyExpenses: 1375,
      monthlySavings: 1120,
      savingsRate: 44.9,
      totalAssets: 35000,
      totalLiabilities: 5000,
      netWorth: 30000,
    };

    const response = generateFinancialIntelligence(question, profile, "");

    // Must match the 44.9% computed on /analytics
    expect(response).toContain("44.9%");
    expect(response).toContain("2,495");
    expect(response).toContain("1,375");
    expect(response).toContain("1,120");
    expect(response).toContain("كافٍ وممتاز جداً");

    // Must NOT state 0%
    expect(response).not.toContain("**0%**");
    expect(response).not.toContain("مسجل عند **0%**");
    expect(response).not.toContain("مسجل عند 0%");
  });

  it("3. Auto-derivation fallback: calculates 44.9% from breakdowns if savingsRate is omitted", () => {
    const question = "ما هو معدل ادخاري الشهري الحالي؟";
    const profileWithBreakdownOnly = {
      currency: "KWD",
      monthlyIncome: 0,
      monthlyExpenses: 0,
      incomeBreakdown: {
        salary: 2000,
        commissions: 495,
      },
      expensesBreakdown: {
        rent: 400,
        groceries: 300,
        utilities: 75,
        carPmt: 200,
        dining: 150,
        mobile: 50,
        clothing: 100,
        gym: 50,
        otherExp1: 50,
      },
    };

    const response = generateFinancialIntelligence(
      question,
      profileWithBreakdownOnly,
      "",
    );

    expect(response).toContain("44.9%");
    expect(response).toContain("2,495");
    expect(response).toContain("1,375");
    expect(response).toContain("1,120");
    expect(response).not.toContain("**0%**");
  });

  it('4. Markdown Rendering: formatMarkdown cleanly converts raw "**0%**" and asterisks to safe HTML strong tags', () => {
    // Exact verbatim string reported in Checkpoint 30 Defect #8
    const rawCopilotText = "...هو **0%**.\n\nهذا منخفض قليلاً...";
    const rendered = formatMarkdown(rawCopilotText);

    // Literal asterisks must be converted to strong tags
    expect(rendered).not.toContain("**0%**");
    expect(rendered).toContain("<strong");
    expect(rendered).toContain("0%</strong>");
    expect(rendered).toContain("<br/><br/>");
  });

  it("5. Markdown Rendering: formatMarkdown correctly handles complex Arabic responses with bold, lists, and links", () => {
    const markdownResponse = `### تحليل معدل الادخار الشهري

بناءً على سجلاتك المالية:
- **الدخل الشهري:** 2,495 KWD
- **صافي الادخار:** 1,120 KWD
- **معدل الادخار الحالي:** **44.9%**

#### خطوات عملية:
1. راجع [قائمة الدخل](/income-statement).
2. اكتشف أثر الاستثمار عبر [المحاكي المالي](/time-machine).`;

    const rendered = formatMarkdown(markdownResponse);

    expect(rendered).toContain("<h3");
    expect(rendered).toContain("تحليل معدل الادخار الشهري</h3>");
    expect(rendered).toContain(
      '<strong style="font-weight: 700; color: inherit;">44.9%</strong>',
    );
    expect(rendered).toContain('<a href="/income-statement"');
    expect(rendered).toContain('<a href="/time-machine"');
    expect(rendered).not.toContain("**44.9%**");
    expect(rendered).not.toContain("[قائمة الدخل]");
  });

  it("6. Breakdown *_target exclusion & single-letter line preservation in formatMarkdown", () => {
    const question = "ما هو معدل ادخاري الشهري الحالي؟";
    const profileWithTargets = {
      currency: "KWD",
      monthlyIncome: 0,
      monthlyExpenses: 0,
      incomeBreakdown: {
        salary: 2000,
        salary_target: 2500,
        commissions: 495,
        commissions_target: 600,
      },
      expensesBreakdown: {
        rent: 400,
        rent_target: 350,
        groceries: 975,
        groceries_target: 800,
      },
    };

    const response = generateFinancialIntelligence(
      question,
      profileWithTargets,
      "",
    );
    expect(response).toContain("2,495");
    expect(response).toContain("1,375");
    expect(response).toContain("1,120");
    expect(response).toContain("44.9%");

    // Ensure unescaped [*-•] range never eats single-letter words at start of line
    const prose =
      "First line\nI recommend saving **44.9%**.\nو هذا ممتاز جداً.";
    const html = formatMarkdown(prose);
    expect(html).toContain("I recommend saving");
    expect(html).toContain("و هذا ممتاز جداً.");
  });
});
