import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';
import { library, load, needsLibrary } from './testlib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { Studio } from '../ui/state.ts';
import { sceneOf } from '../ui/scene.ts';
import { Crew } from '../engine/crew.ts';
import { known, partOf, placeAt } from '../engine/rules.ts';
import { Score } from '../engine/score.ts';
import { Sprites } from '../engine/sim.ts';
import { inside } from '../engine/rig.ts';
import { degrees, plus, STILL, turned } from '../engine/turn.ts';
import { itemSkin } from '../engine/items.ts';

const close = (a, b) => assert.ok(a.every((x, i) => Math.abs(x - b[i]) < 0.00001), `${a} vs ${b}`);
const play = (on, item = 'sword', change = {}) => {
  const p = m.forItem(m.addStep(m.newProject(), 'sparks', { on, ...change }).project, item);
  p.own.sparks = { where: 'cast', from: null, fire: false, block: { particles: [{ burst: 1, lifetime: 2, speed: 0, size: 1 }] } };
  p.stage ??= m.usualStage();
  p.stage.caster.stance = 'plain:swing';
  p.stage.on_joints = false;
  const crew = new Crew(m.dressed(p)), parts = crew.give([partOf(p.steps[0], p, known(library))], 'place');
  return { parts, crew, p };
};

test('blade and emitter share the grip and turn through all 72 poses of a swing', needsLibrary, () => {
  const { parts: [part], crew, p } = play('weapon', 'sword', { up: 0.94, at: 41 });
  const skin = itemSkin(p.stage.caster.holds), wrist = crew.somebody('caster').body.rest[9];
  const vertices = Array.from({ length: skin.position.length / 3 }, (_, i) => [...skin.position.slice(3 * i, 3 * i + 3)]);
  const tip = vertices.reduce((a, b) => a[2] > b[2] ? a : b).map((v, i) => v - wrist[i]);
  for (let tick = 0; tick < 72; tick++) {
    const joints = crew.somebody('caster').joints((tick + 3) * 1000 / 60);
    const { rotation, position } = placeAt(part, tick / 60);
    close(position, inside(joints[9], tip));
    close(plus(crew.somebody('caster').socket('right_hand', joints), turned(rotation, [0, 0.94, 0])), position);
  }
});

test('a bow uses the left palm and a shield uses the left arm, while only pairs mirror side, yaw, spin and keys', needsLibrary, () => {
  const keys = { place: [{ at: 0, to: [0.1, 0, 0] }], turn: [{ at: 0, to: [5, 15] }] };
  for (const [on, item, sockets] of [['weapon', 'bow', ['left_hand']], ['weapon', 'heavy', ['left_hand']], ['offhand', 'shield', ['left_arm']], ['weapon', 'daggers', ['right_hand', 'left_hand']], ['hands', 'gloves', ['right_hand', 'left_hand']], ['knees', 'legs', ['right_knee', 'left_knee']], ['feet', 'boots', ['right_foot', 'left_foot']], ['left-foot', 'boots', ['left_foot']]]) {
    const { parts, crew } = play(on, item, { side: 0.1, yaw: 10, spin: 30, keys });
    assert.equal(parts.length, sockets.length);
    const who = crew.somebody('caster'), pose = who.joints(500);
    parts.forEach((part, i) => {
      const at = part.carrier(0.5), sign = i ? -1 : 1, place = placeAt(part, 0.5);
      close(at.position, who.socket(sockets[i], pose));
      close(place.position, plus(at.position, turned(at.rotation, [sign * 0.2, 0, 0])));
      close(turned(place.rotation, [0, 0, 1]), turned(at.rotation, turned(degrees(sign * 30, 15), [0, 0, 1])));
    });
  }
});

test('the back sits 18 cm behind the chest and existing sprites stay where born, even after seeking', needsLibrary, () => {
  const { parts: [back] } = play('back'), { parts: [chest] } = play('chest');
  const c = placeAt(chest, 0.4);
  close(placeAt(back, 0.4).position, plus(c.position, turned(c.rotation, [0, 0, -0.18])));
  const { parts } = play('hands', 'gloves'), score = new Score(), out = new Sprites();
  score.set(parts);
  for (const tick of [1, 34, 72, 28]) {
    score.to(tick, Infinity);
    score.collect(out, STILL, parts[0].id, 0);
    assert.equal(out.count, 2);
    for (const [i, part] of parts.entries()) close([...out.data.slice(i * 15, i * 15 + 3)], placeAt(part, 0).position);
  }
});

test('on is one edit, including what it takes away, and only it needs format 3', needsLibrary, () => {
  const start = m.fromText(library, 'hit-star along=0.7 fly=12 arc=2').project, id = start.steps[0].id;
  const history = new m.History(start), file = m.toFile(start), link = m.toLink(start);
  for (const on of Object.keys(m.PARTS)) {
    const next = history.set(m.updateStep(start, id, { on })), [s] = next.steps;
    assert.deepEqual([next.format, s.on, s.along, s.fly, s.arc], [3, on, null, null, 0]);
    assert.deepEqual(m.fromFile(library, m.toFile(next)).project, next);
    assert.deepEqual(m.fromLink(library, m.toLink(next)).project, next);
    assert.equal(m.toText(library, next), 'hit-star on=' + on);
    assert.deepEqual(m.fromText(library, m.toText(library, next)).project.steps, next.steps);
    assert.equal(m.updateStep(next, id, { on: undefined }).format, 1);
    const keyed = m.setStepKeys(next, id, { size: [{ at: 0, to: 1 }] });
    assert.equal(m.updateStep(keyed, id, { on: undefined }).format, 2);
    assert.equal(m.toFile(history.undo()), file);
    assert.equal(m.toLink(history.value), link);
  }
});

test('a file and a play prefer the item and say when a flight is lost', needsLibrary, () => {
  const both = m.fromText(library, 'hit-star on=head up=0 fly=2 > hit-star on=chest');
  assert.deepEqual(both.project.steps.map((s) => [s.on, s.up, s.fly, s.along]), [['head', 0, null, null], ['chest', 0, null, null]]);
  assert.equal(both.problems.length, 1);
  const read = m.readProject(library, { format: 3, steps: [{ use: 'hit-star', on: 'weapon', along: 0 }, { use: 'hit-star', on: '__proto__' }] });
  assert.equal(read.problems.length, 2);
  assert.deepEqual(read.project.steps.map((s) => [s.on, s.along]), [['weapon', null], [undefined, null]]);
  assert.deepEqual(m.dressed(read.project).caster.holds, [['right_hand', 'plain:sword']]);
});

test('a link carries plain gear and leaves personal models and saves at home', needsLibrary, () => {
  const p = m.forItem(m.fromText(library, 'hit-star on=weapon').project, 'daggers');
  p.stage.caster.holds.push(['left_arm', 'file:/private.glb'], ['chest', 'my:private']);
  const { code, without } = m.linkFor(p), linked = m.fromLink(library, code).project;
  assert.ok(without);
  assert.deepEqual(linked.stage.caster.holds, m.holds('daggers'));
  assert.equal(linked.steps[0].on, 'weapon');
  assert.doesNotMatch(m.toFile(linked), /private/);
});

test('spread copies only the chosen step and a second press preserves the density', needsLibrary, () => {
  const { p } = play('weapon'), [s] = p.steps;
  p.own.sparks.block.particles.push({ rate: 90, maxCount: 40, lifetime: 1, spawnRadius: 0.1 });
  const shared = m.copyStep(p, s.id).project, saved = structuredClone(shared);
  const after = m.spread(shared, library, s.id, 0.2, 0.8), [changed, other] = after.steps;
  assert.deepEqual(shared, saved);
  assert.notEqual(changed.use, other.use);
  assert.deepEqual(after.own[other.use], p.own.sparks);
  assert.equal(changed.up, 0.47);
  const [one, many] = after.own[changed.use].block.particles;
  assert.deepEqual(one, p.own.sparks.block.particles[0]);
  assert.deepEqual(many, { shape: { box: [0.045, 0.564, 0.022] }, rate: 145.0286, maxCount: 64, lifetime: 1 });
  assert.deepEqual(m.spread(after, library, s.id, 0.2, 0.8), after);
  assert.equal(m.spread(after, library, s.id, 1, 1), after);
  const helmet = m.spread(m.updateStep(after, s.id, { on: 'head' }), library, s.id);
  assert.equal(helmet.steps[0].up, 0.1);
  assert.deepEqual(helmet.own[changed.use].block.particles[1].shape, { ring: 0.14 });
  const old = m.fromText(library, 'hit-star on=weapon').project;
  const copy = m.spread(old, library, old.steps[0].id);
  assert.ok(copy.own[copy.steps[0].use]);
  assert.deepEqual(old.own, {});
});

test('new steps and whole sequences sit where the last one sat, and swinging leaves the project alone', needsLibrary, () => {
  for (const [item, stance] of [['sword', 'swing'], ['staff', 'cast'], ['bow', 'draw'], ['heavy', 'left-swing']]) {
    const { p } = play('weapon', item);
    const studio = new Studio({ library }, p), file = m.toFile(p);
    studio.swing = true;
    assert.equal(sceneOf(studio).project.stage.caster.stance, 'plain:' + stance);
    studio.look('hit-star');
    assert.equal(sceneOf(studio).project.steps[0].on, 'weapon');
    studio.endPreview();
    for (const use of ['hit-star', 'portal-open']) {
      studio.add(use, 0);
      assert.ok(studio.project.steps.length > 1);
      assert.ok(studio.project.steps.every((s) => s.on === 'weapon' && s.fly === null && s.along === null));
      studio.undo();
      assert.equal(m.toFile(studio.project), file);
    }
  }
});

test('the item decides which way out to take and only new plays require GlimmerFX 0.1.2', needsLibrary, () => {
  for (const item of ['dagger', 'daggers', 'heavy', 'bow', 'shield', 'boots']) {
    const { p } = play(item === 'shield' ? 'offhand' : item === 'boots' ? 'feet' : 'weapon', item);
    const out = m.exportGear(library, p, 'example');
    assert.equal(out.vfx, null, String(out));
    assert.match(out.readme, /\^0\.1\.2/);
    assert.equal(JSON.parse(out.file.text).gear.example, out.slug);
    assert.equal(m.exportOwn(library, p), null);
    assert.match(m.exportLibrary(library, p).needs.dependency, /\^0\.1\.2/);
  }
  const { p } = play('weapon', 'sword', { yaw: 15 });
  assert.match(m.exportGear(library, p, 'my-mod:blade').why, /turn/);
  assert.match(m.exportGear(library, p, 'test"'), /name/);
  assert.match(m.exportGear(library, m.addStep(p, 'hit-star').project, 'test'), /each step/);
  assert.doesNotMatch(m.exportLibrary(library, m.fromText(library, 'hit-star').project).needs.dependency, /0\.1\.2/);
});

// From Glimmer's glimmer-doc. Compare the contents, including the generated module, without zip metadata.
for (const folder of ['at-grip', 'star-sword', 'star-gloves', 'star-crown']) {
  test('the desktop and page export the same files for ' + folder, needsLibrary, async () => {
    const root = new URL('./fixtures/gear/' + folder + '/', import.meta.url);
    const read = (name) => fs.readFileSync(new URL(name, root));
    const { project, problems } = m.fromFile(library, read('project.effect.json').toString());
    assert.deepEqual(problems, []);
    const { item, kind, ...fields } = JSON.parse(read('item.json'));
    const out = m.exportGear(library, project, item, kind);
    assert.notEqual(typeof out, 'string', String(out));
    assert.deepEqual({ vfx: out.vfx, why: out.why, csharp: out.csharp }, fields);
    const { bytes } = await m.zipGear(out, load), files = unzipSync(bytes);
    const mod = fileURLToPath(new URL('mod/', root));
    const paths = fs.readdirSync(mod, { recursive: true }).filter((f) => fs.statSync(path.join(mod, f)).isFile()).map((f) => f.replaceAll('\\', '/'));
    assert.deepEqual(Object.keys(files).sort(), paths.sort());
    for (const name of paths) {
      const actual = Buffer.from(files[name]), expected = read('mod/' + name);
      if (/\.(txt|json|hlsl)$/.test(name)) assert.equal(actual.toString(), expected.toString(), name);
      else assert.ok(actual.equals(expected), name + ' differs in bytes');
    }
    if (out.file) {
      const back = await m.fromZipFile(library, bytes, load);
      assert.deepEqual(back.project.steps.map((s) => s.on), project.steps.map((s) => s.on));
    }
  });
}
