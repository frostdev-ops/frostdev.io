// The document: steps, own effects and their layers, undo, the checks and what the page says about a project.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';

/** A library of two effects, for what needs no real one. */
const small = {
  commit: 'test', id: 'my-lib', name: 'MyLib', version: '1.2.3', needs: '>=0.2.0-dev.33.27', sequences: [], tints: { fire: '#ff7a2e' },
  files: { 'vfx/glow.png': { original: 'vfx/glow.png', bytes: 3 } },
  effects: [
    { name: 'hit-a', where: 'hit', seconds: 1, up: 1.05, fire: false, adjust: {}, block: { particles: [{ burst: 3, texture: 'vfx/glow.png' }] } },
    { name: 'aura-b', where: 'aura', seconds: 0, up: 1, fire: false, adjust: { size: [0.5, 2] }, block: { particles: [{ rate: 5, loop: true, duration: 1 }], light: { radius: 3 } } },
  ],
};

test('steps are added, changed, copied, moved and removed, and the old project stays', () => {
  const empty = m.newProject('  Ember\ngate  ');
  assert.equal(empty.name, 'Ember gate');
  const a = m.addStep(empty, 'hit-a', { size: 99, at: -5, tint: '#ABC' });
  assert.deepEqual([a.project.steps[0].size, a.project.steps[0].at, a.project.steps[0].tint, empty.steps.length], [16, 0, '#aabbcc', 0]);
  const b = m.copyStep(a.project, a.id);
  assert.notEqual(b.id, a.id);
  const moved = m.moveStep(b.project, b.id, 0);
  assert.deepEqual(moved.steps.map((s) => s.id), [b.id, a.id]);
  assert.equal(m.updateStep(moved, a.id, { brightness: 2 }).steps[1].brightness, 2);
  assert.equal(m.removeStep(moved, a.id).steps.length, 1);
});

test('an effect of the library is opened into one of its own, and layers come and go', () => {
  const step = m.addStep(m.newProject(), 'aura-b');
  const opened = m.openStep(step.project, small, step.id);
  assert.equal(opened.name, 'my-aura-b');
  assert.equal(opened.project.steps[0].use, 'my-aura-b');
  assert.notEqual(opened.project.own['my-aura-b'].block, small.effects[1].block, 'a copy, not the library');
  assert.equal(m.openStep(opened.project, small, step.id).project, opened.project);

  let p = m.takeLayers(opened.project, small, 'hit-a', null, 'my-aura-b');
  p = m.addLayer(p, 'my-aura-b', m.newLayer(small), 1, 'glow');
  p = m.switchLayer(p, 'my-aura-b', 0, false);
  p = m.moveLayer(p, 'my-aura-b', 0, 2);
  const rows = m.layersOf(p.own['my-aura-b']);
  assert.equal(rows.length, 3);
  assert.equal(new Set(rows.map((r) => r.name)).size, 3, 'every layer has its own name');
  assert.deepEqual(rows.map((r) => r.on), [true, true, false]);
  p = m.removeLayer(m.copyLayer(p, 'my-aura-b', 0), 'my-aura-b', 1);
  assert.equal(m.layersOf(p.own['my-aura-b']).length, 3);
  assert.equal(m.setLight(p, 'my-aura-b', null).own['my-aura-b'].block.light, undefined);

  const renamed = m.renameEffect(p, small, 'my-aura-b', 'hit-a');
  assert.equal(renamed.name, 'hit-a-2', 'no name of the library');
  assert.equal(renamed.project.steps[0].use, 'hit-a-2');
  assert.deepEqual(m.removeEffect(renamed.project, 'hit-a-2').steps, []);
});

test('names are ones Kiln takes and no file system trips over', () => {
  for (const [typed, name] of [['Ember gate', 'Ember-gate'], ['../../etc/passwd', 'etc-passwd'], ['..', 'x'], ['CON', 'my-CON'], ['__proto__', 'my-__proto__'], ['Äh & öh!', 'Ah-oh'], ['', 'x']]) {
    assert.equal(m.cleanName(typed, 'x'), name, typed);
    assert.ok(m.isName(m.cleanName(typed, 'x')), typed);
  }
  for (const bad of ['', '.a', 'a.', 'a/b', 'a b', 'nul.txt', 'constructor', 'x'.repeat(49)]) assert.ok(!m.isName(bad), bad);
  assert.equal(m.freeName('a', ['A']), 'a-2');
  assert.equal(m.titleOf('a\u2028b\u0085c\nd'), 'a b c d');
});

test('undo and redo, with a drag as one step', () => {
  const h = new m.History(1);
  h.set(2, 'size');
  h.set(3, 'size');
  h.close();
  h.set(4, 'size');
  assert.deepEqual([h.undo(), h.undo(), h.undo(), h.canUndo, h.redo(), h.redo()], [3, 1, 1, false, 3, 4]);
  h.undo();
  h.set(9);
  assert.equal(h.canRedo, false);
  assert.equal(h.reset(0), 0);
  assert.equal(h.canUndo, false);
});

test('the checks keep what Kiln accepts and say the rest', () => {
  const layer = { burst: 4, lifetime: [2, 1], size: -1, alpha: { keys: [[0, 1], [0, 0]] }, loop: true, shape: { sphere: 1 }, spawnRadius: 2, texture: '../x.png', nothing: 1, model: 'x' };
  const { effect, problems, models } = m.checkEffect({ particles: [layer, 7], light: { radius: 0 }, sound: 'x' });
  assert.deepEqual(effect, { particles: [{ burst: 4, lifetime: [1, 2], size: 0, shape: { sphere: 1 } }], light: { radius: 0.01 } });
  assert.deepEqual(models, [0]);
  assert.ok(problems.length >= 9);
  assert.equal(m.checkEffect({ particles: Array.from({ length: 40 }, () => ({ burst: 1 })) }).effect.particles.length, 27);
  assert.equal(m.checkEffect({ particles: [{}] }).problems[0].level, 'error');
  assert.equal(m.checkEffect(null).problems[0].level, 'error');
  for (const bad of ['a/../b.png', '/a.png', '.a.png', 'a\\b.png', 'a.PNG.exe', 'c:/a.png', 'a<b.png', ' a.png', 'a\u0000.png']) assert.equal(m.safePath(bad, '.png'), null, bad);
  for (const good of ['vfx/a.png', 'vfx/Mein Bild (2).png', 'vfx/größe.png', 'vfx/火.png']) assert.equal(m.safePath(good, '.png'), good, good);
});

test('advice is a sentence about a limit, and it stops nothing', () => {
  let p = m.newEffect(m.newProject(), small, 'mine').project;
  p = m.setLayer(p, 'mine', 0, { burst: 1000, maxCount: 10, blend: 'additive', color: '#101010' });
  p = m.addStep(p, 'mine', { tint: '#202020' }).project;
  p = m.addStep(p, 'aura-b', { size: 4 }).project;
  const said = m.advise(small, p).map((x) => x.message).join('\n');
  for (const words of ['too small', 'dark color', 'takes 16 ticks', 'no picture', 'is dark', 'from 0.5 to 2']) assert.match(said, new RegExp(words));
  let flashing = m.newProject();
  flashing = m.setLight(m.newEffect(flashing, small, 'flash').project, 'flash', { brightness: 8, lifetime: 0.2 });
  for (const at of [0, 200, 400, 600]) flashing = m.addStep(flashing, 'flash', { at }).project;
  assert.match(m.advise(small, flashing).map((x) => x.message).join('\n'), /flashes more than three times/);
});

test('too many sprites, and three of the quick ones in a second, are said', () => {
  let p = m.newEffect(m.newProject(), small, 'mine').project;
  p = m.setLayer(p, 'mine', 0, { rate: 5000, lifetime: 2 });
  for (let i = 0; i < 9; i++) p = m.addStep(p, 'mine').project;
  assert.doesNotMatch(m.advise(small, p).map((x) => x.message).join('\n'), /alive at once\. This page/);
  p = m.addStep(p, 'mine').project;
  assert.match(m.advise(small, p).map((x) => x.message).join('\n'), /About 40960 sprites would be alive at once\. This page shows 40000/);
  const quick = { ...small, effects: [{ ...small.effects[0], name: 'sky-rain' }] };
  const at = (...times) => m.advise(quick, times.reduce((q, t) => m.addStep(q, 'sky-rain', { at: t }).project, m.newProject())).map((x) => x.message).join('\n');
  assert.match(at(0, 300, 600), /flashes more than three times/);
  assert.doesNotMatch(at(0, 500, 1000), /flashes/);
});

test('how long an effect lasts by its numbers', () => {
  assert.equal(m.lengthOf({ particles: [{ burst: 1 }] }), 1);
  assert.equal(m.lengthOf({ particles: [{ burst: 1, delay: 1, lifetime: [1, 2] }], light: { lifetime: 5 } }), 5);
  assert.equal(m.lengthOf({ particles: [{ burst: 640, duration: 0.5, lifetime: 1 }] }).toFixed(3), '1.667');
  for (const block of [{ particles: [{ rate: 1 }] }, { particles: [{ burst: 1, loop: true, duration: 1 }] }, { light: { radius: 2 } }]) assert.equal(m.lengthOf(block), Infinity);
});

test('the class of the contract is made from the id as Kiln makes it', () => {
  assert.equal(m.contractClass('glimmerfx'), 'Glimmerfx');
  assert.equal(m.contractClass('my-lib.x'), 'My_2Dlib_2Ex');
  assert.equal(m.contractClass('3d'), '_3d');
});
