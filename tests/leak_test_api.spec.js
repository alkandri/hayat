import { test, expect } from '@playwright/test';

test('reproduce data leak via localStorage API', async ({ page }) => {
  // 1. Go to app to init storage
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  // 2. Set current user to 'Noura'
  await page.evaluate(() => {
    const noura = { name: 'Noura', pinLength: 4 };
    localStorage.setItem('finance_app_current_user', JSON.stringify(noura));
    // Set 38000 debt in Noura's store
    localStorage.setItem('hayat_finance_store_Noura', JSON.stringify({
      state: { debts: [{ id: 1, name: 'car', balance: 38000 }] },
      version: 0
    }));
  });

  // 3. Reload so Zustand picks it up
  await page.reload();
  await page.goto('http://localhost:3000/debt-destroyer');
  await page.waitForTimeout(500);

  // 4. Now simulate what api.register does!
  await page.evaluate(() => {
    // legacyApi.register sets current_user to BrandNewUser
    const newuser = { name: 'BrandNewUser', pinLength: 4 };
    localStorage.setItem('finance_app_current_user', JSON.stringify(newuser));
    // It DOES NOT clear old keys here
  });

  // 5. Simulate useAuthStore setting state + rehydrate
  await page.evaluate(() => {
    // In actual app, useAuthStore.setState({ debts: [] }) happens in memory.
    // Let's trigger a page reload to simulate the new user context!
  });

  await page.reload();
  await page.goto('http://localhost:3000/debt-destroyer');
  await page.waitForTimeout(1000);

  const debts = await page.evaluate(() => {
    return localStorage.getItem('hayat_finance_store_BrandNewUser');
  });
  console.log('BrandNewUser store:', debts);
  
  // Also check memory state using a window hook if possible, or just UI
  const debtInput = page.locator('input[name="balance"]');
  const count = await debtInput.count();
  const values = [];
  for (let i = 0; i < count; i++) {
    values.push(await debtInput.nth(i).inputValue());
  }

  console.log('UI Debts found for BrandNewUser:', values);
  expect(values).not.toContain('38000');
});
