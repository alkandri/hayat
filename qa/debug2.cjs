const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.click('div.hover-card-highlight:has-text("user@hayat.com")');
  await page.waitForTimeout(2000);
  await page.evaluate(() => { window.location.hash = '/what-if'; });
  await page.waitForTimeout(2500);
  const text = await page.evaluate(() => [...document.querySelectorAll('button,[role="tab"]')].map(b => b.textContent));
  console.log('Buttons:', text);
  await browser.close();
})();
