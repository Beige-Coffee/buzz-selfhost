// Umbrel's screens at a narrower window, so they read at the guide's size: search, Install, installing, and the
// password dialog with the password blurred in the page before the screenshot, so no file ever holds it.
//   UMBREL_PASSWORD_FILE=<file> node umbrel.cjs <out dir> [width height]
// on a throwaway umbrelOS at UMBREL_URL (http://localhost:18080) with Buzz Relay not installed: it installs it.
// Its home screen shows the account's name, so it takes no screenshot there.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.UMBREL_URL || 'http://localhost:18080';
const fs = require('fs');
const OUT = process.argv[2];
const W = Number(process.argv[3] || 960), H = Number(process.argv[4] || 600);
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const pw = fs.readFileSync(process.env.UMBREL_PASSWORD_FILE, 'utf8').trim();
  await page.goto(`${BASE}/login`);
  await page.fill('input[type=password]', pw);
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => !u.toString().includes('/login'), { timeout: 30000 });
  await page.waitForTimeout(3000);
  await page.goto(`${BASE}/app-store`);
  await page.waitForTimeout(4000);
  const search = page.getByPlaceholder('Search apps');
  await search.click();
  await search.type('buzz', { delay: 80 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/n-search.png` });
  await page.goto(`${BASE}/app-store/buzz`);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${OUT}/n-app.png` });
  await page.getByRole('button', { name: /^install/i }).first().click();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/n-installing.png` });
  for (let i = 1; i <= 120; i++) {
    await page.waitForTimeout(5000);
    const txt = await page.locator('button').allInnerTexts();
    if (/^\s*open\s*$/im.test(txt.join('\n'))) { console.log('installed after', i * 5, 's'); break; }
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/n-installed.png` });
  await page.getByRole('button', { name: /^open$/i }).first().click();
  await page.waitForTimeout(2500);
  const n = await page.evaluate(() => {
    let k = 0;
    for (const i of document.querySelectorAll('[role=dialog] input, [role=alertdialog] input')) {
      if ((i.value || '').length >= 8) { i.style.filter = 'blur(7px)'; k++; }
    }
    return k;
  });
  console.log('blurred inputs:', n);
  if (n < 1) throw new Error('no password field found to blur; not taking the screenshot');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/n-password.png` });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
