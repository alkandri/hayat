const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.click('div.hover-card-highlight:has-text("user@hayat.com")');
  await page.waitForTimeout(2000);
  await page.goto('http://localhost:5173/#/what-if', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const text = await page.evaluate(() => [...document.querySelectorAll('button,[role="tab"]')].map(b => b.textContent));
  console.log('Buttons:', text);
  await browser.close();
})();
