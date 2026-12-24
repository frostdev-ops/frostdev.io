// Keyframes on the stage: the layer module against the page's copy of it, and the steps on the time line.
//
//   node --test tools/effect-builder/parity/keys.test.mjs
//
// The first test translates the built module, with keys written into it, to JavaScript and runs it beside engine/keys.ts: both get the same numbers
// and have to give the same ones back, to the last bit. It needs SPIRV-Tools on the PATH (as the importer does) and is left out without them.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { keysHooks } from '../../../src/lib/effect-builder/engine/keys.ts';
import { boxOf, fades, known, lengthOf, moves, partOf, placeAt, wordsAt } from '../../../src/lib/effect-builder/engine/rules.ts';
import { learn, Score } from '../../../src/lib/effect-builder/engine/score.ts';
import { DRAWN, Sprites } from '../../../src/lib/effect-builder/engine/sim.ts';
import { keysModule, keysShader, keysTable, valueAt } from '../../../src/lib/effect-builder/model/keys.ts';
import { TEMPLATE } from '../../../src/lib/effect-builder/model/keys.test.mjs';
import { translate } from '../shaders/translate.mjs';
import { library } from './compare.mjs';

const f = Math.fround;
let tools = true;
try { execFileSync('spirv-opt', ['--version'], { stdio: 'ignore' }); } catch { tools = false; }

/** Numbers that are the same on every run. */
function dice(seed) {
  let s = seed >>> 0;
  const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  return { next, between: (a, b) => a + next() * (b - a), int: (n) => Math.floor(next() * n), bits: () => (next() * 2 ** 32) | 0, pick: (list) => list[Math.floor(next() * list.length)] };
}
const EASES = ['line', 'soft', 'in', 'out', 'hold'];
function randomKeys(d) {
  const track = (value) => {
    const n = d.pick([0, 1, 2, 3, 5, 16]), times = new Set();
    while (times.size < n) times.add(d.pick([0, 1, Math.round(d.next() * 1e4) / 1e4, Math.round(d.next() * 1e4) / 1e4]));
    return n ? [...times].sort((a, b) => a - b).map((at) => ({ at, to: value(), ease: d.pick(EASES) })) : undefined;
  };
  const colour = () => `#${[0, 0, 0].map(() => d.int(256).toString(16).padStart(2, '0')).join('')}`;
  return {
    place: track(() => [d.between(-5, 5), d.between(-5, 5), d.between(-5, 5)]), roll: track(() => d.between(-720, 720)), size: track(() => d.between(0, 4)),
    alpha: track(() => d.between(0, 2)), color: track(colour), curved: d.next() < 0.5, around: d.next() < 0.5, vary: d.pick([0, d.next(), 1]),
  };
}
/** One sprite, its look and its context, anywhere in what a play can be. keys: so that moments fall on keys too. */
function randomState(d, keys) {
  const S = new Float32Array(11), C = new Float32Array(32), L = new Float32Array(8), R = new Int32Array([d.bits()]);
  const life = f(d.between(0.05, 4)), times = [keys.place, keys.roll, keys.size, keys.alpha, keys.color].flatMap((t) => t?.map((k) => k.at) ?? []);
  const age = d.pick([0, life, f(life * d.next()), f(life * d.next()), f(life * (times.length ? d.pick(times) : 0.5))]);
  S.set([d.between(-50, 50), d.between(-50, 50), d.between(-50, 50), age, d.between(-3, 3), d.between(-3, 3), d.between(-3, 3), life, d.between(-6, 6), d.between(-6, 6), d.next()]);
  const q = [0, 0, 0, 0].map(() => d.between(-1, 1)), long = Math.hypot(...q) || 1;
  C[0] = d.pick([1 / 60, d.between(0.001, 0.1)]);
  C.set([d.between(-100, 100), d.between(-100, 100), d.between(-100, 100), ...q.map((x) => x / long), d.pick([1, d.between(0.1, 4)])], 1);
  C.set([1, 1, 1, 1, d.pick([1, d.between(0, 4)]), d.pick([1, d.between(0, 8)]), 1, d.pick([1, d.between(0, 3)])], 15);
  C[23] = d.pick([0, 1, 7, 24, 100]);
  C[24] = d.pick([0, 1]);
  if (d.next() < 0.1) S.fill(0, 4, 7);
  C[31] = d.int(4096);
  L.set([d.next(), d.next(), d.next(), d.next(), d.next() * 4, d.next() * 4, d.next() * 4, d.between(-3, 3)]);
  return { S, C, L, R };
}

test('the page\'s copy of the keyframe module does what the built module does', { skip: tools ? false : 'SPIRV-Tools are not installed' }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'eb-keys-'));
  try {
    const d = dice(12242026);
    // the first ones are the corners: nothing at all, one key, every switch
    const sets = [{}, { place: [{ at: 0.3, to: [1, 2, 3] }] }, { vary: 1, around: true }, ...Array.from({ length: 21 }, () => randomKeys(d))];
    for (const [n, keys] of sets.entries()) {
      const file = join(folder, `k${n}.spv`);
      writeFileSync(file, keysModule(TEMPLATE, keys));
      const { source } = translate(file, [0]);
      const theirs = (await import(`data:text/javascript,${encodeURIComponent(source)}`)).motions[0], mine = keysHooks(keysTable(keys));
      for (let k = 0; k < 600; k++) {
        const given = randomState(d, keys), index = given.C[31];
        for (let h = 0; h < 3; h++) {
          const run = (hooks) => {
            const S = given.S.slice(), L = given.L.slice(), C = given.C, R = given.R.slice();
            const alive = h === 2 ? hooks[2](L, S, 0, C, 0) : hooks[h](S, 0, R, 0, C, 0);
            return { S: [...S], L: [...L], R: [...R], alive };
          };
          // the page's copy is told the sprite's index by the argument, the module reads it from the context
          const byIndex = (hooks) => (h === 2 ? hooks : [0, 1].map((m) => (S, o, R, i, C, t) => { const r = new Int32Array(index + 1); r[index] = R[0]; const done = hooks[m](S, o, r, index, C, t); R[0] = r[index]; return done; }));
          const a = run(theirs), b = run(h === 2 ? mine : byIndex(mine));
          assert.ok(a.S.every(Number.isFinite) && a.L.every(Number.isFinite), `keys ${n}, sprite ${k}: the module gives no number`);
          for (const part of ['S', 'L', 'R']) a[part].forEach((x, i) => assert.ok(x === b[part][i], `keys ${n}, sprite ${k}, hook ${h}: ${part}[${i}] is ${b[part][i]} on the page and ${x} in the module`));
          assert.equal(b.alive, a.alive);
        }
      }
    }
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test('a sprite goes where the keys say, over its life and at the play\'s speed and size', () => {
  const keys = { place: [{ at: 0, to: [0, 1, 0], ease: 'soft' }, { at: 0.5, to: [1, 2, 0] }, { at: 1, to: [1, 2, 3] }] }, [seed, travel] = keysHooks(keysTable(keys));
  for (const [speed, size] of [[1, 1], [2, 1.5], [0.5, 1]]) {
    const S = new Float32Array(11), C = new Float32Array(32), R = new Int32Array([5]);
    C.set([1 / 60, 0, 0, 0, 0, 0, 0, 1, 1]);
    C[19] = size;
    C[20] = speed;
    S[7] = 1;
    seed(S, 0, R, 0, C, 0);
    assert.deepEqual([S[0], S[1], S[2]], [0, f(size), 0]);
    for (let tick = 1; S[3] < 1 - 1e-4; tick++) {
      S[3] += C[0];
      travel(S, 0, R, 0, C, 0);
      const want = valueAt(keys.place, Math.min(S[3], 1));
      [S[0], S[1], S[2]].forEach((x, i) => assert.ok(Math.abs(x - want[i] * size) < 1e-4, `speed ${speed}, tick ${tick}: ${x} and not ${want[i] * size}`));
      assert.ok(Math.abs(S[3] - (tick * speed) / 60) < 1e-4);
    }
  }
});

test('a sprite that looks along its velocity looks along its keyframed way, and stands where it would without', () => {
  const layer = { burst: 4, speed: 0, align: 'velocity' };
  assert.deepEqual(keysShader('x', layer).constants, [4, 1]);
  for (const other of [{ align: 'camera' }, { speed: undefined }, { speed: [0, 2] }, { gravity: -9 }, { acceleration: [0, 0, 1] }]) assert.deepEqual(keysShader('x', { ...layer, ...other }).constants, [4]);
  const [seed, travel] = keysHooks(keysTable({ place: [{ at: 0, to: [0, 0, 0] }, { at: 0.5, to: [2, 0, 0] }, { at: 0.75, to: [2, 0, 0] }, { at: 1, to: [2, 0, 1] }] }));
  const run = (flag) => {
    const S = new Float32Array(11), C = new Float32Array(32), R = new Int32Array([5]), seen = [];
    C.set([1 / 60, 0, 0, 0, 0, 0, 0, 1, 1]);
    C[19] = C[20] = C[22] = 1;
    C[23] = 4;
    C[24] = flag;
    S[7] = 1;
    seed(S, 0, R, 0, C, 0);
    for (let tick = 1; tick < 60; tick++) {
      S[3] += C[0];
      for (let c = 0; c < 3; c++) S[c] += f(S[4 + c] * C[0]);
      travel(S, 0, R, 0, C, 0);
      seen.push([...S.subarray(0, 3), ...S.subarray(4, 7)]);
    }
    return seen;
  };
  const plain = run(0), along = run(1);
  along.forEach((s, i) => near(s.slice(0, 3), plain[i].slice(0, 3), 1e-5));
  near(along[10].slice(3), [4, 0, 0], 1e-3);
  assert.ok(along[40][3] > 0 && along[40][3] < 0.002 && along[40][5] === 0);     // it rests, and goes on looking where it went
  near(along[55].slice(3), [0, 0, 4], 1e-3);
});

const lib = known(library), LOOKING = [0.1, 0.2, 0.05, 0.97340637];
const step = (use, more = {}) => ({ id: use, use, tint: null, size: 1, speed: 1, brightness: 1, count: 1, at: 0, for: null, in: 0, out: 0, up: 0, ahead: 0, side: 0, yaw: 0, pitch: 0, spin: 0, along: null, fly: null, arc: 0, ...more });
const near = (a, b, by = 1e-6) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= by, `${a} and not ${b}`));
const KEYED = {
  place: [{ at: 0, to: [0, 0, 0] }, { at: 1000, to: [2, 1, 0], ease: 'soft' }, { at: 2000, to: [0, 0, 3] }], curved: true, turn: [{ at: 0, to: [0, 0] }, { at: 2000, to: [180, 0] }],
  size: [{ at: 0, to: 1 }, { at: 1000, to: 2 }], brightness: [{ at: 0, to: 0.5 }], count: [{ at: 0, to: 1, ease: 'hold' }, { at: 800, to: 3 }], tint: [{ at: 0, to: '#ff0000' }, { at: 1000, to: '#0000ff' }],
};
const project = (steps, own = {}) => ({ format: 2, name: 't', steps, own });

test('a step with keys moves, turns and changes with them, at its speed', () => {
  const use = 'aura-motes', plain = partOf(step(use), project([]), lib);
  for (const speed of [1, 2]) {
    const p = partOf(step(use, { keys: KEYED, speed, up: 0.5, size: 1.5, count: 0.5 }), project([]), lib), still = partOf(step(use, { speed, up: 0.5, size: 1.5, count: 0.5 }), project([]), lib);
    assert.ok(moves(p) && fades(p) && !moves(still));
    const t = 1 / speed, at = placeAt(p, t).position, was = placeAt(still, t).position;
    near(at.map((x, i) => x - was[i]), [2, 1, 0]);
    assert.notDeepEqual(placeAt(p, t).rotation, placeAt(still, t).rotation);
    const words = wordsAt(p, t);
    near([words.size, words.brightness], [3, 0.5]);
    near(words.tint, [0, 0, 1]);
    assert.ok(words.count > wordsAt(p, 0).count);
  }
  assert.ok(!moves(plain));
  // the page shows all of the keys, and frames where they go
  const long = { place: [{ at: 0, to: [0, 0, 0] }, { at: 20000, to: [0, 0, 9] }] };
  const p = partOf(step(use, { keys: long }), project([]), lib);
  assert.ok(lengthOf([p]).seconds >= 20);
  assert.equal(lengthOf([p]).steady, false);
  assert.ok(Math.max(...boxOf(p).map((c) => c[2])) > 8);
});

test('a moment with keys is the same whichever way one gets there', async () => {
  const block = { particles: [{ burst: 24, rate: 10, duration: 1, loop: true, lifetime: [0.5, 1.5], speed: 0, size: 0.2, texture: 'vfx/glow.png' }] };
  const own = { mine: { from: null, where: 'hit', fire: false, block, keys: [{ place: [{ at: 0, to: [0, 0, 0] }, { at: 1, to: [2, 1, 0] }], around: true, vary: 0.4, color: [{ at: 0, to: '#ff8800' }] }] } };
  const steps = [step('mine', { keys: KEYED }), step('aura-motes', { at: 300, keys: { ...KEYED, loop: true }, along: 0.5 })];
  const list = steps.map((s) => partOf(s, project(steps, own), lib));
  const ready = async () => { await learn(list.flatMap((p) => p.numbers.layers)); const s = new Score(); s.set(list); return s; };
  const seen = (s) => { const out = new Sprites(); const lights = s.collect(out, LOOKING, null, null); return { sprites: [...out.data.subarray(0, out.count * DRAWN)], lights }; };
  const all = (s, tick) => { let r; do r = s.to(tick, 1000); while (r.behind || r.work); };
  const straight = await ready(), there = await ready();
  all(straight, 100);
  for (let t = 0; t <= 250; t += 7) all(there, t);
  all(there, 20);
  all(there, 100);
  assert.deepEqual(seen(there), seen(straight));
  assert.ok(seen(there).sprites.length > 24 * DRAWN);
  assert.ok(seen(there).sprites.every(Number.isFinite));
});
