import { test, expect } from '@playwright/test';

test.describe('App Routes and Auth Gate', () => {
  // Test basic authentication and session persistence
  test.beforeEach(async ({ page }) => {
    // Navigate to the app root
    await page.goto('/');

    // Check if we are at the Onboarding/Auth screen by looking for a known element
    // such as a heading or a button that initiates login
    const loginHeading = page.locator('text=Hayat');
    if (await loginHeading.isVisible()) {
      // Simulate login by setting localStorage (the app uses this to verify auth)
      await page.evaluate(() => {
        const testUser = { name: 'demo', role: 'user' };
        window.localStorage.setItem('finance_app_current_user', JSON.stringify(testUser));
      });
      // Reload to apply auth state
      await page.reload();
    }
  });

  const routes = [
    { path: '/', title: 'Dashboard' },
    { path: '/income-statement', title: 'Income Statement' },
    { path: '/balance-sheet', title: 'Balance Sheet' },
    { path: '/debt-destroyer', title: 'Debt Destroyer' },
    { path: '/settings', title: 'Settings' },
    { path: '/advisors', title: 'Advisors' }
  ];

  for (const route of routes) {
    test(`should load ${route.title} module without crashing`, async ({ page }) => {
      await page.goto(route.path);
      
      // Wait for the main layout to become visible
      const mainLayout = page.locator('.screen-container');
      await expect(mainLayout).toBeVisible({ timeout: 15000 });

      // Ensure no ErrorBoundary fallback is shown
      const errorBoundary = page.locator('text=Oops! Something went wrong.');
      await expect(errorBoundary).not.toBeVisible();
      
      // Additional check for page specific content could be added here
    });
  }

  test('navigation works via sidebar links', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.screen-container')).toBeVisible();

    // Click on Income Statement in the sidebar
    // Adjust selector based on actual text
    const incomeStatementLink = page.locator('a.sidebar-nav-item', { hasText: /Income/i }).first();
    if (await incomeStatementLink.isVisible()) {
      await incomeStatementLink.click();
      
      // Verify URL changes
      await expect(page).toHaveURL(/.*\/income-statement/);
      
      // Verify no error boundary
      const errorBoundary = page.locator('text=Oops! Something went wrong.');
      await expect(errorBoundary).not.toBeVisible();
    }
  });
});
