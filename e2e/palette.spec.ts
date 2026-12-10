// The command palette in a real browser, on the built wiki and a local DocFX build of the API reference. Kiln AI runs
// the real server code (server/docs-chat.mjs) against a mocked OpenRouter: see e2e/serve.mjs.
import { expect, test, type Page } from '@playwright/test';

// the site has no @types/node; Playwright runs this in Node
declare const process: { env: Record<string, string | undefined> };

const API = !!process.env.KP_API_SITE;
const pal = (page: Page) => page.locator('kiln-palette');
const dialog = (page: Page) => pal(page).locator('dialog');
const input = (page: Page) => pal(page).locator('.kp-input');
const rows = (page: Page) => pal(page).locator('.kp-row');
const active = (page: Page) => pal(page).locator('.kp-row[aria-selected="true"]');
const ta = (page: Page) => pal(page).locator('.kp-ta');

/** Each test is its own visitor (its own daily quota on the test server). */
async function visit(page: Page, url = '/kiln/wiki/first-mod') {
  await page.setExtraHTTPHeaders({ 'x-test-ip': `203.0.113.${1 + Math.floor(Math.random() * 250)}` });
  await page.goto(url);
  await page.waitForFunction(() => !!(window as unknown as { kilnPalette?: unknown }).kilnPalette);
}
async function open(page: Page) {
  await page.locator('[data-kiln-palette]').first().click();
  await expect(dialog(page)).toHaveAttribute('open', '');
  await expect(input(page)).toBeFocused();
}
/** Type and wait until the indexes the query needs are in. */
async function search(page: Page, text: string) {
  await input(page).fill(text);
  await expect(pal(page).locator('.kp-bar .kp-spin')).toBeHidden();
  await expect(pal(page).locator('.kp-skel')).toHaveCount(0);
}
async function askFromSearch(page: Page, question: string) {
  await search(page, question);
  await expect(rows(page).first()).toContainText('Ask Kiln AI');
  await input(page).press('Enter');
  await expect(pal(page).locator('.kp-chat-view')).toBeVisible();
}

test('opens from Ctrl+K, / and the header button; Esc closes it and focus goes back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard shortcuts');
  await visit(page);
  await page.keyboard.press('ControlOrMeta+k');
  await expect(dialog(page)).toHaveAttribute('open', '');
  await expect(input(page)).toBeFocused();
  // a modal dialog: the page behind is inert and does not scroll
  expect(await page.evaluate(() => !!document.querySelector('kiln-palette')?.shadowRoot?.querySelector('dialog:modal'))).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(dialog(page)).not.toHaveAttribute('open', '');

  await page.keyboard.press('/');
  await expect(dialog(page)).toHaveAttribute('open', '');
  await expect(input(page)).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).not.toHaveAttribute('open', '');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');

  const trigger = page.locator('[data-kiln-palette]').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('a combobox and listbox: suggestions when empty, results as you type, arrows, Tab between groups, Enter opens', async ({ page }) => {
  await visit(page);
  await open(page);
  await expect(input(page)).toHaveAttribute('role', 'combobox');
  await expect(pal(page).locator('#kp-list')).toHaveAttribute('role', 'listbox');
  await expect(pal(page).locator('.kp-glabel').first()).toHaveText(/For this page/i);
  await expect(pal(page).locator('.kp-glabel', { hasText: /Ask Kiln AI/i })).toBeVisible();

  await search(page, 'docker');
  await expect(active(page)).toContainText('Docker');
  await expect(active(page).locator('mark').first()).toHaveText(/docker/i);
  const first = await active(page).getAttribute('id');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', first!);
  await input(page).press('ArrowDown');
  await expect(input(page)).not.toHaveAttribute('aria-activedescendant', first!);
  await input(page).press('ArrowUp');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', first!);
  // Tab: the first entry of the next group
  const groupOf = () => active(page).evaluate((el) => el.closest('[role="group"]')?.querySelector('.kp-glabel')?.textContent ?? '');
  const g0 = await groupOf();
  await input(page).press('Tab');
  expect(await groupOf()).not.toBe(g0);
  await expect(input(page)).toBeFocused();
  await input(page).press('Shift+Tab');
  expect(await groupOf()).toBe(g0);

  await input(page).press('Enter');
  await expect(page).toHaveURL(/\/kiln\/wiki\/docker/);
  // and it is a recent one next time
  await page.waitForFunction(() => !!(window as unknown as { kilnPalette?: unknown }).kilnPalette);
  await open(page);
  await expect(pal(page).locator('.kp-glabel', { hasText: 'Recent' })).toBeVisible();
  await expect(rows(page).filter({ hasText: 'Docker' }).first()).toBeVisible();
});

test('Ctrl+Enter opens the result in a new tab and keeps the palette', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'keyboard shortcuts');
  await visit(page);
  await open(page);
  await search(page, 'install kiln');
  const [tab] = await Promise.all([context.waitForEvent('page'), input(page).press('ControlOrMeta+Enter')]);
  await tab.waitForLoadState();
  expect(tab.url()).toMatch(/\/kiln\/wiki\/install/);
  await expect(dialog(page)).toHaveAttribute('open', '');
});

test('typos and prefixes still find the page', async ({ page }) => {
  await visit(page);
  await open(page);
  await search(page, 'dokcer');
  await expect(rows(page).first()).toContainText('Docker');
  await search(page, 'permis');
  await expect(rows(page).first()).toContainText('Permissions');
});

test('a command: copy the template install command', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'clipboard permission');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await visit(page);
  await open(page);
  await search(page, 'template install');
  await expect(active(page)).toContainText('Copy the template install command');
  await input(page).press('Enter');
  await expect(pal(page).locator('.kp-toast')).toContainText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^dotnet new install Kiln\.Templates::\S+ --add-source https:\/\/frostdev\.io\/kiln\/downloads\//);
});

test('a question puts Kiln AI first and streams a grounded answer with sources, follow-ups and a saved chat', async ({ page, context, isMobile }) => {
  if (!isMobile) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await visit(page);
  await open(page);
  await askFromSearch(page, 'How do I add a new item with a recipe?');
  const log = pal(page).locator('.kp-log');
  await expect(log.locator('.kp-ask')).toContainText('How do I add a new item with a recipe?');
  await expect(log.locator('.kp-sources')).toBeVisible({ timeout: 20_000 });
  // citations and source cards link to this site; a link elsewhere is dropped to plain text
  await expect(log.locator('.kp-cite').first()).toHaveAttribute('href', /^\/kiln\//);
  for (const href of await log.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) expect(href).toMatch(/^(\/kiln\/|#)/);
  await expect(log.locator('.kp-unlinked')).toHaveCount(1);
  await expect(log.locator('.kp-card').first()).toHaveAttribute('href', /^\/kiln\//);
  await expect(log.locator('.kp-code pre')).toContainText('"recipes"');
  await expect(pal(page).locator('.kp-left')).toHaveText(/^\d+ of \d+ questions left today$/);
  // the footer names the model the server says answers; no model picker for a visitor (only HQ's owner gets one)
  await expect(pal(page).locator('.kp-model-line')).toHaveText('Kiln AI uses GLM-5.3 Flash from Z.ai via OpenRouter.');
  await expect(pal(page).locator('.kp-model')).toBeHidden();
  if (!isMobile) {
    await log.locator('[data-copy-code]').first().click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('"format": 1');
  }

  await ta(page).fill('And where do the texts go?');
  await ta(page).press('Enter');
  await expect(log.locator('.kp-turn')).toHaveCount(2);
  await expect(log.locator('.kp-turn').nth(1).locator('.kp-a-tools')).toBeVisible({ timeout: 20_000 });

  // Esc: back to search, then closed; the chat survives a reload (this tab only)
  await page.keyboard.press('Escape');
  await expect(input(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).not.toHaveAttribute('open', '');
  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as { kilnPalette?: unknown }).kilnPalette);
  await open(page);
  await expect(active(page)).toContainText('Continue your Kiln AI chat');
  await input(page).press('Enter');
  await expect(log.locator('.kp-turn')).toHaveCount(2);
  await pal(page).locator('[data-new]').click();
  await expect(log.locator('.kp-turn')).toHaveCount(0);
  await expect(log.locator('.kp-hello')).toBeVisible();
});

test('Stop ends an answer and keeps what came', async ({ page }) => {
  await visit(page);
  await open(page);
  await askFromSearch(page, 'Explain the server tick slowly, please');
  const stop = pal(page).locator('.kp-stop');
  await expect(stop).toBeVisible();
  await expect(pal(page).locator('.kp-md')).not.toBeEmpty({ timeout: 10_000 });
  await stop.click();
  await expect(stop).toBeHidden();
  await expect(pal(page).locator('.kp-turn p.kp-a-tools')).toHaveText('Stopped.');
  await expect(ta(page)).toBeFocused();
});

test('the daily limit: a kind message, the reset time and a closed composer', async ({ page }) => {
  await page.route('**/kiln/ai/chat', (route) => (route.request().method() === 'POST'
    ? route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'limit', message: "You've asked all the questions you can today.", resets: '2030-01-01T00:00:00.000Z' }) })
    : route.continue()));
  await visit(page);
  await open(page);
  await askFromSearch(page, 'Can I run a Kiln server in Docker?');
  const alert = pal(page).locator('.kp-alert');
  await expect(alert).toContainText("That's all the questions for today");
  await expect(alert).toContainText('your time');
  await expect(ta(page)).toBeDisabled();
  await expect(ta(page)).toHaveAttribute('placeholder', /No questions left today/);
  await expect(pal(page).locator('.kp-left')).toHaveText(/^0 of \d+ questions left today$/);
  await alert.locator('[data-back-search]').click();
  await expect(input(page)).toBeFocused();
});

test('the palette follows the site theme', async ({ page }) => {
  await visit(page);
  await open(page);
  await expect(pal(page).locator('.kp-theme')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  await open(page);
  await expect(pal(page).locator('.kp-theme')).toHaveAttribute('data-theme', 'light');
});

test('on a phone it is a full-screen sheet', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await visit(page);
  await open(page);
  const vp = page.viewportSize()!;
  const box = (await pal(page).locator('.kp-panel').boundingBox())!;
  expect(Math.round(box.width)).toBe(vp.width);
  expect(Math.round(box.height)).toBeGreaterThanOrEqual(vp.height - 1);
  await search(page, 'run a server');
  await rows(page).filter({ hasText: 'Run a server' }).first().tap();
  await expect(page).toHaveURL(/\/kiln\/wiki\/servers/);
});

test.describe('the API reference', () => {
  test.skip(!API, 'set KP_API_SITE to a local DocFX build');

  test('loads the same palette, with its own button, suggestions for the page and exact member links', async ({ page, isMobile }) => {
    await visit(page, '/kiln/api/api/Kiln.Build.html');
    await expect(page.locator('.kiln-search-trigger')).toBeVisible();
    await open(page);
    await expect(pal(page).locator('.kp-glabel').first()).toHaveText(/In the wiki/i);
    await expect(rows(page).first()).toContainText('Big edits');
    // the preview (desktop only) names the wiki once: "Wiki · Gameplay"
    if (!isMobile) await expect(pal(page).locator('.kp-pv-kind')).toHaveText(/^Wiki · [^·]+$/);
    await search(page, 'Build.BlockAt');
    await expect(active(page)).toContainText('BlockAt');
    await input(page).press('Enter');
    await expect(page).toHaveURL(/Kiln\.Build\.html#Kiln_Build_BlockAt_$/);
    await expect(page.locator('[id="Kiln_Build_BlockAt_"]')).toHaveCount(1);
  });

  test('the reference\'s own search box hands off to the palette', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the sidebar search box is in the off-canvas menu on phones');
    await visit(page, '/kiln/api/api/Kiln.Build.html');
    await page.locator('#search-query').click();
    await expect(dialog(page)).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(page.locator('#search-query')).toBeFocused();
    await page.keyboard.type('g');
    await expect(dialog(page)).toHaveAttribute('open', '');
    await expect(input(page)).toHaveValue('g');
    await page.keyboard.type('etblock');
    await expect(input(page)).toHaveValue('getblock');
  });

  test('?q= opens the palette with the query', async ({ page }) => {
    await visit(page, '/kiln/api/index.html?q=blockat');
    await expect(dialog(page)).toHaveAttribute('open', '');
    await expect(input(page)).toHaveValue('blockat');
    await expect(rows(page).first()).toContainText('BlockAt');
  });
});
