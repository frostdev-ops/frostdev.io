import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';
import { library, needsLibrary } from './testlib.mjs';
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
  for (const [on, item, sockets] of [['weapon', 'bow', ['left_hand']], ['offhand', 'shield', ['left_arm']], ['weapon', 'daggers', ['right_hand', 'left_hand']], ['hands', 'gloves', ['right_hand', 'left_hand']], ['knees', 'legs', ['right_knee', 'left_knee']], ['feet', 'boots', ['right_foot', 'left_foot']], ['left-foot', 'boots', ['left_foot']]]) {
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
