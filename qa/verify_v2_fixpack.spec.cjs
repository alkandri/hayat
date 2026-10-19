const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:3000';

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const report = {};
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().substring(0, 150)); });
  page.on('pageerror', e => errors.push('PAGEERR:' + e.message.substring(0, 150)));
  page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url().substring(0, 100)}`); });

  const login = async () => {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.click('div.hover-card-highlight:has-text("user@hayat.com")');
    await page.waitForTimeout(2500);
    await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent?.includes('تخطي'))?.click(); });
    await page.waitForTimeout(1000);
    await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent?.includes('بدء رحلتي الحقيقية'))?.click(); });
    await page.waitForTimeout(1500);
  };

  // ═══ T0: GUEST — lock overlay must NEVER appear pre-auth ═══
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { window.location.hash = '/terminal'; });
  await page.waitForTimeout(2000);
  report.T0_guestNoLock = {
    lockVisible: await page.evaluate(() =>
      !!document.querySelector('[role="dialog"][aria-label*="قفل"]') ||
      /أدخل رمز قفل الجلسة/.test(document.body.textContent || '')),
  };
  report.T0_guestNoLock.pass = !report.T0_guestNoLock.lockVisible;

  await login();

  // ═══ T1: APIs — quote (with bare KW symbol + Arabic-name resolution), fundamentals, news ═══
  for (const [name, url, check] of [
    ['quote_kw_bare', '/api/quote?symbols=KFH,NBK,AAPL', j => j.quotes?.some(q => q.symbol === 'KFH.KW' && q.price > 0)],
    ['quote_index',   '/api/quote?symbols=%5EKWSE',       j => j.quotes?.some(q => q.symbol === '^KWSE' && q.synthetic === true)],
    ['fundamentals',  '/api/fundamentals?symbols=AAPL',   j => j.fundamentals?.[0]?.dividendYieldPct !== undefined],
    ['news',          '/api/news?symbol=AAPL',            j => Array.isArray(j.news)],
  ]) {
    try {
      const r = await page.request.get(BASE + url);
      const j = r.status() === 200 ? await r.json() : null;
      report['T1_' + name] = { status: r.status(), pass: r.status() === 200 && !!(j && check(j)) };
    } catch (e) { report['T1_' + name] = { pass: false, err: e.message.substring(0, 80) }; }
  }

  // ═══ T2: Terminal — NO fallback banner at all ═══
  await page.evaluate(() => { window.location.hash = '/terminal'; });
  await page.waitForTimeout(4000);
  const banner = await page.evaluate(() => (document.body.textContent || '').match(/لا يوجد سعر مباشر لـ:[^.]{0,80}/)?.[0] ?? null);
  report.T2_noBanner = { banner, pass: banner === null };

  // ═══ T3: Advanced valuation — header tools hidden ═══
  await page.evaluate(() => { window.location.hash = '/advanced-valuation'; });
  await page.waitForTimeout(2500);
  report.T3_headerClean = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    // Check local duplicated buttons are gone:
    const localTour = btns.some(b => b.textContent?.trim() === 'ابدأ الجولة'); // Must be gone
    // Check global tools are visible:
    const globalLang = btns.some(b => /^(English|العربية)$/i.test(b.textContent?.trim() || ''));
    const globalTheme = !!document.querySelector('[aria-label="Toggle Theme"], [aria-label="تبديل المظهر"]');
    // We pass if local duplicates are gone but global are present:
    return { tour: localTour, lang: !globalLang, theme: !globalTheme, pass: !localTour && globalLang && globalTheme };
  });

  // ═══ T4: Tax calculator tab in /what-if + formula spot-check ═══
  await page.evaluate(() => { window.location.hash = '/what-if'; });
  await page.waitForTimeout(2500);
  const taxTab = await page.evaluate(() => {
    const t = [...document.querySelectorAll('button,[role="tab"]')].find(b => b.textContent?.includes('حاسبة أثر الضريبة'));
    if (t) { t.click(); return true; } return false;
  });
  await page.waitForTimeout(1200);
  report.T4_taxCalc = { tabFound: taxTab };
  if (taxTab) {
    // enter reference params and check wasted wealth magnitude
    await page.evaluate(() => {
      const set = (el, v) => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const ins = [...document.querySelectorAll('input[type="number"]')].filter(e => !e.disabled);
      if (ins.length >= 4) { set(ins[0], 16000); set(ins[1], 12.5); set(ins[2], 5); set(ins[3], 30); }
    });
    await page.waitForTimeout(800);
    const wastedStr = await page.evaluate(() => {
      const txt = document.body.textContent || '';
      const match = txt.match(/الثروة المهدرة[^\d٠-٩]*?(?:\([\d.٠-٩٪%]+\)[^\d٠-٩]*?)?([\d,٬٠-٩]{4,})/);
      return match ? match[1] : null;
    });
    if (wastedStr) {
      const arabicToEng = (str) => str.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      const wasted = parseInt(arabicToEng(wastedStr).replace(/[^\d]/g, ''), 10);
      report.T4_taxCalc.wastedWealth = wasted;
      report.T4_taxCalc.pass = !isNaN(wasted) && wasted > 400000; // must reflect compounding drag (~486k), not ~213k
    } else report.T4_taxCalc.pass = false;
  } else report.T4_taxCalc.pass = false;

  // ═══ T5: Assessment — early-finish must react; full run must reach results ═══
  await page.evaluate(() => { window.location.hash = '/self-assessment'; });
  await page.waitForTimeout(2000);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => /(إعادة الاختبار|ابدأ التقييم)/.test(b.textContent || ''))?.click(); });
  await page.waitForTimeout(1500);
  // answer Q1 then early-finish
  await page.evaluate(() => { [...document.querySelectorAll('button.glass-panel')].filter(b => !b.disabled)[0]?.click(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent?.includes('تأكيد الإجابة') && !b.disabled)?.click(); });
  await page.waitForTimeout(400);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent?.includes('إنهاء الاختبار'))?.click(); });
  await page.waitForTimeout(800);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => /نعم/.test(b.textContent || '') && !b.disabled)?.click(); });
  await page.waitForTimeout(3000);
  report.T5_earlyFinish = await page.evaluate(() => {
    const t = document.body.textContent || '';
    const reacted = /درجتك الإجمالية|نتيجة جزئية|أجب على سؤال|الإجابة على سؤال/.test(t);
    const deadModal = /السؤال 1 من 20/.test(t) && !reacted;
    return { reacted, deadModal, pass: !deadModal };
  });

  // full run
  await page.evaluate(() => { window.location.hash = '/'; });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.location.hash = '/self-assessment'; });
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const retakeBtn = [...document.querySelectorAll('button')].find(b => /إعادة الاختبار/.test(b.textContent || ''));
    if (retakeBtn) retakeBtn.click();
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const startBtn = [...document.querySelectorAll('button')].find(b => /ابدأ التقييم/.test(b.textContent || ''));
    if (startBtn) startBtn.click();
  });
  await page.waitForTimeout(1500);
  for (let q = 0; q < 20; q++) {
    await page.evaluate(() => { [...document.querySelectorAll('button.glass-panel')].filter(b => !b.disabled)[0]?.click(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => b.textContent?.includes('تأكيد الإجابة') && !b.disabled)?.click(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => /(التالي|إنهاء الاختبار)/.test(b.textContent || '') && !b.disabled)?.click(); });
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(500);
  await page.evaluate(() => { [...document.querySelectorAll('button')].find(b => /نعم/.test(b.textContent || '') && !b.disabled)?.click(); });
  await page.waitForTimeout(3500);
  report.T5_fullRun = await page.evaluate(() => {
    const t = document.body.textContent || '';
    return {
      score: /درجتك الإجمالية/.test(t),
      breakdown: /تحليل الأداء حسب الأقسام/.test(t),
      noNaN: !/NaN|undefined/.test(t),
      pass: /درجتك الإجمالية/.test(t) && /تحليل الأداء حسب الأقسام/.test(t) && !/NaN/.test(t),
    };
  });

  // ═══ T6: Lock opt-in default — no lock without explicit enable ═══
  report.T6_lockDefault = await page.evaluate(() => {
    const prefsRaw = localStorage.getItem('hayat_lock_prefs:user@hayat.com');
    const prefs = prefsRaw ? JSON.parse(prefsRaw) : null;
    const lockFlagSet = sessionStorage.getItem('hayat_lock_state') === '1';
    return { enabledByDefault: prefs?.enabled === true && !prefsRaw, lockFlagSet, pass: !lockFlagSet };
  });

  report.consoleAndHttpErrors = errors.slice(0, 10);
  const fails = Object.entries(report).filter(([k, v]) => v && v.pass === false).map(([k]) => k);
  report.SUMMARY = fails.length === 0 ? '✅ ALL PASS' : `❌ FAILED: ${fails.join(', ')}`;
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
})();
