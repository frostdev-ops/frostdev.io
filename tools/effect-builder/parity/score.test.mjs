// The time line and the library's rules, without a picture: node --test tools/effect-builder/parity/score.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxOf, castOf, fades, HAND, known, lastsOf, lengthOf, moved, partOf, placeAt, within, wordsAt } from '../../../src/lib/effect-builder/engine/rules.ts';
import { learn, Score } from '../../../src/lib/effect-builder/engine/score.ts';
import { axes, minus, plus, towards } from '../../../src/lib/effect-builder/engine/turn.ts';
import { dye } from '../../../src/lib/effect-builder/engine/small.ts';
import { DRAWN, Sprites } from '../../../src/lib/effect-builder/engine/sim.ts';
import { library } from './compare.mjs';

const lib = known(library), LOOKING = [0.1, 0.2, 0.05, 0.97340637];
const step = (use, more = {}) => ({ id: use, use, tint: null, size: 1, speed: 1, brightness: 1, count: 1, at: 0, for: null, in: 0, out: 0, up: 0, ahead: 0, side: 0, yaw: 0, pitch: 0, spin: 0, along: null, fly: null, arc: 0, ...more });
const parts = (...steps) => { const p = { format: 1, name: 't', steps, own: {} }; return steps.map((s) => partOf(s, p, lib)); };
const ready = async (list) => { await learn(list.flatMap((p) => p.numbers.layers)); const s = new Score(); s.set(list); return s; };
const seen = (s) => { const out = new Sprites(); const lights = s.collect(out, LOOKING, null, null); return { sprites: [...out.data.subarray(0, out.count * DRAWN)], lights }; };
const all = (s, tick) => { let r; do r = s.to(tick, 1000); while (r.behind || r.work); };
const near = (a, b, by = 1e-6) => { assert.equal(a.length, b.length); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= by, `${a} and not ${b}`)); };

test('a moment is the same whichever way one gets there', async () => {
  const list = parts(step('aura-swords'), step('hit-ash', { at: 500 }), step('bolt-venom', { fly: 5, at: 200 }), step('aura-burst', { at: 300, in: 200 }));
  const straight = await ready(list), there = await ready(list);
  all(straight, 100);
  for (let t = 0; t <= 230; t += 3) all(there, t);
  all(there, 100);
  assert.deepEqual(seen(there), seen(straight));
  all(there, 0);
  assert.equal(seen(there).sprites.length, 0);
  all(there, 100);
  assert.deepEqual(seen(there), seen(straight));
  assert.ok(seen(there).sprites.length > 500);
});
test('a changed step comes in one piece, the old one stays until then', async () => {
  const s = await ready(parts(step('aura-swords')));
  all(s, 120);
  const before = seen(s);
  s.set(parts(step('aura-swords', { count: 0.5 })));
  const r = s.to(120, 0);
  assert.ok(r.work && !r.behind);
  assert.equal(seen(s).sprites.length, before.sprites.length);
  all(s, 120);
  const direct = await ready(parts(step('aura-swords', { count: 0.5 })));
  all(direct, 120);
  assert.deepEqual(seen(s), seen(direct));
});
test('a loop that has run for long is made again from a little before', async () => {
  const s = await ready(parts(step('aura-motes')));
  const began = performance.now();
  all(s, 60 * 3600);
  assert.ok(performance.now() - began < 400);
  assert.ok(seen(s).sprites.length > 0);
});
test('a long time is gone through quickly, also when it has an end', async () => {
  const s = await ready(parts(step('aura-motes', { for: 600000 })));
  const began = performance.now();
  all(s, 60 * 590);
  assert.ok(performance.now() - began < 400);
  const there = seen(s).sprites.length;
  assert.ok(there > 0);
  // after its end what is left of it is seen, and then nothing
  all(s, 60 * 600 + 6);
  assert.ok(seen(s).sprites.length > 0);
  all(s, 60 * 640);
  assert.equal(seen(s).sprites.length, 0);
});
test('what is switched off does not decide when an effect ends', () => {
  const block = { particles: [{ burst: 3, lifetime: 0.5 }, { rate: 5 }], light: { lifetime: 2 } }, own = { from: null, where: 'hit', fire: false, block };
  const of = (off, speed = 1) => partOf(step('mine', { speed }), { format: 1, name: 't', steps: [], own: { mine: { ...own, off } } }, lib);
  assert.deepEqual([of([]).loops, of([1]).loops, of([1]).ends], [true, false, 2]);
  // nothing in it makes a sprite live longer, so a slower one does not pile up
  assert.equal(wordsAt(of([], 0.5), 0).count, 1);
});
test('a project that asks for more than any graphics chip can do loses its last layers, and plays', async () => {
  const layer = { rate: 1e6, lifetime: 5, size: 60 }, own = { big: { from: null, where: 'hit', fire: false, block: { particles: Array.from({ length: 27 }, () => layer) } } };
  const p = { format: 1, name: 't', steps: Array.from({ length: 200 }, (_, i) => step('big', { id: `s${i}`, count: 16 })), own };
  const list = within(p.steps.map((s) => partOf(s, p, lib)), p, lib);
  assert.equal(list.reduce((n, x) => n + x.layers.length, 0), 9);
  assert.notEqual(list[0].key, partOf(p.steps[0], p, lib).key);
  const s = await ready(list), began = performance.now();
  s.to(600, 8);
  assert.ok(performance.now() - began < 300, `${performance.now() - began} ms for one picture`);
  // no ready sequence is near that
  for (const q of library.sequences) { const steps = q.steps.map((t, i) => step(t.split(' ')[0], { id: `s${i}` })), x = { format: 1, name: 't', steps, own: {} }, had = steps.map((t) => partOf(t, x, lib)); within(had, x, lib, 10000).forEach((y, i) => assert.equal(y, had[i])); }
});
test('where things stand', () => {
  const [aura, cast, beam, ground, raised, at] = parts(step('aura-motes'), step('cast-flame'), step('beam-ray'), step('ground-sigil', { ahead: 2, side: 1 }), step('aura-motes', { up: 0.3 }), step('hit-ash', { along: 1 }));
  near(placeAt(aura, 0).position, [0, library.effects.find((e) => e.name === 'aura-motes').up, 0]);
  near(placeAt(cast, 0).position, HAND);
  near(placeAt(beam, 0).position, HAND);
  near([placeAt(beam, 0).scale], [1], 1e-2);
  near(placeAt(ground, 0).position, [1, 0, 2]);
  near(placeAt(raised, 0).position, [0, 0.3, 0]);
  near(placeAt(at, 0).position, [0, at.up, 10.85]);
  assert.deepEqual(castOf([ground]).second, false);
  assert.ok(castOf([ground]).first[0] > 1);
  assert.deepEqual(castOf([aura, ground]), { first: [0, 0, 0], second: false });
  assert.equal(castOf([beam]).second, true);
});
test('a turn as the library counts it: yaw to the right, pitch up', () => {
  const [p] = parts(step('aura-motes', { yaw: 90 })), [q] = parts(step('aura-motes', { pitch: 90 }));
  near(placeAt(p, 0).rotation, [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  near(placeAt(q, 0).rotation, [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
});
test('a flight goes from the hand to the other one, in its time, with its arc', () => {
  const [p] = parts(step('bolt-flame', { fly: 5, arc: 2 }));
  near(placeAt(p, 0).position, HAND);
  assert.ok(Math.abs(p.flight - 2) < 0.01);
  near(placeAt(p, p.flight).position, [0, 1.2, 10.55]);
  assert.ok(Math.abs(placeAt(p, p.flight / 2).position[1] - 3.25) < 0.01);
  assert.equal(p.stop, p.flight);
});
test('a bolt is over soon after it arrives, and not before all of it is gone', async () => {
  for (const e of library.effects.filter((x) => x.where === 'bolt')) for (const speed of [1, 0.5]) {
    const [p] = parts(step(e.name, { fly: 18, speed })), s = await ready([p]), lasts = lastsOf(p);
    assert.ok(lasts - p.stop <= 2.4 / speed, `${e.name}: ${lasts}`);
    all(s, Math.ceil(lasts * 60) + 1);
    const { sprites } = seen(s);
    for (let i = 12; i < sprites.length; i += DRAWN) assert.ok(sprites[i] < 0.01, `${e.name} at speed ${speed}: ${sprites[i]}`);
  }
});
test('what Kiln is told', () => {
  const [fire] = parts(step('blast-flame')), [cold] = parts(step('blast-flame', { tint: '#ffffff' })), [loop] = parts(step('aura-motes', { speed: 0.5 })), [steady] = parts(step('aura-swords', { speed: 0.5 }));
  assert.ok(wordsAt(fire, 0).tint[2] < 0.1);
  assert.deepEqual(wordsAt(cold, 0).tint, [1, 1, 1]);
  assert.equal(wordsAt(loop, 0).count, 0.5);
  assert.equal(wordsAt(steady, 0).count, 1);
  const [f] = parts(step('aura-motes', { in: 1000, out: 500, for: 3000 }));
  assert.ok(fades(f));
  assert.equal(wordsAt(f, 0).alpha, 0);
  assert.ok(Math.abs(wordsAt(f, 0.25).brightness - 0.5) < 1e-6);
  assert.equal(wordsAt(f, 1.5).alpha, 1);
  assert.equal(wordsAt(f, 3).alpha, 0);
  assert.equal(f.cut, 3);
});
test('how long it all takes', () => {
  const [once] = parts(step('hit-ash', { at: 1000 })), [slow] = parts(step('hit-ash', { speed: 0.5 })), [loop] = parts(step('aura-motes'));
  const s = library.effects.find((e) => e.name === 'hit-ash').seconds;
  assert.ok(Math.abs(lengthOf([once]).seconds - 1 - s) < 1e-6);
  assert.ok(Math.abs(slow.stop - (s + 0.5) / 0.5) < 1e-6);
  assert.equal(lastsOf(loop), Infinity);
  assert.deepEqual([lengthOf([loop]).endless, lengthOf([loop]).steady, lengthOf([loop, once]).steady], [true, true, false]);
});
test('a look in any direction keeps its tilt and stands upright', () => {
  for (const x of [-1, -1e-9, 0, 1e-9, 1]) for (const z of [-3, 3]) {
    const [right, up, ahead] = axes(towards([x, -1, z])), l = Math.hypot(x, 1, z);
    near(ahead, [x / l, -1 / l, z / l], 1e-9);
    assert.ok(Math.abs(right[1]) < 1e-9 && up[1] > 0);
  }
});
test('the words after dragging put a step where it was dragged to', () => {
  const by = [1.25, 0, -0.75], where = (p) => placeAt(p, 0).position;
  for (const [use, more] of [['blast-frost', {}], ['cast-rune', { side: 1 }], ['aura-heal', { up: 1.5, along: 1 }], ['hit-water', { along: 0.5 }], ['beam-ray', { ahead: 0.5 }], ['bolt-star', { fly: 5 }]]) {
    const [before] = parts(step(use, more)), [after] = parts(step(use, { ...more, ...moved(before, by, false) }));
    near(where(after), plus(where(before), by), 0.02);
    const [higher] = parts(step(use, { ...more, ...moved(before, [0, 0.6, 0], true) }));
    near(where(higher), plus(where(before), [0, 0.6, 0]), 0.02);
  }
});
test('every effect has the room it takes and a best moment', () => {
  for (const e of library.effects) {
    assert.ok(e.best > 0 && (e.seconds === 0 || e.best <= e.seconds), `${e.name}: ${e.best}`);
    if (e.where === 'bolt') continue;
    const [p] = parts(step(e.name)), size = minus(e.box[1], e.box[0]);
    assert.ok(size.every((x) => x > 0 && x < 45), `${e.name}: ${size}`);
    assert.equal(boxOf(p).length, 8);
  }
});
test('every effect has a small picture, and a tint does to it what it does on the stage', () => {
  assert.deepEqual(library.small.names, library.effects.map((e) => e.name));
  for (const channel of dye('#ffffff')) channel.forEach((v, i) => assert.equal(v, i));
  const [r, g, b] = dye('#ff4040');
  // dark stays dark, half light takes the tint, what is brightest stays nearly white
  assert.ok(r[0] === 0 && g[0] === 0 && r[128] === 128 && g[128] < 60 && g[255] > 150 && b[255] === g[255]);
});
