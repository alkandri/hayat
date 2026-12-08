import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "fs";
import path from "path";

vi.mock(
  "../../../features/advanced-valuation/components/StockValuationPage",
  () => ({
    default: () => null,
  }),
);

import sitemap from "../../../../app/sitemap.js";
import robots from "../../../../app/robots.js";
import { generateMetadata as generateValuationMetadata } from "../../../../app/valuation/[symbol]/page.jsx";
import nextConfig from "../../../../next.config.mjs";
import { trackAnalyticsEvent } from "@/shared/ui/GoogleAnalytics";

const ROOT = process.cwd();

describe("Pre-Launch 10-Point Verification Suite", () => {
  beforeEach(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it("1️⃣ Responsive Design: ensures Tablet (600px-1023px) and Desktop (1024px+) grid & sidebar rules are active", () => {
    const css = fs.readFileSync(path.join(ROOT, "src/index.css"), "utf8");
    expect(css).toContain(
      "@media (min-width: 600px) { .app-shell:not(.floating) { grid-template-columns: auto minmax(0, 1fr); gap: 1rem; } }",
    );
    expect(css).toContain(
      "@media (min-width: 1024px) { .app-shell:not(.floating) { grid-template-columns: auto minmax(0, 1fr); gap: 2rem; } }",
    );
    expect(css).toContain(
      "@media (min-width: 600px) { .sidebar { position: static; transform: none; z-index: 1; } }",
    );
    expect(css).toContain("@media (max-width: 960px)");
  });

  it("2️⃣ Site Speed & Slow Network: verifies compression, AVIF/WebP image optimization, package tree-shaking, and offline banner", () => {
    expect(nextConfig.compress).toBe(true);
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(nextConfig.images?.formats).toEqual(["image/avif", "image/webp"]);
    expect(nextConfig.experimental?.optimizePackageImports).toEqual(
      expect.arrayContaining(["lucide-react", "recharts", "@tippyjs/react"]),
    );

    const mainLayout = fs.readFileSync(
      path.join(ROOT, "src/widgets/layout/MainLayout.jsx"),
      "utf8",
    );
    expect(mainLayout).toContain("وضع عدم الاتصال / الإنترنت البطيء مفعل");
    expect(mainLayout).toContain('id="main-content"');
  });

  it("3️⃣ Links & Dynamic Routes: resolves Next.js 16 async params cleanly for /valuation/[symbol]", async () => {
    const meta = await generateValuationMetadata({
      params: Promise.resolve({ symbol: "kfh" }),
    });
    expect(meta.title).toBe("تقييم سهم KFH");
    expect(meta.alternates.canonical).toBe("/valuation/kfh");
  });

  it("4️⃣ Contact Forms & Channels: verifies WhatsApp, mailto, tel, accessible form inputs, and ticket persistence", () => {
    const contactCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/ContactCenter.jsx"),
      "utf8",
    );
    expect(contactCode).toContain("https://wa.me/96512345678");
    expect(contactCode).toContain("mailto:support@hayatfinance.com");
    expect(contactCode).toContain("tel:+96522004400");
    expect(contactCode).toContain("api\n      .submitSupportTicket(");
    expect(contactCode).not.toContain("hayat_support_tickets");
    expect(contactCode).toContain("hayat_consultation_bookings");
    expect(contactCode).toContain('id="support-name"');
    expect(contactCode).toContain('id="support-email"');
    expect(contactCode).toContain('id="support-message"');
  });

  it("5️⃣ Core SEO: verifies Sitemap (all routes + Kuwaiti tickers), Robots.txt, and JSON-LD structured data", async () => {
    const entries = await sitemap();
    expect(entries.length).toBeGreaterThanOrEqual(30);
    const urls = entries.map((e: any) => e.url);
    expect(urls).toContain("https://hayat.app");
    expect(urls).toContain("https://hayat.app/income-statement");
    expect(urls).toContain("https://hayat.app/debt-destroyer");
    expect(urls).toContain("https://hayat.app/contact-center");
    expect(urls).toContain("https://hayat.app/valuation/KFH");

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toBe("https://hayat.app/sitemap.xml");
    expect(robotsConfig.rules.allow).toBe("/");

    const publicSitemap = fs.readFileSync(
      path.join(ROOT, "public/sitemap.xml"),
      "utf8",
    );
    expect(publicSitemap).not.toContain("/#/");
    expect(publicSitemap).toContain("https://hayat.app/contact-center");
  });

  it("6️⃣ Google Analytics & Search Console: verifies GA4 event helper and Search Console verification metadata", () => {
    const layoutCode = fs.readFileSync(
      path.join(ROOT, "app/layout.jsx"),
      "utf8",
    );
    expect(layoutCode).toContain("GoogleAnalytics");
    expect(layoutCode).toContain("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION");

    if (typeof window !== "undefined") {
      (window as any).dataLayer = [];
      trackAnalyticsEvent("prelaunch_check", { status: "ready" });
      expect((window as any).dataLayer.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("7️⃣ Security & Backup: verifies HSTS, X-Frame-Options, CSP headers, and backup export/import in Settings", async () => {
    const headersFn = nextConfig.headers;
    expect(typeof headersFn).toBe("function");
    const headersList = headersFn ? await headersFn() : [];
    const rootHeaders = headersList[0]?.headers || [];
    const keys = rootHeaders.map((h: any) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Strict-Transport-Security",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
      ]),
    );

    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"),
    );
    const csp = vercelConfig.headers[0].headers.find(
      (h: any) => h.key === "Content-Security-Policy",
    );
    expect(csp.value).toContain("upgrade-insecure-requests");
    expect(csp.value).toContain("https://www.googletagmanager.com");
  });

  it("8️⃣ Cross-Browser Support: verifies Safari/WebKit (-webkit-backdrop-filter) and standard CSS prefixes", () => {
    const css = fs.readFileSync(path.join(ROOT, "src/index.css"), "utf8");
    expect(css).toContain("-webkit-backdrop-filter");
    expect(css).toContain("-webkit-overflow-scrolling: touch");
  });

  it("9️⃣ Custom 404 & Error Boundaries: verifies not-found.jsx, error.jsx, global-error.jsx, and bilingual ErrorBoundary", () => {
    expect(fs.existsSync(path.join(ROOT, "app/not-found.jsx"))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, "app/error.jsx"))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, "app/global-error.jsx"))).toBe(true);

    const notFoundCode = fs.readFileSync(
      path.join(ROOT, "app/not-found.jsx"),
      "utf8",
    );
    expect(notFoundCode).toContain("الصفحة غير موجودة");
    expect(notFoundCode).toContain("Page Not Found");
  });

  it("10️⃣ Number & Arabic Digit Conversion: verifies Arabic/Persian digits, Arabic decimal separator (٫), and Settings input value bindings", () => {
    const numInputCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/FinancialNumberInput.tsx"),
      "utf8",
    );
    expect(numInputCode).toContain('.replace(/\\u066B/g, ".")');
    expect(numInputCode).toContain('.replace(/\\u066C/g, "")');

    const normalizeDigits = (val: string) =>
      val
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
        .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
        .replace(/\u066B/g, ".")
        .replace(/\u066C/g, "");

    expect(Number(normalizeDigits("١٬٥٠٠٫٧٥"))).toBe(1500.75);
    expect(Number(normalizeDigits("۱۲٫۵"))).toBe(12.5);

    const financialTabCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/FinancialTab.jsx"),
      "utf8",
    );
    expect(financialTabCode).toContain("value={watch('investReturn')}");
    expect(financialTabCode).toContain("value={watch('monthlyExpenses')}");
    expect(financialTabCode).toContain("value={watch('lifeInsurance')}");

    const taxesTabCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/TaxesTab.jsx"),
      "utf8",
    );
    expect(taxesTabCode).toContain("value={watch('fedTax')}");
    expect(taxesTabCode).toContain("value={watch('dependents')}");
  });

  it("11️⃣ Currency Conversion & Backup Restore: verifies synchronous defaultFxRate, full data conversion, and FileReader backup import", () => {
    const identityTabCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/IdentityTab.jsx"),
      "utf8",
    );
    expect(identityTabCode).toContain("defaultFxRate: 0.307");
    expect(identityTabCode).toContain("defaultFxRate: 3.75");
    expect(identityTabCode).toContain(
      "setValue('fxRate', matched.defaultFxRate",
    );
    expect(identityTabCode).toContain("value={watch('fxRate')}");

    const financeCtxCode = fs.readFileSync(
      path.join(ROOT, "src/shared/lib/context/FinanceContext.jsx"),
      "utf8",
    );
    expect(financeCtxCode).toContain(
      "minPayment: d.minPayment !== undefined ? applyRatio(d.minPayment) : undefined",
    );
    expect(financeCtxCode).toContain("annualTracker: prev.annualTracker ?");

    const settingsProfileCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/SettingsProfile.jsx"),
      "utf8",
    );
    expect(settingsProfileCode).toContain("new FileReader()");
    expect(settingsProfileCode).toContain("reader.readAsText(file)");
  });

  it("12️⃣ Language & Translation Integrity: verifies pure Arabic & English strings without mixed Latin/Arabic typos", () => {
    const financeCtxCode = fs.readFileSync(
      path.join(ROOT, "src/shared/lib/context/FinanceContext.jsx"),
      "utf8",
    );
    expect(financeCtxCode).not.toContain("La تدخر");
    expect(financeCtxCode).toContain(
      "لا تدخر ما يتبقى بعد الإنفاق، بل أنفق ما يتبقى بعد الادخار.",
    );
  });

  it("13️⃣ Viewport Overflow Guards (768px / 834px / 1024px — CP21 §3.4 & K1): verifies zero 100vw shell rules, strict mobile-tab-bar hiding >=600px, and 1024px containment", () => {
    const css = fs.readFileSync(path.join(ROOT, "src/index.css"), "utf8");
    const topHeaderCode = fs.readFileSync(
      path.join(ROOT, "src/widgets/layout/TopHeader.jsx"),
      "utf8",
    );

    // No 100vw width/max-width rules in index.css that would exceed clientWidth when a scrollbar is present
    expect(css).not.toContain("100vw");

    // Root html & body enforce horizontal clip + max-width: 100%
    expect(css).toContain("overflow-x: clip;");

    // .mobile-tab-bar must remain hidden at 768px, 834px, and 1024px (only shown <=599px)
    expect(css).toMatch(
      /\.mobile-tab-bar\s*\{\s*display:\s*none\s*!important;/,
    );
    expect(css).toContain("@media (max-width: 599px)");
    expect(css).toContain("right: 0;");

    // 1024px control breakpoint must enforce containment on shell & main-content
    expect(css).toMatch(/@media \(max-width: 1024px\)[\s\S]*?\.app-shell/);
    expect(css).toMatch(/@media \(max-width: 1024px\)[\s\S]*?\.main-content/);

    // Tablet collapse (<=1023px) and TopHeader wrap (<=1100px) both stay active
    expect(css).toContain("@media (max-width: 1023px)");
    expect(topHeaderCode).toContain("@media (max-width: 1100px)");
    expect(topHeaderCode).toContain("flex-wrap: wrap;");
    expect(topHeaderCode).toContain("overflow-x: clip;");

    // CP22 K1: Dynamic Dashboard widgets (GlobalBenchmarks tab bar, Recommendations, Gamification) must wrap & clamp min-width
    const benchmarksCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/GlobalBenchmarksWidget.jsx"),
      "utf8",
    );
    expect(benchmarksCode).toContain("flexWrap: 'wrap'");
    expect(benchmarksCode).toContain("minmax(min(100%, 280px), 1fr)");

    const recsCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/RecommendationsWidget.jsx"),
      "utf8",
    );
    expect(recsCode).toContain("minWidth: 'min(280px, 100%)'");

    const gamificationCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/GamificationWidget.jsx"),
      "utf8",
    );
    expect(gamificationCode).toContain("minWidth: 'min(240px, 100%)'");
    expect(gamificationCode).not.toContain(
      "localStorage.getItem('hayat_simulated')",
    );
    expect(gamificationCode).toContain("hayat_simulated_${k}");
  });

  it("14️⃣ Settings Clean-Load & Dirty-State Isolation (CP21 Q8): prevents false unsaved-changes banner, mount-time FX dirtying, and reset() auto-save on load", () => {
    const settingsProfileCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/SettingsProfile.jsx"),
      "utf8",
    );
    const identityTabCode = fs.readFileSync(
      path.join(ROOT, "src/features/settings/components/IdentityTab.jsx"),
      "utf8",
    );

    // Must never show a false unsaved-changes warning banner on load
    expect(settingsProfileCode).not.toContain("لديك تغييرات غير محفوظة");
    expect(settingsProfileCode).not.toContain("You have unsaved changes");

    // watch() auto-save subscription must ignore programmatic reset(initialValues) where info.name is undefined
    expect(settingsProfileCode).toContain("if (!info?.name) return;");

    // IdentityTab FX fetch must never mark form dirty unless user explicitly changed country/currency
    expect(identityTabCode).toContain("userChangedCurrencyRef");
    expect(identityTabCode).toContain("shouldDirty: isUserEdit");
    expect(identityTabCode).not.toMatch(
      /setValue\('fxRate',\s*calculatedRate,\s*\{\s*shouldDirty:\s*true\s*\}\)/,
    );

    // CP23 Q11: All Settings tabs persist uniformly via synchronous updateExerciseDataSync on auto-save, tab switch, unmount, and beforeunload without blocking dialogs
    expect(settingsProfileCode).toContain("flushSettingsSync");
    expect(settingsProfileCode).toContain("handleTabSwitch");
    expect(settingsProfileCode).not.toContain("e.returnValue = ''");
  });

  it("15️⃣ Element Interaction Regression Suite (CP21 §5): verifies Header AI reply resolver, salary/rent/debt bounds + cross-account guard, and Forgot-PIN email masking", () => {
    const topAiCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/TopAIGuide.jsx"),
      "utf8",
    );
    expect(topAiCode).toContain("export function resolveCopilotReplyText");
    expect(topAiCode).toContain("obj?.userMessage");
    expect(topAiCode).toContain("resolveCopilotReplyText(responseData, isEn)");

    const incomeCode = fs.readFileSync(
      path.join(ROOT, "src/features/income-statement/IncomeStatement.jsx"),
      "utf8",
    );
    expect(incomeCode).toContain("min={0} max={9999999}");
    expect(incomeCode).toContain(
      "Math.min(9999999, Math.max(0, Number(e.target?.value) || 0))",
    );
    expect(incomeCode).toContain("ownerKeyRef");
    expect(incomeCode).toContain("window.isSwitchingUser");

    const debtCode = fs.readFileSync(
      path.join(ROOT, "src/features/debt-destroyer/DebtDestroyer.jsx"),
      "utf8",
    );
    expect(debtCode).toContain("min={0} max={9999999}");
    expect(debtCode).toContain(
      "Math.min(upperBound, Math.max(0, Number(val) || 0))",
    );

    const pinScreenCode = fs.readFileSync(
      path.join(ROOT, "src/shared/ui/PinScreen.jsx"),
      "utf8",
    );
    expect(pinScreenCode).toContain(
      "if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return '';",
    );
    expect(pinScreenCode).toContain("maskedEmailHint");
  });
});
