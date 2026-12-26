// How the stage mixes see-through sprites: as the game does. The game doesn't sort them; where they lie over each other they are mixed by how much each
// covers, and a large one goes over all small ones. Measured on the engine's own drawing code (mix-page.ts), before bloom and tone curve.
import { expect, test, type Page } from '@playwright/test';
import { build } from 'esbuild';
import type { Color3, Piece, Shown } from './mix-page.ts';

type Mix = { draw(shown: Shown): { width: number; height: number; points: number[] }; saved(shown: Shown, width: number, height: number): number[] };
const mix = (window: unknown): Mix => (window as { mix: Mix }).mix;

let script = '';
test.beforeAll(async () => {
  const made = await build({ entryPoints: [`${test.info().project.testDir}/mix-page.ts`], bundle: true, format: 'esm', target: 'es2022', write: false });
  script = made.outputFiles[0].text;
});
async function open(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setContent('<!doctype html><canvas style="width:320px;height:180px"></canvas>');
  await page.addScriptTag({ content: script, type: 'module' });
  await page.waitForFunction(() => document.title === 'ready');
  return errors;
}

const draw = (page: Page, shown: Shown) => page.evaluate((s) => (window as unknown as { mix: Mix }).mix.draw(s), shown);
/** The color at a place of the picture: -1 to 1 from left to right and from bottom to top. */
async function at(page: Page, shown: Shown, x = 0, y = 0): Promise<Color3> {
  const { width, height, points } = await draw(page, shown), i = (Math.floor(((y + 1) / 2) * height) * width + Math.floor(((x + 1) / 2) * width)) * 3;
  return [points[i], points[i + 1], points[i + 2]];
}
// the sums are half floats, as the game's: good to a few in ten thousand
const near = (got: Color3, wanted: Color3, what: string) => got.forEach((v, i) => expect(Math.abs(v - wanted[i]) / Math.max(wanted[i], 1), `${what}: ${got.map((x) => x.toFixed(4))} and not ${wanted}`).toBeLessThan(0.003));
/** The largest of many numbers (more than Math.max can be given at once). */
const most = (all: number[]) => all.reduce((a, b) => Math.max(a, b), 0);
/** Every order of a list. */
const orders = <T>(list: T[]): T[][] => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest])));

const RED: Color3 = [1, 0, 0], GREEN: Color3 = [0, 1, 0], BLUE: Color3 = [0, 0, 1], BLACK: Color3 = [0, 0, 0], WHITE: Color3 = [1, 1, 1], HALF: Color3 = [0.5, 0.5, 0];
const square = (color: Color3, ahead: number, width: number, more: Partial<Piece> = {}): Piece => ({ at: [0, 0, ahead], width, color, ...more });

const TABLE: { what: string; pieces: Piece[]; behind?: number; wanted: Color3 }[] = [
  { what: 'covering red at 5 m, covering green at 8 m', pieces: [square(RED, 5, 1), square(GREEN, 8, 1.6)], wanted: HALF },
  { what: 'the same with their places swapped', pieces: [square(RED, 8, 1.6), square(GREEN, 5, 1)], wanted: HALF },
  { what: 'three half covering ones', pieces: [square(RED, 5, 1, { alpha: 0.5 }), square(GREEN, 8, 1.6, { alpha: 0.5 }), square(BLUE, 11, 2.2, { alpha: 0.5 })], wanted: [0.29167, 0.29167, 0.29167] },
  { what: 'a white glow over a scene of 0.5', pieces: [square(WHITE, 5, 1, { glow: true })], behind: 0.5, wanted: [1.4, 1.4, 1.4] },
  { what: 'a white glow and a black cover', pieces: [square(WHITE, 5, 1, { glow: true }), square(BLACK, 8, 1.6)], wanted: [0.8333, 0.8333, 0.8333] },
  { what: 'a glow of 10 and a black cover', pieces: [square([10, 10, 10], 5, 1, { glow: true }), square(BLACK, 8, 1.6)], wanted: [5, 5, 5] },
  { what: 'a large one behind a small one', pieces: [square(GREEN, 5, 0.5), square(RED, 8, 8)], wanted: RED },
  { what: 'one right at the eye', pieces: [square(RED, 0.2, 0.05), square(GREEN, 5, 0.5)], wanted: [0.9011, 0.0989, 0] },
];

test.describe('sprites are mixed as the game mixes them @every', () => {
  for (const { what, pieces, behind, wanted } of TABLE)
    test(`${what}, in every order`, async ({ page }) => {
      const errors = await open(page);
      for (const order of orders(pieces)) near(await at(page, { pieces: order, behind }), wanted, what);
      expect(errors).toEqual([]);
    });

  test('a square turns large where the game says, in the middle, toward the edge and round the eye', async ({ page }) => {
    await open(page);
    // a small red one in front tells which it is: a small green one mixes with it, a large one lies over it
    const probe = async (green: Piece, x = 0) => at(page, { pieces: [{ ...square(RED, 5, 0.6), at: [x * 5 * Math.tan(Math.PI / 6) * (16 / 9), 0, 5] }, green] }, x);
    // in the middle of a 16:9 picture that takes in 60 degrees: from a side of 0.3515 times the distance on (the wide way decides)
    near(await probe(square(GREEN, 10, 3.48)), HALF, 'just under, in the middle');
    near(await probe(square(GREEN, 10, 3.55)), GREEN, 'just over, in the middle');
    // toward the edge it happens earlier: 6 m to the side at 10 m ahead the edge lies at 3.02
    const aside = (width: number): Piece => ({ at: [6, 0, 10], width, color: GREEN }), x = (6 / 10) / (Math.tan(Math.PI / 6) * (16 / 9));
    near(await probe(aside(2.97), x), HALF, 'just under, near the edge');
    near(await probe(aside(3.07), x), GREEN, 'just over, near the edge');
    // a long thin one counts by its longest side, and so does the side that is not drawn
    near(await probe(square(GREEN, 8, 2, { height: 0.3 })), HALF, 'a short beam');
    near(await probe(square(GREEN, 8, 4, { height: 0.3 })), GREEN, 'a long beam');
    near(await probe(square(GREEN, 8, 1, { third: 4 })), GREEN, 'small to see, long the third way');
    // round the eye: inside its ball, or all but
    near(await probe(square(GREEN, 6, 20)), GREEN, 'the eye inside its ball');
    near(await probe(square(GREEN, 0.15, 0.2)), GREEN, 'at the eye');
  });

  test('many pictures at once, small and large', async ({ page }) => {
    const errors = await open(page), colors: Color3[] = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [0, 255, 255], [255, 0, 255], [255, 255, 255]];
    // more pictures than one draw call takes: 17 small ones and 16 large ones, each its own
    const piece = (i: number, ahead: number, width: number): Piece => square(WHITE, ahead, width, { picture: colors[i % 7].map((v) => (v ? 255 - i : 0)) as Color3 });
    const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const mean = (from: number, count: number): Color3 => [0, 1, 2].map((c) => Array.from({ length: count }, (_, k) => (colors[(from + k) % 7][c] ? linear(255 - (from + k)) : 0)).reduce((a, b) => a + b, 0) / count) as Color3;
    const small = Array.from({ length: 17 }, (_, i) => piece(i, 5, 1)), large = Array.from({ length: 16 }, (_, i) => piece(17 + i, 8, 8));
    near(await at(page, { pieces: small }), mean(0, 17), 'seventeen small ones');
    near(await at(page, { pieces: large }), mean(17, 16), 'sixteen large ones');
    near(await at(page, { pieces: [...large, ...small].reverse() }), mean(17, 16), 'large over small');
    expect(errors).toEqual([]);
  });

  test('the same scene twice is the same picture, and in another order within a hair of it', async ({ page }) => {
    await open(page);
    // a hundred of all kinds, from a fixed row of numbers
    let n = 1;
    const next = () => (n = (n * 48271) % 2147483647) / 2147483647;
    const pieces: Piece[] = Array.from({ length: 100 }, (_, i) => ({ at: [next() * 4 - 2, next() * 3 - 1.5, 5 + next() * 7], width: i % 9 ? 0.3 + next() * 1.4 : 5 + next() * 3, color: [next() * 2, next(), next()], alpha: next(), glow: i % 3 === 0, soft: i % 2 === 0 }));
    const first = await draw(page, { pieces, behind: 0.1 });
    await draw(page, { pieces: pieces.slice(0, 7) });
    const second = await draw(page, { pieces, behind: 0.1 });
    expect(second.points).toEqual(first.points);
    const turned = await draw(page, { pieces: [...pieces].reverse(), behind: 0.1 });
    const apart = most(turned.points.map((v, i) => Math.abs(v - first.points[i])));
    console.log(`mix: in the other order at most ${apart.toFixed(5)} apart`);
    expect(apart).toBeLessThan(0.01);
    expect(most(first.points)).toBeGreaterThan(0.3);
  });

  for (const ratio of [2, 1] as const)
    test(`a large soft one by the edge of something solid leaves no rim, the scene ${ratio === 1 ? '' : 'not '}smoothed`, async ({ page }) => {
      const errors = await open(page);
      const soft: Piece = { at: [0, 0, 10], width: 14, color: [1, 0.6, 0.3], alpha: 0.9, soft: true };
      for (const ahead of [10, 5]) {
        const pieces = [{ ...soft, at: [0, 0, ahead] as Color3, width: 1.4 * ahead }];
        const alone = await draw(page, { pieces, ratio }), solid = await draw(page, { pieces: [], wall: true, ratio }), both = await draw(page, { pieces, wall: true, ratio });
        let outside = 0, on = 0, worst = 0, strongest = 0;
        for (let i = 0; i < both.points.length; i += 3) {
          const shape = solid.points[i], [r, b] = [alone.points[i], both.points[i]];
          strongest = Math.max(strongest, r);
          // at a smoothed edge a point is part shape, part nothing
          if (shape > 0.001 && shape < 0.249) continue;
          // beside the shape: the sprite as it is without it. On the shape: the shape alone when the sprite is behind it (at 10 m), and the sprite over
          // it when it is in front (at 5 m; the sprite's red is 1, so its red alone is how much it covers)
          const wanted = shape < 0.001 ? r : ahead > 6 ? shape : r + shape * (1 - r);
          worst = Math.max(worst, Math.abs(b - wanted));
          if (shape < 0.001) outside++;
          else on++;
        }
        expect(Math.min(outside, on), 'both sides of the edge are there').toBeGreaterThan(both.points.length / 12);
        expect(strongest).toBeGreaterThan(0.5);
        // without minding how deep the half picture's points lie, the edge would lose or gain up to half of the sprite
        console.log(`mix: by the edge, sprite at ${ahead} m, ratio ${ratio}: worst ${worst.toFixed(4)} of ${strongest.toFixed(3)} (${outside} points beside, ${on} on the shape)`);
        expect(worst, `at ${ahead} m`).toBeLessThan(0.05);
      }
      expect(errors).toEqual([]);
    });

  // the half picture's points must not be tested against ground nearer than they are: far rows of a sprite lying on it would be gone
  for (const size of [[320, 180], [321, 179]] as [number, number][])
    test(`a large one lying a hair over level ground is all there, at ${size.join(' x ')}`, async ({ page }) => {
      const errors = await open(page);
      const pieces: Piece[] = [{ at: [0, -0.999, 11], width: 16, color: RED, flat: true }];
      const alone = await draw(page, { pieces, size }), both = await draw(page, { pieces, floor: true, size });
      const { width, height } = alone, full = (x: number, y: number) => alone.points[(y * width + x) * 3] > 0.999;
      let within = 0, lost = 0;
      for (let y = 2; y < height / 2; y++)
        for (let x = 2; x < width - 2; x++) {
          // points well inside the sprite
          if (![-2, 0, 2].every((dy) => [-2, 0, 2].every((dx) => full(x + dx, y + dy)))) continue;
          within++;
          if (both.points[(y * width + x) * 3] < 0.95) lost++;
        }
      expect(within).toBeGreaterThan(width * 20);
      expect(lost, `of ${within} points`).toBe(0);
      expect(errors).toEqual([]);
    });

  test('a large one with thin lines looks the same before a jagged far scene as before an even one', async ({ page }) => {
    const errors = await open(page);
    const pieces: Piece[] = [{ at: [0, 0, 8], width: 12, color: WHITE, lines: true }];
    const even = await draw(page, { pieces }), jagged = await draw(page, { pieces, jagged: true });
    // the lines are there, thin: most of the picture is dark
    expect(most(even.points)).toBeGreaterThan(0.4);
    expect(even.points.filter((v) => v < 0.05).length).toBeGreaterThan(even.points.length / 3);
    const apart = most(jagged.points.map((v, i) => Math.abs(v - even.points[i])));
    console.log(`mix: thin lines before a jagged far scene, at most ${apart.toFixed(5)} from an even one`);
    expect(apart).toBe(0);
    expect(errors).toEqual([]);
  });

  test('a picture saved in another shape tells small from large by its own', async ({ page }) => {
    await open(page);
    // a side of 0.28 times the distance is small in a wide picture and large in a square one
    const pieces = [square(RED, 5, 0.6), square(GREEN, 10, 2.8)];
    const wide = await page.evaluate((s) => (window as unknown as { mix: Mix }).mix.saved(s, 320, 180), { pieces });
    const box = await page.evaluate((s) => (window as unknown as { mix: Mix }).mix.saved(s, 180, 180), { pieces });
    expect(wide[0], `wide ${wide}`).toBeGreaterThan(wide[1] * 0.8);
    expect(box[0], `square ${box}`).toBeLessThan(box[1] * 0.5);
  });
});
