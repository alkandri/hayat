import { test, expect } from '@playwright/test';

// Data isolation: a debt one new account enters must not appear for the next new account on the same
// browser. Uses the real registration form (first name, last name, e-mail, PIN and its confirmation);
// there is no keypad on that form.
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
// Test-only PIN for the two throwaway accounts this spec creates (accepted by the weak-PIN policy).
const PIN = '4829';
const BALANCE = /^(Balance|المتبقي)$/;

async function register(page, first, last, email) {
  const signUp = page.getByRole('button', { name: /^(SIGN UP|إنشاء حساب)$/ });
  if (await signUp.isVisible().catch(() => false)) await signUp.click();
  await page.locator('input[name="firstName"]').fill(first);
  await page.locator('input[name="lastName"]').fill(last);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="pin"]').fill(PIN);
  await page.locator('input[name="pinConfirm"]').fill(PIN);
  await page.getByTestId('save-profile-btn').click();
  await expect(page.locator('#main-content')).toBeVisible({ timeout: 15_000 });
}

const balances = async (page) => {
  const inputs = page.getByLabel(BALANCE);
  const out = [];
  for (let i = 0; i < (await inputs.count()); i++) out.push(await inputs.nth(i).inputValue());
  return out;
};

test('a debt entered by one new account does not leak to the next new account', async ({ page }) => {
  const run = Date.now().toString().slice(-6);
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  // Account A adds a 38,000 debt.
  await register(page, 'Brand', `NewUser${run}`, `brandnew.${run}@example.com`);
  await page.goto(`${BASE_URL}/debt-destroyer`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Add Debt|إضافة التزام آخر/ }).click();
  const balanceA = page.getByLabel(BALANCE).last();
  await balanceA.fill('38000');
  await balanceA.press('Tab');
  await page.waitForTimeout(1500); // let the save land
  expect((await balances(page)).map((v) => v.replace(/\D/g, '')), 'account A sees its own debt').toContain('38000');

  // Sign out, then account B registers on the same browser.
  await page.getByRole('button', { name: /^(Logout|تسجيل الخروج)$/ }).first().click();
  await expect(page.locator('input[name="firstName"], [data-testid="manual-login-btn"]').first()).toBeVisible({ timeout: 15_000 });
  await register(page, 'Brand', `NewUserB${run}`, `brandnew2.${run}@example.com`);
  await page.goto(`${BASE_URL}/debt-destroyer`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const seenByB = (await balances(page)).map((v) => v.replace(/\D/g, ''));
  console.log('Debt balances shown to account B:', seenByB);
  expect(seenByB).not.toContain('38000');
});
