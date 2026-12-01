import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import TransactionForm from "../TransactionForm";
import PortfolioManager from "../PortfolioManager";

describe("Checkpoint 30 - Defect #7: Trading Terminal Add Portfolio Crash & Fresh Account Support", () => {
  it("1. TransactionForm executes and renders cleanly without ReferenceError: useEffect is not defined", () => {
    let html = "";
    expect(() => {
      html = renderToStaticMarkup(
        <TransactionForm portfolios={[]} onAdd={vi.fn()} lang="ar" />,
      );
    }).not.toThrow();

    expect(html).toContain('id="portfolioId"');
    expect(html).toContain("سيتم إنشاء محفظة رئيسية تلقائياً");
  });

  it("2. On a fresh account with no portfolios, TransactionForm renders auto-create guidance and Customize button", () => {
    const onAdd = vi.fn();
    const onCreatePortfolio = vi.fn().mockReturnValue({
      id: "pf_auto_1",
      name: "المحفظة الرئيسية",
      baseCurrency: "USD",
    });

    const html = renderToStaticMarkup(
      <TransactionForm
        portfolios={[]}
        onAdd={onAdd}
        onCreatePortfolio={onCreatePortfolio}
        onOpenManager={vi.fn()}
        lang="ar"
      />,
    );

    expect(html).toContain("سيتم إنشاء محفظة رئيسية تلقائياً");
    expect(html).toContain("تخصيص");
  });

  it("3. PortfolioManager opens in create mode by default when portfolios is empty or undefined with WCAG form labels", () => {
    const html = renderToStaticMarkup(
      <PortfolioManager
        portfolios={[]}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
        onRemove={vi.fn()}
        onClose={vi.fn()}
        lang="ar"
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('id="pm-name"');
    expect(html).toContain('id="pm-currency"');
    expect(html).toContain('id="pm-description"');

    expect(() =>
      renderToStaticMarkup(
        <PortfolioManager
          portfolios={undefined as unknown as []}
          onAdd={vi.fn()}
          onUpdate={vi.fn()}
          onRemove={vi.fn()}
          onClose={vi.fn()}
          lang="en"
        />,
      ),
    ).not.toThrow();
  });
});
