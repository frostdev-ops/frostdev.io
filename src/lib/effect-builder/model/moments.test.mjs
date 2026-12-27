import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { unzipSync } from 'fflate';
import * as m from './index.ts';
import { library, load, needsLibrary } from './testlib.mjs';

// Reference downloads made by Glimmer. Zip metadata is different on each machine.
for (const name of ['feathers', 'guard', 'healer', 'on-foot', 'three', 'together']) {
  test('same project and every exported byte as Glimmer for ' + name, needsLibrary, async () => {
    const read = (file) => fs.readFileSync(new URL('./fixtures/moments/' + name + '/' + file, import.meta.url), 'utf8');
    const { item, kind, ...pieces } = JSON.parse(read('item.json'));
    const text = read('project.effect.json'), { project, problems } = m.fromFile(library, text);
    assert.deepEqual(problems, []);
    assert.equal(m.toFile(project), text);
    assert.deepEqual(m.fromLink(library, m.toLink(project)).project, project);
    const out = m.exportGear(library, project, item, kind, pieces);
    assert.notEqual(typeof out, 'string', String(out));
    const { bytes } = await m.zipGear(out, load), files = unzipSync(bytes);
    assert.deepEqual(Object.keys(files).sort(), ['README.txt', 'glimmer/' + name + '.json']);
    for (const [path, data] of Object.entries(files)) assert.deepEqual(Buffer.from(data), Buffer.from(read('mod/' + path)));
    const back = await m.fromZipFile(library, bytes, load);
    assert.deepEqual(back.problems, []);
    assert.equal(m.exportGear(library, back.project, item, kind, pieces).file.text, out.file.text);
  });
}

const hit = { while: ['not wet', 'mana<9'], when: ['hit', 'strike'], for: 3000, until: 'health<99-end', cooldown: 0, min: 4, damage: ['fire', 'ice'] };
test('unordered conditions, first spelling, explicit zero and separate clocks, even around a muted step', needsLibrary, () => {
  const reversed = { ...hit, damage: ['ice', 'fire', 'ice'], when: ['strike', 'hit'] };
  const steps = [hit, undefined, reversed, { ...hit, cooldown: undefined }, {}, undefined, hit].map((moment, i) =>
    m.makeStep('s' + i, 'hit-spark', { moment, at: 700 - 100 * i, on: 'weapon', off: i === 6 }));
  const project = m.formed({ ...m.newProject('Hit spark'), steps });
  const { file, range } = m.exportGear(library, project, 'dawn');
  assert.equal(range, '^0.1.3');
  const { gear, sequences } = JSON.parse(file.text);
  const names = Object.keys(sequences);
  assert.deepEqual(names, ['hit-spark-2', 'hit-spark-3', 'hit-spark-4', 'hit-spark-5']);
  assert.deepEqual(gear.dawn, [{ play: names[0], ...hit }, names[1], { play: names[2], ...steps[3].moment }, { play: names[3] }]);
  assert.deepEqual(sequences[names[0]], ['hit-spark on=weapon at=200', 'hit-spark on=weapon']);
  assert.deepEqual(sequences[names[1]], ['hit-spark on=weapon at=400', 'hit-spark on=weapon']);
  const muted = m.formed({ ...project, steps: [steps[1], steps[6]] });
  assert.equal(muted.format, 4);
  assert.equal(m.removeStep(muted, 's6').format, 3);
  assert.equal(m.exportGear(library, muted, 'dawn', 'bow').file.text, m.exportGear(library, m.removeStep(muted, 's6'), 'dawn', 'bow').file.text);
});

test('unreadable conditions never become unconditional plays', needsLibrary, () => {
  const bad = [{ when: 'blocked' }, { when: 'parry' }, { while: 'mana<100' }, { when: 'health<0-start' }, { when: 'worn-end' },
    { when: [] }, { when: 'jump', min: 0 }, { until: 'death' }, { when: 'hit', damage: 'water' }, { cooldown: 5 },
    { when: 'hit', for: 99 }, { when: 'land', for: 600001 }, { when: 'hit', min: -1 }, { when: 'land', cooldown: 2.5 },
    { play: 'oops' }, { when: 'my-mod:/path' }, { while: 'save:My Name' }];
  const { project, problems } = m.readProject(library, { format: 4, steps: bad.map((moment) => ({ use: 'hit-spark', moment })) });
  assert.equal(problems.length, bad.length);
  assert.equal(project.steps.length, 0);
  assert.deepEqual(m.readMoment({ when: ['mine:bell'], while: ['not mine:busy'], until: 'mine:safe-start', for: 600000 }),
    { while: 'not mine:busy', when: 'mine:bell', for: 600000, until: 'mine:safe-start' });
});

test('a pattern, a place, a glider or a group always uses the new dependency', needsLibrary, () => {
  const project = m.addStep(m.newProject('Morning'), 'hit-spark', { on: 'weapon', at: 200 }).project;
  for (const [item, kind] of [['slot:weapon', 'weapon'], ['dawn-*', 'weapon'], ['wing', 'glider'], ['Mage', 'type']]) {
    const out = m.exportGear(library, project, item, kind);
    assert.equal(out.range, '^0.1.3');
    assert.doesNotMatch(out.readme, /Wear/);
    assert.equal(JSON.parse(out.file.text).types, undefined);
    assert.match(out.file.text, /at=200/);
  }
  const pieces = ['swan-coat', 'swan-hood'];
  const set = m.exportGear(library, project, 'set:swan', 'set', { pieces });
  assert.deepEqual(JSON.parse(set.file.text).sets, { swan: pieces });
  assert.match(m.exportGear(library, project, 'swan', 'set', { pieces, need: 3 }), /pieces/);
});
