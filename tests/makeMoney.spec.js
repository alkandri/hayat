import { test, expect } from '@playwright/test';

test.describe('BUG-CRASH-01: Make Money Module Reliability', () => {
  test('Page loads without white-screen crash for empty user profile', async ({ page }) => {
    // Navigate to the app and bypass login by setting an empty local storage profile
    await page.goto('/');
    
    // Inject empty financialData to simulate brand new user without investments/assets
    await page.evaluate(() => {
      localStorage.setItem('hayat_finance_data', JSON.stringify({
        settings: { firstName: 'Sara', currencySymbol: 'KWD' },
        balanceSheet: {},
        incomeStatement: {}
      }));
    });

    // Reload to apply empty local storage
    await page.reload();

    // Navigate to the Make Money page
    await page.goto('/#/make-money');

    // Wait for the main heading to ensure the page mounted successfully
    // We look for the main heading "Make Money & Invest"
    const heading = page.locator('h2', { hasText: /Make Money/i });
    
    // If the component crashed, the ErrorBoundary would show "Oops! Something went wrong."
    // Or it would be a white screen. So we expect the heading to be visible.
    await expect(heading).toBeVisible({ timeout: 5000 });

    // Ensure the ErrorBoundary fallback is NOT visible
    const errorBoundaryMsg = page.locator('text=Oops! Something went wrong.');
    await expect(errorBoundaryMsg).not.toBeVisible();
  });
});
