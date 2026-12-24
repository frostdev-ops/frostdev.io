// The Effect Builder in a browser (/kiln/effect-builder): with the mouse, with the keyboard alone, and where there is no WebGL 2.
import { expect, test, type Page } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';

const rows = (page: Page) => page.locator('.eb-row-name');
const knob = (page: Page, name: string) => page.getByRole('slider', { name, exact: true });
/** What is on the screen of a page that works: no error was written, and the tool is there. */
async function open(page: Page, address = '/kiln/effect-builder'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(address);
  await expect(page.locator('.eb-stage')).toBeVisible();
  // on a phone the time line waits behind its own button
  await expect(rows(page).first()).toBeAttached();
  return errors;
}
/** The stage has its picture, or says that it has none. */
const started = (page: Page) => expect(page.locator('.eb-wait')).toHaveCount(0, { timeout: 40_000 });
/** A stage that rests leaves the processor to the test. */
const pause = async (page: Page) => {
  const button = page.locator('.eb-go');
  if ((await button.getAttribute('aria-label')) === 'Pause') await button.click();
  await expect(button).toHaveAttribute('aria-label', 'Play');
};
/** the first visit without its sequence */
const empty = async (page: Page) => {
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();
};

type Keeping = Window & { zip?: Blob };
test('an effect is added, changed, opened, taken back, kept and exported', async ({ page }) => {
  // what the page hands over to be saved, to look into it
  await page.addInitScript(() => {
    const make = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (thing) => {
      if (thing instanceof Blob && thing.type === 'application/zip') (window as Keeping).zip = thing;
      return make(thing);
    };
  });
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);

  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hole void');
  await page.locator('.eb-card', { hasText: 'hole-void' }).hover();
  await page.getByRole('button', { name: 'Add hole-void', exact: true }).click();
  await expect(rows(page)).toHaveText(['hole-void']);

  await page.getByRole('textbox', { name: 'Size, exact' }).fill('1.5');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'violet', exact: true }).click();
  await expect(page.getByRole('button', { name: 'violet', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.locator('.eb-open').click();
  await expect(rows(page).first()).not.toHaveText('hole-void');
  const layers = await rows(page).count();
  await page.getByRole('textbox', { name: 'Brightness, exact' }).fill('9');
  await page.keyboard.press('Enter');
  await expect(page.locator('.eb-news')).toContainText('your own effect');
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveValue('my-hole-void');
  await page.locator('.eb-news').getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveValue('my-hole-void');
  await expect(rows(page)).toHaveCount(layers);
  await page.getByRole('button', { name: 'All effects' }).first().click();
  await expect(rows(page)).toHaveText(['my-hole-void']);

  await expect.poll(() => page.evaluate(() => localStorage.getItem('effect-builder:project') ?? '')).toContain('my-hole-void');
  await page.reload();
  await expect(rows(page)).toHaveText(['my-hole-void']);
  await expect(page.getByRole('textbox', { name: 'Size, exact' })).toHaveValue('1.5');

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await expect(sheet).toContainText('all of it is your own');
  const saved = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download the zip' }).click();
  expect((await saved).suggestedFilename()).toBe('my-effect.zip');
  const zip = unzipSync(Uint8Array.from(await page.evaluate(async () => [...new Uint8Array(await (window as Keeping).zip!.arrayBuffer())])));
  const files = Object.keys(zip), blocks = files.find((f) => f.endsWith('blocks/my-effect.json'));
  expect(blocks, files.join(' ')).toBeTruthy();
  // every picture and shader the block file names is there, and the pictures are PNG files
  const named = [...new Set([...strFromU8(zip[blocks!]).matchAll(/"([\w/.-]+\.(?:png|spv))"/g)].map((m) => m[1]))];
  expect(named.length).toBeGreaterThan(1);
  for (const name of named) {
    const file = files.find((f) => f.endsWith(name));
    expect(file, `${name} in ${files.join(' ')}`).toBeTruthy();
    if (name.endsWith('.png')) expect([...zip[file!].slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }
  await sheet.getByRole('button', { name: /^With / }).click();
  await expect(sheet).toContainText('my-hole-void is your own effect and goes as files');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  expect(errors).toEqual([]);
});

test('a hit is put on the target, and both exports know two ends', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  const find = page.getByRole('searchbox', { name: 'Search effects' }), stands = page.getByRole('group', { name: 'Stands at' });
  const add = async (name: string) => {
    await find.fill(name);
    await page.locator('.eb-card', { hasText: name }).first().hover();
    await page.getByRole('button', { name: `Add ${name}`, exact: true }).click();
  };
  // what runs from one end to the other stands at neither
  await add('beam-ray');
  await expect(page.locator('.eb-knobs h2')).toHaveText('beam-ray');
  await expect(stands).toBeHidden();
  await empty(page);

  await add('cast-spark');
  await add('hit-star');
  await expect(page.locator('.eb-knobs h2')).toHaveText('hit-star');
  const at = async (end: 'Caster' | 'Target') => {
    await expect(stands.getByRole('button', { name: end })).toHaveAttribute('aria-pressed', 'true');
    await expect(stands.getByRole('button', { name: end === 'Target' ? 'Caster' : 'Target' })).toHaveAttribute('aria-pressed', 'false');
  };
  await at('Caster');
  await stands.getByRole('button', { name: 'Target' }).click();
  await at('Target');
  // one step back, also after a second press on the one that is on
  await stands.getByRole('button', { name: 'Target' }).click();
  await page.locator('.eb-bar').getByRole('button', { name: 'Undo', exact: true }).click();
  await at('Caster');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await at('Target');
  // with the keyboard, and the focus stays
  await stands.getByRole('button', { name: 'Target' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await at('Caster');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await at('Target');
  await expect(stands.getByRole('button', { name: 'Target' })).toBeFocused();
  // what flies stands nowhere, and the number in the fold is the same place
  const fold = page.getByRole('button', { name: 'Spin and flight' }), along = page.getByRole('textbox', { name: 'Along' }), flies = page.getByRole('textbox', { name: /^Flies/ });
  await fold.click();
  await expect(along).toHaveValue('1');
  await flies.fill('12');
  await flies.press('Enter');
  await expect(stands).toBeHidden();
  await flies.fill('0');
  await flies.press('Enter');
  await at('Target');
  await along.fill('0.5');
  await along.press('Enter');
  for (const end of ['Caster', 'Target']) await expect(stands.getByRole('button', { name: end })).toHaveAttribute('aria-pressed', 'false');
  await stands.getByRole('button', { name: 'Target' }).click();
  await expect(along).toHaveValue('1');
  await fold.click();
  await page.screenshot({ path: info.outputPath('target.png') });
  // in a narrow window too the two share all the room beside their name
  await page.setViewportSize({ width: 1100, height: 720 });
  const [row, group] = await Promise.all([page.locator('.eb-knob-end'), stands].map((x) => x.boundingBox()));
  expect(Math.abs(row!.x + row!.width - group!.x - group!.width)).toBeLessThan(1);
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await sheet.getByRole('button', { name: /^With / }).click();
  await expect(sheet).toContainText(/"hit-star[^"]* along=1"/);
  await expect(sheet).toContainText('Fx.Line("my-mod:my-effect", who, target);');
  await sheet.getByRole('button', { name: /^On its own/ }).click();
  await expect(sheet).toContainText('Play(EntityId who, EntityId target)');
  await page.keyboard.press('Escape');

  // an effect of one's own keeps its place
  await page.locator('.eb-open').click();
  await expect(rows(page).first()).not.toHaveText('cast-spark');
  await page.getByRole('textbox', { name: 'Brightness, exact' }).fill('9');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveValue('my-hit-star');
  await page.getByRole('button', { name: 'All effects' }).first().click();
  await expect(rows(page)).toHaveText(['cast-spark', 'my-hit-star']);
  await at('Target');
  expect(errors).toEqual([]);
});

test('an effect is pulled onto the time line and moved there', async ({ page }) => {
  await open(page);
  await started(page);
  await pause(page);
  const before = await rows(page).count();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  const card = page.locator('.eb-card', { hasText: 'aura-heal' }).first();
  await card.scrollIntoViewIfNeeded();
  const from = (await card.locator('.eb-pic').boundingBox())!, lane = (await page.locator('.eb-lane').nth(1).boundingBox())!;
  await page.mouse.move(from.x + 30, from.y + 30);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 50, { steps: 3 });
  await page.mouse.move(lane.x + lane.width / 2, lane.y + 12, { steps: 5 });
  await page.mouse.up();
  await expect(rows(page)).toHaveCount(before + 1);
  const bar = page.getByRole('slider', { name: 'aura-heal, start' }), at = async () => Number(await bar.getAttribute('aria-valuenow'));
  const first = await at();
  expect(first).toBeGreaterThan(0.5);
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(at).toBeLessThan(first);
  await page.keyboard.press('Control+z');
  await expect.poll(at).toBe(first);
});

test('everything works with the keyboard alone', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  /** Goes on with Tab until the focus is on something with this name. */
  const to = async (name: RegExp, back = false) => {
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
      const said = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        return e ? (e.getAttribute('aria-label') ?? e.textContent ?? '').trim() : '';
      });
      if (name.test(said)) return;
    }
    throw new Error(`Tab does not lead to ${name}`);
  };
  await page.locator('.eb-project').focus();
  await to(/^New$/);
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(0);
  await to(/^All$/);
  await page.keyboard.press('Enter');
  await to(/^Search effects$/);
  await page.keyboard.type('hit-star');
  await to(/^Look at hit-star/);
  await page.keyboard.press('Enter');
  await expect(page.locator('.eb-looking')).toContainText('hit-star');
  await page.keyboard.press('Escape');
  await expect(page.locator('.eb-looking')).toHaveCount(0);
  await page.keyboard.press('+');
  await expect(rows(page)).toHaveText(['hit-star']);

  await to(/^hit-star, start$/);
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByRole('slider', { name: 'hit-star, start' })).toHaveAttribute('aria-valuenow', '0.25');
  await to(/^Size$/);
  await page.keyboard.press('ArrowRight');
  await expect(knob(page, 'Size')).not.toHaveAttribute('aria-valuetext', '1');
  await to(/^Open it up/, true);
  await page.keyboard.press('Enter');
  await expect(rows(page).first()).not.toHaveText('hit-star');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Escape');
  await expect(rows(page)).toHaveText(['hit-star']);
  await to(/^Export$/, true);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' })).toBeHidden();
  expect(errors).toEqual([]);
});

test('without WebGL 2 the shelf has its words and the rest still works', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, options?: unknown) => RenderingContext | null;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: unknown) {
      return kind.startsWith('webgl') ? null : real.call(this, kind, options);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  const errors = await open(page);
  await expect(page.locator('.eb-stage')).toContainText('No 3D in this browser');
  await empty(page);
  // the names are all there is to choose by: none may end in dots
  const names = page.locator('.eb-card .eb-nm > span:visible');
  for (const [tab, least] of [['Ready', 5], ['All', 50]] as const) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    for (const width of [1000, 1366]) {
      await page.setViewportSize({ width, height: 768 });
      expect(await names.count()).toBeGreaterThan(least);
      expect(await names.evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent)), `${tab}, ${width} wide`).toEqual([]);
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await expect(page.locator('.eb-card .eb-about').first()).toBeVisible();
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await expect(rows(page)).toHaveText(['hit-star']);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' }).locator('pre').first()).toContainText('hit-star');
  // as long as the page says where the library's source is, the export says that there is no release
  const source = await page.locator('#effect-builder').getAttribute('data-library-source'), yet = page.locator('.eb-not-yet');
  if (source) await expect(yet.getByRole('link')).toHaveAttribute('href', source);
  else await expect(yet).toHaveCount(0);
  // and where people get the library
  const home = await page.locator('#effect-builder').getAttribute('data-library-page');
  if (home) await expect(page.locator('.eb-needs').getByRole('link', { name: 'GlimmerFX', exact: true })).toHaveAttribute('href', home);
  expect(errors).toEqual([]);
});

test('files that do not come or make no sense end in words, not in an empty page', async ({ page }) => {
  await page.route('**/library.json', (route) => route.fulfill({ status: 404 }));
  await page.goto('/kiln/effect-builder');
  await expect(page.locator('.eb').getByRole('alert')).toContainText('The effects did not load');
  await page.unroute('**/library.json');
  await page.route('**/library.json', (route) => route.fulfill({ json: {} }));
  // the whole page: the files may have another address by now
  const again = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Try again' }).click();
  await again;
  await expect(page.locator('.eb').getByRole('alert')).toContainText('The Effect Builder did not start');
  await expect(page.getByRole('heading', { name: 'Effect Builder', exact: true })).toBeVisible();
  await page.unroute('**/library.json');
  await page.getByRole('button', { name: 'Load the page again' }).click();
  await expect(rows(page).first()).toBeAttached();
});

test('a picture that does not load is told, and loading the page again brings it', async ({ page }) => {
  await page.route(/\/show\//, (route) => route.fulfill({ status: 404 }));
  const errors = await open(page);
  const news = page.locator('.eb-news');
  await expect(news).toContainText('A picture did not load');
  await page.unroute(/\/show\//);
  const picture = page.waitForResponse((r) => r.url().includes('/show/') && r.ok());
  await news.getByRole('button', { name: 'Load the page again' }).click();
  await picture;
  await started(page);
  await expect(page.locator('.eb-busy')).toBeHidden();
  await expect(news).toBeEmpty();
  expect(errors).toEqual([]);
});

test('a large stage has room in a low window, Tab stays in it, and the page stands where it stood', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 460 });
  const errors = await open(page);
  await started(page);
  await pause(page);
  await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' }));
  // pressed without a pointer, which would scroll the page to the button first
  await page.getByRole('button', { name: 'Larger stage', exact: true }).dispatchEvent('click');
  await expect.poll(async () => (await page.locator('.eb-canvas').boundingBox())?.y).toBe(0);
  const bar = (await page.locator('.eb-transport').boundingBox())!;
  expect(bar.y + bar.height).toBeLessThanOrEqual(460);
  const strange = new Set<string>();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => (document.activeElement === document.body || document.activeElement!.closest('.eb') ? null : document.activeElement!.outerHTML.slice(0, 80)));
    if (at) strange.add(at);
  }
  expect([...strange]).toEqual([]);
  await page.getByRole('button', { name: 'Back to the tools', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Larger stage', exact: true })).toBeAttached();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
  await expect(page.locator('.kiln-shell > .head')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const width of [1000, 1366, 1600])
  test(`the stage gets as large as the window and back, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    const errors = await open(page);
    await started(page);
    await pause(page);
    const box = () => page.locator('.eb-canvas').boundingBox(), before = await box();
    await page.getByRole('button', { name: 'Larger stage', exact: true }).click();
    await expect.poll(async () => (await box())?.width).toBe(width);
    const large = (await box())!;
    expect(large.x).toBe(0);
    expect(large.y).toBe(0);
    expect(large.height).toBeGreaterThan(768 - 80);
    // nothing of the page lies over it: along the top edge and in the corners every place is the tool's
    const strange = await page.evaluate(() => [[4, 4], [innerWidth / 4, 20], [innerWidth / 2, 20], [innerWidth - 20, 20], [4, innerHeight - 4], [innerWidth - 20, innerHeight - 4]]
      .filter(([x, y]) => !document.elementFromPoint(x!, y!)?.closest('.eb')).map(String));
    expect(strange).toEqual([]);
    await page.getByRole('button', { name: 'Back to the tools', exact: true }).click();
    await expect.poll(box).toEqual(before);
    expect(errors).toEqual([]);
  });

test('nothing moves by itself for those who asked for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.eb-bigplay')).toBeVisible({ timeout: 40_000 });
  const clock = page.locator('.eb-clock');
  // it rests where there is something to see, not at the empty beginning
  await expect.poll(async () => parseFloat((await clock.textContent()) ?? '')).toBeGreaterThan(0.3);
  await page.waitForTimeout(400);
  const now = await clock.textContent();
  await page.waitForTimeout(600);
  expect(await clock.textContent()).toBe(now);
  await page.locator('.eb-bigplay').click();
  await expect.poll(() => clock.textContent()).not.toBe(now);
});

test('fast flashes wait for a yes', async ({ page }) => {
  await open(page);
  await started(page);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await page.getByRole('dialog', { name: 'Open' }).getByRole('textbox').fill('hit-star; hit-star at=200; hit-star at=400; hit-star at=600; hit-star at=800');
  await page.getByRole('button', { name: 'Open it', exact: true }).click();
  await expect(page.locator('.eb-stage')).toContainText('This flashes fast');
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Play');
  await page.getByRole('button', { name: 'Play it' }).click();
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Pause');
});

test('a link brings its project, and one step back the own one', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Look at hit-star', exact: false }).dblclick();
  await expect(rows(page)).toHaveText(['hit-star']);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('.eb-news')).toContainText('The link is copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#p=');
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('aura-chain');
  await page.locator('.eb-card').first().hover();
  await page.getByRole('button', { name: 'Add aura-chain', exact: true }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('effect-builder:project') ?? '')).toContain('aura-chain');
  await page.goto('about:blank');
  await page.goto(link);
  await expect(rows(page)).toHaveText(['hit-star']);
  expect(new URL(page.url()).hash).toBe('');
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click();
  await expect(rows(page)).toHaveText(['aura-chain']);
});

test('a double click opens the layers, and every button has a name', async ({ page }) => {
  await open(page);
  await started(page);
  await pause(page);
  await rows(page).nth(2).dblclick();
  await expect(page.locator('.eb-back')).toBeVisible();
  const silent = await page.evaluate(() => [...document.querySelectorAll('.eb button, .eb input, .eb [role=slider]')].filter((e) => !(e.getAttribute('aria-label') || e.textContent?.trim() || (e as HTMLInputElement).labels?.length)).map((e) => e.outerHTML.slice(0, 120)));
  expect(silent).toEqual([]);
});

test('every browser adds, plays, opens and exports @every', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await expect(page.locator('.eb-no-stage')).toHaveCount(0);
  const clock = page.locator('.eb-clock'), before = await clock.textContent();
  await expect.poll(() => clock.textContent()).not.toBe(before);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.locator('.eb-card').first().hover();
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await expect(rows(page)).toHaveText(['hit-star']);
  await page.locator('.eb-open').click();
  await expect(rows(page).first()).not.toHaveText('hit-star');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await expect(sheet.locator('pre').first()).toContainText('hit-star');
  await sheet.getByRole('button', { name: /^On its own/ }).click();
  const saved = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download the zip' }).click();
  expect((await saved).suggestedFilename()).toMatch(/\.zip$/);
  expect(errors).toEqual([]);
});

test('it runs with the strictest rules a site can give', async ({ page, baseURL }) => {
  // only files of the site itself: no script or style within the page, nothing made from text, no request to a blob
  const rules = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'";
  await page.route('**/kiln/effect-builder', async (route) => {
    const answer = await route.fetch();
    // the site's own frame has scripts and styles in the page; the builder has none
    const body = (await answer.text()).replace(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/g, '').replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');
    expect(body.slice(body.indexOf('id="effect-builder"'), body.indexOf('eb-words-below'))).not.toMatch(/\sstyle=|\son\w+=/);
    await route.fulfill({ response: answer, body, headers: { ...answer.headers(), 'content-security-policy': rules } });
  });
  type Broken = Window & { broken?: string[] };
  await page.addInitScript(() => {
    const broken: string[] = ((window as Window & { broken?: string[] }).broken = []);
    document.addEventListener('securitypolicyviolation', (e) => broken.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`));
  });
  const outside: string[] = [];
  page.on('request', (r) => /^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL!).origin && outside.push(r.url()));
  const errors = await open(page);
  await started(page);
  await pause(page);
  await rows(page).first().dblclick();
  await page.getByRole('button', { name: 'Motions', exact: true }).click();
  await expect(page.locator('.eb-motion.eb-there').first()).toBeVisible();
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  // the picture of the moment is really there, and can be saved
  await expect.poll(() => sheet.locator('.eb-shot-big img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(720);
  let saved = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Save as picture' }).click();
  expect((await saved).suggestedFilename()).toBe('my-portal-open.png');
  await sheet.getByRole('button', { name: /^On its own/ }).click();
  saved = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download the zip' }).click();
  expect((await saved).suggestedFilename()).toBe('my-portal-open.zip');
  await sheet.getByRole('button', { name: /^The project/ }).click();
  saved = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download', exact: true }).click();
  expect((await saved).suggestedFilename()).toBe('my-portal-open.effect.json');
  // the site's search stands beside the builder and writes its own style
  expect((await page.evaluate(() => (window as Broken).broken!)).filter((b) => !b.includes('/kiln/palette/'))).toEqual([]);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('names from a file never become part of the page', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  const bad = '<img src=x onerror="window.bad=1">';
  const project = { format: 1, name: bad, steps: [{ use: bad }, { use: 'hit-star' }], own: { [bad]: { from: bad, block: { particles: [{ burst: 3 }] }, names: [bad] } } };
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Open' });
  for (const text of [JSON.stringify(project), JSON.stringify({ vfx: { [bad]: { particles: [{ burst: 3, texture: bad }] } } }), `${bad}; hit-star tint=${bad}`]) {
    if (!(await sheet.isVisible())) await page.getByRole('button', { name: 'Open', exact: true }).click();
    await sheet.getByRole('textbox').fill(text);
    await sheet.getByRole('button', { name: 'Open it', exact: true }).click();
    await page.waitForTimeout(400);
    expect(await page.locator('.eb img[src="x"]').count()).toBe(0);
    expect(await page.evaluate(() => 'bad' in window)).toBe(false);
  }
  expect(errors).toEqual([]);
});

test('a browser that keeps nothing says so, and everything else works', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError'); } }));
  const errors = await open(page);
  await started(page);
  await expect(page.locator('.eb-news')).toContainText('does not keep your project');
  await page.locator('.eb-news').getByRole('button', { name: 'Show me' }).click();
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' }).getByRole('button', { name: /^The project/ })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Look at hit-star', exact: false }).dblclick();
  await expect(rows(page)).toHaveText(['hit-star']);
  await expect(page.locator('.eb-kept')).toHaveText('not kept');
  expect(errors).toEqual([]);
});

test('when the browser takes the graphics chip away, the page says so and comes back', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  type Lost = Window & { chip?: WEBGL_lose_context };
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('.eb-canvas')!.getContext('webgl2')!;
    (window as Lost).chip = gl.getExtension('WEBGL_lose_context')!;
    (window as Lost).chip!.loseContext();
  });
  await expect(page.locator('.eb-stage')).toContainText('Nothing of your project is lost');
  await page.evaluate(() => (window as Lost).chip!.restoreContext());
  await expect(page.locator('.eb-card-say')).toHaveCount(0);
  const clock = page.locator('.eb-clock'), before = await clock.textContent();
  await expect.poll(() => clock.textContent()).not.toBe(before);
  expect(errors).toEqual([]);
});

test('the marker does not talk while it plays', async ({ page }) => {
  await open(page);
  await started(page);
  const ruler = page.locator('.eb-ruler');
  await ruler.focus();
  await page.evaluate(() => {
    const w = window as Window & { said?: number };
    w.said = 0;
    new MutationObserver((all) => (w.said! += all.length)).observe(document.querySelector('.eb-ruler')!, { attributes: true });
  });
  const clock = page.locator('.eb-clock'), before = await clock.textContent();
  await expect.poll(() => clock.textContent()).not.toBe(before);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => (window as Window & { said?: number }).said)).toBeLessThan(3);
  await pause(page);
  await expect.poll(async () => Math.abs(Number(await ruler.getAttribute('aria-valuenow')) - parseFloat((await clock.textContent())!))).toBeLessThan(0.02);
});

test('one part at a time, large enough for a finger @phone', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  /** What can be pressed and is there: how large the place is that answers to it. */
  const small = () => page.evaluate(() => {
    const bad: string[] = [];
    for (const e of document.querySelectorAll('.eb :is(button, select, input:not([type=file]), [role=slider]:not(.eb-span))')) {
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      if (!b.width || x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const hits = (dx: number, dy: number) => {
        const t = document.elementFromPoint(x + dx, y + dy), label = t?.closest('label');
        return Boolean(t && (t === e || e.contains(t) || label?.contains(e)));
      };
      if (!hits(0, 0)) continue;
      const reach = (dx: number, dy: number) => { let n = 0; while (n < 60 && hits(dx * (n + 1), dy * (n + 1))) n++; return n; };
      const high = reach(0, 1) + reach(0, -1) + 1, wide = reach(1, 0) + reach(-1, 0) + 1;
      // the browser rounds, and swatches stand side by side
      if (high < 42 || wide < 38) bad.push(`${e.getAttribute('aria-label') ?? e.textContent}: ${wide}x${high}`);
    }
    return bad;
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await small(), 'effects').toEqual([]);
  await expect(page.locator('.eb-time')).toBeHidden();
  await page.getByRole('button', { name: 'Time line', exact: true }).tap();
  await expect(page.locator('.eb-time')).toBeVisible();
  await expect(page.locator('.eb-shelf')).toBeHidden();
  expect(await small(), 'time').toEqual([]);
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  await expect(page.locator('.eb-knobs')).toBeVisible();
  await page.getByRole('button', { name: 'Export', exact: true }).tap();
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).tap();
  expect(errors).toEqual([]);
});

for (const [width, height] of [[320, 568], [360, 640], [568, 320], [667, 375], [844, 390]] as const)
  test(`every button has its place on a ${width}x${height} screen @phone`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const errors = await open(page);
    await started(page);
    await pause(page);
    /** the bars' buttons that are not wholly in the window and in their bar, or lie on one another */
    const wrong = () => page.evaluate(() => {
      const bad: string[] = [];
      for (const bar of document.querySelectorAll('.eb-bar, .eb-look, .eb-transport')) {
        const room = bar.getBoundingClientRect();
        if (!room.width) continue;
        const all = [...bar.querySelectorAll('button, select, input:not([type=file]), .eb-clock > *')].map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent, b: e.getBoundingClientRect() })).filter(({ b }) => b.width);
        all.forEach(({ name, b }, i) => {
          if (b.left < Math.max(0, room.left) - 1 || b.right > Math.min(innerWidth, room.right) + 1) bad.push(`${bar.className}: ${name} ${b.left}-${b.right} in ${room.left}-${room.right}`);
          for (const o of all.slice(i + 1)) if (Math.min(b.right, o.b.right) - Math.max(b.left, o.b.left) > 1 && Math.min(b.bottom, o.b.bottom) - Math.max(b.top, o.b.top) > 1) bad.push(`${bar.className}: ${name} on ${o.name}`);
        });
      }
      return bad;
    });
    expect(await page.locator('.eb-look button:visible').count()).toBeGreaterThan(4);
    expect(await wrong()).toEqual([]);
    // an open effect has one more button under the stage
    await page.getByRole('button', { name: 'Settings', exact: true }).tap();
    // the two ends share all the room beside their name, each large enough for a finger
    const ends = page.getByRole('group', { name: 'Stands at' });
    await ends.scrollIntoViewIfNeeded();
    const [row, group, target] = await Promise.all([page.locator('.eb-knob-end'), ends, ends.getByRole('button', { name: 'Target' })].map((x) => x.boundingBox()));
    expect(Math.abs(row!.x + row!.width - group!.x - group!.width)).toBeLessThan(1);
    expect(Math.min(target!.width, target!.height)).toBeGreaterThanOrEqual(44);
    await ends.getByRole('button', { name: 'Target' }).tap();
    await expect(ends.getByRole('button', { name: 'Target' })).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: info.outputPath('ends.png') });
    await page.locator('.eb-open').scrollIntoViewIfNeeded();
    await page.locator('.eb-open').tap();
    await expect(page.locator('.eb-back')).toBeVisible();
    expect(await wrong(), 'an effect is open').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
