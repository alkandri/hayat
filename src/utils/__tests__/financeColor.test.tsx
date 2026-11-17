import React from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { toneForAmount, FINANCE_TONE_CLASSES } from "@/utils/financeColor";
import { KpiCardGrid } from "@/components/KpiCardGrid";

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
});
