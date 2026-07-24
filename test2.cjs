const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('div, button')];
    const loginBtn = btns.find(b => b.textContent && b.textContent.includes('تسجيل الدخول لحساب موجود'));
    if (loginBtn) loginBtn.click();
  });
  
  await page.waitForTimeout(500);
  await page.fill('input[type="email"]', 'user@hayat.com');
  await page.fill('input[type="password"]', 'user123');
  
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const submitBtn = btns.find(b => b.textContent && b.textContent.includes('دخول'));
    if (submitBtn) submitBtn.click();
  });
  
  await page.waitForTimeout(2000);
  
  await page.evaluate(() => { window.location.hash = '/what-if'; });
  await page.waitForTimeout(3000);
  
  const content = await page.content();
  console.log('Has Tax Tab:', content.includes('حاسبة أثر الضريبة'));
  console.log('Buttons on page:', await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent?.trim())));
  
  await browser.close();
})();
