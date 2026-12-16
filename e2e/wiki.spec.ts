import { expect, test, type Page } from '@playwright/test';

declare const process: { env: Record<string, string | undefined> };
const home = '/kiln/wiki';
const visiblePath = '.itinerary:visible';
const phone = { width: 390, height: 844 };

async function fits(page: Page) {
  const overflow = await page.evaluate(() => Array.from(document.querySelectorAll('body,main,.prose,.guide,dialog[open],.head,.phonebar'))
    .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName));
  expect(overflow).toEqual([]);
}

test.describe('static HTML', () => {
  test.use({ javaScriptEnabled: false });
  test('choose a path, read it and browse all topics with no JavaScript', async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto(home);
    await expect(page.locator('.chooser h1')).toBeInViewport();
    await expect(page.locator('.itinerary')).toHaveCount(4);
    await expect(page.locator('.steps a')).toHaveCount(23);
    await expect(page.locator('#wiki-topics a[href*="/topics/"]')).toHaveCount(8);
    await page.getByRole('link', { name: 'I play with mods' }).click();
    await expect(page.locator('.choiceScene')).toBeHidden();
    await expect(page.locator(visiblePath + ' .first')).toContainText('Install Kiln');
    await fits(page);
    await page.locator(visiblePath + ' .first').click();
    await expect(page.locator('article h1')).toHaveText('Install Kiln');
    await expect(page.locator('.prose h2').first()).toBeVisible();
    await page.getByRole('link', { name: 'Browse topics' }).click();
    await page.locator('#wiki-modding a').click();
    await page.locator('main').getByRole('link', { name: 'Hooks', exact: true }).click();
    await expect(page.locator('article h1')).toHaveText('Hooks and patches');
    await page.locator('summary').click();
    await page.locator('.sections a[href="#detours"]').click();
    await expect(page.locator('#detours')).toBeInViewport();
    await fits(page);
  });
});

test('a shared page follows the chosen sequence across Back, Forward and reload', async ({ page }) => {
  await page.goto(home);
  await page.locator('[data-path=play]').click();
  await page.locator(visiblePath + ' a[href="#/packs"]').click();
  await page.locator(visiblePath + ' .step').nth(1).click();
  await expect(page.locator('article .follow:visible')).toHaveAttribute('href', '/kiln/wiki/crucible-share?path=packs');
  await page.goBack();
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I make modpacks');
  await page.goBack();
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I play with mods');
  await page.goForward();
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I make modpacks');
  await page.goForward();
  await expect(page.locator('article .toPath:visible')).toContainText('2 of 5');
  await page.goto(home);
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I make modpacks');
  await page.locator('.allPaths:visible').click();
  await page.goto(home);
  await expect(page.locator('.chooser')).toBeVisible();
});

test('a shared fragment works with storage blocked and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error('disabled'); } }));
  await page.goto(home + '#/host');
  await expect(page.locator(visiblePath + ' .first')).toContainText('Kiln on a dedicated server');
  await page.locator(visiblePath + ' a[href="#/make"]').click();
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I make mods');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.locator('.showAll:visible').click();
  await expect(page.locator('.allGroup')).toHaveCount(5);
});

test('phone topic menu, section jumps, progress and chapter navigation', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto(home);
  await page.locator('.menu').click();
  await expect(page.locator('.choose')).toHaveCount(8);
  await page.locator('.choose[data-group=players]').click();
  await page.locator('.back:visible').click();
  await page.locator('.choose[data-group=modding]').click();
  await page.locator('.shelf:visible').getByRole('link', { name: 'Hooks', exact: true }).click();
  await page.locator('.sections summary').click();
  await page.locator('.sections a[href="#detours"]').click();
  await expect(page.locator('#detours')).toBeInViewport();
  await expect(page.locator('.sections')).not.toHaveAttribute('open', '');
  await expect(page.locator('.toc a[href="#detours"]')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('.phonebar .track i')).not.toHaveCSS('transform', 'matrix(0, 0, 0, 1, 0, 0)');
  await fits(page);
  await page.locator('.inChapter').click();
  await expect(page).toHaveURL(/\/topics\/modding$/);
});

test('keyboard focus, audience groups and opening a wiki result', async ({ page }) => {
  await page.goto(home);
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-path=play]')).toBeFocused();
  await expect(page.locator('[data-path=play]')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I play with mods');
  await page.keyboard.press('/');
  const input = page.getByRole('combobox');
  await input.fill('server');
  for (const label of ['Players', 'Server admins']) {
    await expect(page.locator('.kp-glabel', { hasText: label })).toBeVisible();
  }
  await input.fill('hooks and patches');
  await expect(page.locator('.kp-row[aria-selected=true]')).toContainText('Hooks and patches');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/wiki\/hooks$/);
  await expect(page.locator('.kiln-doc-api a')).toHaveCount(2);
});

test('the API reference opens the same search and finds a wiki page', async ({ page }) => {
  test.skip(!process.env.KP_API_SITE, 'set KP_API_SITE to a local DocFX build');
  await page.goto('/kiln/api/api/services/Kiln.Hooks.html');
  await page.locator('[data-kiln-palette]').first().click();
  await page.locator('.kp-input').fill('Install Kiln');
  await page.locator('.kp-group', { has: page.locator('.kp-glabel', { hasText: 'Players' }) })
    .locator('.kp-row[href="/kiln/wiki/install"]').click();
  await expect(page.locator('.dochead h1')).toHaveText('Install Kiln');
});

test('a second click on a path card does not open the article that replaces it', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(home);
  await page.locator('[data-path=play]').dblclick();
  await expect(page).toHaveURL(/\/wiki#\/play$/);
  await expect(page.locator(visiblePath + ' h1')).toHaveText('I play with mods');
});

test('the topic directory can be used and dismissed from the keyboard', async ({ page }) => {
  await page.goto(home);
  const browse = page.locator('header [data-browse]:visible');
  await browse.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.directoryPanel .x')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.choose').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.shelfTop a:visible')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(browse).toBeFocused();
});
