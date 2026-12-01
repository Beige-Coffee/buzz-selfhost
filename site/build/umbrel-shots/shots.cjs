// Every setup-page state at 1280 wide and 2x, full page, with the boxes of the parts worth cropping.
//   node shots.cjs <out dir> [only]    with start.sh's previews running; PLAYWRIGHT names the playwright module
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const path = require('path');
const fs = require('fs');
const OUT = process.argv[2];
const only = process.argv[3];
const ports = Object.fromEntries(fs.readFileSync(path.join(__dirname, 'ports.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ')));
const NPUB = fs.readFileSync(path.join(__dirname, 'sample-npub.txt'), 'utf8').trim();
const boxes = fs.existsSync(`${OUT}/boxes.json`) ? JSON.parse(fs.readFileSync(`${OUT}/boxes.json`, 'utf8')) : {};

const SELECTORS = {
  eyebrow: 'main > .eyebrow', h1: 'main > h1', lede: 'main > .lede', checks: '.checks', address: '.address',
  parts: 'section.part', steps: '.step', choice: '.choice:has(input:checked)', next: 'section.next', panes: '.g-panes',
  pane: '.g-pane:target, .g-pane.on', guide: '.guide', panel: '.panel', how: 'details.how[open]',
  settings: 'section.part:has(.set-card)', foot: '.foot',
};

async function boxesOf(page) {
  return page.evaluate((sel) => {
    const out = {};
    for (const [k, s] of Object.entries(sel)) {
      out[k] = [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => {
        const r = e.getBoundingClientRect();
        return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), t: (e.querySelector('h2,h3')?.textContent || e.className || '').slice(0, 40) };
      });
    }
    // the visible pane of the next steps, whichever way the page marks it
    const panes = [...document.querySelectorAll('.g-pane')].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none');
    out.visiblePanes = panes.map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; });
    const frames = [...document.querySelectorAll('.g-frame')].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none' && e.offsetHeight > 0);
    out.frames = frames.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; });
    out.page = { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight };
    return out;
  }, SELECTORS);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  // the private network's device check, as a device on the tailnet sees it: the address answers
  await ctx.route('https://buzz.tail1234.ts.net/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  const page = await ctx.newPage();
  const shot = async (name, url, act) => {
    if (only && !name.startsWith(only)) return;
    await page.goto(url);
    await page.waitForTimeout(1200);
    if (act) await act();
    await page.waitForTimeout(800);
    boxes[name] = await boxesOf(page);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    console.log('shot', name, boxes[name].page.h);
    fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
  };
  const u = (s, hash = '') => `http://127.0.0.1:${ports[s]}/${hash}`;
  await shot('login', u('login'));
  const setup = (mode) => async () => {
    await page.fill('#owner', NPUB);
    await page.locator('label.choice-head', { has: page.locator(`input[value=${mode}]`) }).click({ position: { x: 40, y: 60 } });
    if (mode === 'domain') await page.fill('#domain-base', 'yourteam.com');
    await page.waitForTimeout(300);
    const more = page.locator(`.choice-more[data-for=${mode}] details.alt summary`);
    if (await more.count()) await more.first().click();
    await page.locator('label.confirm-box').click({ position: { x: 24, y: 24 } });
    console.log('  checked:', await page.evaluate(() => [document.querySelector('input[name=mode]:checked')?.value, document.querySelector('input[name=ack]').checked]));
  };
  for (const mode of ['funnel', 'domain', 'private']) await shot(`setup-${mode}`, u('setup'), setup(mode));
  await shot('setup-owner-help', u('setup'), async () => {
    await page.fill('#owner', NPUB);
    await page.locator('details.how summary').first().click();
  });
  for (const s of ['funnel-login', 'funnel-consent', 'private-login', 'private-consent', 'domain-dns', 'domain-working']) await shot(s, u(s));
  for (const [mode, s] of [['funnel', 'funnel-live'], ['private', 'private-live'], ['domain', 'domain-live']]) {
    await shot(`${mode}-live`, u(s));
    for (const step of ['join', 'invite', 'safe', 'phone']) await shot(`${mode}-${step}`, u(s, `#${step}`));
    await shot(`${mode}-settings`, u(s), async () => {
      await page.locator('.set-card > details > summary', { hasText: 'Address' }).first().click();
    });
  }
  await shot('domain-moderation', u('domain-moderation'), async () => {
    await page.locator('.set-card > details > summary', { hasText: 'Moderation' }).first().click();
  });
  fs.writeFileSync(`${OUT}/boxes.json`, JSON.stringify(boxes, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
