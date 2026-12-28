// The Effect Builder in a browser (/kiln/effect-builder): with the mouse, with the keyboard alone, and where there is no WebGL 2.
import { expect, test, type Locator, type Page } from '@playwright/test';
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
/** Keeps what the page hands over to be saved, to look into it. */
const keepZips = (page: Page) => page.addInitScript(() => {
  const make = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (thing) => {
    if (thing instanceof Blob && thing.type === 'application/zip') (window as Keeping).zip = thing;
    return make(thing);
  };
});
/** Presses a button that saves a zip: its name, its bytes, and what is in it. */
async function saved(page: Page, button: Locator): Promise<{ name: string; bytes: Uint8Array; files: Record<string, Uint8Array> }> {
  const coming = page.waitForEvent('download');
  await button.click();
  const name = (await coming).suggestedFilename(), bytes = Uint8Array.from(await page.evaluate(async () => [...new Uint8Array(await (window as Keeping).zip!.arrayBuffer())]));
  return { name, bytes, files: unzipSync(bytes) };
}

// the site has no @types/node; Playwright runs this in Node, and wants a Buffer for a file
declare const Buffer: { from(data: string | Uint8Array | number[], as?: string): any };
const fileOf = (name: string, mimeType: string, data: string | Uint8Array | number[]) => ({ name, mimeType, buffer: typeof data === 'string' ? Buffer.from(data, 'base64') : Buffer.from(data) });
/** A picture drawn by the browser: a blade of light with see-through edges, a sheet of 4 by 4 flames on black, a sign on white. */
const drawn = async (page: Page, what: 'blade' | 'flames' | 'sign', name: string, type = 'image/png') => fileOf(name, type, await page.evaluate(([what, type]) => {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  if (what === 'blade') {
    [c.width, c.height] = [300, 220];
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `hsla(205 100% ${95 - i}% / .06)`;
      g.lineWidth = 2 + i;
      g.beginPath();
      g.arc(150, 290, 215, -2.2, -0.95);
      g.stroke();
    }
  } else if (what === 'flames') {
    c.width = c.height = 256;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 16; f++) {
      const x = (f % 4) * 64 + 32, y = Math.floor(f / 4) * 64 + 32, r = 10 + f, light = g.createRadialGradient(x, y, 0, x, y, r);
      light.addColorStop(0, '#ffd070');
      light.addColorStop(1, '#000');
      g.fillStyle = light;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  } else {
    c.width = c.height = 200;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 200, 200);
    g.strokeStyle = '#3b1d66';
    g.lineWidth = 12;
    g.beginPath();
    g.arc(100, 100, 70, 0, 7);
    g.stroke();
  }
  return c.toDataURL(type).split(',')[1]!;
}, [what, type] as const));
/** Four frames of 8 by 8 points, a tenth of a second each. Its codes never grow, so no table is needed. */
function gif(): Uint8Array {
  const out = [...'GIF89a'].map((c) => c.charCodeAt(0)).concat(8, 0, 8, 0, 0x81, 0, 0, 0, 0, 0, 255, 60, 0, 255, 200, 0, 255, 255, 255);
  for (let f = 0; f < 4; f++) {
    out.push(0x21, 0xf9, 4, 4, 10, 0, 0, 0, 0x2c, 0, 0, 0, 0, 8, 0, 8, 0, 0, 2);
    const codes = Array.from({ length: 64 }, (_, i) => (Math.hypot((i % 8) - 3.5, Math.floor(i / 8) - 3.5) < 1 + f * 0.7 ? 1 + (f % 3) : 0)).flatMap((p, i) => (i % 2 ? [p] : [4, p])).concat(5);
    let bits = 0, have = 0;
    const packed: number[] = [];
    for (const c of codes) for (bits |= c << have, have += 3; have >= 8; bits >>= 8, have -= 8) packed.push(bits & 255);
    if (have) packed.push(bits & 255);
    out.push(packed.length, ...packed, 0);
  }
  return Uint8Array.from([...out, 0x3b]);
}
const bringing = (page: Page) => page.getByRole('dialog', { name: 'Your picture' });
const choose = (page: Page, files: Parameters<Locator['setInputFiles']>[0]) => page.locator('.eb-bringing input[type=file]').setInputFiles(files);
/** The sheet for a picture, with these files in it. */
async function bring(page: Page, files: Parameters<Locator['setInputFiles']>[0]): Promise<Locator> {
  await page.getByRole('button', { name: 'Use your own picture' }).click();
  await choose(page, files);
  await expect(bringing(page).getByRole('button', { name: 'New effect' })).toBeVisible();
  return bringing(page);
}
/** The bars' buttons that are not wholly in the window and in their bar, or lie on one another. */
const misplaced = (page: Page, bars = '.eb-bar, .eb-above, .eb-transport') => page.evaluate((bars) => {
  const bad: string[] = [];
  for (const bar of document.querySelectorAll(bars)) {
    const room = bar.getBoundingClientRect();
    if (!room.width) continue;
    const all = [...bar.querySelectorAll('h1, button, select, input:not([type=file]), .eb-clock > *')].map((e) => ({ name: e.getAttribute('aria-label') ?? e.textContent, b: e.getBoundingClientRect() })).filter(({ b }) => b.width);
    all.forEach(({ name, b }, i) => {
      if (b.left < Math.max(0, room.left) - 1 || b.right > Math.min(innerWidth, room.right) + 1) bad.push(`${bar.className}: ${name} ${b.left}-${b.right} in ${room.left}-${room.right}`);
      for (const o of all.slice(i + 1)) if (Math.min(b.right, o.b.right) - Math.max(b.left, o.b.left) > 1 && Math.min(b.bottom, o.b.bottom) - Math.max(b.top, o.b.top) > 1) bad.push(`${bar.className}: ${name} on ${o.name}`);
    });
  }
  return bad;
}, bars);
const keysOn = (page: Page, track: string) => page.locator(`.eb-key-lane[data-track=${track}] .eb-key`);

test('an effect is added, changed, opened, taken back, kept and exported', async ({ page }) => {
  await keepZips(page);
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
  await expect(sheet).toContainText('A few files and one line that plays them');
  const { name: called, files: zip } = await saved(page, sheet.getByRole('button', { name: 'Download the zip' }));
  expect(called).toBe('my-effect.zip');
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
  await expect(sheet).toContainText('my-hole-void is your own effect, and GlimmerFX plays it from these files');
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

test('a graphics chip that cannot draw into half floats ends in words, and the rest still works @every', async ({ page }) => {
  await page.addInitScript(() => {
    const real = WebGL2RenderingContext.prototype.getExtension as (this: WebGL2RenderingContext, name: string) => unknown;
    WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, name: string) {
      return name === 'EXT_color_buffer_float' || name === 'EXT_color_buffer_half_float' ? null : real.call(this, name);
    } as typeof WebGL2RenderingContext.prototype.getExtension;
  });
  const errors = await open(page);
  await expect(page.locator('.eb-stage')).toContainText('The stage did not start');
  await empty(page);
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await expect(rows(page)).toHaveText(['hit-star']);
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

test('the sky and the figure somebody had before stay, also when nothing is changed', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('effect-builder:look', JSON.stringify({ sky: 'dusk', figure: 'animal' })); });
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sky and ground: Dusk' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Caster: Animal' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('effect-builder:project') ?? '')).toContain('plain:animal');
  }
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
  const file = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download the zip' }).click();
  expect((await file).suggestedFilename()).toMatch(/\.zip$/);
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
  let file = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Save as picture' }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.png');
  await sheet.getByRole('button', { name: /^On its own/ }).click();
  file = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download the zip' }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.zip');
  await sheet.getByRole('button', { name: /^The project/ }).click();
  file = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download', exact: true }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.effect.json');
  await page.keyboard.press('Escape');
  // a picture of one's own is read, drawn, shown and saved under the same rules
  await page.getByRole('button', { name: 'All effects' }).first().click();
  await (await bring(page, await drawn(page, 'flames', 'flames.webp', 'image/webp'))).getByRole('button', { name: 'New effect' }).click();
  await page.getByRole('button', { name: 'Pictures', exact: true }).click();
  await expect(page.locator('.eb-card[data-id="vfx/flames.png"] .eb-there')).toBeVisible();
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Orbit/ }).click();
  await expect(keysOn(page, 'place')).toHaveCount(9);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  file = page.waitForEvent('download');
  await sheet.getByRole('button', { name: 'Download', exact: true }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.effect.zip');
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
  const file = page.waitForEvent('download');
  await page.locator('.eb-news').getByRole('button', { name: 'Download the file' }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.effect.json');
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

// ---- pictures of one's own, and keyframes ---------------------------------------------------------------------------------------
test('a picture of one’s own becomes an effect that moves, and every way out takes it along', async ({ page }) => {
  await keepZips(page);
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  const sheet = await bring(page, await drawn(page, 'blade', 'Blue Blade.png'));
  await expect(sheet.getByRole('button', { name: 'One picture', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet).toContainText(/\d+ × \d+ points, [\d.]+ MB of the memory/);
  await sheet.getByRole('button', { name: 'New effect' }).click();
  // it is there, open, with its keyframes to be set
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveValue('my-blue-blade');
  await expect(rows(page)).toHaveText(['blue-blade']);
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Swing/ }).click();
  await expect(keysOn(page, 'place')).toHaveCount(3);
  await page.keyboard.press('Control+z');
  await expect(keysOn(page, 'place')).toHaveCount(0);
  await page.keyboard.press('Control+Shift+z');
  await expect(keysOn(page, 'place')).toHaveCount(3);
  // all of it was one step: one back, and nothing of the picture is left
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await expect(rows(page)).toHaveCount(0);
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Control+y');
  await expect(rows(page)).toHaveText(['my-blue-blade']);

  // the browser keeps it, picture and all
  await expect.poll(() => page.evaluate(() => localStorage.getItem('effect-builder:project'))).toBe('indexeddb');
  await expect(page.locator('.eb-kept')).toHaveText('kept in this browser');
  await page.reload();
  await expect(rows(page)).toHaveText(['my-blue-blade']);
  await started(page);
  await pause(page);
  await page.getByRole('button', { name: 'Yours', exact: true }).click();
  await expect(page.locator('.eb-card[data-id="vfx/blue-blade.png"] .eb-there')).toBeVisible();

  const png = (bytes: Uint8Array | undefined) => [...(bytes ?? []).slice(1, 4)].map((c) => String.fromCharCode(c)).join('');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const out = page.getByRole('dialog', { name: 'Take it into your mod' });
  await expect(out).toContainText('Your picture goes along');
  const own = await saved(page, out.getByRole('button', { name: 'Download the zip' }));
  const inOwn = (end: string) => Object.entries(own.files).find(([path]) => path.endsWith(end))?.[1];
  expect(png(inOwn('vfx/blue-blade.png')), Object.keys(own.files).join(' ')).toBe('PNG');
  expect(strFromU8(inOwn('blocks/my-effect.json')!)).toContain('"vfx/blue-blade.png"');
  expect(Object.keys(own.files).filter((f) => f.endsWith('.spv'))).toHaveLength(1);
  await out.getByRole('button', { name: /^With / }).click();
  await expect(out).toContainText('Fx.AddFile("glimmer/my-effect.json");');
  const shared = await saved(page, out.getByRole('button', { name: 'Download the zip' }));
  expect(shared.name).toBe('my-effect-with-glimmerfx.zip');
  expect(png(shared.files['vfx/blue-blade.png']), Object.keys(shared.files).join(' ')).toBe('PNG');
  expect(JSON.parse(strFromU8(shared.files['glimmer/my-effect.json']!))).toMatchObject({ glimmerfx: 1, effects: { 'my-blue-blade': {} } });
  await out.getByRole('button', { name: /^The project/ }).click();
  await expect(out).toContainText('A link cannot carry your own pictures');
  const project = await saved(page, out.getByRole('button', { name: 'Download', exact: true }));
  expect(project.name).toBe('my-effect.effect.zip');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('.eb-news')).toContainText('A link cannot carry your own pictures');

  // and the file brings all of it back
  await empty(page);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await page.locator('.eb-opening input[type=file]').setInputFiles(fileOf(project.name, 'application/zip', project.bytes));
  await expect(rows(page)).toHaveText(['my-blue-blade']);
  await page.getByRole('button', { name: 'Yours', exact: true }).click();
  await expect(page.locator('.eb-card[data-id="vfx/blue-blade.png"] .eb-there')).toBeVisible();
  await rows(page).first().dblclick();
  await expect(rows(page)).toHaveText(['blue-blade']);
  await page.locator('.eb-row.eb-on .eb-unfold').click();
  await expect(keysOn(page, 'place')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('every kind of picture file is read, and guessed right', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  const sheet = await bring(page, await drawn(page, 'flames', 'flames.png'));
  const on = (name: string | RegExp) => expect(sheet.getByRole('button', { name, exact: true }), String(name)).toHaveAttribute('aria-pressed', 'true');
  const says = sheet.locator('.eb-comes-out figcaption'), columns = sheet.getByRole('textbox', { name: 'Columns' });
  await on('Sprite sheet');
  await expect(columns).toHaveValue('4');
  await expect(sheet.getByRole('textbox', { name: 'Rows' })).toHaveValue('4');
  await expect(says).toContainText('16 frames');
  await on(/^Black goes/);
  await on(/^Light/);
  await sheet.getByRole('button', { name: 'Fewer columns' }).click();
  await expect(says).toContainText('12 frames');
  await columns.fill('4');
  await columns.press('Enter');
  await expect(says).toContainText('16 frames');
  await page.screenshot({ path: info.outputPath('sheet.png') });

  await choose(page, await drawn(page, 'sign', 'sign.jpg', 'image/jpeg'));
  await on('One picture');
  await on(/^White goes/);
  await on(/^Matter/);
  await choose(page, await drawn(page, 'blade', 'blade.webp', 'image/webp'));
  await on(/^Keep it/);
  await on('One picture');
  await choose(page, fileOf('spark.gif', 'image/gif', gif()));
  await on('Frames');
  await expect(says).toContainText('4 frames');
  await on('At its own speed');
  await expect(sheet.getByRole('slider', { name: 'Speed' })).toHaveAttribute('aria-valuetext', '10 /s');
  await choose(page, [await drawn(page, 'sign', 'walk 10.png'), await drawn(page, 'blade', 'walk 2.png'), await drawn(page, 'sign', 'walk 1.png')]);
  await expect(says).toContainText('3 frames');
  await on('Frames');
  await expect(sheet.getByRole('textbox', { name: 'Name' })).toHaveValue('walk 1');
  // what is no picture is told, and what was there stays
  await choose(page, fileOf('broken.png', 'image/png', [1, 2, 3, 4]));
  await expect(sheet.getByRole('alert').filter({ hasText: 'broken.png' })).toBeVisible();
  await expect(says).toContainText('3 frames');
  // a white copy, and the choice between light and matter, are one press each
  await sheet.getByRole('button', { name: /^Any color/ }).click();
  await on(/^Any color/);
  await sheet.getByRole('button', { name: /^Light/ }).click();
  await on(/^Light/);
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Walk');
  await page.keyboard.press('Enter');
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Name of your effect' })).toHaveValue('my-walk');
  expect(errors).toEqual([]);
});

test('a picture is dropped or pasted anywhere, and a project is still a project', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  const hand = (kind: 'dragover' | 'drop' | 'paste', name: string, type: string, data: string, text = '') => page.evaluate(([kind, name, type, data, text]) => {
    const files = new DataTransfer(), more = { bubbles: true, cancelable: true };
    if (text) files.setData('text/plain', text);
    files.items.add(new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name, { type }));
    (text ? document.activeElement! : (document.querySelector('dialog[open]') ?? document.querySelector('.eb')!)).dispatchEvent(kind === 'paste' ? new ClipboardEvent('paste', { clipboardData: files, ...more }) : new DragEvent(kind, { dataTransfer: files, ...more }));
  }, [kind, name, type, data, text] as const);
  const blade = (await drawn(page, 'blade', 'blade.png')).buffer.toString('base64') as string, sheet = bringing(page);
  await hand('dragover', 'blade.png', 'image/png', blade);
  await expect(page.locator('.eb')).toHaveClass(/eb-picture-over/);
  await hand('drop', 'blade.png', 'image/png', blade);
  await expect(sheet.getByRole('textbox', { name: 'Name' })).toHaveValue('blade');
  // on the sheet that is open it takes the place of the one there
  await hand('drop', 'other.png', 'image/png', blade);
  await expect(sheet.getByRole('textbox', { name: 'Name' })).toHaveValue('other');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await hand('paste', 'image.png', 'image/png', blade);
  await expect(sheet.getByRole('button', { name: 'New effect' })).toBeVisible();
  await page.keyboard.press('Escape');
  // a cell of a table is copied as words and as a picture of them: in a field the words are meant
  await page.getByRole('searchbox', { name: 'Search effects' }).focus();
  await hand('paste', 'image.png', 'image/png', blade, 'fire');
  await expect(sheet).toBeHidden();
  await hand('drop', 'mine.json', 'application/json', Buffer.from([...JSON.stringify({ format: 1, name: 'Mine', steps: [{ use: 'hit-star' }], own: {} })].map((c) => c.charCodeAt(0))).toString('base64'));
  await expect(rows(page)).toHaveText(['hit-star']);
  expect(errors).toEqual([]);
});

test('a layer takes a picture of one’s own, which is renamed, replaced and removed', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Look at hit-star', exact: false }).dblclick();
  await page.locator('.eb-open').click();
  await page.getByRole('button', { name: 'Pictures', exact: true }).click();
  await page.locator('.eb-card[data-id=" bring"] .eb-pic').click();
  await choose(page, await drawn(page, 'flames', 'flames.png'));
  const layer = (await rows(page).first().textContent())!;
  await bringing(page).getByRole('button', { name: `Use in ${layer}` }).click();
  await expect(page.locator('.eb-card.eb-on')).toHaveAttribute('data-id', 'vfx/flames.png');
  await expect(rows(page).first()).toHaveText(layer);
  const more = (called: string) => page.getByRole('button', { name: `Rename, replace or remove ${called}` });
  await more('flames').click();
  await expect(bringing(page)).toContainText(`my-hit-star, layer ${layer}`);
  await bringing(page).getByRole('textbox', { name: 'Name' }).fill('Fire Sheet');
  await page.keyboard.press('Enter');
  await expect(bringing(page)).toContainText('vfx/fire-sheet.png');
  await bringing(page).getByRole('button', { name: 'Replace' }).click();
  const other = page.getByRole('dialog', { name: 'Another picture for fire-sheet' });
  await choose(page, await drawn(page, 'blade', 'blade.png'));
  await other.getByRole('button', { name: 'Use this one' }).click();
  await expect(page.locator('.eb-news')).toContainText('fire-sheet has another picture now');
  await expect(page.locator('.eb-card.eb-on')).toHaveAttribute('data-id', 'vfx/fire-sheet.png');
  await more('fire-sheet').click();
  await bringing(page).getByRole('button', { name: 'Remove' }).click();
  await expect(page.locator('.eb-news')).toContainText('fire-sheet is gone');
  await expect(more('fire-sheet')).toHaveCount(0);
  await page.locator('.eb-news').getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.eb-card.eb-on')).toHaveAttribute('data-id', 'vfx/fire-sheet.png');
  expect(errors).toEqual([]);
});

test('a way of keyframes is pulled on the stage and set with the keyboard, for an effect and for a layer', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Look at hit-star', exact: false }).dblclick();
  await page.locator('.eb-row.eb-on .eb-unfold').click();
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Swing/ }).click();
  await expect(keysOn(page, 'place')).toHaveCount(3);
  const points = page.locator('.eb-course-key'), key = (i: number) => keysOn(page, 'place').nth(i), words = (i: number) => key(i).getAttribute('aria-label');
  await expect(points).toHaveCount(3);

  /** Pulls a point of the way and says what became of its key. One step back brings it to where it was. */
  const pull = async (i: number, dx: number, dy: number, shift = false) => {
    const was = await words(i), box = (await points.nth(i).boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (shift) await page.keyboard.down('Shift');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 6 });
    await page.mouse.up();
    if (shift) await page.keyboard.up('Shift');
    await expect.poll(() => words(i)).not.toBe(was);
    const now = await words(i), at = (await points.nth(i).boundingBox())!;
    await page.keyboard.press('Control+z');
    await expect.poll(() => words(i)).toBe(was);
    await page.keyboard.press('Control+y');
    await expect.poll(() => words(i)).toBe(now);
    return { off: [at.x + at.width / 2 - x - dx, at.y + at.height / 2 - y - dy], now: now! };
  };
  const side = await pull(1, 40, 0);
  // it is where the pointer let go, but for the snapping
  expect(Math.abs(side.off[0]!), side.now).toBeLessThan(12);
  // the marker stands on the key now, and so does the ring of the whole effect: the key is what is pulled
  await expect(page.locator('.eb-holds')).toBeHidden();
  const up = await pull(1, 0, -50, true);
  expect(Math.abs(up.off[1]!), up.now).toBeLessThan(12);
  expect(up.now).toContain('Way, key 2 of 3');

  // the keyboard does the same: from key to key, earlier and later, and the place in numbers
  await key(1).focus();
  await page.keyboard.press('Control+ArrowRight');
  await expect(key(2)).toBeFocused();
  await page.keyboard.press('Control+ArrowLeft');
  await page.keyboard.press('Enter');
  const later = await words(1);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => words(1)).not.toBe(later);
  const before = await points.nth(1).getAttribute('style'), field = page.locator('.eb-key-fields').getByRole('textbox', { name: /^Up/ });
  await field.fill('2.5');
  await field.press('Enter');
  await expect.poll(() => words(1)).toContain('2.5');
  await expect.poll(() => points.nth(1).getAttribute('style')).not.toBe(before);
  // copied and pasted where the marker stands
  await key(0).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+c');
  await page.locator('.eb-ruler').focus();
  // (at the very end there is a key, whose place it would take) Keys that come faster than the page draws count too
  await page.locator('.eb-ruler').evaluate((ruler) => { for (const key of ['End', 'ArrowLeft', 'ArrowLeft']) ruler.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
  await expect(page.locator('.eb-ruler')).toHaveAttribute('aria-valuetext', '1 seconds');
  await page.keyboard.press('Control+v');
  await expect(keysOn(page, 'place')).toHaveCount(4);

  // Record: what is changed becomes a key at the marker
  await page.getByRole('button', { name: 'Record', exact: false }).first().click();
  await page.getByRole('textbox', { name: 'Size, exact' }).fill('2');
  await page.keyboard.press('Enter');
  await expect(keysOn(page, 'size')).not.toHaveCount(0);
  await page.getByRole('button', { name: 'Record', exact: false }).first().click();

  // a layer has keys of its own over the life of its sprites, and its way is pulled the same
  await page.locator('.eb-open').click();
  await page.locator('.eb-row.eb-on .eb-unfold').click();
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Swing/ }).click();
  await expect(keysOn(page, 'roll')).toHaveCount(3);
  await expect(points).toHaveCount(3);
  await pull(1, 30, 0);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const out = page.getByRole('dialog', { name: 'Take it into your mod' });
  await out.getByRole('button', { name: /^With / }).click();
  await expect(out).toContainText('"motions"');
  await expect(out).toContainText(/motion=/);
  await out.getByRole('button', { name: /^On its own/ }).click();
  await expect(out).toContainText('The keyframes of a whole effect are in the C# only');
  // the library's for one of the layers, and the one made for the layer with keys
  await expect(out).toContainText('2 shaders');
  expect(errors).toEqual([]);
});

test('what was changed last is there again, however soon the page is left', async ({ page }) => {
  const errors = await open(page), size = page.getByRole('textbox', { name: 'Size, exact' }), note = page.locator('.eb-news'), kept = () => page.evaluate(() => localStorage.getItem('effect-builder:project'));
  await started(page);
  await empty(page);
  await (await bring(page, await drawn(page, 'blade', 'sickle.png'))).getByRole('button', { name: 'New effect' }).click();
  await expect(note).toContainText('my-sickle is on the stage');
  await pause(page);
  await expect.poll(kept).toBe('indexeddb');
  await page.locator('.eb-back').click();
  await size.fill('3');
  await size.press('Enter');
  // "Undo" would take back the size now, which is not what the note is about
  await expect(note).toBeEmpty();
  await page.reload();
  await expect(rows(page)).toHaveText(['my-sickle']);
  await rows(page).first().click();
  await expect(size).toHaveValue('3');
  // somebody has cleared a part of what the browser keeps: the page begins anew, and keeps what comes next
  await page.goto('about:blank');
  await page.goto('/kiln/wiki/blocks');
  await page.evaluate(() => new Promise((done) => (indexedDB.deleteDatabase('effect-builder').onsuccess = done)));
  await page.goto('/kiln/effect-builder');
  await started(page);
  await empty(page);
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await expect.poll(kept).toContain('hit-star');
  await page.reload();
  await expect(rows(page)).toHaveText(['hit-star']);
  expect(errors).toEqual([]);
});

test('names and buttons keep out of each other’s way at every width', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await (await bring(page, await drawn(page, 'blade', 'a blade with a long name.png'))).getByRole('button', { name: 'New effect' }).click();
  await pause(page);
  for (const width of [1920, 1366, 1100, 946, 910, 768, 575, 390, 345]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForFunction((width) => innerWidth === width, width);
    expect(await misplaced(page), `${width} wide`).toEqual([]);
    // a word that gives way to the picture beside it is still the name of its button
    expect(await page.locator('.eb button:visible').evaluateAll((all) => all.filter((b) => !b.getAttribute('aria-label') && !(b as HTMLElement).innerText.trim()).map((b) => b.className)), `${width} wide`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width} wide`).toBeLessThanOrEqual(width);
  }
  expect(errors).toEqual([]);
});

test('a browser that has no room for the pictures says so and hands over the file', async ({ page }) => {
  await page.addInitScript(() => {
    IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  const errors = await open(page);
  await started(page);
  await pause(page);
  await expect(page.locator('.eb-kept')).toHaveText('kept in this browser');
  await (await bring(page, await drawn(page, 'blade', 'blade.png'))).getByRole('button', { name: 'New effect' }).click();
  await expect(page.locator('.eb-news')).toContainText('does not keep your project');
  await expect(page.locator('.eb-kept')).toHaveText('not kept');
  const file = page.waitForEvent('download');
  await page.locator('.eb-news').getByRole('button', { name: 'Download the file' }).click();
  expect((await file).suggestedFilename()).toBe('my-portal-open.effect.zip');
  expect(errors).toEqual([]);
});

// ---- the caster and the target ---------------------------------------------------------------------------------------------------
type End = 'caster' | 'target';
const moves = (page: Page, end: End = 'caster') => page.locator(`.eb-cast[data-end=${end}] .eb-move`);
/** Seconds at which each of them begins. */
const begins = (page: Page, end: End = 'caster') => moves(page, end).evaluateAll((all) => all.map((e) => Number(e.getAttribute('aria-valuenow'))));
const listOfMoves = (page: Page) => page.getByRole('region', { name: 'Movements' });
async function addMove(page: Page, name: string, end: End = 'caster'): Promise<void> {
  if (!(await listOfMoves(page).isVisible())) await page.getByRole('button', { name: `Movement for the ${end}`, exact: true }).click();
  await listOfMoves(page).getByRole('button', { name: new RegExp(`^Add ${name}`) }).click();
}
const kept = (page: Page) => page.evaluate(() => localStorage.getItem('effect-builder:project') ?? '');
const undo = (page: Page) => page.locator('.eb-bar').getByRole('button', { name: 'Undo', exact: true });
/** Pulls something with the mouse, so many points to the side. */
async function pullBy(page: Page, what: Locator, by: number, at?: { x: number; y: number }): Promise<void> {
  const b = (await what.boundingBox())!, x = b.x + (at?.x ?? b.width / 2), y = b.y + (at?.y ?? b.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by / 2, y, { steps: 3 });
  await page.mouse.move(x + by, y, { steps: 3 });
  await page.mouse.up();
}

test('dragging a movement finishes even when its handle loses pointer capture @every', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await addMove(page, 'Channel ahead');
  await page.getByRole('button', { name: 'Close the list' }).click();
  const hold = page.getByRole('slider', { name: /^Hold the hands ahead/ }), end = page.getByRole('slider', { name: /^Let go/ });
  await hold.click();
  const handle = hold.locator('.eb-rightend');
  await handle.evaluate((node) => {
    node.addEventListener('pointerdown', (e) => {
      const { pointerId } = e as PointerEvent;
      node.releasePointerCapture(pointerId);
      document.body.dispatchEvent(new PointerEvent('pointermove', { pointerId, buttons: 0, bubbles: true }));
    }, { once: true });
  });
  await pullBy(page, handle, 60);
  await expect.poll(async () => Number(await end.getAttribute('aria-valuenow'))).toBeGreaterThan(1.7);
  await expect(page.locator('.eb-pulled')).toHaveCount(0);
  await undo(page).click();
  await expect(end).toHaveAttribute('aria-valuenow', '1.6');
  expect(errors).toEqual([]);
});

test('a sequence and a movement are put in, pulled, faded, taken apart and taken back', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await addMove(page, 'Channel ahead');
  await expect(moves(page)).toHaveCount(3);
  await expect.poll(() => begins(page)).toEqual([0, 0.4, 1.6]);
  // the next one goes in behind it, and the list stays there for more
  await expect(listOfMoves(page)).toContainText('Goes in at 2.2 s, after Channel ahead');
  await addMove(page, 'Roll ahead');
  await expect(moves(page)).toHaveCount(4);
  await page.getByRole('button', { name: 'Close the list' }).click();
  await expect(listOfMoves(page)).toBeHidden();
  await expect(page.getByRole('searchbox', { name: 'Search effects' })).toBeVisible();

  // the hold is pulled longer: the end of the sequence goes along, and it is one step back
  const hold = page.getByRole('slider', { name: /^Hold the hands ahead, Hold of Channel ahead/ }), end = page.getByRole('slider', { name: /^Let go/ }), start = page.getByRole('slider', { name: /^Raise the hands/ });
  await hold.click();
  await expect(page.locator('.eb-knobs h2')).toHaveText('Hold the hands ahead');
  await pullBy(page, hold.locator('.eb-rightend'), 60);
  await expect.poll(async () => Number(await end.getAttribute('aria-valuenow'))).toBeGreaterThan(1.7);
  const late = Number(await end.getAttribute('aria-valuenow'));
  await page.screenshot({ path: info.outputPath('pulled.png') });
  await undo(page).click();
  await expect(end).toHaveAttribute('aria-valuenow', '1.6');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(end).toHaveAttribute('aria-valuenow', String(late));
  // pulled by its middle all of it goes, as one
  await pullBy(page, hold, 90);
  await expect.poll(async () => Number(await start.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  const [a, b, c] = await Promise.all([start, hold, end].map(async (x) => Number(await x.getAttribute('aria-valuenow'))));
  expect(b! - a!).toBeCloseTo(0.4, 2);
  expect(c! - a!).toBeCloseTo(late, 2);

  // its fade, on the time line and as a number
  const fade = page.getByRole('textbox', { name: 'In, seconds' });
  await expect(fade).toHaveValue('0.1');
  await pullBy(page, hold.locator('.eb-fade-knob').first(), 40);
  await expect.poll(async () => Number(await fade.inputValue())).toBeGreaterThan(0.15);
  await page.getByRole('button', { name: 'Fade as in the game' }).click();
  await expect(fade).toHaveValue('0.1');
  await page.getByRole('textbox', { name: 'Length, seconds' }).fill('3');
  await page.keyboard.press('Enter');
  await expect(hold).toHaveAttribute('aria-valuetext', /lasts 3 seconds/);

  // a part alone, one in the place of another, and none
  await page.getByRole('button', { name: 'Take it apart' }).click();
  await expect(page.getByRole('slider', { name: /^Hold the hands ahead, on top/ })).toBeVisible();
  await page.getByRole('button', { name: 'Replace with' }).click();
  await listOfMoves(page).getByRole('button', { name: /^Replace with Flinch/ }).click();
  await expect(page.locator('.eb-knobs h2')).toHaveText('Flinch');
  await page.keyboard.press('Delete');
  await expect(moves(page)).toHaveCount(3);
  // all of it is kept, with the effects
  await expect.poll(() => kept(page)).toContain('plain:roll');
  await page.reload();
  await expect(moves(page)).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('a movement is pulled out of the list, and whoever is hit does something too', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('button', { name: 'Target: Nobody' }).click();
  const who = page.getByRole('dialog', { name: 'Who is hit' });
  await who.getByRole('button', { name: 'Person', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Target: Person' })).toBeVisible();
  await who.getByRole('button', { name: /^Movements/ }).click();
  await expect(who).toBeHidden();
  const lane = (await page.locator('.eb-ruler').boundingBox())!, line = listOfMoves(page).getByRole('button', { name: /^Add Be hit/ }), from = (await line.boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 70, from.y + 40, { steps: 3 });
  await page.mouse.move(lane.x + lane.width / 2, lane.y + 40, { steps: 5 });
  await page.mouse.up();
  await expect(moves(page, 'target')).toHaveCount(1);
  expect((await begins(page, 'target'))[0]).toBeGreaterThan(0.3);
  // an animal can't: what it can't do is taken out and said, and comes back with one step
  await page.getByRole('button', { name: 'Target: Person' }).click();
  await who.getByRole('button', { name: 'Animal', exact: true }).click();
  await expect(moves(page, 'target')).toHaveCount(0);
  await expect(page.locator('.eb-news')).toContainText('taken out');
  await page.locator('.eb-news').getByRole('button', { name: 'Undo' }).click();
  await expect(moves(page, 'target')).toHaveCount(1);
  // Escape closes the window and nothing else
  await page.keyboard.press('Escape');
  await expect(who).toBeHidden();
  await expect(moves(page, 'target')).toHaveCount(1);
  // the sky and the ground are part of the project
  await page.getByRole('button', { name: 'Sky and ground: Night' }).click();
  await page.getByRole('button', { name: 'Dusk', exact: true }).click();
  await page.getByRole('button', { name: 'Stone', exact: true }).click();
  await expect.poll(() => kept(page)).toContain('"sky":"dusk"');
  await page.keyboard.press('Escape');
  await undo(page).click();
  await undo(page).click();
  await expect(page.getByRole('button', { name: 'Sky and ground: Night' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Backspace and Escape in a field belong to the field', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await addMove(page, 'Channel ahead');
  await page.getByRole('button', { name: 'Close the list' }).click();
  await moves(page).nth(1).click();
  const same = async (what: string) => {
    expect(await moves(page).count(), what).toBe(3);
    expect(await rows(page).filter({ hasText: 'hit-star' }).count(), what).toBe(1);
  };
  const fields: [string, Locator][] = [['the length of a movement', page.getByRole('textbox', { name: 'Length, seconds' })], ['the name of the project', page.locator('.eb-project')], ['the search', page.getByRole('searchbox', { name: 'Search effects' })]];
  for (const [name, field] of fields) {
    await field.click();
    await page.keyboard.press('End');
    for (const key of ['Backspace', 'Backspace', 'Delete', 'a', 'f', 'g', 'r', 's', 'k', '1', '0', 'Backspace']) await page.keyboard.press(key);
    await same(name);
    await page.keyboard.press('Escape');
    await same(`${name}, Escape`);
  }
  // the same in the list of movements, and in a number of an effect
  await page.getByRole('button', { name: 'Movement for the caster', exact: true }).click();
  await listOfMoves(page).getByRole('searchbox').fill('roll');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Backspace');
  await same('the search for a movement');
  await page.keyboard.press('Escape');
  await expect(listOfMoves(page)).toBeHidden();
  await rows(page).filter({ hasText: 'hit-star' }).click();
  await page.getByRole('textbox', { name: 'Size, exact' }).click();
  for (const key of ['Backspace', 'Backspace', 'Backspace', 'Backspace', 'Escape']) await page.keyboard.press(key);
  await same('the size of an effect');
  // Record is K now, and R turns
  await page.locator('.eb-canvas').click({ position: { x: 20, y: 200 } });
  await page.keyboard.press('k');
  await expect(page.locator('.eb-recording')).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.locator('.eb-recording')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a click on the name of a card does what one on its picture does, and a long list goes to its last line', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  const field = page.getByRole('list', { name: 'Effects', exact: true }), cards = field.locator('.eb-card');
  await cards.filter({ hasText: 'aura-heal' }).first().locator('.eb-nm').click();
  await expect(page.locator('.eb-looking')).toContainText('aura-heal');
  await page.keyboard.press('Escape');
  await expect(page.locator('.eb-looking')).toHaveCount(0);
  // with the wheel, to the very end
  await field.hover();
  await expect.poll(async () => { await page.mouse.wheel(0, 4000); return field.evaluate((e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 1); }).toBe(true);
  const last = cards.last(), name = (await last.getAttribute('data-id'))!;
  const box = (await last.locator('.eb-nm').boundingBox())!;
  await page.mouse.click(box.x + 10, box.y + box.height / 2);
  await expect(page.locator('.eb-looking')).toContainText(name);
  await page.keyboard.press('Escape');
  // the name is pulled onto the time line as the picture is
  const lane = (await page.locator('.eb-time').boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y - 20, { steps: 3 });
  await page.mouse.move(lane.x + lane.width / 2, lane.y + 60, { steps: 5 });
  await page.mouse.up();
  await expect(rows(page)).toHaveText([name]);
  await expect(page.locator('.eb-looking')).toHaveCount(0);

  // the list of movements in a low window
  await page.setViewportSize({ width: 1280, height: 560 });
  await page.getByRole('button', { name: 'Movement for the caster', exact: true }).click();
  const lines = listOfMoves(page).locator('.eb-move-lines'), final = lines.getByRole('button').last();
  await lines.hover();
  await expect.poll(async () => { await page.mouse.wheel(0, 2000); return lines.evaluate((e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 1); }).toBe(true);
  await expect(final).toBeInViewport({ ratio: 1 });
  await final.click();
  await expect(moves(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('movements with the keyboard alone', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  const button = page.getByRole('button', { name: 'Movement for the caster', exact: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(listOfMoves(page).getByRole('searchbox')).toBeFocused();
  await page.keyboard.type('swing');
  await page.keyboard.press('ArrowDown');
  await expect(listOfMoves(page).getByRole('button', { name: /^Add Swing/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(moves(page)).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(listOfMoves(page)).toBeHidden();
  await expect(button).toBeFocused();
  // on the time line: earlier, later, longer, to the other one, and away
  const first = moves(page).first(), second = moves(page).nth(1);
  await second.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(second).toHaveAttribute('aria-valuenow', '1.45');
  await page.keyboard.press('Control+ArrowRight');
  await expect(second).toHaveAttribute('aria-valuetext', /lasts 1.25 seconds/);
  await page.keyboard.press('ArrowUp');
  await expect(first).toBeFocused();
  await page.keyboard.press('Control+d');
  await expect(moves(page)).toHaveCount(3);
  await page.keyboard.press('Control+z');
  await expect(moves(page)).toHaveCount(2);
  await first.focus();
  await page.keyboard.press('Delete');
  await expect(moves(page)).toHaveCount(1);
  // who stands there
  await page.getByRole('button', { name: 'Caster: Person' }).focus();
  await page.keyboard.press('Enter');
  const who = page.getByRole('dialog', { name: 'Who casts' });
  await expect(who).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(who).toBeHidden();
  expect(errors).toEqual([]);
});

test('G, R and S take the chosen effect in the hand', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('hit-star');
  await page.getByRole('button', { name: 'Add hit-star', exact: true }).click();
  await pause(page);
  const card = page.locator('.eb-in-hand'), box = (await page.locator('.eb-canvas').boundingBox())!, side = page.getByRole('textbox', { name: 'Side, meters' }), size = page.getByRole('textbox', { name: 'Size, exact' });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
  // a number with one axis
  for (const key of ['g', 'x', '1', '.', '5']) await page.keyboard.press(key);
  await expect(card).toContainText('Move to the side');
  await page.keyboard.press('Enter');
  await expect(card).toBeHidden();
  await expect(side).toHaveValue('1.5');
  // with the pointer, and taken back
  await page.keyboard.press('g');
  await page.mouse.move(box.x + box.width / 2 + 90, box.y + box.height * 0.7 + 20, { steps: 4 });
  await expect(side).not.toHaveValue('1.5');
  await page.keyboard.press('Escape');
  await expect(side).toHaveValue('1.5');
  // a press keeps it, and does nothing else
  for (const key of ['s', '2']) await page.keyboard.press(key);
  await expect(card).toContainText('Size');
  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await expect(card).toBeHidden();
  await expect(size).toHaveValue('2');
  await page.keyboard.press('Control+z');
  await expect(size).toHaveValue('1');
  for (const key of ['r', '4', '5', 'Enter']) await page.keyboard.press(key);
  await expect(page.getByRole('textbox', { name: 'Turned, degrees' })).toHaveValue('45');
  expect(errors).toEqual([]);
});

test('what only the desktop shows stays in the project, and is said once and kindly', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page), one = { id: 'a', clip: 'clip:0a@1b', at: 100, for: 900, skip: 0, speed: 1, in: null, out: null, row: null, set: null };
  await started(page);
  await pause(page);
  const stage = {
    sky: 'day', ground: 'grass', caster: { model: 'game:0c11aa', stance: 'clip:0c@1b', moves: [one, { ...one, id: 'b', clip: 'plain:roll', at: 1200, for: null }], holds: [['right_hand', 'my:77aa']], scale: 1 },
    target: { model: 'file:/home/somebody/wolf.glb', holds: [], scale: 1 }, distance: 8, camera: { at: [0, 1, 0], yaw: 100, pitch: 10, distance: 7, fov: 40 }, turn: false, on_joints: true,
  };
  const project = { format: 1, name: 'From the desktop', steps: [{ id: 's1', use: 'hit-star', at: 200 }], own: {}, stage };
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await page.locator('.eb-opening input[type=file]').setInputFiles({ name: 'a.effect.json', mimeType: 'application/json', buffer: Buffer.from(new TextEncoder().encode(JSON.stringify(project))) });
  await expect(rows(page).filter({ hasText: 'hit-star' })).toHaveCount(1);
  await expect(page.locator('.eb-news')).toContainText('Glimmer for desktop shows it');
  await expect(page.locator('.eb-news').getByRole('button', { name: 'See Glimmer' })).toBeVisible();
  await expect(moves(page)).toHaveCount(2);
  await moves(page).first().click();
  await expect(page.locator('.eb-knobs')).toContainText('This one comes from your game. Glimmer for desktop shows it.');
  await page.getByRole('button', { name: 'Caster: From your game', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Who casts' })).toContainText('This one comes from your game.');
  await expect(page.getByRole('dialog', { name: 'Who casts' }).getByRole('link', { name: 'See Glimmer' })).toHaveAttribute('href', '/kiln/glimmer');
  await page.keyboard.press('Escape');
  // the file has all of it, a link nothing of somebody's own
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' }), coming = page.waitForEvent('download');
  await sheet.getByRole('button', { name: /^The project/ }).click();
  await sheet.getByRole('button', { name: 'Download', exact: true }).click();
  const stream = await (await coming).createReadStream(), parts: Uint8Array[] = [];
  for await (const part of stream) parts.push(part as Uint8Array);
  const file = JSON.parse(parts.map((p) => new TextDecoder().decode(p)).join(''));
  expect({ ...file.stage, camera: null }).toEqual({ ...stage, camera: null });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('.eb-news')).toContainText('Your own characters and models are not in it');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto('about:blank');
  await page.goto(link);
  await started(page);
  await expect(moves(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Caster: From your game', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Target: Person' })).toBeVisible();
  expect(await kept(page)).not.toContain('somebody');
  expect(errors).toEqual([]);
});

test('the stage is not empty for a moment when the time line takes some of its room', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect.poll(() => page.locator('.eb-canvas').evaluate((c: HTMLCanvasElement) => c.clientWidth > 800 && Math.abs(c.width / c.clientWidth - c.height / c.clientHeight) < 0.01)).toBe(true);
  // (whoever watches later is told later, in the same picture of the browser)
  const seen = page.evaluate(() => new Promise<number>((done) => {
    const canvas = document.querySelector<HTMLCanvasElement>('.eb-canvas')!, { height } = canvas, paper = document.createElement('canvas');
    [paper.width, paper.height] = [16, 16];
    new ResizeObserver((_, watcher) => {
      if (canvas.height === height) return;
      watcher.disconnect();
      const pen = paper.getContext('2d')!;
      pen.drawImage(canvas, 0, 0, 16, 16);
      done(pen.getImageData(0, 0, 16, 16).data.filter((v, i) => i % 4 < 3 && v > 8).length);
    }).observe(canvas);
  }));
  await page.getByRole('button', { name: 'Target: Nobody' }).click();
  await page.getByRole('dialog', { name: 'Who is hit' }).getByRole('button', { name: 'Person', exact: true }).click();
  expect(await seen).toBeGreaterThan(300);
  expect(errors).toEqual([]);
});

// without light only what is round the figures is drawn again: put together of many such parts, the picture has to be the one that is drawn as a whole
test('figures that moved leave nothing behind in the picture @every', async ({ page }) => {
  type Drawing = Window & { drawn?: string; count?: number };
  // the canvas itself is read after each picture: a screenshot can show an earlier one (WebKit)
  await page.addInitScript(() => {
    const own = requestAnimationFrame.bind(window), w = window as Drawing;
    window.requestAnimationFrame = (next) => own((now) => {
      next(now);
      const canvas = document.querySelector<HTMLCanvasElement>('.eb-canvas');
      if (w.count === undefined || !canvas) return;
      const picture = canvas.toDataURL();
      // (it is empty again where nothing was drawn since it was shown)
      if (picture.length > 50_000) [w.drawn, w.count] = [picture, w.count + 1];
    });
  });
  const errors = await open(page);
  await started(page);
  await pause(page);
  await empty(page);
  await addMove(page, 'Roll ahead');
  await page.getByRole('button', { name: 'Close the list' }).click();
  await page.getByRole('button', { name: 'Target: Nobody' }).click();
  await page.getByRole('dialog', { name: 'Who is hit' }).getByRole('button', { name: 'Person', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.evaluate(() => { (window as Drawing).count = 0; });
  /** What was drawn last, once nothing is drawn any more. */
  const seen = async (): Promise<string> => {
    let before = -1;
    await expect.poll(async () => { const count = await page.evaluate(() => (window as Drawing).count!), rests = count > 0 && count === before; before = count; return rests; }, { timeout: 30_000, intervals: [400] }).toBe(true);
    return page.evaluate(() => (window as Drawing).drawn!);
  };
  const ruler = page.locator('.eb-ruler');
  await ruler.focus();
  await page.keyboard.press('ArrowRight');
  const start = await seen();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(120);
  }
  const parts = await seen(), { width, height } = page.viewportSize()!;
  expect(parts === start).toBe(false);
  await page.setViewportSize({ width: width - 40, height: height - 30 });
  expect((await seen()) === parts).toBe(false);
  await page.setViewportSize({ width, height });
  expect((await seen()) === parts, 'put together of parts it is the same picture').toBe(true);
  expect(errors).toEqual([]);
});

test('a zip from Export and a mod open again', async ({ page }) => {
  await keepZips(page);
  const errors = await open(page);
  await started(page);
  await pause(page);
  const had = await rows(page).allTextContents();
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await sheet.getByRole('button', { name: /^On its own/ }).click();
  const { bytes } = await saved(page, sheet.getByRole('button', { name: 'Download the zip' }));
  await page.keyboard.press('Escape');
  await empty(page);
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  const opening = page.locator('.eb-opening');
  await opening.locator('input[type=file]').setInputFiles({ name: 'my-mod.kiln', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes) });
  await expect(opening).toContainText('It is open. Good to know:');
  await expect(opening).toContainText('A block file holds the effects, not the time line');
  await expect(opening).not.toContainText('add that file');
  await page.keyboard.press('Escape');
  await expect(rows(page)).toHaveCount(had.length);
  // what is no such thing ends in words
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await opening.locator('input[type=file]').setInputFiles({ name: 'x.kiln', mimeType: 'application/octet-stream', buffer: Buffer.from('PK nothing') });
  await expect(opening).toContainText('This file is damaged, or it is not a zip.');
  await expect(rows(page)).toHaveCount(had.length);
  expect(errors).toEqual([]);
});

test('one quiet line about the desktop, and once sent away it stays away', async ({ page }) => {
  const errors = await open(page), line = page.locator('.eb-desktop');
  await expect(line).toContainText('Glimmer for desktop is faster and shows your own character');
  await expect(line.getByRole('link')).toHaveAttribute('href', '/kiln/glimmer');
  await line.getByRole('button').click();
  await expect(line).toBeHidden();
  await page.reload();
  await expect(page.locator('.eb-stage')).toBeVisible();
  await expect(line).toBeHidden();
  expect(errors).toEqual([]);
});

test('movements with a finger @phone', async ({ page }, info) => {
  const errors = await open(page), pane = (name: string) => page.getByRole('button', { name, exact: true }).tap();
  await started(page);
  await pause(page);
  const fits = async (what: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(await small(page), what).toEqual([]);
    expect(await misplaced(page), what).toEqual([]);
  };
  await expect(page.locator('.eb-desktop')).toBeHidden();
  await pane('Time line');
  await page.getByRole('button', { name: 'Movement for the caster', exact: true }).tap();
  await fits('the list');
  const last = listOfMoves(page).getByRole('button', { name: /^Add/ }).last();
  await last.scrollIntoViewIfNeeded();
  await last.tap();
  await listOfMoves(page).getByRole('button', { name: /^Add Channel ahead/ }).tap();
  await page.getByRole('button', { name: 'Close the list' }).tap();
  // back to where the list was opened
  await expect(page.locator('.eb-time')).toBeVisible();
  await expect(moves(page)).toHaveCount(4);
  await pause(page);
  await moves(page).nth(2).tap();
  await fits('the time line');
  await page.screenshot({ path: info.outputPath('time.png') });
  await pane('Settings');
  await expect(page.locator('.eb-knobs h2')).toHaveText('Hold the hands ahead');
  await fits('the settings of a movement');
  await page.getByRole('button', { name: 'Target: Nobody' }).tap();
  await page.getByRole('dialog', { name: 'Who is hit' }).getByRole('button', { name: 'Person', exact: true }).tap();
  await fits('who is hit');
  await page.screenshot({ path: info.outputPath('who.png') });
  await page.getByRole('dialog', { name: 'Who is hit' }).getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Target: Person' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a picture and its keyframes with a finger @phone', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  const fits = async (what: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(await small(page), what).toEqual([]);
  };
  await page.getByRole('button', { name: 'Use your own picture' }).tap();
  await fits('nothing chosen yet');
  await choose(page, await drawn(page, 'flames', 'flames.png'));
  const sheet = bringing(page), fresh = sheet.getByRole('button', { name: 'New effect' });
  await expect(fresh).toBeInViewport({ ratio: 1 });
  await expect(sheet.locator('.eb-comes-out canvas')).toBeInViewport({ ratio: 1 });
  await fits('a sheet');
  await page.screenshot({ path: info.outputPath('sheet.png') });
  await fresh.tap();
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Orbit/ }).tap();
  await expect(keysOn(page, 'place')).toHaveCount(9);
  await page.screenshot({ path: info.outputPath('keys.png') });
  expect(errors).toEqual([]);
});

/** What can be pressed and is there, but is too small for a finger: how large the place is that answers to it. */
const small = (page: Page) => page.evaluate(() => {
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
test('one part at a time, large enough for a finger @phone', async ({ page }) => {
  const errors = await open(page);
  await started(page);
  await pause(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await small(page), 'effects').toEqual([]);
  await expect(page.locator('.eb-time')).toBeHidden();
  await page.getByRole('button', { name: 'Time line', exact: true }).tap();
  await expect(page.locator('.eb-time')).toBeVisible();
  await expect(page.locator('.eb-shelf')).toBeHidden();
  expect(await small(page), 'time').toEqual([]);
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  await expect(page.locator('.eb-knobs')).toBeVisible();
  await page.getByRole('button', { name: 'Export', exact: true }).tap();
  await expect(page.getByRole('dialog', { name: 'Take it into your mod' })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).tap();
  expect(errors).toEqual([]);
});

// (345: what a window 360 wide leaves beside its scroll bar)
for (const [width, height] of [[320, 568], [345, 640], [360, 640], [568, 320], [667, 375], [844, 390]] as const)
  test(`every button has its place on a ${width}x${height} screen @phone`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const errors = await open(page);
    await started(page);
    await pause(page);
    expect(await page.locator('.eb-look button:visible').count()).toBeGreaterThan(4);
    expect(await misplaced(page)).toEqual([]);
    // the row of kinds is as high as its buttons, and there is room for effects under it
    const [kinds, kind, cards] = await Promise.all([page.locator('.eb-rail:visible'), page.locator('.eb-rail:visible button').first(), page.locator('.eb-shelf .eb-card').first()].map((x) => x.boundingBox()));
    expect(kind!.height).toBeGreaterThanOrEqual(42);
    expect(kinds!.y + kinds!.height).toBeGreaterThanOrEqual(kind!.y + kind!.height);
    expect(cards!.y).toBeGreaterThan(kinds!.y + kinds!.height);
    await page.locator('.eb-rail:visible').getByRole('button', { name: 'Hit', exact: true }).tap();
    await expect(page.locator('.eb-shelf .eb-card').first()).toContainText('hit-');
    await page.screenshot({ path: info.outputPath('shelf.png') });
    const main = (await page.getByRole('button', { name: 'Export', exact: true }).boundingBox())!;
    expect(main.x + main.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    // whatever is behind the picture, the button beside it stays whole
    await page.getByRole('button', { name: 'Use your own picture' }).tap();
    await choose(page, await drawn(page, 'flames', 'flames.png'));
    await bringing(page).getByRole('button', { name: 'What is see-through' }).tap();
    expect(await misplaced(page, '.eb-bring-under'), 'a picture').toEqual([]);
    await bringing(page).getByRole('button', { name: 'Close', exact: true }).tap();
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
    expect(await misplaced(page), 'an effect is open').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });

const projectLines = ['<KilnDependency Include="glimmerfx" Version="^0.1.2" />', '<None Update="glimmer/**" CopyToOutputDirectory="PreserveNewest" />'];

test('a weapon starter swings, spreads and goes straight into a mod @every', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  await expect(page.locator('.eb-no-stage')).toHaveCount(0);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('For weapons, armor, gliders').click();
  const pick = page.getByRole('dialog', { name: 'For weapons, armor, gliders' });
  await expect(pick.getByRole('link')).toHaveAttribute('href', '/kiln/glimmer');
  await page.screenshot({ path: info.outputPath('starters.png') });
  await button('Flame Blade').click();
  await expect(pick).toBeHidden();
  await expect(page.getByLabel('Sits on', { exact: true })).toHaveValue('weapon');
  const along = knob(page, 'Along the weapon');
  await along.press('End');
  await expect(along).toHaveValue('1000');
  await button('Spread along it').click();
  await expect(along).toHaveValue('565');
  await button('Look at it').click();
  await expect.poll(() => page.locator('.eb-clock b').textContent()).not.toBe('0.00');
  await page.screenshot({ path: info.outputPath('blade.png') });
  await button('Swing it').click();
  await expect(button('Swing it')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Pause');
  await expect.poll(async () => Number(await page.locator('.eb-clock b').textContent())).toBeGreaterThan(0.32);
  await page.screenshot({ path: info.outputPath('swing.png') });
  await pause(page);
  await page.locator('.eb-open').click();
  const held = knob(page, 'Stays on it');
  await expect(held).toBeVisible();
  await held.press('Home');
  await expect(knob(page, 'Rises')).toBeHidden();
  await held.press('End');
  await expect(knob(page, 'Rises')).toBeVisible();
  await page.screenshot({ path: info.outputPath('hold.png') });
  await page.locator('.eb-back').click();
  // Trying another movement plays the effect with it, then returns to the same paused pose.
  const time = await page.locator('.eb-clock b').textContent();
  await button('Movement for the caster').click();
  const roll = listOfMoves(page).getByRole('button', { name: /^Add Roll ahead/ });
  await roll.hover();
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Pause');
  await expect.poll(() => page.locator('.eb-clock b').textContent()).not.toBe(time);
  await button('Close the list').click();
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Play');
  await expect(page.locator('.eb-clock b')).toHaveText(time!);
  await button('Export').click();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await expect(sheet.getByLabel('Item type')).toHaveValue('weapon');
  await sheet.getByLabel('Item name').fill('ember-blade');
  await expect(sheet).toContainText('Kiln alone');
  await expect(sheet).toContainText('"visual"');
  await expect(sheet).toContainText('beside kiln.mod.json or your project file (.csproj)');
  await expect(sheet).not.toContainText('KilnDependency');
  await page.screenshot({ path: info.outputPath('kiln.png') });
  await sheet.getByLabel('Item type').selectOption('heavy');
  await expect(sheet).toContainText('^0.1.2');
  for (const line of projectLines) await expect(sheet.locator('.eb-code').filter({ hasText: line }).getByRole('button', { name: 'Copy' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('project-file.png') });
  await expect(sheet).toContainText('Fx.AddFile("glimmer/flame-blade.json");');
  await expect(sheet).toContainText('Fx.Wear("ember-blade", "flame-blade-2")');
  expect(errors).toEqual([]);
});

test('a helmet starter can be edited and exported with a finger @phone', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await keepZips(page);
  const errors = await open(page);
  await started(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('For weapons, armor, gliders').tap();
  await page.getByRole('combobox', { name: 'What is it?' }).selectOption('helmet');
  await page.screenshot({ scale: 'css', path: info.outputPath('picker.png') });
  await button('Frost Crown').tap();
  await expect(button('Settings')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Sits on', { exact: true })).toHaveValue('head');
  await button('Look at it').tap();
  await expect.poll(() => page.locator('.eb-clock b').textContent()).not.toBe('0.00');
  await page.screenshot({ scale: 'css', path: info.outputPath('crown.png') });
  await button('Swing it').tap();
  await expect(button('Swing it')).toHaveAttribute('aria-pressed', 'true');
  expect(await misplaced(page, '.eb-panes, .eb-gear')).toEqual([]);
  await button('Export').tap();
  const sheet = page.getByRole('dialog', { name: 'Take it into your mod' });
  await expect(sheet.getByLabel('Item type')).toHaveValue('helmet');
  await sheet.getByLabel('Item name').fill('ember-helm');
  await expect(sheet).toContainText('^0.1.2');
  await page.screenshot({ scale: 'css', path: info.outputPath('gear.png') });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 568 });
  for (const line of projectLines) {
    const block = sheet.locator('.eb-code').filter({ hasText: line });
    await block.getByRole('button', { name: 'Copy' }).tap();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(line);
    expect(await block.locator('pre, button, .eb-code-cap').evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth))).toBe(true);
  }
  await page.screenshot({ scale: 'css', path: info.outputPath('project-narrow.png') });
  await page.setViewportSize(size);
  await page.screenshot({ scale: 'css', path: info.outputPath('project-file.png') });
  const { files } = await saved(page, button('Download the zip'));
  for (const line of projectLines) expect(strFromU8(files['README.txt'])).toContain(line);
  const data = JSON.parse(strFromU8(files['glimmer/frost-crown.json']));
  expect(data.gear['ember-helm']).toBe('frost-crown-2');
  expect(data.sequences[data.gear['ember-helm']][0]).toContain('on=head');
  await sheet.getByRole('button', { name: 'Close', exact: true }).tap();
  await button('Effects').tap();
  await button('For weapons, armor, gliders').tap();
  await page.getByRole('combobox', { name: 'What is it?' }).selectOption('daggers');
  await expect(page.getByLabel('Plain model', { exact: true })).toHaveValue('daggers');
  await button('Frost Blade').tap();
  await expect(knob(page, 'Along the weapon')).toBeVisible();
  await button('Spread along it').tap();
  await page.screenshot({ scale: 'css', path: info.outputPath('daggers.png') });
  expect(await misplaced(page, '.eb-panes, .eb-gear')).toEqual([]);
  await page.setViewportSize({ width: 320, height: 568 });
  await button('Look at it').tap();
  const tabs = await page.locator('.eb-panes').boundingBox();
  expect(tabs!.y + tabs!.height).toBeLessThanOrEqual(568);
  await page.screenshot({ scale: 'css', path: info.outputPath('narrow.png') });
  expect(errors).toEqual([]);
});

test('moments on a game piece keep its name or ID from the picker to the zip @every', async ({ page }, info) => {
  await keepZips(page);
  const errors = await open(page);
  await started(page);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('For weapons, armor, gliders').click();
  const picker = page.getByRole('dialog', { name: 'For weapons, armor, gliders' });
  await picker.getByLabel('What is it?').selectOption('helmet');
  await picker.getByLabel('Item source').selectOption('game');
  await picker.getByLabel('Name or ID').fill('Example Hood');
  await expect(picker).toContainText('/fx worn');
  await page.screenshot({ path: info.outputPath('game-picker.png') });
  await button('Frost Crown').click();
  await page.getByLabel('Plays', { exact: true }).selectOption('when');
  await expect(page.getByLabel('When', { exact: true })).toHaveValue('hit');
  await button('Export').click();
  const sheet = page.locator('.eb-export'), name = sheet.getByLabel('Name or ID');
  await expect(name).toHaveValue('Example Hood');
  await expect(sheet).toContainText('"game:Example Hood"');
  await name.fill('Armor_T0_Example_Hood');
  await expect(sheet).toContainText('"Armor_T0_Example_Hood"');
  await name.fill('0x1A2B');
  await expect(sheet.getByAltText('Your effect at this moment')).toHaveAttribute('src', /^blob:/);
  await page.screenshot({ path: info.outputPath('game-export.png') });
  const { files } = await saved(page, button('Download the zip'));
  expect(strFromU8(files['README.txt']).split('\n')[0]).toBe('For 0x1A2B.');
  expect(strFromU8(files['glimmer/frost-crown.json'])).toContain('"0x1A2B"');
  expect(errors).toEqual([]);
});

test('moments on a glider follow the wing and export independent clocks @every', async ({ page }, info) => {
  await keepZips(page);
  const errors = await open(page);
  await started(page);
  await expect(page.locator('.eb-no-stage')).toHaveCount(0);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  await button('For weapons, armor, gliders').click();
  await page.getByRole('combobox', { name: 'What is it?' }).selectOption('glider');
  await button('Feathers while I glide').click();
  await expect(field('Sits on')).toHaveValue('back');
  await expect(field('While')).toHaveValue('gliding');
  await expect(field('While')).toContainText('the wing is open');
  await expect(field('While').locator('[value="not worn"]')).toHaveCount(0);
  // A project that is still loading begins at 0 again: let it run before the clock is stopped.
  await expect.poll(async () => Number(await page.locator('.eb-clock b').textContent()), { timeout: 20000 }).toBeGreaterThan(0.3);
  await pause(page);
  const before = await page.locator('.eb-clock b').textContent();
  await button('Repeat').click();
  await expect(button('Repeat')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.eb-card').first().locator('.eb-pic').click();
  await expect(page.locator('.eb-which')).toContainText('Looking at');
  await button('Try it').click();
  await expect(button('Stop')).toBeVisible();
  await expect(page.locator('.eb-which')).toContainText('While you glide');
  await expect.poll(async () => Number(await page.locator('.eb-clock b').textContent())).toBeGreaterThan(0.3);
  await page.screenshot({ path: info.outputPath('glide.png') });
  await button('Stop').click();
  await expect(page.locator('.eb-clock b')).toHaveText(before!);
  await expect(button('Repeat')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.eb-go')).toHaveAttribute('aria-label', 'Play');
  await button('Duplicate').click();
  await field('Plays').selectOption('when');
  await expect(field('When')).toHaveValue('gliding-start');
  await expect(field('When')).toContainText('you equip the glider');
  await expect(field('When').locator('[value="parry"], [value="blocked"]')).toHaveText(['you block a hit', 'you parry']);
  await expect(rows(page).locator('small')).toHaveText(['1 · While you glide', '2 · When you open the glider']);
  await field('When').selectOption('hit');
  const enter = async (name: string, value: string) => {
    await field(name).fill(value);
    await field(name).press('Enter');
  };
  await enter('For, seconds', '3');
  await enter('At most every, seconds', '0.5');
  await enter('At least, damage', '15');
  await field('Damage').selectOption('fire');
  await field('Only while').selectOption('health<30');
  await enter('Only while percent', '42');
  await expect(field('Only while')).toHaveValue('health<42');
  await field('Until').selectOption('gliding-end');
  await button('Try it').click();
  await expect(page.locator('.eb-which')).toContainText('When you are hit');
  expect(await misplaced(page, '.eb-gear, .eb-panes')).toEqual([]);
  await page.screenshot({ path: info.outputPath('hit.png') });
  await expect(page.locator('.eb-which')).not.toContainText('Trying', { timeout: 45000 });
  await button('Export').click();
  await expect(field('Item type')).toHaveValue('glider');
  await field('Item name').fill('swan-glider');
  const sheet = page.locator('.eb-export');
  await expect(sheet).toContainText('^0.1.3');
  await expect(sheet).not.toContainText('Fx.Wear');
  const { files } = await saved(page, button('Download the zip'));
  const data = JSON.parse(strFromU8(files['glimmer/feathers.json']));
  expect(data.gear['swan-glider']).toEqual([
    { play: 'feathers', while: 'gliding' },
    { play: 'feathers-2', when: 'hit', for: 3000, cooldown: 500, min: 15, damage: 'fire', while: 'health<42', until: 'gliding-end' },
  ]);
  expect(Object.keys(data.effects)).toHaveLength(1);
  await page.keyboard.press('Escape');
  await field('When').selectOption('parry');
  await expect(field('At least, damage')).toHaveCount(0);
  await button('Export').click();
  for (const text of ['"glimmerfx": "^0.1.4"', '"kiln": ">=0.2.0-dev.33.42"', '<KilnDependency Include="kiln" Version=">=0.2.0-dev.33.42" />']) await expect(sheet).toContainText(text);
  expect(errors).toEqual([]);
});

test('moments for a whole set and a custom type fit the inspector and tabs @phone @every', async ({ page }, info) => {
  const errors = await open(page);
  await started(page);
  const phone = info.project.name === 'phone';
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  await button('For weapons, armor, gliders').click();
  await page.getByRole('combobox', { name: 'What is it?' }).selectOption('set');
  await button('Ember Chest').click();
  await field('Plays').selectOption('when');
  await expect(field('For, seconds')).toHaveValue('3');
  await field('When').selectOption('equip');
  await expect(field('When')).toContainText('the set is complete');
  await expect(field('Damage')).toHaveCount(0);
  await button('Add another when').click();
  await field('When 2').selectOption('jump');
  await field('Only while').selectOption('not gliding');
  await button('Add another only while').click();
  await field('Only while 2').selectOption('combat');
  await button('Try it').click();
  await expect(page.locator('.eb-which')).toContainText('When the set is complete or you jump');
  await page.screenshot({ scale: 'css', path: info.outputPath('inspector.png') });
  if (phone) {
    await page.setViewportSize({ width: 320, height: 568 });
    await field('Only while 2').scrollIntoViewIfNeeded();
    expect(await misplaced(page, '.eb-gear, .eb-panes')).toEqual([]);
    const trying = await page.locator('.eb-trying').boundingBox();
    if (trying) expect(trying.x + trying.width).toBeLessThan(140);
    const tabs = await page.locator('.eb-panes').boundingBox();
    expect(tabs!.y + tabs!.height).toBeLessThanOrEqual(568);
    await page.screenshot({ scale: 'css', path: info.outputPath('narrow.png') });
    await button('Time line').tap();
    await page.screenshot({ scale: 'css', path: info.outputPath('groups.png') });
  }
  await button('Export').click();
  await expect(field('Item type')).toHaveValue('set');
  await field('Set name').fill('swan');
  await field('Piece 1').fill('swan-hood');
  await button('Add a piece').click();
  await field('Source of piece 2').selectOption('game');
  await field('Piece 2 name or ID').fill('Example Coat');
  await button('Add a piece').click();
  await field('Piece 3').fill('swan-boots');
  await field('Pieces needed').fill('2');
  const sheet = page.locator('.eb-export');
  await expect(sheet).toContainText('"set:swan"');
  await expect(sheet).toContainText('"need": 2');
  await expect(sheet).toContainText('["swan-hood", "game:Example Coat", "swan-boots"]');
  await page.screenshot({ scale: 'css', path: info.outputPath('set.png') });
  await field('Item type').selectOption('type');
  await field('Armor type').fill('healer');
  await button('Remove piece 3').click();
  await field('Piece 1').fill('dawn-*');
  await field('Piece 2 name or ID').fill('0x10F9');
  await expect(sheet).toContainText('"type:healer"');
  await expect(sheet).toContainText('"types": {"healer": ["dawn-*", "0x10F9"]}');
  await expect(sheet).not.toContainText('"sets"');
  expect(errors).toEqual([]);
});
