const { chromium } = require('/usr/local/lib/node_modules/playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.4 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));

  const base = 'http://localhost:8787';
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero-title');
  await page.screenshot({ path: 'shots/01-home.png', fullPage: true });

  // open day 1
  await page.click('.day-card');
  await page.waitForSelector('.mat-paper, .mat-sms');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/02-read.png', fullPage: true });

  // gloss popup
  await page.click('.mat-paper .gl');
  await page.waitForSelector('.gloss-card');
  await page.screenshot({ path: 'shots/03-gloss.png' });
  await page.click('.gloss-card .btn');
  await page.waitForTimeout(200);

  // discover
  await page.getByRole('button', { name: /读完了，去抓表达/ }).click();
  await page.waitForSelector('.dp-input');
  const inputs = await page.$$('.dp-input');
  await inputs[0].fill('We arrive around 2pm, can I check in early?');
  await inputs[1].fill('Is the resort fee charged every night?');
  await page.getByRole('button', { name: /^对答案$/ }).nth(0).click();
  await page.waitForSelector('.dp-reveal');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/04-discover.png', fullPage: true });

  // write
  await page.getByRole('button', { name: /去写回复/ }).click();
  await page.waitForSelector('.wt');
  await page.fill('.wt', 'Dear Grand Mesa Hotel, I would like to confirm my reservation GM-482917. We will arrive around 2 PM. Is there any chance of an early check-in? Also, could you confirm whether the resort fee of $39 is charged per night and whether taxes are included? Thank you very much.');
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'shots/05-write.png', fullPage: true });

  // grade
  await page.getByRole('button', { name: /交给 AI 批改/ }).click();
  await page.waitForSelector('.fb-head', { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/06-feedback.png', fullPage: true });

  // complete
  await page.getByRole('button', { name: /完成今日/ }).click();
  await page.waitForSelector('.hero-title', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/07-home-done.png', fullPage: true });

  // bank
  await page.getByRole('button', { name: /表达本/ }).click();
  await page.waitForSelector('.ex-card');
  await page.screenshot({ path: 'shots/08-bank.png', fullPage: true });

  // profile
  await page.getByRole('button', { name: /档案/ }).click();
  await page.waitForSelector('.pf-card');
  await page.screenshot({ path: 'shots/09-profile.png', fullPage: true });

  console.log('ERRORS:', JSON.stringify(errors));
  await browser.close();
})().catch((e) => { console.error('SHOT_FAIL', e); process.exit(1); });
