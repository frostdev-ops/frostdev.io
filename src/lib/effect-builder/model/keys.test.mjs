// Keyframes as a document: checking, editing, the value at a moment, and writing them into the module. node --test src/lib/effect-builder/model/keys.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkLayerKeys, checkStepKeys, keysModule, KEYS_WORDS, keysTable, moveKey, removeKey, setKey, stepAt, valueAt } from './keys.ts';

export const TEMPLATE = readFileSync(join(import.meta.dirname, '../../../../public/projects/kiln/effect-builder/files/shaders/build/motion-keys.spv'));
const near = (a, b, by = 1e-9) => [a].flat().forEach((x, i) => assert.ok(Math.abs(x - [b].flat()[i]) <= by, `${a} and not ${b}`));

test('what comes in is sorted, capped and in range; what says nothing is left out', () => {
  const keys = checkStepKeys({
    place: [{ at: 500.4, to: [0, 100, 1], ease: 'soft' }, { at: -5, to: [1, 2, 3], ease: 'line' }, { at: 9, to: [1, 2] }, { at: NaN, to: [0, 0, 0] }, { at: 500, to: [1, 1, 1], ease: 'what' }, 7, null],
    size: 'no list', tint: [{ at: 0, to: 'F80' }, { at: 1, to: 'red' }], curved: 'yes', loop: true, more: 1,
  });
  assert.deepEqual(keys, { place: [{ at: 0, to: [1, 2, 3] }, { at: 500, to: [1, 1, 1] }], tint: [{ at: 0, to: '#ff8800' }], loop: true });
  assert.equal(checkStepKeys({ loop: true, curved: true, size: [] }), undefined);
  assert.equal(checkStepKeys({ size: Array.from({ length: 500 }, (_, i) => ({ at: i, to: 1 })) }).size.length, 32);
  assert.equal(checkStepKeys(null), undefined);
  assert.deepEqual(checkLayerKeys({ vary: 3, around: true }), { vary: 1, around: true });
  assert.equal(checkLayerKeys({ around: true, curved: true, vary: 0 }), undefined);
  assert.deepEqual(checkLayerKeys({ roll: [{ at: 2, to: 9999 }] }), { roll: [{ at: 1, to: 3600 }] });
});

test('keys are set, taken away and moved without one getting lost', () => {
  let track = setKey(undefined, { at: 400, to: 2, ease: 'in' }, 'step');
  track = setKey(track, { at: 0, to: 1 }, 'step');
  track = setKey(track, { at: 400.2, to: 3 }, 'step');
  assert.deepEqual(track, [{ at: 0, to: 1 }, { at: 400, to: 3, ease: 'in' }]);
  assert.deepEqual(setKey(track, { at: 400, to: 3, ease: 'line' }, 'step')[1], { at: 400, to: 3 });
  assert.deepEqual(moveKey(track, 0, 400, 'step'), { track: [{ at: 399, to: 1 }, { at: 400, to: 3, ease: 'in' }], index: 0 });
  assert.deepEqual(moveKey(track, 0, 900, 'step'), { track: [{ at: 400, to: 3, ease: 'in' }, { at: 900, to: 1 }], index: 1 });
  assert.deepEqual(moveKey(track, 1, 0, 'step').track.map((k) => k.at), [0, 1]);
  assert.deepEqual(removeKey(track, 0), [track[1]]);
  assert.equal(removeKey([track[0]], 0), undefined);
  let full = [];
  for (let i = 0; i < 20; i++) full = setKey(full, { at: i / 20, to: i }, 'layer');
  assert.equal(full.length, 16);
});

test('the value at a moment', () => {
  const track = [{ at: 100, to: 0, ease: 'soft' }, { at: 200, to: 10, ease: 'in' }, { at: 300, to: 20, ease: 'out' }, { at: 400, to: 30, ease: 'hold' }, { at: 500, to: 40 }];
  near([0, 100, 125, 250, 350, 450, 499.9, 500, 900].map((t) => valueAt(track, t)), [0, 0, 10 * 0.15625, 12.5, 27.5, 30, 30, 40, 40]);
  assert.equal(valueAt(undefined, 0), undefined);
  assert.equal(valueAt([{ at: 0, to: '#000000' }, { at: 1, to: '#ffffff' }], 0.5), '#bcbcbc');
  // a curve through three places goes through them, and one of two keys stays on the straight line between them
  const way = [{ at: 0, to: [0, 0, 0] }, { at: 1, to: [0, 1, 1] }, { at: 2, to: [0, 0, 2] }];
  near(valueAt(way, 1, true), [0, 1, 1]);
  near(valueAt(way, 0.5, true), [0, 0.5625, 0.4375]);
  near(valueAt(way.slice(0, 2), 0.25, true), [0, 0.203125, 0.203125]);
});

test('a step\'s keys begin again after the last one', () => {
  const keys = { size: [{ at: 0, to: 1 }, { at: 1000, to: 3 }], place: [{ at: 0, to: [0, 0, 0] }, { at: 500, to: [1, 0, 0] }], loop: true };
  near(stepAt(keys, 2250).size, 1.5);
  near(stepAt({ ...keys, loop: false }, 2250).size, 3);
  assert.deepEqual(stepAt({ tint: [{ at: 0, to: '#102030' }] }, 5), { place: [0, 0, 0], turn: [0, 0], size: 1, brightness: 1, count: 1, tint: '#102030' });
});

test('the module takes the keys where its slots are, and nothing else changes', () => {
  const keys = { place: [{ at: 0, to: [0, 0, 0], ease: 'soft' }, { at: 1, to: [1.25, 2.5, -3] }], curved: true, vary: 0.5 };
  const out = keysModule(TEMPLATE, keys), other = keysModule(TEMPLATE, { alpha: [{ at: 0.5, to: 0.25 }] });
  assert.equal(out.length, TEMPLATE.length);
  let changed = 0;
  for (let i = 0; i < out.length; i += 4) if (Buffer.from(out.buffer, i, 4).readUInt32LE() !== TEMPLATE.readUInt32LE(i)) changed++;
  assert.equal(changed, KEYS_WORDS);
  assert.deepEqual(TEMPLATE, readFileSync(join(import.meta.dirname, '../../../../public/projects/kiln/effect-builder/files/shaders/build/motion-keys.spv')));
  assert.notDeepEqual(out, other);
  // the numbers are there as the table has them
  const floats = new Set(new Float32Array(out.slice().buffer));
  for (const x of keysTable(keys)) assert.ok(floats.has(x), `${x} is not in the module`);
  // a module that has been filled once is no template any more, and neither is another module
  assert.throws(() => keysModule(out, keys), /is missing|twice/);
  assert.throws(() => keysModule(TEMPLATE.subarray(0, 4000), keys), /is missing|broken/);
  assert.throws(() => keysModule(readFileSync(join(import.meta.dirname, '../../../../public/projects/kiln/effect-builder/files/shaders/build/motion.spv')), keys), /is missing/);
  assert.throws(() => keysModule(new Uint8Array(40), keys), /no SPIR-V/);
});
