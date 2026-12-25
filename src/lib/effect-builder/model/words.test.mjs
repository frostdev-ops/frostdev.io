// Words in and words out, with the library's effects and ready sequences.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';
import { library, needsLibrary } from './testlib.mjs';

const read = (text) => m.fromText(library, text);
const back = (text) => m.toText(library, read(text).project);
const names = (problems) => problems.map((p) => p.message).join('\n');

test('every effect and every sequence comes back as the same steps', needsLibrary, () => {
  for (const effect of library.effects) assert.equal(back(effect.name), effect.name);
  assert.ok(library.sequences.length > 10);
  for (const sequence of library.sequences) {
    const { project, problems } = read(sequence.name);
    assert.deepEqual(problems, [], sequence.name);
    const again = read(m.toText(library, project));
    assert.deepEqual(again.project.steps, project.steps, sequence.name);
    assert.deepEqual(again.problems, [], sequence.name);
  }
});

test('what comes after ">" gets the time it starts', needsLibrary, () => {
  const { project, problems } = read('ground-sigil for=800 > blast-frost');
  assert.deepEqual(problems, []);
  assert.deepEqual(project.steps.map((s) => [s.use, s.at, s.for]), [['ground-sigil', 0, 800], ['blast-frost', 800, null]]);
  assert.equal(back('hit-star tint=frost; hit-spark at=150'), 'hit-star tint=frost; hit-spark at=150');
  // what flies arrives at the far end
  const bolt = read('bolt-flame fly=20 > blast-flame').project.steps;
  assert.deepEqual([bolt[1].at, bolt[1].along], [500, 1]);
  // an effect that never ends cannot be waited for
  const endless = read('aura-motes > hit-star');
  assert.match(names(endless.problems), /for=2000/);
  assert.equal(endless.project.steps[1].at, 2000);
});

test('a text is found in C#, in a contract call and in a chat command', needsLibrary, () => {
  const added = read('Fx.Add("my-mod:ember-gate",\n    "ground-sigil size=0.8",\n    "hit-star at=480");').project;
  assert.equal(added.name, 'ember-gate');
  assert.equal(added.steps.length, 2);
  assert.equal(back('Fx.Play("hit-star tint=frost", player);'), 'hit-star tint=frost');
  assert.equal(back('Fx.Fly("bolt-flame", caster, target).Then("blast-flame");'), back('bolt-flame > blast-flame'));
  assert.equal(back('play.TryCall(world, ("hit-star tint=frost", who.Value));'), 'hit-star tint=frost');
  assert.equal(back('/fx hit-star tint=frost on me'), 'hit-star tint=frost');
  // what a single line of an Fx.Add says is that line's, also a time longer than the effect, which its fade counts from
  const lone = read('Fx.Add("my-mod:lone", "hit-star side=1 for=9000 out=300 yaw=90");').project;
  assert.deepEqual([lone.steps[0].for, lone.steps[0].out, lone.steps[0].side], [9000, 300, 1]);
  assert.equal(m.addText(library, m.newProject(), 'Fx.Add("my-mod:lone", "hit-star for=9000 out=300");').project.steps[0].for, 9000);
  assert.equal(read('hit-star for=9000 out=300').project.steps[0].for, null, 'played alone, it ends when it is over');
  assert.equal(back('"glimmerfx:hit-star"'.replace('glimmerfx', library.id)), 'hit-star');
});

test('a wrong name or word is said, with what is close', needsLibrary, () => {
  const { project, problems } = read('hit-stra; hit-star colour=red size=big what=1; aura-motes radius=2');
  assert.equal(project.steps.length, 2);
  for (const words of ['no effect "hit-stra"', 'Close to it: ', 'tint=', 'size has to be', 'there is no "what"', 'cannot show "radius"']) assert.match(names(problems), new RegExp(words));
  assert.match(names(read('').problems), /No effect is named/);
  assert.match(names(read('hit-star;'.repeat(5000)).problems), /too long/);
  assert.equal(read('hit-star;'.repeat(100)).project.steps.length, 64);
});

test('words are added to a project at a time, also with own effects', needsLibrary, () => {
  let project = m.openEffect(m.newProject(), library, 'hit-star', 'mine').project;
  const added = m.addText(library, project, 'mine; hit-spark at=100', 500);
  assert.deepEqual(added.problems, []);
  assert.deepEqual(added.project.steps.map((s) => [s.use, s.at]), [['mine', 500], ['hit-spark', 600]]);
  // an own effect that is as the library has it is written with the library's name, a changed one is left out
  assert.equal(m.toLines(library, added.project).lines[0], 'hit-star at=500');
  project = m.switchLayer(added.project, 'mine', 0, false);
  assert.match(names(m.toLines(library, project).problems), /does not have "mine"/);
});
