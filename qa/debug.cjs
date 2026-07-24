const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:5173');
  await page.click('div.hover-card-highlight:has-text("الدخول كضيف")');
  await page.waitForTimeout(2000);
  await page.evaluate(() => { window.location.hash = '/what-if'; });
  await page.waitForTimeout(2500);
  const text = await page.evaluate(() => document.body.textContent);
  console.log('Includes tab?', text.includes('حاسبة أثر الضريبة'));
  await page.screenshot({ path: 'whatif.png' });
  await browser.close();
})();
