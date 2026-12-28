// Right clicks on the Effect Builder (/kiln/effect-builder): the right thing is chosen, its menu has the right lines, and nothing else is hit.
import { expect, test, type Locator, type Page } from '@playwright/test';

// the site has no @types/node; Playwright runs this in Node, and wants a Buffer for a file
declare const Buffer: { from(data: string, as: string): any };

const rows = (page: Page) => page.locator('.eb-item .eb-row-name');
const bars = (page: Page) => page.locator('.eb-item .eb-span');
const menu = (page: Page) => page.getByRole('menu');
const lines = (page: Page) => page.locator('.eb-menu-text');
const line = (page: Page, name: string) => menu(page).locator('.eb-menu-line').filter({ has: page.getByText(name, { exact: true }) });
const right = { button: 'right' } as const;
const undo = (page: Page) => page.keyboard.press('Control+z');
/** The first visit has a play with four effects. It stands still, half a second after its beginning. */
async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/kiln/effect-builder');
  await expect(rows(page).first()).toBeAttached();
  await expect(page.locator('.eb-wait')).toHaveCount(0, { timeout: 40_000 });
  const button = page.locator('.eb-go');
  if ((await button.getAttribute('aria-label')) === 'Pause') await button.click();
  await expect(button).toHaveAttribute('aria-label', 'Play');
  await expect(rows(page)).toHaveText(['ground-sigil', 'wave-light', 'hole-void', 'hit-star']);
  await page.evaluate(() => document.querySelector('.eb')!.scrollIntoView());
  return errors;
}
const seek = async (page: Page, seconds: number) => {
  const ruler = page.getByRole('slider', { name: 'Time marker' });
  await ruler.focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < Math.round(seconds / 0.05); i++) await page.keyboard.press('ArrowRight');
  await expect(ruler).toHaveAttribute('aria-valuenow', String(seconds));
};
const starts = (page: Page, i: number) => bars(page).nth(i).getAttribute('aria-valuenow').then(Number);
/** An empty place of the time line, at this second. */
const free = async (page: Page, second: number, below = page.locator('.eb-row-empty')) => {
  await below.scrollIntoViewIfNeeded();
  const ruler = (await page.locator('.eb-ruler').boundingBox())!, first = (await bars(page).first().boundingBox())!, last = (await bars(page).last().boundingBox())!, at = [await starts(page, 0), await starts(page, 3)] as const;
  const box = (await below.boundingBox())!, per = (last.x - first.x) / (at[1] - at[0]);
  return { x: ruler.x + second * per, y: box.y + box.height / 2 };
};
const stage = async (page: Page, x: number, y: number) => { const b = (await page.locator('.eb-canvas').boundingBox())!; return { x: b.x + b.width * x, y: b.y + b.height * y }; };

test('an effect: what isn’t chosen is chosen, every line does what its button does, and one step back undoes it', async ({ page }, info) => {
  const errors = await open(page);
  await seek(page, 0.6);
  await bars(page).nth(1).click(right);
  await expect(lines(page)).toHaveText(['Open it up', 'Look at it', 'Show only this', 'Turn it off', 'Copy', 'Duplicate', 'Move to the marker', 'Delete']);
  await expect(page.locator('.eb-knobs h2')).toHaveText('wave-light');
  await page.screenshot({ path: info.outputPath('effect.png') });
  await line(page, 'Duplicate').click();
  await expect(menu(page)).toHaveCount(0);
  await expect(rows(page)).toHaveText(['ground-sigil', 'wave-light', 'wave-light', 'hole-void', 'hit-star']);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);

  await rows(page).nth(1).click(right);
  await line(page, 'Move to the marker').click();
  await expect.poll(() => starts(page, 1)).toBe(0.6);
  // what can't be done now is gray and says why, and a click on it does nothing
  await rows(page).nth(1).click(right);
  await expect(line(page, 'Move to the marker')).toHaveAttribute('aria-disabled', 'true');
  await expect(async () => {
    await line(page, 'Move to the marker').hover();
    await expect(page.locator('.eb-tip')).toHaveText('It begins there already', { timeout: 1500 });
  }).toPass();
  // beside the menu, not over its next line
  const tip = (await page.locator('.eb-tip').boundingBox())!, list = (await menu(page).boundingBox())!;
  expect(tip.x >= list.x + list.width || tip.x + tip.width <= list.x, JSON.stringify([tip, list])).toBe(true);
  await page.screenshot({ path: info.outputPath('gray.png') });
  await line(page, 'Move to the marker').click({ force: true });
  await expect(menu(page)).toBeVisible();
  await line(page, 'Turn it off').click();
  await rows(page).nth(1).click(right);
  await line(page, 'Turn it on').click();
  await rows(page).nth(1).click(right);
  await line(page, 'Show only this').click();
  await rows(page).nth(1).click(right);
  await line(page, 'Show the others again').click();
  await rows(page).nth(1).click(right);
  await line(page, 'Delete').click();
  await expect(rows(page)).toHaveText(['ground-sigil', 'hole-void', 'hit-star']);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);

  // one step deeper: its layers and its light
  await rows(page).nth(0).click(right);
  await line(page, 'Open it up').click();
  await expect(page.locator('.eb-back')).toBeVisible();
  await expect(rows(page).first()).not.toHaveText('ground-sigil');
  const layers = await rows(page).count();
  await rows(page).nth(1).click(right);
  await expect(lines(page)).toHaveText(['Show only this', 'Turn it off', 'Duplicate', 'Delete']);
  await page.screenshot({ path: info.outputPath('layer.png') });
  await line(page, 'Duplicate').click();
  await expect(rows(page)).toHaveCount(layers + 1);
  const { x, y } = (await page.locator('.eb-ruler').boundingBox())!;
  await page.mouse.click(x + 200, y + 12, right);
  await expect(lines(page)).toHaveText(['Add a blank layer', 'Put the marker here', 'Back to all effects']);
  await page.screenshot({ path: info.outputPath('time-open.png') });
  await line(page, 'Back to all effects').click();
  await expect(rows(page)).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('a menu turns over at the edge, and closes beside it, with the wheel and with its thing', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page), room = page.viewportSize()!;
  // a click elsewhere closes it and still does what it is for
  await rows(page).nth(1).click(right);
  await expect(menu(page)).toBeVisible();
  await rows(page).nth(2).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(page.locator('.eb-knobs h2')).toHaveText('hole-void');
  // another right click opens the other one
  await rows(page).nth(1).click(right);
  await expect(line(page, 'Open it up')).toBeVisible();
  const at = await free(page, 1);
  await page.mouse.click(at.x, at.y, right);
  await expect(lines(page)).toHaveText(['Add an effect here', 'Paste here', 'Put the marker here']);
  await page.mouse.move(at.x, at.y - 30);
  await page.mouse.wheel(0, 40);
  await expect(menu(page)).toHaveCount(0);

  // in the last corner all of it is in the window, and beside the pointer
  const knob = page.locator('.eb-knobs .eb-named', { hasText: 'Turned' });
  await knob.scrollIntoViewIfNeeded();
  const label = (await knob.locator('.eb-named-label').boundingBox())!, x = label.x + label.width / 2, y = label.y + label.height / 2;
  await page.mouse.click(x, y, right);
  const box = (await menu(page).boundingBox())!;
  await page.screenshot({ path: info.outputPath('corner.png') });
  expect(box.x >= 6 && box.y >= 6 && box.x + box.width <= room.width - 6 && box.y + box.height <= room.height - 6, JSON.stringify(box)).toBe(true);
  expect(box.x + box.width <= x || box.x >= x || box.y >= y || box.y + box.height <= y, JSON.stringify([box, x, y])).toBe(true);
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);

  // another project comes with the address while a menu is open: its row is gone, and nothing else is hit
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('.eb-news')).toContainText('The link is copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await rows(page).nth(3).click();
  await page.keyboard.press('Delete');
  await rows(page).nth(2).click();
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Control+d');
  await expect(rows(page)).toHaveCount(5);
  await rows(page).nth(4).click(right);
  await expect(menu(page)).toBeVisible();
  await page.evaluate((hash) => (location.hash = hash), new URL(link).hash);
  await expect(rows(page)).toHaveCount(4);
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('on the stage the right button still moves the camera, and a click with it opens a menu', async ({ page }, info) => {
  const errors = await open(page), at = await stage(page, 0.86, 0.45), ring = page.locator('.eb-holds');
  await seek(page, 0.6);
  // the ring of the chosen effect stands still as long as the camera does
  const place = () => ring.evaluate((n) => (n as HTMLElement).style.translate), was = await place();
  const settled = async () => {
    for (let last = '', same = 0; same < 5; await page.waitForTimeout(200)) {
      const now = await place();
      same = now === last ? same + 1 : 0;
      last = now;
    }
  };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down(right);
  await page.mouse.move(at.x - 60, at.y - 20, { steps: 5 });
  await page.mouse.up(right);
  await expect.poll(place).not.toBe(was);
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press('a');
  await page.waitForTimeout(100);
  await settled();

  await page.mouse.click(at.x, at.y, right);
  await expect(lines(page)).toHaveText(['Add an effect here', 'Paste here', 'From ahead', 'From the side', 'From above', 'Show everything', 'Larger stage']);
  await page.screenshot({ path: info.outputPath('stage.png') });
  await line(page, 'Add an effect here').click();
  await expect(page.locator('.eb-news')).toContainText('Pick an effect on the left. It goes where the ring is.');
  await expect(page.locator('.eb-here')).toBeVisible();
  const here = (await page.locator('.eb-here path').last().boundingBox())!;
  expect(Math.hypot(here.x + here.width / 2 - at.x, here.y + here.height / 2 - at.y)).toBeLessThan(6);
  await page.screenshot({ path: info.outputPath('stage-here.png') });
  await expect(page.getByRole('searchbox', { name: 'Search effects' })).toBeFocused();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('ground-sigil');
  await page.locator('.eb-card:visible').first().hover();
  await page.getByRole('button', { name: 'Add ground-sigil', exact: true }).click();
  await expect(rows(page)).toHaveCount(5);
  await expect(page.locator('.eb-here')).toBeHidden();
  await expect(page.locator('.eb-news')).toBeEmpty();
  const number = (name: string) => page.getByRole('textbox', { name: `${name}, meters`, exact: true }).inputValue().then(Number);
  await expect.poll(async () => Math.abs(await number('Side')) + Math.abs(await number('Ahead'))).toBeGreaterThan(0.5);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);
  // Escape takes "here" back
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('');
  await page.mouse.click(at.x, at.y, right);
  await line(page, 'Add an effect here').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.eb-here')).toBeHidden();
  await expect(page.locator('.eb-news')).toBeEmpty();

  // an effect, also under the ring one pulls it by, and somebody
  await rows(page).nth(0).click();
  await expect(ring.locator('.eb-hold').first()).toBeVisible();
  const [x, y] = (await place()).split(' ').map(parseFloat), canvas = (await page.locator('.eb-canvas').boundingBox())!;
  await page.mouse.click(canvas.x + x! + 60, canvas.y + y!, right);
  await expect(line(page, 'Open it up')).toBeVisible();
  await page.screenshot({ path: info.outputPath('stage-effect.png') });
  await page.keyboard.press('Escape');
  await page.mouse.click(canvas.x + x!, canvas.y + y!, right);
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.eb-who-button[data-end=caster]').click(right);
  await expect(lines(page)).toHaveText(['Choose a movement', 'Somebody else', 'Look at them', 'Take them away']);
  await page.screenshot({ path: info.outputPath('figure.png') });
  await line(page, 'Somebody else').click();
  await expect(page.getByRole('dialog', { name: 'Who casts' })).toBeVisible();
  await page.keyboard.press('Escape');

  // held in the hand: a right click lets go of it and opens nothing
  await rows(page).nth(0).click();
  await page.mouse.move(at.x, at.y);
  await page.keyboard.press('g');
  await page.mouse.move(at.x - 40, at.y + 10, { steps: 4 });
  await expect(page.locator('.eb-in-hand')).toBeVisible();
  await page.mouse.click(at.x - 40, at.y + 10, right);
  await expect(page.locator('.eb-in-hand')).toBeHidden();
  await expect(menu(page)).toHaveCount(0);
  await expect.poll(() => number('Side')).toBe(0);

  await page.mouse.click(at.x, at.y, right);
  await line(page, 'Larger stage').click();
  await expect(page.locator('.eb')).toHaveClass(/eb-large/);
  const middle = await stage(page, 0.9, 0.5);
  await page.mouse.click(middle.x, middle.y, right);
  await line(page, 'Back to the tools').click();
  await expect(page.locator('.eb')).not.toHaveClass(/eb-large/);
  expect(errors).toEqual([]);
});

test('keyframes: the picked ones stay picked, and a track and an empty place have menus of their own', async ({ page }, info) => {
  const errors = await open(page), keys = (track: string) => page.locator(`.eb-key-lane[data-track=${track}] .eb-key`), picked = page.locator('.eb-key[aria-pressed=true]');
  await seek(page, 0.6);
  await rows(page).nth(0).click();
  await page.locator('.eb-row.eb-on .eb-unfold').click();
  await page.locator('.eb-key-bar').getByRole('button', { name: /^Swing/ }).click();
  await expect(keys('place')).toHaveCount(3);
  await keys('place').nth(0).click();
  await keys('place').nth(1).click({ modifiers: ['Shift'] });
  await expect(picked).toHaveCount(2);
  await keys('place').nth(1).click(right);
  await expect(picked).toHaveCount(2);
  await expect(lines(page)).toHaveText(['Copy', 'Duplicate at the marker', 'Even', 'Soft', 'Speeds up', 'Slows down', 'Jumps', 'Delete']);
  await page.screenshot({ path: info.outputPath('keys.png') });
  await menu(page).getByRole('menuitemradio', { name: 'Jumps' }).click();
  await expect(keys('place').nth(1)).toHaveAttribute('data-ease', 'hold');
  await keys('place').nth(0).click(right);
  await expect(menu(page).getByRole('menuitemradio', { name: 'Jumps' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  // one that isn't picked is, alone. The last one goes nowhere, so it has no kinds of going on
  await keys('place').nth(2).click(right);
  await expect(picked).toHaveCount(1);
  await expect(lines(page)).toHaveText(['Copy', 'Duplicate at the marker', 'Delete']);
  await line(page, 'Copy').click();
  await expect(page.locator('.eb-news')).toContainText('The key is copied');

  const lane = page.locator('.eb-key-lane[data-track=size]'), box = (await lane.boundingBox())!;
  await page.mouse.click(box.x + 120, box.y + box.height / 2, right);
  await expect(lines(page)).toHaveText(['Set a key here', 'Paste keys here', 'Put the marker here']);
  await page.screenshot({ path: info.outputPath('lane.png') });
  await line(page, 'Set a key here').click();
  await expect(keys('size')).toHaveCount(1);
  const key = (await keys('size').first().boundingBox())!;
  expect(Math.abs(key.x + key.width / 2 - box.x - 120)).toBeLessThan(8);
  await page.mouse.click(box.x + 280, box.y + box.height / 2, right);
  await line(page, 'Paste keys here').click();
  await expect(keys('place')).toHaveCount(4);

  const track = page.getByRole('group', { name: 'Way', exact: true }).locator('.eb-key-who');
  await track.click(right);
  await expect(lines(page)).toHaveText([/^(Set a|Delete the) key at the marker$/, 'Choose all its keys', 'Delete its keys']);
  await page.screenshot({ path: info.outputPath('track.png') });
  await line(page, 'Choose all its keys').click();
  await expect(picked).toHaveCount(4);
  await track.click(right);
  await line(page, 'Delete its keys').click();
  await expect(keys('place')).toHaveCount(0);
  await undo(page);
  await expect(keys('place')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('movements, and an empty place on the time line: here is where the pointer was', async ({ page }, info) => {
  const errors = await open(page), moves = page.locator('.eb-move'), list = page.getByRole('region', { name: 'Movements' }), begins = () => moves.evaluateAll((all) => all.map((b) => Number(b.getAttribute('aria-valuenow'))).sort((a, b) => a - b));
  const had = await moves.count();
  await seek(page, 0.6);
  let at = await free(page, 1.2, page.locator('.eb-cast[data-end=caster] .eb-cast-rows'));
  if (had) await moves.first().click(right);
  else await page.locator('.eb-cast[data-end=caster] .eb-who').first().click(right);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Movement for the caster', exact: true }).click();
  await list.getByRole('button', { name: /^Add Channel ahead/ }).click();
  await list.getByRole('button', { name: 'Close the list' }).click();
  await expect(moves).toHaveCount(had + 3);

  await moves.last().click(right);
  await expect(lines(page)).toHaveText(['Replace it', 'Copy', 'Duplicate', 'Move to the marker', 'Take it apart', 'Delete']);
  await page.screenshot({ path: info.outputPath('movement.png') });
  await line(page, 'Delete').click();
  await expect.poll(() => moves.count()).toBeLessThan(had + 3);
  await undo(page);
  await expect(moves).toHaveCount(had + 3);
  await moves.last().click(right);
  await line(page, 'Replace it').click();
  await expect(list).toContainText('Takes the place of the picked movement');
  await list.getByRole('button', { name: 'Close the list' }).click();

  // an effect goes in at the second under the pointer
  at = await free(page, 1.2);
  await page.mouse.click(at.x, at.y, right);
  await expect(line(page, 'Paste here')).toHaveAttribute('aria-disabled', 'true');
  await page.screenshot({ path: info.outputPath('time.png') });
  await line(page, 'Add an effect here').click();
  await expect(page.locator('.eb-news')).toContainText(/Pick an effect on the left\. It goes in at 1\.\d+ s\./);
  await expect(page.locator('.eb-land')).toBeVisible();
  await page.screenshot({ path: info.outputPath('time-here.png') });
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('ground-sigil');
  await page.locator('.eb-card:visible').first().hover();
  await page.getByRole('button', { name: 'Add ground-sigil', exact: true }).click();
  await expect(rows(page)).toHaveCount(5);
  expect(Math.abs((await starts(page, 4)) - 1.2)).toBeLessThan(0.1);
  await expect(page.locator('.eb-land')).toBeHidden();
  await undo(page);

  // copied, and put in here
  await rows(page).nth(3).click(right);
  await line(page, 'Copy').click();
  await expect(page.locator('.eb-news')).toContainText('hit-star is copied.');
  at = await free(page, 2);
  await page.mouse.click(at.x, at.y, right);
  await line(page, 'Paste here').click();
  await expect(rows(page)).toHaveText(['ground-sigil', 'wave-light', 'hole-void', 'hit-star', 'hit-star']);
  expect(Math.abs((await starts(page, 4)) - 2)).toBeLessThan(0.1);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);
  at = await free(page, 1.5);
  await page.mouse.click(at.x, at.y, right);
  await line(page, 'Put the marker here').click();
  await expect.poll(async () => Math.abs(Number(await page.getByRole('slider', { name: 'Time marker' }).getAttribute('aria-valuenow')) - 1.5)).toBeLessThan(0.1);

  // among movements it is a movement that goes in here
  at = await free(page, 3.5, page.locator('.eb-cast[data-end=caster] .eb-move-row').last());
  await page.mouse.click(at.x, at.y, right);
  await expect(lines(page)).toHaveText(['Add a movement here', 'Paste here', 'Put the marker here']);
  await page.screenshot({ path: info.outputPath('time-movements.png') });
  await line(page, 'Add a movement here').click();
  await expect(list).toContainText(/Goes in at \d+(\.\d+)? s(?!, after)/);
  const second = Number(/Goes in at ([\d.]+) s/.exec((await list.textContent())!)![1]);
  await list.getByRole('button', { name: /^Add Roll ahead/ }).click();
  await expect(moves).toHaveCount(had + 4);
  expect(await begins()).toContain(second);
  expect(errors).toEqual([]);
});

test('cards: a library effect becomes one’s own, which is copied, named and deleted', async ({ page }, info) => {
  const errors = await open(page), cards = page.locator('.eb-card:visible'), names = () => page.locator('.eb-card:visible .eb-nm > span').allTextContents();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search effects' }).fill('frost');
  await cards.first().click(right);
  await expect(lines(page)).toHaveText(['Add it at the marker', 'Look closer', 'Make my own copy']);
  await page.screenshot({ path: info.outputPath('card.png') });
  await line(page, 'Look closer').click();
  await expect(page.locator('.eb-looking')).toBeVisible();
  const at = await stage(page, 0.86, 0.45);
  await page.mouse.click(at.x, at.y, right);
  await expect(lines(page).first()).toHaveText('Add it');
  await page.screenshot({ path: info.outputPath('stage-looking.png') });
  await line(page, 'Back to your effect').click();
  await expect(page.locator('.eb-looking')).toHaveCount(0);
  const from = (await cards.first().getAttribute('data-id'))!;
  await cards.first().click(right);
  await line(page, 'Make my own copy').click();
  await expect(page.locator('.eb-news')).toContainText(`This is your own effect now, my-${from}. It is under Yours.`);
  await expect(page.locator('.eb-back')).toBeVisible();
  await page.locator('.eb-back').click();
  await expect(rows(page)).toHaveText(['ground-sigil', 'wave-light', 'hole-void', 'hit-star', `my-${from}`]);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);
  await page.keyboard.press('Control+y');

  await page.getByRole('searchbox', { name: 'Search effects' }).fill('');
  await page.getByRole('button', { name: 'Yours', exact: true }).click();
  const own = page.locator(`.eb-card[data-id="my-${from}"]`);
  await own.hover();
  // nothing works by right click alone: the three dots open the same menu
  await page.getByRole('button', { name: `Copy, rename or delete my-${from}` }).click();
  await expect(lines(page)).toHaveText(['Add it at the marker', 'Duplicate', 'Rename', 'Delete']);
  await page.screenshot({ path: info.outputPath('card-own.png') });
  await line(page, 'Duplicate').click();
  await expect.poll(names).toEqual(['blank effect', `my-${from}`, `my-${from}-2`]);
  await own.click(right);
  await line(page, 'Rename').click();
  const field = page.getByRole('textbox', { name: `Name of my-${from}` });
  await expect(field).toBeFocused();
  await page.screenshot({ path: info.outputPath('card-name.png') });
  await field.fill('my frost');
  await page.keyboard.press('Enter');
  await expect.poll(names).toContain('my-frost');
  await expect(rows(page).last()).toHaveText('my-frost');
  await expect(page.locator('.eb-card[data-id="my-frost"] .eb-pic')).toBeFocused();
  await page.locator('.eb-card[data-id="my-frost"]').click(right);
  await line(page, 'Delete').click();
  await expect(page.locator('.eb-news')).toContainText('my-frost is gone, also from the time line.');
  await expect(rows(page)).toHaveCount(4);
  await page.locator('.eb-news').getByRole('button', { name: 'Undo' }).click();
  await expect(rows(page)).toHaveCount(5);
  // a blank effect has only one thing to do, which a click does
  await page.locator('.eb-card:visible').first().click(right);
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('a picture of one’s own: in a layer, an effect, another name, away', async ({ page }, info) => {
  const errors = await open(page);
  const png = await page.evaluate(() => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 64; g.fillStyle = '#7cf'; g.arc(32, 32, 26, 0, 7); g.fill(); return c.toDataURL().split(',')[1]!; });
  await page.getByRole('button', { name: 'Use your own picture' }).click();
  await page.locator('.eb-bringing input[type=file]').setInputFiles({ name: 'moon.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.getByRole('dialog', { name: 'Your picture' }).getByRole('button', { name: 'New effect' }).click();
  await expect(page.locator('.eb-back')).toBeVisible();
  await page.locator('.eb-back').click();
  await expect(rows(page)).toHaveCount(5);
  await page.getByRole('button', { name: 'Yours', exact: true }).click();
  const card = page.locator('.eb-card:visible', { hasText: 'picture' }).last();
  await card.click(right);
  await expect(lines(page)).toHaveText(['Make an effect of it', 'Look closer', 'Rename', 'Delete']);
  await page.screenshot({ path: info.outputPath('picture.png') });
  await line(page, 'Rename').click();
  await page.keyboard.type('dusk');
  await page.keyboard.press('Enter');
  await expect(card.locator('.eb-nm > span')).toHaveText('dusk');
  await rows(page).nth(0).dblclick();
  await page.getByRole('button', { name: 'Pictures', exact: true }).click();
  await page.getByRole('button', { name: 'Yours', exact: true }).click();
  await page.locator('.eb-card:visible[data-id$="dusk.png"]').click(right);
  await line(page, 'Use it in this layer').click();
  await expect(page.locator('.eb-news')).toContainText('This is now your own effect');
  await page.locator('.eb-back').click();
  await expect(page.getByRole('button', { name: 'Ready', exact: true })).toBeVisible();
  await card.click(right);
  await line(page, 'Delete').click();
  await expect(page.locator('.eb-news')).toContainText('dusk is gone. What used it shows soft dots now.');
  expect(errors).toEqual([]);
});

test('numbers and colors: the usual value, copy, paste and a key, and fields and links keep the browser’s menu', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page), size = page.getByRole('textbox', { name: 'Size, exact' }), slider = page.getByRole('slider', { name: 'Size', exact: true });
  await seek(page, 0.6);
  await rows(page).nth(0).click();
  await size.fill('2.5');
  await page.keyboard.press('Enter');
  await slider.click(right);
  // the click has not changed it
  await expect(size).toHaveValue('2.5');
  await expect(lines(page)).toHaveText(['Back to the usual value', 'Copy', 'Paste', 'Set a key at the marker']);
  await page.screenshot({ path: info.outputPath('number.png') });
  await line(page, 'Copy').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('2.5');
  await page.getByRole('slider', { name: 'Brightness', exact: true }).click(right);
  await line(page, 'Paste').click();
  await expect(page.getByRole('textbox', { name: 'Brightness, exact' })).toHaveValue('2.5');
  await undo(page);
  await expect(page.getByRole('textbox', { name: 'Brightness, exact' })).not.toHaveValue('2.5');
  await page.locator('.eb-knob-name', { hasText: 'Size' }).click(right);
  await line(page, 'Back to the usual value').click();
  await expect(size).toHaveValue('1');
  await page.locator('.eb-knob-name', { hasText: 'Size' }).click(right);
  await expect(line(page, 'Back to the usual value')).toHaveAttribute('aria-disabled', 'true');
  await line(page, 'Set a key at the marker').click();
  await expect(page.locator('.eb-key-lane[data-track=size] .eb-key')).toHaveCount(1);

  const chip = page.locator('.eb-knobs .eb-chip').first(), hex = chip.locator('.eb-hex');
  const made = await hex.inputValue();
  await chip.locator('.eb-well').click(right);
  await expect(lines(page)).toHaveText(['As it was made', 'Copy', 'Paste', 'Set a key at the marker']);
  await page.screenshot({ path: info.outputPath('color.png') });
  await line(page, 'As it was made').click();
  await expect(hex).not.toHaveValue(made);
  await undo(page);
  await expect(hex).toHaveValue(made);
  // copied elsewhere
  await page.evaluate(() => navigator.clipboard.writeText('#33CC55'));
  await page.evaluate(() => dispatchEvent(new Event('blur')));
  await chip.locator('.eb-well').click(right);
  await line(page, 'Paste').click();
  await expect(hex).toHaveValue('#33cc55');
  await page.locator('.eb-knob-name', { hasText: 'Size' }).click(right);
  await line(page, 'Paste').click();
  await expect(page.locator('.eb-news')).toContainText('What you copied is no number.');

  // whose menu comes: ours is there, or nobody kept the browser from showing its own
  const browsers = (target: Locator, modifiers: 'Shift'[] = []) => target.evaluate((node, shift) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return node.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, shiftKey: shift, clientX: left + width / 2, clientY: top + height / 2 }));
  }, modifiers.length > 0);
  expect(await browsers(size)).toBe(true);
  expect(await browsers(hex)).toBe(true);
  expect(await browsers(page.getByRole('searchbox', { name: 'Search effects' }))).toBe(true);
  expect(await browsers(page.locator('.eb a[href]').first())).toBe(true);
  expect(await browsers(page.locator('main p').last())).toBe(true);
  expect(await browsers(rows(page).nth(1), ['Shift'])).toBe(true);
  await expect(menu(page)).toHaveCount(0);
  expect(await browsers(rows(page).nth(1))).toBe(false);
  await expect(menu(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('a menu without a mouse, and the focus goes back afterwards @every', async ({ page }) => {
  const errors = await open(page), bar = bars(page).nth(1), focused = () => page.evaluate(() => document.activeElement?.querySelector('.eb-menu-text')?.textContent ?? null);
  await bar.focus();
  await page.keyboard.press('Shift+F10');
  await expect(menu(page)).toBeVisible();
  await expect.poll(focused).toBe('Open it up');
  await page.keyboard.press('ArrowDown');
  await expect.poll(focused).toBe('Look at it');
  await page.keyboard.press('End');
  await expect.poll(focused).toBe('Delete');
  await page.keyboard.press('ArrowDown');
  await expect.poll(focused).toBe('Open it up');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Home');
  await page.keyboard.press('d');
  await expect.poll(focused).toBe('Duplicate');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(bar).toBeFocused();
  // again with the same key: it closes, and does not come back by itself
  await page.keyboard.press('Shift+F10');
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('Shift+F10');
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press('ContextMenu');
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('d');
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(5);
  await undo(page);
  await expect(rows(page)).toHaveCount(4);
  // what has no menu of its own: then it is about what is chosen
  await page.getByRole('button', { name: 'Undo', exact: true }).first().focus();
  await page.keyboard.press('Shift+F10');
  await expect(lines(page).first()).toHaveText('Open it up');
  await page.keyboard.press('Tab');
  await expect(menu(page)).toHaveCount(0);
  await page.locator('.eb-canvas').focus();
  await page.keyboard.press('Shift+F10');
  await expect(lines(page).first()).toHaveText('Add an effect');
  await page.keyboard.press('Escape');
  await expect(page.locator('.eb-canvas')).toBeFocused();
  expect(errors).toEqual([]);
});

test('right clicks in every browser @every', async ({ page }, info) => {
  const errors = await open(page), at = await stage(page, 0.86, 0.45);
  await rows(page).nth(2).click(right);
  await expect(page.locator('.eb-knobs h2')).toHaveText('hole-void');
  await expect(lines(page)).toHaveCount(8);
  await line(page, 'Duplicate').click();
  await expect(rows(page)).toHaveCount(5);
  await undo(page);
  await page.mouse.click(at.x, at.y, right);
  await expect(lines(page).first()).toHaveText('Add an effect here');
  await page.screenshot({ path: info.outputPath('stage.png') });
  await page.keyboard.press('Escape');
  await page.mouse.move(at.x, at.y);
  await page.mouse.down(right);
  await page.mouse.move(at.x - 50, at.y, { steps: 5 });
  await page.mouse.up(right);
  await expect(menu(page)).toHaveCount(0);
  await page.locator('.eb-card:visible').first().click(right);
  await expect(lines(page).first()).toHaveText('Add it at the marker');
  expect(errors).toEqual([]);
});

test('a finger that rests on a card, a row or the stage opens its menu, and one that moves scrolls @phone', async ({ page }, info) => {
  const errors = await open(page), touch = await page.context().newCDPSession(page);
  const rest = async (target: Locator, dx = 0.5, dy = 0.5) => {
    const b = (await target.boundingBox())!, at = { x: b.x + b.width * dx, y: b.y + b.height * dy };
    await touch.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
    // (nobody is told when these are done)
    const send = (type: 'mousePressed' | 'mouseReleased', buttons: number) => void touch.send('Input.dispatchMouseEvent', { type, ...at, button: 'left', buttons, clickCount: 1 }).catch(() => {});
    send('mousePressed', 1);
    await page.waitForTimeout(1200);
    send('mouseReleased', 0);
    await page.waitForTimeout(300);
    await touch.send('Emulation.setEmitTouchEventsForMouse', { enabled: false });
  };
  // (the mouse of the machine can nudge this finger, which then scrolls: once more)
  const ask = (target: Locator, dx?: number, dy?: number) => expect(async () => {
    await rest(target, dx, dy);
    await expect(menu(page)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole('button', { name: 'All', exact: true }).tap();
  const card = page.locator('.eb-card:visible').nth(1);
  await card.scrollIntoViewIfNeeded();
  await ask(card);
  await expect(lines(page)).toHaveText(['Add it at the marker', 'Look closer', 'Make my own copy']);
  await page.screenshot({ path: info.outputPath('card.png') });
  for (const box of await menu(page).locator('.eb-menu-line').all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await line(page, 'Look closer').tap();
  await expect(page.locator('.eb-looking')).toBeVisible();
  await page.getByRole('button', { name: 'Back to your effect' }).tap();
  // on the stage: afterwards a finger still turns the camera
  await ask(page.locator('.eb-canvas'), 0.85, 0.75);
  await expect(menu(page)).toBeVisible();
  await page.screenshot({ path: info.outputPath('stage.png') });
  await page.getByRole('button', { name: 'Time line', exact: true }).tap();
  await expect(menu(page)).toHaveCount(0);
  await ask(rows(page).nth(2));
  await expect(lines(page).first()).toHaveText('Open it up');
  expect(await page.evaluate(() => String(getSelection()))).toBe('');
  await page.screenshot({ path: info.outputPath('row.png') });
  expect((await menu(page).boundingBox())!.x).toBeGreaterThanOrEqual(6);
  // a tap beside it
  await page.locator('.eb-transport .eb-clock').tap();
  await expect(menu(page)).toHaveCount(0);
  // the bars are pulled with a finger, so they keep that for themselves
  await rest(bars(page).nth(2));
  await expect(menu(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});
