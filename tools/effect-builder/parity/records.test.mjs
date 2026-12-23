// The page's simulation against records of Kiln's own modules (reference.py wrote them), and every motion there is once, also those no layer of
// the library uses:
//
//   node --test tools/effect-builder/parity/records.test.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { effectNumbers } from '../../../src/lib/effect-builder/engine/numbers.ts';
import { DRAWN, Play, Sprites } from '../../../src/lib/effect-builder/engine/sim.ts';
import { SHADERS } from '../../../src/lib/effect-builder/shaders/index.ts';
import { compare, hooksOf, library } from './compare.mjs';

const records = join(import.meta.dirname, 'records');
for (const name of readdirSync(records)) test(`the same sprites as in Kiln: ${name.replace('.json', '')}`, async () => {
  const c = await compare(JSON.parse(readFileSync(join(records, name), 'utf8')));
  assert.deepEqual(c.why, []);
  assert.ok(c.seen > 0);
});

const LOOKING = [0.1, 0.2, 0.05, 0.97340637];
/** Every sprite of three seconds is a number. How many there were. fly: metres a second; some bolts are drawn only while they move. */
function sound(numbers, hooks, name, fly) {
  const play = new Play(numbers, hooks, numbers.layers.map((_, i) => i + 1)), out = new Sprites();
  let seen = 0;
  for (let t = 0; t < 180; t++) {
    play.place({ position: [0, 1, (fly * t) / 60], rotation: [0, 0, 0, 1], scale: 1 });
    play.tick();
    out.count = 0;
    play.draw(out, LOOKING);
    seen += out.count;
    assert.ok(out.data.subarray(0, out.count * DRAWN).every(Number.isFinite), `${name}: a sprite is no number at tick ${t}`);
  }
  return seen;
}
test('every effect of the library plays', async () => {
  for (const e of library.effects) {
    const n = effectNumbers(e.block);
    assert.ok(sound(n, await hooksOf(n), e.name, e.where === 'bolt' ? 8 : 0) > 0, `${e.name}: nothing to see in three seconds`);
  }
});
test('every motion plays, also those the library does not use', async () => {
  const used = new Set(library.effects.flatMap((e) => e.block.particles).map((p) => `${p.shader?.file} ${Math.floor(p.shader?.constants[0] ?? -1)}`));
  const left = [];
  for (const [file, load] of Object.entries(SHADERS)) for (const [mode, hooks] of Object.entries((await load()).motions)) {
    if (used.has(`${file} ${mode}`)) continue;
    left.push(`${file} ${mode}`);
    const n = effectNumbers({ particles: [{ burst: 12, lifetime: [1.5, 2.5], speed: [0.5, 1.5], spread: { cone: 30 }, shape: { disc: 0.5 }, size: [0.2, 0.4], alpha: [1, 1, 0], shader: { file, constants: [+mode, 1, 0.8, 0.6, 1.2, 0.5, 1, 0.7] } }] });
    sound(n, [hooks], left.at(-1), 8);
  }
  assert.equal(left.length, 8, left.join(', '));
});
