// Screenshots of the palette for review (not a test): node e2e/shots.mjs <out dir>, with e2e/serve.mjs running on 4390.
import { chromium } from '@playwright/test';

const out = process.argv[2] || 'shots';
const base = process.env.KP_BASE || 'http://127.0.0.1:4390';
const only = process.env.KP_ONLY ? new RegExp(process.env.KP_ONLY) : null;
const browser = await chromium.launch();
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function scene(name, opts, fn) {
  if (only && !only.test(name)) return;
  const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`${name}: page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') console.error(`${name}: console: ${m.text()}`); });
  try {
    await fn(page);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(`${name}.png`);
  } catch (e) {
    console.error(`${name}: ${e.message}`);
    await page.screenshot({ path: `${out}/${name}-FAILED.png` }).catch(() => {});
  }
  await ctx.close();
}
const ready = async (page) => { await page.waitForFunction(() => !!window.kilnPalette); };
const openPalette = async (page, how = 'key') => {
  await ready(page);
  if (how === 'key') await page.keyboard.press('Control+k');
  else await page.locator('[data-kiln-palette]').first().click();
  await page.locator('kiln-palette').locator('dialog[open]').waitFor();
};
const idle = async (page) => {
  await page.waitForFunction(() => {
    const r = document.querySelector('kiln-palette')?.shadowRoot;
    return r && r.querySelector('.kp-spin')?.hidden !== false;
  }, null, { timeout: 15000 });
  await page.waitForTimeout(400);
};
const type = async (page, text) => { await page.keyboard.type(text, { delay: 12 }); await page.waitForTimeout(250); };
const light = (page) => page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.dataset.theme = 'light'; }); });

for (const [mode, opts] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
  for (const theme of ['dark', 'light']) {
    const tag = `${mode}-${theme}`;
    const prep = async (page, url) => { if (theme === 'light') await light(page); await page.goto(base + url); };
    await scene(`${tag}-01-empty`, opts, async (page) => {
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
    });
    await scene(`${tag}-02-search`, opts, async (page) => {
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'loot');
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(200);
    });
    await scene(`${tag}-03-question`, opts, async (page) => {
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'how do I add a new item with a recipe');
    });
    await scene(`${tag}-04-chat-streaming`, opts, async (page) => {
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'How do I add a new item with a recipe?');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => (document.querySelector('kiln-palette')?.shadowRoot?.querySelector('.kp-md')?.textContent?.length ?? 0) > 420, null, { timeout: 20000 });
    });
    await scene(`${tag}-05-chat-answer`, opts, async (page) => {
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'How do I add a new item with a recipe?');
      await page.keyboard.press('Enter');
      await page.locator('kiln-palette').locator('.kp-sources').waitFor({ timeout: 30000 });
      await page.waitForTimeout(300);
    });
    await scene(`${tag}-06-limit`, opts, async (page) => {
      await page.route('**/kiln/ai/chat', (route) => route.request().method() === 'POST'
        ? route.fulfill({ status: 429, contentType: 'application/json', headers: { 'retry-after': '3600' }, body: JSON.stringify({ error: 'limit', message: "You've asked all the questions you can today. Search still works, and Kiln AI is back after midnight UTC.", resets: '2026-12-11T00:00:00.000Z', left: 0 }) })
        : route.continue());
      await prep(page, '/kiln/wiki/first-mod');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'Can I run a Kiln server in Docker?');
      await page.keyboard.press('Enter');
      await page.locator('kiln-palette').locator('.kp-alert').waitFor();
    });
    await scene(`${tag}-07-api-search`, opts, async (page) => {
      await prep(page, '/kiln/api/api/Kiln.Build.html');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
      await type(page, 'blockat');
    });
    await scene(`${tag}-08-api-empty`, opts, async (page) => {
      await prep(page, '/kiln/api/api/Kiln.Build.html');
      await openPalette(page, mode === 'mobile' ? 'click' : 'key');
      await idle(page);
    });
  }
}
await scene('desktop-dark-00-header-wiki', DESKTOP, async (page) => { await page.goto(`${base}/kiln/wiki/first-mod`); await ready(page); await page.locator('[data-kiln-palette]').hover(); });
await scene('desktop-dark-00-header-api', DESKTOP, async (page) => { await page.goto(`${base}/kiln/api/api/Kiln.Build.html`); await ready(page); });
await scene('mobile-dark-00-header-wiki', MOBILE, async (page) => { await page.goto(`${base}/kiln/wiki/first-mod`); await ready(page); });
await browser.close();
