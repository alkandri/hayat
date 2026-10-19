import { test, expect } from '@playwright/test';

test('reproduce data leak', async ({ page }) => {
  // Go to app
  await page.goto('http://localhost:3000');
  
  // Wait for login or onboarding
  await page.waitForLoadState('networkidle');

  // Let's create a profile
  // Wait, if we are on lock screen, click "Switch User" if it exists, or if it's the login screen, fill it out.
  const nameInput = page.locator('input[placeholder*="Name"], input[placeholder*="الاسم"]');
  if (await nameInput.count() === 0) {
    // Maybe we are on Lock Screen?
    const logoutBtn = page.locator('button:has-text("Logout"), button:has-text("تسجيل الخروج")');
    if (await logoutBtn.count() > 0) {
      await logoutBtn.click();
    }
  }

  // Now we should be on Login/Onboarding
  await page.fill('input[placeholder*="الاسم الأول"], input[name="firstName"]', 'Brand');
  await page.fill('input[placeholder*="اسم العائلة"], input[name="lastName"]', 'NewUser');
  await page.fill('input[type="email"]', 'brandnew@test.com');
  // Need to use the PinPad for PIN. Pin is 1234
  await page.click('button:has-text("1")');
  await page.click('button:has-text("2")');
  await page.click('button:has-text("3")');
  await page.click('button:has-text("4")');
  await page.click('button[type="submit"], button:has-text("Create Profile"), button:has-text("إنشاء حساب")');
  
  // Wait for dashboard
  await page.waitForSelector('text=Dashboard', { timeout: 5000 }).catch(() => {});

  // Go to Debt Destroyer
  await page.goto('http://localhost:3000/debt-destroyer');
  
  // Add a debt
  await page.click('button:has-text("Add Debt"), button:has-text("إضافة دين")');
  await page.fill('input[name="balance"]', '38000');
  
  // Save or let it auto-save
  await page.waitForTimeout(1000);
  
  // Logout
  await page.goto('http://localhost:3000/settings');
  await page.click('button:has-text("Logout"), button:has-text("خروج")');
  // Confirm logout if alert pops up
  page.on('dialog', dialog => dialog.accept());
  await page.waitForTimeout(1000);

  // Register BrandNewUser
  await page.fill('input[placeholder*="الاسم الأول"], input[name="firstName"]', 'Brand');
  await page.fill('input[placeholder*="اسم العائلة"], input[name="lastName"]', 'NewUser2');
  await page.fill('input[type="email"]', 'brandnew2@test.com');
  // Need to use the PinPad for PIN. Pin is 1234
  await page.click('button:has-text("1")');
  await page.click('button:has-text("2")');
  await page.click('button:has-text("3")');
  await page.click('button:has-text("4")');
  await page.click('button[type="submit"], button:has-text("Create Profile"), button:has-text("إنشاء حساب")');

  await page.waitForTimeout(1000);

  // Go to Debt Destroyer
  await page.goto('http://localhost:5173/debt-destroyer');
  await page.waitForTimeout(1000);

  // Check if 38000 exists
  const debtInput = page.locator('input[name="balance"]');
  const count = await debtInput.count();
  const values = [];
  for (let i = 0; i < count; i++) {
    values.push(await debtInput.nth(i).inputValue());
  }

  console.log('Debts found for BrandNewUser:', values);
  expect(values).not.toContain('38,000');
});
