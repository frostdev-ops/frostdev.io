import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';
import { library, needsLibrary } from './testlib.mjs';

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
