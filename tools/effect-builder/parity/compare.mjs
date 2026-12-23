// SPDX-License-Identifier: MIT
// Holds the page's simulation against records of Kiln's own modules (reference.py).
//
//   node compare.mjs <folder with records>        one line for each run, and a sum at the end
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { effectNumbers } from '../../../src/lib/effect-builder/engine/numbers.ts';
import { DRAWN, Play, Sprites } from '../../../src/lib/effect-builder/engine/sim.ts';
import { toLinear } from '../../../src/lib/effect-builder/engine/numbers.ts';
import { SHADERS } from '../../../src/lib/effect-builder/shaders/index.ts';

export const library = JSON.parse(readFileSync(join(import.meta.dirname, '../../../public/projects/kiln/effect-builder/library.json'), 'utf8'));
export async function hooksOf(numbers) {
  return Promise.all(numbers.layers.map(async (l) => (l.shader ? (await SHADERS[l.shader]()).motions[Math.floor(l.sprite.f32[74])] ?? null : null)));
}
const hex = (words) => Buffer.from(words.f32.buffer).toString('hex');
/** Words 3 to 6 of a sprite block say which mesh, picture and sampler the game gave it: nothing the page has. */
const OF_THE_GAME = [3, 4, 5, 6];
/** Field by field: how far a value may be off. Places in metres, a share for the rest. */
const near = (a, b, i) => Math.abs(a - b) <= (i < 4 ? 2e-5 + 2e-6 * Math.abs(b) : 1e-6 + 4e-6 * Math.abs(b));

export async function compare(r) {
  const block = r.block ?? library.effects.find((e) => e.name === r.effect)?.block;
  if (!block) return { name: r.name, ok: false, why: ['the library has no such effect'] };
  const numbers = effectNumbers(block), why = [];
  // the parameter blocks, byte for byte
  const mine = numbers.layers.flatMap((l) => [hex(l.emitter), hex(l.sprite)]);
  if (numbers.light) mine.push(hex(numbers.light));
  mine.forEach((m, i) => {
    const sprite = i % 2 === 1 && i < numbers.layers.length * 2, wrong = [];
    for (let k = 0; k * 8 < Math.max(m.length, r.blocks[i].length); k++) if (m.slice(k * 8, k * 8 + 8) !== r.blocks[i].slice(k * 8, k * 8 + 8) && !(sprite && OF_THE_GAME.includes(k))) wrong.push(k);
    if (wrong.length) why.push(`block ${i} differs in words ${wrong.join(', ')}`);
  });

  const play = new Play(numbers, await hooksOf(numbers), r.seeds);
  play.place({ position: r.position, rotation: r.rotation, scale: r.scale });
  const say = (w) => play.words({ tint: (w.color ?? [255, 255, 255, 255]).slice(0, 3).map(toLinear), alpha: Math.fround((w.color?.[3] ?? 255) / 255), size: w.size ?? 1, speed: w.speed ?? 1, brightness: w.brightness ?? 1, count: w.count ?? 1 });
  if (r.words) say(r.words);
  let seen = 0, exact = 0, off = 0, worst = 0;
  const layersOff = new Map();
  for (let tick = 1; tick <= Math.max(...r.ticks); tick++) {
    if (r.moves) play.place({ position: r.position.map((p, i) => p + (r.moves[i] * (tick - 1)) / 60), rotation: r.rotation, scale: r.scale });
    if (tick === r.later?.tick) say(r.later.words);
    if (r.stop != null && tick === r.stop) play.stop();
    play.tick();
    const m = r.moments.find((x) => x.tick === tick);
    if (!m) continue;
    const out = new Sprites();
    play.draw(out, r.camera);
    const alive = play.layers.map((l) => l.live);
    if (alive.join() !== m.alive.join()) why.push(`tick ${tick}: alive ${alive} and not ${m.alive}`);
    if (out.count !== m.sprites.length) { why.push(`tick ${tick}: ${out.count} sprites and not ${m.sprites.length}`); continue; }
    for (let k = 0; k < out.count; k++) {
      const d = out.data.subarray(k * DRAWN, k * DRAWN + DRAWN), theirs = m.sprites[k];
      // the game's record holds places in steps of 1/131072 m, and three numbers for the size: a flat sprite's second one is its depth
      const flat = numbers.layers[out.layer[k]].flat, side = Math.fround(theirs[flat ? 9 : 10]);
      const ours = [out.layer[k], ...[0, 1, 2].map((i) => Math.round(d[i] * 131072) / 131072), d[3], d[4], d[5], d[6], d[7], ...(flat ? [side, d[8]] : [d[8], side]), d[9], d[10], d[11], d[12], d[13]];
      seen++;
      const wrong = ours.findIndex((v, i) => !near(v, theirs[i], i));
      if (wrong < 0) { if (ours.every((v, i) => i < 4 || v === Math.fround(theirs[i]))) exact++; continue; }
      off++;
      worst = Math.max(worst, ...ours.map((v, i) => Math.abs(v - theirs[i])));
      const l = theirs[0], had = layersOff.get(l) ?? { n: 0, field: new Set(), first: `tick ${tick} sprite ${k}: ${ours[wrong]} and not ${theirs[wrong]}` };
      had.n++;
      had.field.add(['layer', 'x', 'y', 'z', 'qx', 'qy', 'qz', 'qw', 'width', 'height', '', 'red', 'green', 'blue', 'alpha', 'time'][wrong]);
      layersOff.set(l, had);
    }
    const lit = play.lit();
    if (!!lit !== m.lights.length > 0) why.push(`tick ${tick}: ${lit ? 'a' : 'no'} light and Kiln has ${m.lights.length}`);
    else if (lit) [...lit.position, lit.radius, ...lit.color].forEach((v, i) => { if (Math.abs(v - m.lights[0][i]) > 1e-5 + 6e-4 * Math.abs(v)) why.push(`tick ${tick}: light number ${i} is ${v} and not ${m.lights[0][i]}`); });
  }
  for (const [l, h] of layersOff) why.push(`layer ${l}: ${h.n} sprites off in ${[...h.field].join(', ')} (${h.first})`);
  return { name: r.name, ok: !why.length, why, seen, exact, off, worst };
}

if (process.argv[1] === import.meta.filename) {
  let good = 0, all = 0, seen = 0, exact = 0, off = 0;
  for (const f of readdirSync(process.argv[2]).filter((n) => n.endsWith('.json')).sort()) {
    const c = await compare(JSON.parse(readFileSync(join(process.argv[2], f), 'utf8')));
    all++; good += c.ok; seen += c.seen ?? 0; exact += c.exact ?? 0; off += c.off ?? 0;
    if (!c.ok || process.argv[3] === '-v') console.log(`${c.ok ? 'same' : 'DIFFERS'} ${c.name}: ${c.seen} sprites, ${c.exact} to the last bit, ${c.off} off by up to ${c.worst}${c.why.map((x) => `\n    ${x}`).join('')}`);
  }
  console.log(`${good} of ${all} the same; ${seen} sprites, ${exact} to the last bit, ${off} off`);
}
