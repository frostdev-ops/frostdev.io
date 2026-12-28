import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { unzipSync } from 'fflate';
import { parse } from 'jsonc-parser';
import { Somebody, HIPS } from '../engine/figure.ts';
import { rehearse } from '../ui/scene.ts';
import { newTarget, itemOf } from '../ui/item.ts';
import * as m from './index.ts';
import { library, load, needsLibrary } from './testlib.mjs';

// Reference downloads made by Glimmer. Zip metadata is different on each machine.
for (const name of ['feathers', 'guard', 'healer', 'on-foot', 'three', 'together', 'one-piece', 'shield']) {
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

test('moving the start of each group keeps the keys and shares motion and block files', needsLibrary, () => {
  const keys = { size: [{ at: 0, to: 1 }, { at: 130, to: 2 }] };
  const first = m.addStep(m.newProject('Sparks'), 'hit-spark', { at: 700, on: 'head', moment: { when: 'jump' } });
  const { project, name } = m.openStep(first.project, library, first.id);
  const own = m.addLayer(project, name, m.newLayer(library), Infinity, 'sparks');
  const second = m.addStep(own, name, { at: 310, on: 'head', moment: { when: 'land' } });
  const keyed = m.setStepKeys(m.setStepKeys(second.project, first.id, keys), second.id, keys);
  const out = m.exportGear(library, keyed, 'dawn');
  const json = JSON.parse(out.file.text);
  assert.deepEqual(Object.keys(parse(out.blocks.text).vfx), [name]);
  assert.deepEqual(Object.keys(json.effects), [name]);
  assert.deepEqual(Object.values(json.motions), [keys]);
  assert.deepEqual(json.sequences.sparks, json.sequences['sparks-2']);
  assert.match(json.sequences.sparks[0], /motion=/);
  assert.doesNotMatch(json.sequences.sparks[0], / at=/);
  assert.deepEqual(keyed.steps.map((s) => s.at), [700, 310]);
});

test('unreadable conditions never become unconditional plays', needsLibrary, () => {
  const bad = [{ while: 'blocked' }, { when: 'parry-start' }, { when: 'blocked', damage: 'fire' }, { while: 'mana<100' }, { when: 'health<0-start' }, { when: 'worn-end' },
    { when: [] }, { when: 'jump', min: 0 }, { until: 'death' }, { when: 'hit', damage: 'water' }, { cooldown: 5 },
    { when: 'hit', for: 99 }, { when: 'land', for: 600001 }, { when: 'hit', min: -1 }, { when: 'land', cooldown: 2.5 },
    { play: 'oops' }, { when: 'my-mod:/path' }, { while: 'save:My Name' }, { when: 'my-mod:' + 'x'.repeat(194) },
    { when: 'hit', min: 2147483648 }, { when: 'jump', cooldown: 2147483648 }];
  const { project, problems } = m.readProject(library, { format: 4, steps: bad.map((moment) => ({ use: 'hit-spark', moment })) });
  assert.equal(problems.length, bad.length);
  const wing = m.fromText(library, 'hit-spark on=wing');
  assert.equal(wing.project.steps.length, 0);
  assert.match(wing.problems[0].message, /on=back/);
  assert.equal(project.steps.length, 0);
  assert.deepEqual(m.readMoment({ when: ['mine:bell'], while: ['not mine:busy'], until: 'mine:safe-start', for: 600000 }),
    { while: 'not mine:busy', when: 'mine:bell', for: 600000, until: 'mine:safe-start' });
});

test('a blocked hit or a parry asks for the newer library and the newer Kiln, a step that is off does not', needsLibrary, () => {
  const made = (moment, more) => m.exportGear(library, m.addStep(m.newProject('Shield'), 'hit-star', { on: 'offhand', moment, ...more }).project, 'swan-shield', 'shield');
  for (const moment of [{ when: 'parry' }, { when: ['hit', 'blocked'] }, { when: 'hit', until: 'parry' }]) {
    const { range, kiln, readme } = made(moment);
    assert.deepEqual([range, kiln], ['^0.1.4', '>=0.2.0-dev.33.42']);
    assert.match(readme, /"\^0\.1\.4" and "kiln": ">=0\.2\.0-dev\.33\.42" under/);
    assert.match(readme, /<KilnDependency Include="kiln" Version=">=0\.2\.0-dev\.33\.42" \/>/);
  }
  const { range, kiln, readme } = made({ when: 'blocking-start' });
  assert.deepEqual([range, kiln], ['^0.1.3', null]);
  assert.doesNotMatch(readme, /"kiln"/);
  const both = m.addStep(m.addStep(m.newProject('Shield'), 'hit-star', { on: 'offhand', moment: { when: 'parry' }, off: true }).project, 'hit-spark', { on: 'offhand', moment: { when: 'hit' } }).project;
  assert.equal(m.exportGear(library, both, 'swan-shield', 'shield').range, '^0.1.3');
  assert.equal(m.momentLabel('shield', { when: ['blocked', 'parry'] }), 'When you block a hit or you parry');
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
  for (const name of ['slot:wing', 'slot:boots', 'type:Mage', 'set:swan']) assert.equal(typeof m.exportGear(library, project, name, 'weapon'), 'string');
});

test('phrases describe the item, the change and the actual percentage', () => {
  assert.equal(m.momentLabel('weapon', { when: ['equip', 'unequip'] }), 'When you draw it or you put it away');
  assert.equal(m.momentLabel('set', { when: 'equip' }), 'When the set is complete');
  assert.equal(m.momentLabel('glider', { while: ['worn', 'not health<7'] }), 'While the wing is open and health is at least 7%');
  assert.equal(m.momentLabel('daggers', { when: 'mana<52-end' }), 'When mana returns to 52%');
  assert.equal(m.phrase('helmet', 'my-mod:fire_walk-start'), 'fire walk begins');
});

test('game names, internal names and IDs give the same keys as the desktop', needsLibrary, () => {
  for (const exact of ['1234567890', '0x499602D2', '0X499602D2', 'Armor_T0_Example_Chest', 'game:Example Coat', 'other-mod:coat', '']) {
    assert.equal(m.gameKey('  ' + exact + ' '), exact);
  }
  for (const title of ['Example Coat', 'Example', 'Example_2 Coat', '0x', '0x123Z', 'Coat: Example', ':coat']) assert.equal(m.gameKey(title), 'game:' + title);
  const project = m.addStep(m.newProject('Coat'), 'hit-spark', { on: 'chest' }).project;
  const game = m.exportGear(library, project, m.gameKey('Example Coat'), 'chest', { game: 'Example Coat' });
  assert.equal(game.range, '^0.1.3');
  assert.match(game.readme, /^For every piece named Example Coat\.\n/);
  assert.ok(JSON.parse(game.file.text).gear['game:Example Coat']);
  const target = newTarget();
  target.item = { game: true, name: '  game:Example Coat  ' };
  assert.deepEqual(itemOf(target, 'chest'), { name: 'game:Example Coat', game: 'Example Coat' });
  const weapon = m.addStep(m.newProject('Sword'), 'hit-spark', { on: 'weapon' }).project;
  for (const key of ['0xABC9', '12345', 'Example_Sword']) {
    target.item.name = '  ' + key + ' ';
    const { name, ...extra } = itemOf(target, 'weapon');
    const out = m.exportGear(library, weapon, name, 'weapon', extra);
    assert.equal(out.readme.split('\n')[0], 'For ' + key + '.');
    assert.ok(JSON.parse(out.file.text).gear[key]);
    assert.equal(out.vfx, null);
  }
  const picked = m.exportGear(library, project, 'Armor_T0_Example_Chest', 'chest', { game: 'Example Coat' });
  assert.equal(picked.readme.split('\n')[0], 'For Example Coat (Armor_T0_Example_Chest).');
});

test('a contradiction gives a hint, including non-overlapping thresholds and the glider being closed', () => {
  assert.match(m.momentWarning('glider', { while: ['worn', 'not gliding'] }), /wing/);
  assert.match(m.momentWarning('glider', { while: 'worn', when: 'land' }), /you land/);
  assert.match(m.momentWarning('set', { while: 'not worn' }), /set is no longer complete/);
  assert.match(m.momentWarning('boots', { while: ['not mana<40', 'mana<30'] }), /no room/);
  assert.equal(m.momentWarning('boots', { while: ['mana<40', 'not mana<30'] }), undefined);
});

test('Try it repeats only its group and refreshes the timer without rewinding or editing the project', needsLibrary, () => {
  const steps = [hit, undefined, { ...hit, damage: ['ice', 'fire'] }, hit].map((moment, i) =>
    m.makeStep('s' + i, 'aura-feathers', { on: 'chest', moment, at: 800 - i * 150, off: i === 3 }));
  const project = m.formed({ ...m.newProject(), steps }), before = m.toFile(project);
  const play = rehearse(library, project, steps[0], 'chest');
  assert.deepEqual(play.project.steps.map((s) => s.at), [300, 0]);
  assert.equal(play.project.stage.caster.moves[0].clip, 'plain:hit');
  assert.equal(play.until, 3.18);
  assert.equal(play.cycle, Infinity);
  assert.match(rehearse(library, project, steps[3], 'chest'), /visible/);
  const again = rehearse(library, project, steps[0], 'chest', { ...play, elapsed: 2, previous: 2 });
  assert.equal(again.previous, 2);
  assert.equal(again.until, 5.18);
  assert.equal(m.toFile(project), before);
  const once = (moment) => {
    const { project } = m.addStep(m.newProject(), 'aura-feathers', { on: 'head', moment });
    return rehearse(library, project, project.steps[0], 'helmet');
  };
  assert.equal(once({ when: 'equip' }).until, 3.18);
  for (const when of ['blocked', 'parry']) assert.equal(once({ when }).project.stage.caster.moves[0].clip, 'plain:block');
  assert.equal(once({ when: 'equip', until: 'land' }).until, Infinity);
  const timed = once({ when: 'hit', for: 3000 });
  assert.match(rehearse(library, timed.project, timed.project.steps[0], 'helmet', { ...timed, elapsed: 0.1 }), /cooldown/);
});

test('feathers cover the wing and the jump lifts the figure before it comes down', needsLibrary, () => {
  const wing = m.addStep(m.newProject('Feathers'), 'aura-feathers', { on: 'back', moment: { while: 'gliding' } });
  const project = m.spread(m.forItem(wing.project, 'glider'), library, wing.id);
  const s = project.steps[0], first = rehearse(library, project, s, 'glider');
  assert.equal(m.itemType(project), 'glider');
  assert.equal(first.project.stage.caster.stance, 'plain:glide');
  assert.deepEqual(first.project.stage.caster.holds, [['glider', 'plain:glider']]);
  assert.ok(project.own[s.use].block.particles.some((l) => l.shape?.box?.[0] === 3.2));
  assert.deepEqual(m.fromLink(library, m.toLink(project)).project, project);
  const close = m.updateStep(project, s.id, { moment: { when: 'gliding-end' } });
  assert.deepEqual(rehearse(library, close, close.steps[0], 'glider').project.stage.caster.holds, []);
  const hop = m.addStep(m.newProject(), 'hit-spark', { on: 'feet', moment: { when: 'jump' } }).project;
  const actor = rehearse(library, hop, hop.steps[0], 'boots').project.stage.caster;
  const who = new Somebody(actor, 'caster', 0), height = (ms) => who.joints(ms)[HIPS][3][1];
  assert.ok(height(340) > height(0) + 0.2 && height(340) > height(900) + 0.2);
});
