import { test, expect } from '@playwright/test';

test.describe('Navigation Smoke Test', () => {
  test('should navigate using Next.js Link without full page reloads', async ({ page }) => {
    // Navigate to the app root
    await page.goto('/');

    // Wait for hydration and auth load
    // Assuming the app has a global loader while auth finishes
    await page.waitForSelector('.app-container, .screen-container');
    
    // Check if we need to bypass onboarding demo user
    const onboardDemo = page.getByRole('button', { name: /مستخدم تجريبي|Demo User/i });
    if (await onboardDemo.isVisible()) {
      await onboardDemo.click();
      await page.waitForLoadState('networkidle');
    }

    // Set a global variable to detect if a full page reload happens
    await page.evaluate(() => {
      window.__RELOADED = false;
      window.addEventListener('beforeunload', () => {
        window.__RELOADED = true;
      });
    });

    // Find and click the 'Analytics' / 'Save' link in the sidebar or mobile footer
    // Next.js Link should perform SPA navigation
    const analyticsLink = page.locator('a[href="/analytics"]').first();
    await expect(analyticsLink).toBeVisible();
    await analyticsLink.click();

    // Verify URL changed
    await expect(page).toHaveURL(/\/analytics/);

    // Verify full page reload did NOT happen
    const reloaded = await page.evaluate(() => window.__RELOADED);
    expect(reloaded).toBe(false);

    // Find and click 'Settings' link
    const settingsLink = page.locator('a[href="/settings"]').first();
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();

    // Verify URL changed
    await expect(page).toHaveURL(/\/settings/);
    
    // Verify full page reload did NOT happen
    const reloadedAgain = await page.evaluate(() => window.__RELOADED);
    expect(reloadedAgain).toBe(false);
  });
});
