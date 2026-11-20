import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { toneForAmount, FINANCE_TONE_CLASSES } from "@/utils/financeColor";
import { KpiCardGrid } from "@/components/KpiCardGrid";
import { calcPurchaseScenario } from "@/features/what-if-simulator/whatIfCalculators";
import { TaxImpactCalculator } from "@/features/calculators/TaxImpactCalculator";
import WhatIfSimulator from "@/features/what-if-simulator/WhatIfSimulator";

vi.mock("recharts", () => ({
  AreaChart: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ReferenceLine: () => null,
  CartesianGrid: () => null,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/shared/lib/context/FinanceContext", () => ({
  useFinanceData: () => ({
    financialData: { settings: { currencySymbol: "KWD", investReturn: 8 } },
    privacyMode: false,
  }),
}));

vi.mock("@/shared/lib/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en" }),
}));

describe("Sign-based Emerald/Rose Finance Coloring (N4)", () => {
  it("maps positive (+4,000), negative (-4,000), and zero amounts to emerald, rose, and neutral tones", () => {
    expect(
      FINANCE_TONE_CLASSES[toneForAmount(4000, { zeroIsNeutral: true })],
    ).toBe("finance-emerald");
    expect(
      FINANCE_TONE_CLASSES[toneForAmount(-4000, { zeroIsNeutral: true })],
    ).toBe("finance-rose");
    expect(
      FINANCE_TONE_CLASSES[toneForAmount(0, { zeroIsNeutral: true })],
    ).toBe("finance-neutral");
    expect(FINANCE_TONE_CLASSES[toneForAmount(0)]).toBe("finance-emerald");
  });

  it("renders distinct emerald/rose/neutral inline colors and classes in KpiCardGrid without clobbering Tailwind tone tokens", () => {
    const html = renderToStaticMarkup(
      <KpiCardGrid
        cards={[
          {
            label: "الصافي الموجب",
            value: "4,000 د.ك",
            tone: FINANCE_TONE_CLASSES[
              toneForAmount(4000, { zeroIsNeutral: true })
            ],
          },
          {
            label: "الصافي السالب",
            value: "-4,000 د.ك",
            tone: FINANCE_TONE_CLASSES[
              toneForAmount(-4000, { zeroIsNeutral: true })
            ],
          },
          {
            label: "الصافي الصفري",
            value: "0 د.ك",
            tone: FINANCE_TONE_CLASSES[
              toneForAmount(0, { zeroIsNeutral: true })
            ],
          },
          {
            label: "نسبة خطرة",
            value: "45%",
            tone: "text-[var(--danger)]",
          },
        ]}
      />,
    );

    expect(html).toContain(
      'finance-emerald" style="color:var(--accent-save)">4,000 د.ك',
    );
    expect(html).toContain(
      'finance-rose" style="color:var(--danger)">-4,000 د.ك',
    );
    expect(html).toContain(
      'finance-neutral" style="color:var(--text-muted)">0 د.ك',
    );
    expect(html).toContain(
      'text-[var(--danger)]" style="color:var(--danger)">45%',
    );
  });

  it("Checkpoint 16 P7 — Major Purchase (-18,511 KWD) and TaxImpactCalculator bind to finance-emerald / finance-rose", () => {
    const res = calcPurchaseScenario({
      cost: 30000,
      down: 5000,
      rate: 5,
      years: 5,
      baselineSavings: 0,
      startNw: 0,
      chartPoints: 120,
    });
    expect(res.simulatedNW).toBe(-18511);
    expect(
      FINANCE_TONE_CLASSES[
        toneForAmount(res.simulatedNW, { zeroIsNeutral: true })
      ],
    ).toBe("finance-rose");
    expect(
      FINANCE_TONE_CLASSES[
        toneForAmount(res.nwImpact, { zeroIsNeutral: true })
      ],
    ).toBe("finance-rose");

    const simHtml = renderToStaticMarkup(<WhatIfSimulator />);
    expect(simHtml).toContain('data-testid="whatif-simulated-nw"');
    expect(simHtml).toContain('class="fin truncate finance-rose"');
    expect(simHtml).toContain('data-testid="whatif-net-impact"');
    expect(simHtml).toContain('class="fin finance-rose"');

    const taxHtml = renderToStaticMarkup(<TaxImpactCalculator />);
    expect(taxHtml).toContain("finance-emerald");
    expect(taxHtml).toContain("finance-rose");
  });
});
