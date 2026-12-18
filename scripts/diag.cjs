const { chromium } = require('/usr/local/lib/node_modules/playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const logs = [];
  page.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
  page.on('requestfailed', (r) => logs.push('REQFAIL: ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  await page.goto('http://localhost:8787/', { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  console.log('TITLE', await page.title());
  console.log('TEXT', (await page.evaluate(() => document.body.innerText)).slice(0, 400));
  console.log('LOGS', JSON.stringify(logs.slice(0, 12)));
  await page.screenshot({ path: 'shots/00-debug.png' });
  await browser.close();
})();
