import { test, expect } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";

const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "tablet-834", width: 834, height: 1194 },
  { name: "tablet-820", width: 820, height: 1180 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
];

test.describe("Hayat Live End-to-End QA Audit (TC-1.1 through TC-6.3)", () => {
  test("1. Pre-onboarding route gating (/terminal & /analytics), Security Headers & Auth Error Hygiene (TC-1.4, TC-6.1, TC-6.2, TC-6.3)", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    const bundleSecretsFound: string[] = [];
    page.on("response", async (res) => {
      const url = res.url();
      if (url.includes("/_next/static/") && url.endsWith(".js")) {
        try {
          const body = await res.text();
          if (
            /AIzaSy[0-9A-Za-z_-]{33}/.test(body) ||
            /ADMIN_ACTIVATION_KEY\s*[:=]\s*["'][^"']+["']/.test(body)
          ) {
            bundleSecretsFound.push(url);
          }
        } catch {
          // ignore cancelled static chunks
        }
      }
    });

    // TC-1.4 & TC-6.3: Direct access gating on /terminal and /analytics prior to onboarding + HTTP security headers
    for (const targetRoute of ["/terminal", "/analytics"]) {
      const response = await page.goto(`${BASE_URL}${targetRoute}`, {
        waitUntil: "networkidle",
      });
      expect(response?.status()).toBe(200);

      const headers = response?.headers() || {};
      expect(headers["content-security-policy"]).toBeTruthy();
      expect(headers["strict-transport-security"]).toContain("max-age=");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["x-content-type-options"]).toBe("nosniff");

      // Wait for client gate to normalize URL to / and mount Onboarding gate
      await expect(page.getByTestId("onboarding-auth-gate")).toBeVisible();
      await page.waitForURL((u) => u.pathname === "/", { timeout: 10_000 });
      expect(new URL(page.url()).pathname).toBe("/");
    }

    // Clear saved redirect target so next check stays on /
    await page.evaluate(() =>
      sessionStorage.removeItem("hayat_redirect_target"),
    );

    // TC-6.1: Auth error hygiene — invalid submission never leaks plaintext PINs or demo credentials
    const saveBtn = page.getByTestId("save-profile-btn");
    await expect(saveBtn).toBeVisible();
    await page.locator('input[name="firstName"]').fill("Audit");
    await page.locator('input[name="lastName"]').fill("Check");
    await page.locator('input[name="email"]').fill("invalid-email");
    await saveBtn.click();

    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toContain("pbkdf2:");
    expect(pageText).not.toContain("QaAudit!2026");
    expect(bundleSecretsFound).toEqual([]);

    await context.close();
  });

  test("2. Full Registration, Tour Hygiene, Data Isolation, Route Discovery, KWD Math, Copilot Fallback, F5 Clean Hydration & Multi-Viewport RTL (TC-1.1–TC-5.3)", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    const runtimeErrors: string[] = [];
    page.on("pageerror", (err) => runtimeErrors.push(err.message));

    await page.goto(BASE_URL, { waitUntil: "networkidle" });

    // TC-1.1: Register fresh disposable account & click "Save Profile" / "حفظ ملفي الشخصي"
    const uniqueSuffix = Date.now().toString().slice(-5);
    await page.locator('input[name="firstName"]').fill("سالم");
    await page
      .locator('input[name="lastName"]')
      .fill(`الاختباري${uniqueSuffix}`);
    await page
      .locator('input[name="email"]')
      .fill(`audit.${uniqueSuffix}@example.com`);
    const pinInput = page.locator('input[name="pin"]');
    if (await pinInput.isVisible().catch(() => false)) {
      await pinInput.fill("4829");
      // Registration now asks for the PIN twice (Batch 2 / M-04).
      const confirmInput = page.locator('input[name="pinConfirm"]');
      if (await confirmInput.isVisible().catch(() => false)) {
        await confirmInput.fill("4829");
      }
    }
    await page.getByTestId("save-profile-btn").click();

    // Wait for authenticated workspace to mount
    await expect(page.locator("#main-content")).toBeVisible({
      timeout: 15_000,
    });

    // TC-1.3: Dismiss onboarding tour if active and confirm zero leftover click-blocking backdrops
    const tourStepCounter = page.getByTestId("onboarding-tour-step-counter");
    if (
      await tourStepCounter.isVisible({ timeout: 3_000 }).catch(() => false)
    ) {
      await page.keyboard.press("Escape");
      await expect(tourStepCounter).toBeHidden();
    }
    const blockingTourDialogs = await page
      .locator("#onboarding-tour-title")
      .count();
    expect(blockingTourDialogs).toBe(0);

    // TC-3.1: Dynamically discover internal navigation routes
    const discoveredRoutes = await page.$$eval('a[href^="/"]', (anchors) =>
      Array.from(
        new Set(
          anchors
            .map((a) => a.getAttribute("href"))
            .filter((h): h is string =>
              Boolean(h && !h.startsWith("/#") && h !== "#main-content"),
            ),
        ),
      ),
    );
    expect(discoveredRoutes.length).toBeGreaterThanOrEqual(8);

    // TC-3.4: Brand-new account starts with 0 KWD across modules (zero phantom/demo records)
    await page.goto(`${BASE_URL}/debt-destroyer`, { waitUntil: "networkidle" });
    await expect(page.locator("#main-content")).toContainText(
      /0\s*(KWD|د\.ك)|متحرر من الديون|Debt Free/i,
    );

    // TC-2.4: Debt Snowball negative-amortization & zero-payment defense (10,000 KWD @ 6% APR with 0 and 40 KWD payment)
    const addDebtBtn = page.getByRole("button", {
      name: /Add Debt|إضافة التزام آخر/i,
    });
    await addDebtBtn.click();

    const balanceInput = page.getByLabel(/Balance|المتبقي/i).first();
    const rateInput = page.getByLabel(/Rate %|الفائدة %/i).first();
    const minPmtInput = page.getByLabel(/Min Pmt|القسط الأدنى/i).first();

    await balanceInput.click();
    await balanceInput.fill("10000");
    await balanceInput.blur();

    await rateInput.click();
    await rateInput.fill("6");
    await rateInput.blur();

    // Zero payment check (TC-2.4 & Focus Area 3 zero preservation)
    await minPmtInput.click();
    await minPmtInput.fill("0");
    await minPmtInput.blur();
    await expect(page.locator("#main-content")).toContainText(
      /Never|أبدًا|غير قابل للحساب|Not calculable/i,
    );

    // Sub-interest payment check (40 KWD <= 50 KWD monthly interest)
    await minPmtInput.click();
    await minPmtInput.fill("40");
    await minPmtInput.blur();
    await expect(page.locator("#main-content")).toContainText(
      /Never|أبدًا|غير قابل للحساب|Not calculable/i,
    );
    await expect(page.locator('[role="alert"]').first()).toBeVisible();

    // Valid above-interest payment (250 KWD > 50 KWD monthly interest -> 45 months)
    await minPmtInput.click();
    await minPmtInput.fill("250");
    await minPmtInput.blur();
    await expect(page.locator("#main-content")).toContainText(
      /45\s*(Months|شهر)/i,
    );

    // TC-1.2 & TC-5.3: Navigate to /settings, hard reload (F5), confirm profile persists & zero false "Unsaved Changes" banner
    await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
    await expect(page.getByTestId("save-settings-btn")).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByTestId("save-settings-btn")).toBeVisible();

    const hasFalseUnsavedBanner = await page
      .getByText(/Unsaved Changes|تعديلات غير محفوظة/i)
      .isVisible()
      .catch(() => false);
    expect(hasFalseUnsavedBanner).toBe(false);

    // TC-4.1: Direct Backend API telemetry inspection (/api/search, /api/quote, /api/fundamentals, /api/ai)
    const searchRes = await page.request.get(`${BASE_URL}/api/search?q=AAPL`);
    expect(searchRes.status()).toBe(200);
    const searchJson = await searchRes.json();
    expect(Array.isArray(searchJson.results)).toBe(true);

    const quoteRes = await page.request.get(
      `${BASE_URL}/api/quote?symbols=KFH.KW,AAPL`,
    );
    expect(quoteRes.status()).toBe(200);
    const quoteJson = await quoteRes.json();
    expect(Array.isArray(quoteJson.quotes)).toBe(true);

    const fundRes = await page.request.get(
      `${BASE_URL}/api/fundamentals?symbols=AAPL`,
    );
    expect(fundRes.status()).toBe(200);
    const fundJson = await fundRes.json();
    expect(Array.isArray(fundJson.fundamentals)).toBe(true);

    const aiRes = await page.request.post(`${BASE_URL}/api/ai`, {
      data: {
        text: "What is my current monthly savings rate?",
        userProfile: {
          name: "QA User",
          currency: "KWD",
          monthlyIncome: 2500,
          monthlyExpenses: 1750,
          monthlySavings: 750,
          savingsRate: 30,
        },
      },
    });
    expect(aiRes.status()).toBe(200);
    const aiJson = await aiRes.json();
    expect(aiJson.text).toContain("30.0%");

    // TC-4.2: Force degraded /api/ai response shape and verify userMessage renders cleanly in Copilot UI
    const degradedMsg =
      "AI Copilot service is temporarily unavailable for scheduled maintenance.";
    await page.route("**/api/ai**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          text: null,
          unavailable: true,
          userMessage: degradedMsg,
        }),
      });
    });

    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const copilotInput = page.locator("#ai-chat-input");
    await copilotInput.click();
    await copilotInput.fill("Check degraded state");
    await copilotInput.press("Enter");
    await expect(page.getByText(degradedMsg)).toBeVisible({ timeout: 10_000 });
    await page.unroute("**/api/ai**");

    // Close Copilot dropdown before viewport checks
    await page.keyboard.press("Escape");

    // TC-5.2: Keyboard Tab focus ring check
    await page.keyboard.press("Tab");
    const hasFocusedElement = await page.evaluate(() =>
      Boolean(
        document.activeElement && document.activeElement !== document.body,
      ),
    );
    expect(hasFocusedElement).toBe(true);

    // TC-5.1: Multi-viewport horizontal overflow verification across Desktop, 3 Tablet sizes, and Mobile
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      const overflowPx = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(
        overflowPx,
        `Horizontal overflow on ${vp.name} (${vp.width}px)`,
      ).toBeLessThanOrEqual(1);
    }

    expect(runtimeErrors, "Unhandled page exceptions").toEqual([]);
    await context.close();
  });
});
