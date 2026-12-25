// Keyframes as the page sets, picks, moves and records them. npm run test:effects
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkStepKeys, checkLayerKeys } from '../model/keys.ts';
import { newProject } from '../model/project.ts';
import { library } from '../model/testlib.mjs';
import { fromText } from '../model/words.ts';
import { ageAt } from './keying.ts';
import { PRESETS, presetKeys, withPreset } from './presets.ts';
import { firstProject, Studio } from './state.ts';
import { allKeys, clipOf, countKeys, keyWords, listOf, valueOn, valueText, withClip, withEase, withKey, withMoved, withoutKeys } from './tracks.ts';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = { library, motions: read('../data/motions.json'), pictures: read('../data/pictures.json'), switches: read('../data/switches.json') };
const studio = (text) => {
  const s = new Studio(data, text ? fromText(library, text).project : newProject());
  s.clock = { playing: false, time: 0 };
  s.notes = [];
  s.on('note', (n) => n && s.notes.push(n.text));
  return s;
};
const at = (s, time) => void (s.clock = { playing: false, time });

test('a key goes in at its moment, and the one that is there gets the new value', () => {
  let keys = withKey('step', undefined, 'size', 400, 2);
  keys = withKey('step', keys, 'size', 0, 1);
  assert.deepEqual(keys.size.map((k) => [k.at, k.to]), [[0, 1], [400, 2]]);
  assert.equal(withKey('step', keys, 'size', 404, 3).size[1].to, 3, 'a hair beside a key is that key');
  assert.equal(valueOn('step', { size: [{ at: 0, to: 1 }, { at: 400, to: 2 }] }, 'size', 200), 1.5);
  assert.equal(valueOn('step', undefined, 'size', 200), 1);
  assert.equal(withKey('layer', undefined, 'alpha', 0.5, 99).alpha[0].to, 1, 'a value stays inside its limits');
});

test('picked keys move together and stop at the ends', () => {
  const keys = { place: [{ at: 0.1, to: [0, 0, 0] }, { at: 0.5, to: [1, 0, 0] }], roll: [{ at: 0.5, to: 90 }] };
  const picks = [{ track: 'place', at: 0.5 }, { track: 'roll', at: 0.5 }];
  const moved = withMoved('layer', keys, picks, 0.9);
  assert.deepEqual([moved.keys.place.map((k) => k.at), moved.keys.roll.map((k) => k.at)], [[0.1, 1], [1]]);
  assert.deepEqual(moved.picks.map((p) => p.at), [1, 1]);
  const over = withMoved('layer', keys, [picks[0]], -0.4);
  assert.deepEqual(over.keys.place, [{ at: 0.1, to: [1, 0, 0] }], 'the one that stays gives way');
  assert.equal(withoutKeys('layer', keys, allKeys('layer', keys)), undefined);
  assert.equal(withEase('layer', keys, picks, 'soft').roll[0].ease, 'soft');
  assert.equal('ease' in withEase('layer', keys, picks, 'line').roll[0], false, 'even is not written down');
});

test('copied keys keep their distance', () => {
  const keys = { size: [{ at: 100, to: 1 }, { at: 300, to: 2 }] }, clip = clipOf('step', keys, allKeys('step', keys));
  const next = withClip('step', keys, clip, 1000);
  assert.deepEqual(next.keys.size.map((k) => k.at), [100, 300, 1000, 1200]);
  assert.deepEqual(next.picks.map((p) => p.at), [1000, 1200]);
  assert.equal(countKeys('layer', withClip('layer', undefined, { kind: 'layer', keys: [{ track: 'roll', at: 0, to: 1 }, { track: 'roll', at: 0.4, to: 2 }] }, 0.8).keys), 1, 'nothing after the end of a life');
});

test('a full track says so, whatever would put a key into it', () => {
  const full = (n, at) => ({ size: Array.from({ length: n }, (_, i) => ({ at: i * at, to: 1 + (i % 3) })) });
  const s = studio('hit-star'), told = () => s.notes.splice(0).filter((n) => /32 keys, as many as|no room for/.test(n)).length;
  s.editStep({ keys: checkStepKeys(full(32, 10)) });
  s.keying.open(s.step.id);
  s.keying.pick(s.step.id, allKeys('step', s.step.keys).slice(0, 2));
  assert.ok(s.keying.copy());
  s.notes.length = 0;
  at(s, 0.9);
  const { project } = s;
  s.keying.toggle(s.keying.subject, 'size');
  assert.equal(told(), 1);
  s.keying.set(s.keying.subject, 'size', 950, 3);
  assert.equal(told(), 1);
  s.keying.paste();
  assert.equal(told(), 1);
  s.keying.record(true);
  s.editStep({ size: 4 }, 'size');
  assert.equal(told(), 1);
  s.keying.record(false);
  assert.equal(s.project, project, 'nothing changed');
  // a key that is there still takes another value
  s.keying.set(s.keying.subject, 'size', 310, 3);
  assert.equal(told(), 0);
  assert.equal(s.step.keys.size[31].to, 3);
  const late = withClip('layer', undefined, { kind: 'layer', keys: [{ track: 'roll', at: 0, to: 1 }, { track: 'roll', at: 0.4, to: 2 }] }, 0.8);
  assert.deepEqual([late.late, late.full], [1, 0]);
});

test('every preset makes keys the document takes as they are', () => {
  for (const p of PRESETS) {
    for (const [kind, keys, check] of [['step', presetKeys(p, 'step', 1.7, false), checkStepKeys], ['layer', presetKeys(p, 'layer'), checkLayerKeys]]) {
      assert.ok(countKeys(kind, keys) >= 2, `${p.id} ${kind}`);
      assert.deepEqual(check(keys), keys, `${p.id} ${kind}`);
    }
  }
  const pulse = withPreset('step', { place: [{ at: 0, to: [0, 0, 0] }], curved: true }, presetKeys(PRESETS.find((p) => p.id === 'pulse'), 'step', 2, true));
  assert.equal(pulse.curved, true);
  assert.equal(pulse.loop, undefined, 'a way that is there does not begin to repeat');
});

test('a key says what it is', () => {
  assert.equal(valueText('layer', 'alpha', 0.4), '40%');
  assert.equal(keyWords('step', 'place', { at: 500, to: [1, 0, -2], ease: 'in' }, 0, 2), 'Way, key 1 of 2, at 0.5 seconds: side 1 meters, up 0 meters, ahead -2 meters, speeds up');
});

test('a sprite is followed through its life, and a layer that repeats from one to the next', () => {
  assert.equal(ageAt({ burst: 1, lifetime: 2 }, 1), 0.5);
  assert.equal(ageAt({ burst: 1, lifetime: 2 }, 9), 1);
  assert.equal(ageAt({ burst: 1, lifetime: 2, delay: 1 }, 0.5), 0);
  assert.equal(ageAt({ rate: 5, lifetime: 2 }, 5), 0.5);
});

test('while recording, a change at the marker becomes a key and the effect keeps its own setting', () => {
  const s = studio('hit-star');
  const { size } = s.step;
  at(s, 0.4);
  s.keying.record(true);
  s.editStep({ size: size * 2 }, 'size');
  assert.equal(s.step.size, size);
  assert.deepEqual(s.step.keys.size.map((k) => [k.at, k.to]), [[0, 1], [400, 2]]);
  assert.equal(s.keying.seen(s.step).size, size * 2);
  s.editStep({ side: 1.5 }, 'side');
  assert.deepEqual(s.step.keys.place.map((k) => k.to), [[0, 0, 0], [1.5, 0, 0]]);
  assert.ok(s.keying.isOpen(s.step.id), 'one sees the keys that were made');
  s.undo();
  assert.equal(s.step.keys.place, undefined);
  s.keying.record(false);
  s.editStep({ size: 3 });
  assert.equal(s.step.size, 3);
});

test('a pull of several keys is one step back', () => {
  const s = studio('hit-star');
  s.keying.preset(PRESETS[0]);
  const it = s.keying.subject, before = s.project;
  s.keying.pick(it.row, allKeys('step', it.keys).slice(1));
  const was = { it, picks: s.keying.picks };
  s.settle();
  for (const by of [10, 20, 30]) s.keying.move(was, by, 'pull');
  s.settle();
  assert.equal(s.keying.picks.length, was.picks.length);
  assert.notEqual(s.project, before);
  s.undo();
  assert.equal(s.project, before);
});

test('keys of a layer make the effect one’s own and say when they take the place of a motion', () => {
  const s = studio('ground-sigil');
  s.open(s.chosen, 0);
  assert.ok(s.layer.shader);
  s.keying.preset(PRESETS.find((p) => p.id === 'swing'));
  assert.ok(s.isOwn(s.step.use));
  assert.ok(listOf(s.keying.subject.keys, 'roll').length === 3);
  assert.equal(s.layer.shader, undefined);
  assert.ok(s.notes.some((n) => /take the place of the motion/.test(n)), s.notes.join('\n'));
  s.keying.removeAll();
  assert.equal(s.keying.subject.keys, undefined);
});

test('copied keys of an effect do not go into a layer', () => {
  const s = studio('hit-star');
  s.keying.preset(PRESETS[0]);
  s.keying.pick(s.step.id, allKeys('step', s.step.keys));
  assert.ok(s.keying.copy());
  s.open();
  const { project } = s;
  s.keying.paste();
  assert.equal(s.project, project);
  s.close();
  at(s, 3);
  s.keying.paste();
  assert.ok(countKeys('step', s.step.keys) > countKeys('step', project.steps[0].keys));
  assert.ok(firstProject(library).steps.length);
});
