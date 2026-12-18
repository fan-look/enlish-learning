const { chromium } = require('/usr/local/lib/node_modules/playwright');

(async () => {
  const base = 'http://localhost:8787';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.4 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('.hero-title');
  console.log('chip before:', (await page.locator('.mode-chip').innerText()).trim());

  // 打开设置
  await page.click('.mode-chip');
  await page.waitForSelector('.modal');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/20-settings.png' });

  // 选本地 token
  await page.locator('.src-opt', { hasText: '（套餐）' }).click();
  await page.selectOption('.modal select', 'openai');
  await page.locator('.modal input').nth(0).fill('mock-flash');
  await page.locator('.modal input').nth(1).fill('http://localhost:9999/v1');
  await page.locator('.modal input').nth(2).fill('local-token-abc');

  // 测试连接
  await page.getByRole('button', { name: '测试连接' }).click();
  await page.waitForSelector('.modal-msg.ok', { timeout: 8000 });
  await page.screenshot({ path: 'shots/21-settings-test.png' });

  // 保存
  await page.getByRole('button', { name: '保存并应用' }).click();
  await page.waitForFunction(() => {
    const el = document.querySelector('.modal-msg.ok');
    return el && el.innerText.includes('已保存');
  }, { timeout: 8000 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'shots/22-settings-saved.png' });
  await page.getByRole('button', { name: /关闭/ }).click();
  await page.waitForTimeout(300);
  console.log('chip after:', (await page.locator('.mode-chip').innerText()).trim());

  // 走一遍 Day 1：写 → 批改（用本地 token 配置，走 mock）
  await page.click('.day-card');
  await page.waitForSelector('.mat-paper');
  await page.getByRole('button', { name: /读完了，去抓表达/ }).click();
  await page.waitForSelector('.dp-input');
  await page.getByRole('button', { name: /去写回复/ }).click();
  await page.waitForSelector('.wt');
  await page.fill('.wt', 'Dear Grand Mesa, I would like to confirm my reservation GM-482917. We will arrive around 2 PM. Is there any chance of an early check-in? Thanks.');
  await page.getByRole('button', { name: /交给 AI 批改/ }).click();
  await page.waitForSelector('.fb-head', { timeout: 15000 });
  await page.waitForTimeout(300);
  const demoNotes = await page.locator('.demo-note').count();
  const cefr = (await page.locator('.fb-cefr b').innerText()).trim();
  const items = await page.locator('.fb-item').count();
  console.log('feedback: demoNote=' + demoNotes + ' cefr=' + cefr + ' items=' + items);
  await page.screenshot({ path: 'shots/23-feedback-llm.png', fullPage: true });

  console.log('ERRORS:', JSON.stringify(errors));
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
