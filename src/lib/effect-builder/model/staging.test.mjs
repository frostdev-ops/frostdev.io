// The stage of a project: out of files and links from anybody, back into them, and what only Glimmer for desktop can show.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inflateSync, strFromU8 } from 'fflate';
import * as m from './index.ts';
import { listOf } from './figures.ts';
import { given } from './library.ts';
import { linkFor } from './share.ts';
import { isElsewhere, needsDesktop, readStage, stageOf, usualStage, withStage } from './staging.ts';
import { library, needsLibrary } from './testlib.mjs';

const move = (clip, at, more = {}) => ({ id: `m${at}`, clip, at, for: null, skip: 0, speed: 1, in: null, out: null, row: null, set: null, ...more });
const read = (stage) => { const problems = []; return { stage: readStage(stage, problems), said: problems.map((p) => p.message) }; };
const inLink = (code) => strFromU8(inflateSync(new Uint8Array(Buffer.from(code.slice(2), 'base64url'))));

/** A stage out of the game and out of somebody's own files, as the desktop saves it. */
const DESKTOP = {
  ...usualStage(), sky: 'dusk', ground: 'stone', distance: 6,
  caster: { model: 'game:5f0c33aa91', stance: 'clip:idle_staff', moves: [move('clip:cast_start', 0, { set: 's1' }), move('clip:cast_loop', 400, { for: 2000, set: 's1' }), move('plain:roll', 3000, { travel: false })], holds: [['right_hand', 'game:77ab01'], ['left_hand', 'my:lamp']], scale: 1.1 },
  target: { model: 'file:/home/somebody/wolf.glb', holds: [], scale: 2 },
  camera: { at: [1, 1, 2], yaw: 20, pitch: 5, distance: 9, fov: 35 },
};
const withIt = (stage) => ({ ...m.newProject('On a stage'), stage });

test('a stage that is as usual is not written, and any other comes back as it was', needsLibrary, () => {
  assert.equal('stage' in withStage(m.newProject(), { sky: 'night' }), false);
  assert.equal('stage' in withStage(withStage(m.newProject(), { sky: 'day' }), { sky: 'night' }), false);
  const project = withIt(DESKTOP), back = m.fromFile(library, m.toFile(project));
  assert.deepEqual(back.problems, []);
  assert.deepEqual(back.project, project);
  // what the page shows for it is a plain figure, and it knows that there is more
  assert.ok(needsDesktop(project));
  assert.equal(needsDesktop(withStage(m.newProject(), { sky: 'day' })), false);
  for (const id of ['game:a', 'clip:a', 'my:a', 'file:/a', 'look:a']) assert.ok(isElsewhere(id), id);
  assert.equal(listOf(DESKTOP.caster)('clip:cast_start'), undefined);
});

test('a link carries what everybody has, and nothing of somebody’s own', needsLibrary, () => {
  const { code, without } = linkFor(withIt(DESKTOP)), text = inLink(code);
  for (const own of ['my:', 'file:', 'somebody', 'wolf', 'lamp', 'camera', '"id"']) assert.ok(!text.includes(own), own);
  assert.match(without, /not in it/);
  const { project, problems } = m.fromLink(library, `#${code}`), { caster, target } = stageOf(project);
  assert.deepEqual(problems, []);
  assert.equal(caster.model, 'game:5f0c33aa91');
  assert.deepEqual(caster.holds, [['right_hand', 'game:77ab01']]);
  assert.deepEqual(caster.moves.map(({ clip, at, for: long, travel }) => [clip, at, long, travel]), [['clip:cast_start', 0, null, undefined], ['clip:cast_loop', 400, 2000, undefined], ['plain:roll', 3000, null, false]]);
  assert.equal(caster.moves[0].set, caster.moves[1].set);
  assert.deepEqual(target, { model: 'plain:person', holds: [], scale: 2 });
  // names that are none are somebody’s own, too
  const odd = linkFor(withIt({ ...usualStage(), caster: { model: 'game:../../secret name', holds: [], scale: 1, stance: 'clip:<b>' } }));
  assert.ok(!inLink(odd.code).includes('secret') && !inLink(odd.code).includes('<b>'));
  // and a stage that is too much for a link leaves the effects in it
  const moves = Array.from({ length: 500 }, (_, i) => move(`clip:${(BigInt(i + 1) * 0x9e3779b97f4a7c15f39cc0605cedc835n % (1n << 128n)).toString(16)}@1b`, i * 137));
  const much = linkFor({ ...m.addStep(withIt({ ...usualStage(), caster: { model: 'plain:person', moves, holds: [], scale: 1 } }), 'hit-star').project });
  assert.match(much.without, /too much for a link/);
  assert.equal(m.fromLink(library, `#${much.code}`).project.steps[0].use, 'hit-star');
});

test('a moment survives the link without a personal model, a character or a save path', needsLibrary, () => {
  const moment = { while: 'gliding', when: 'mine:lift' };
  const stage = { ...DESKTOP, caster: { ...DESKTOP.caster, model: 'save:/games/saves/SamplePerson' } };
  const { project } = m.addStep(withIt(stage), 'hit-star', { on: 'back', moment });
  const { code } = linkFor(project);
  assert.doesNotMatch(inLink(code), /SamplePerson|save|games|my:|file:|somebody|wolf|lamp/);
  assert.deepEqual(m.fromLink(library, code).project.steps[0].moment, moment);
});

test('a damaged stage costs only what is damaged, and is said', () => {
  assert.deepEqual(read(undefined), { stage: undefined, said: [] });
  assert.equal(read('night').stage, undefined);
  const { stage, said } = read({ sky: 'green', ground: 'stone', distance: 1e9, camera: { at: [1, 'x', 2] }, caster: { model: 'plain:person', scale: -4, holds: [['nose', 'game:x'], 'x'], moves: [move('plain:cast', 100), { at: 5 }, null, move('plain:roll', Infinity), move('plain:swing', 1e12, { speed: 1e9, skip: -5, row: 'tail', in: -3, set: 'x'.repeat(65) })] }, target: 7 });
  assert.deepEqual([stage.sky, stage.ground, stage.distance, stage.caster.scale, stage.target], ['night', 'stone', 60, 0.01, null]);
  assert.deepEqual(stage.camera, usualStage().camera);
  assert.deepEqual(stage.caster.moves.map((x) => x.clip), ['plain:cast', 'plain:swing']);
  assert.deepEqual({ ...stage.caster.moves[1], id: '' }, { id: '', clip: 'plain:swing', at: 600000, for: null, skip: 0, speed: 100, in: null, out: null, row: null, set: null });
  assert.equal(said.length, 4, said.join('\n'));
  // a number that the desktop's 32 bits do not hold is the usual view there, without a word
  assert.deepEqual(read({ sky: 'day', camera: { at: [0, 1, 1e300] } }), { stage: { ...usualStage(), sky: 'day' }, said: [] });
  // two with one id, one without, and more than there is room for
  const many = read({ caster: { model: 'plain:person', moves: [move('plain:cast', 0, { id: 'a' }), move('plain:cast', 1, { id: 'a' }), move('plain:cast', 2, { id: '' }), ...Array.from({ length: 600 }, (_, i) => move('plain:hit', i))] } });
  assert.equal(many.stage.caster.moves.length, 500);
  assert.equal(new Set(many.stage.caster.moves.map((x) => x.id)).size, 500);
  assert.match(many.said[0], /only the first 500/);
});

test('a model on another computer is not even asked for', () => {
  const { stage, said } = read({ caster: { model: 'file://somewhere/share/a.glb', stance: 'file:\\\\somewhere\\b', moves: [move('file://somewhere/c', 0), move('plain:cast', 1)], holds: [['chest', 'file:\\\\somewhere\\d.glb']] } });
  assert.equal(stage.caster.model, 'plain:person');
  assert.equal(JSON.stringify(stage).includes('somewhere'), false);
  assert.deepEqual(stage.caster.moves.map((x) => x.clip), ['plain:cast']);
  assert.ok(said.length >= 2);
});

test('the one movement of the first builds is still read', () => {
  assert.equal(read({ caster: { model: 'plain:person', clip: 'plain:walk', clip_loop: true } }).stage.caster.stance, 'plain:walk');
  const { caster } = read({ caster: { model: 'plain:person', clip: 'plain:cast', clip_at: -300, clip_speed: 2 } }).stage;
  assert.deepEqual(caster.moves.map(({ clip, at, skip, speed }) => [clip, at, skip, speed]), [['plain:cast', 0, 600, 2]]);
});

test('both exports and the stage ask the same question: whether a mod gives the play to somebody', needsLibrary, () => {
  const play = (steps) => steps.reduce((p, { use, ...change }) => m.addStep(p, use, change).project, m.newProject('t'));
  const [place, who, pair, ends] = ['WorldPosition at)', 'EntityId who)', 'EntityId who, EntityId target)', 'WorldPosition from, WorldPosition to)'];
  // the same list as the app's own test has
  for (const [steps, is, own, line] of [
    [[{ use: 'ground-dial' }, { use: 'hit-star' }], 'place', place, ', at);'],
    [[{ use: 'ground-dial', along: 1 }], 'place', place, ', at);'],
    [[{ use: 'ground-dial' }, { use: 'aura-flame', off: true }], 'place', place, ', at);'],
    [[{ use: 'ground-dial' }, { use: 'aura-flame' }], 'somebody', who, ', who);'],
    [[{ use: 'cast-rune' }], 'somebody', who, ', who);'],
    [[{ use: 'orb-blade' }], 'somebody', who, ', at);'],
    [[{ use: 'cast-rune' }, { use: 'hit-star', along: 1 }], 'pair', pair, ', who, target);'],
    [[{ use: 'aura-flame' }, { use: 'beam-ray' }], 'ends', ends, ', from, to);'],
    [[{ use: 'ground-dial', along: 0.5 }], 'ends', ends, ', from, to);'],
  ]) {
    const project = play(steps), said = JSON.stringify(steps), there = project.steps.filter((s) => !s.off);
    assert.equal(given(there.map((step) => ({ where: library.effects.find((e) => e.name === step.use).where, step }))), is, said);
    assert.ok(m.exportOwn(library, project).csharp.code.includes(own), said);
    assert.ok(m.exportLibrary(library, project).csharp.code.some((c) => c.code.includes(line)), said);
  }
});
