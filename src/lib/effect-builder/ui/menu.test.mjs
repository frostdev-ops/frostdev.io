// What a menu decides without a browser: where it opens, which line a letter means, what a pasted text is, and what was copied last. npm run test:effects
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { updateStep } from '../model/project.ts';
import { library } from '../model/testlib.mjs';
import { fromText } from '../model/words.ts';
import { colorIn, numberIn, numbersIn } from './controls/value.ts';
import { CopiedEffect } from './copied.ts';
import { beside, byLetter } from './menu.ts';
import { Studio } from './state.ts';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = { library, motions: read('../data/motions.json'), pictures: read('../data/pictures.json'), switches: read('../data/switches.json') };
const open = (time = 0) => {
  const studio = new Studio(data, fromText(library, 'portal-open').project);
  studio.clock = { playing: false, time };
  return { studio, copied: new CopiedEffect(studio) };
};

test('a menu opens beside the pointer, turns over at the edge and never leaves the window', () => {
  assert.equal(beside(100, 200, 1000), 101);
  assert.equal(beside(900, 200, 1000), 699);
  assert.equal(beside(150, 200, 300), 6);
});
test('a letter goes to the next line that begins with it, round and round', () => {
  const lines = ['Copy', 'Duplicate', 'Move to the marker', 'Delete'];
  assert.equal(byLetter(lines, -1, 'd'), 1);
  assert.equal(byLetter(lines, 1, 'D'), 3);
  assert.equal(byLetter(lines, 3, 'd'), 1);
  assert.equal(byLetter(lines, 0, 'x'), -1);
});
test('a pasted text is taken when it is of the kind the field has', () => {
  for (const [text, value] of [['0.85', 0.85], [' 0,85 ', 0.85], ['2 m', 2], ['-90°', -90], ['.5', 0.5], ['12 m/s', 12], ['', null], ['hello', null], ['1 2', null], ['#ff8800', null]]) assert.equal(numberIn(text), value, text);
  for (const [text, value] of [['0.2–0.4', [0.2, 0.4]], ['0.2 - 0.4', [0.2, 0.4]], ['-1–2', [-1, 2]], ['3', [3, 3]], ['a–b', null], ['1–2–3', null]]) assert.deepEqual(numbersIn(text), value, text);
  for (const [text, value] of [['#FF8800', '#ff8800'], ['ff8800', '#ff8800'], [' #f80 ', '#ff8800'], ['orange', null], ['12', null]]) assert.equal(colorIn(text), value, text);
});
test('a copied effect goes in at the marker with everything it had, as one step back', () => {
  const { studio, copied } = open(1.25), [first] = studio.project.steps;
  studio.change(updateStep(studio.project, first.id, { size: 2, tint: '#ff0000', keys: { size: [{ at: 0, to: 1 }, { at: 500, to: 2 }] } }));
  studio.choose(first.id);
  assert.ok(!copied.any && copied.copy() && copied.any);
  // what happens to the first one afterwards is not copied
  studio.remove(first.id);
  const before = studio.project;
  assert.ok(copied.paste());
  const made = studio.step, { id: _, at, ...rest } = made;
  assert.equal(at, 1250);
  assert.deepEqual({ size: rest.size, tint: rest.tint, use: rest.use, keys: rest.keys.size.length }, { size: 2, tint: '#ff0000', use: first.use, keys: 2 });
  assert.equal(studio.project.steps.length, before.steps.length + 1);
  studio.undo();
  assert.equal(studio.project, before);
});
test('what was copied last is what one pastes', () => {
  const { studio, copied } = open(), [first] = studio.project.steps, { keying } = studio;
  studio.change(updateStep(studio.project, first.id, { keys: { size: [{ at: 0, to: 1 }, { at: 500, to: 2 }] } }));
  studio.choose(first.id);
  copied.copy();
  assert.equal(copied.words, 'An effect of the Effect Builder');
  keying.open(first.id);
  keying.pick(first.id, [{ track: 'size', at: 0 }]);
  keying.copy();
  assert.equal(copied.words, 'Keyframes of the Effect Builder');
  assert.ok(copied.any && copied.step === null && !copied.paste());
  // one step deeper no effect is chosen to be copied
  studio.open(first.id);
  assert.equal(copied.copy(), false);
  studio.close();
  copied.copy();
  assert.equal(keying.clip, null);
  assert.equal(copied.step?.use, first.use);
});
