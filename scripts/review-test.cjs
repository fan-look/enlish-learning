const { chromium } = require('/usr/local/lib/node_modules/playwright');

(async () => {
  const base = 'http://localhost:8787';
  const st = await (await fetch(base + '/api/state')).json();
  const due = st.due;
  console.log('due before:', due.length, due.map((d) => d.id).join(','));

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.4 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /继续 Day 2/ }).click();
  await page.waitForSelector('.rv-zh');
  await page.screenshot({ path: 'shots/10-review.png', fullPage: true });

  // item 1: 正确
  await page.fill('.rv-input', due[0].en);
  await page.getByRole('button', { name: '检查' }).click();
  await page.waitForSelector('.rv-result.ok');
  await page.screenshot({ path: 'shots/11-review-ok.png' });
  await page.getByRole('button', { name: /下一个/ }).click();

  // item 2: 错误
  await page.fill('.rv-input', 'I do not know this one');
  await page.getByRole('button', { name: '检查' }).click();
  await page.waitForSelector('.rv-result.no');
  await page.screenshot({ path: 'shots/12-review-no.png' });
  await page.getByRole('button', { name: /下一个/ }).click();

  // 其余全部答对
  for (let i = 2; i < due.length; i++) {
    await page.waitForSelector('.rv-zh');
    await page.fill('.rv-input', due[i].en);
    await page.getByRole('button', { name: '检查' }).click();
    await page.waitForSelector('.rv-result.ok');
    await page.getByRole('button', { name: /下一个|完成复习/ }).click();
  }
  await page.waitForSelector('.mat-sms', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'shots/13-day2-read.png', fullPage: true });

  const after = await (await fetch(base + '/api/state')).json();
  console.log('due after:', after.due.length);
  console.log('stages:', after.state.expressions.map((e) => e.id + ':' + e.stage + '@' + e.due).join(' '));
  console.log('reviews:', JSON.stringify(after.state.reviews));
  console.log('vocab:', after.state.skills.vocab, 'ERRORS:', JSON.stringify(errors));
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
