const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.click('div.hover-card-highlight:has-text("تسجيل الدخول لحساب موجود")');
  await page.fill('input[type="email"]', 'user@hayat.com');
  await page.fill('input[type="password"]', 'user123');
  await page.click('button:has-text("دخول")');
  await page.waitForTimeout(2000);
  await page.evaluate(() => { window.location.hash = '/what-if'; });
  await page.waitForTimeout(3000);
  const content = await page.content();
  console.log('Has Tax Tab:', content.includes('حاسبة أثر الضريبة'));
  console.log('Buttons:', await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent)));
  await browser.close();
})();
