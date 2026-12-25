// What the caster and the target do, as the page changes it: npm run test:effects
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { needsLibrary, library } from '../model/testlib.mjs';
import { addStep, newProject } from '../model/project.ts';
import { Studio } from './state.ts';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = { library, motions: read('../data/motions.json'), pictures: read('../data/pictures.json'), switches: read('../data/switches.json') };
const make = () => {
  const studio = new Studio(data, newProject());
  studio.clock = { playing: false, time: 0 };
  const { acting } = studio, puts = (end) => acting.lines(end, 'all', '').filter((l) => l.put).map((l) => l.put);
  const put = (end, name, at) => acting.put(end, puts(end).find((p) => (p.kind === 'set' ? p.set.name : p.clip?.name) === name && p.kind !== 'stance'), at);
  const bars = (end = 'caster') => acting.spans(end).map((s) => [s.move.clip.slice(6), Math.round(s.from), Math.round(s.to)]);
  return { studio, acting, puts, put, bars };
};

test('one after another: each goes in behind what is there, a sequence as one', needsLibrary, () => {
  const { studio, acting, put, bars } = make();
  assert.equal(put('caster', 'Channel ahead'), 0);
  assert.deepEqual(bars(), [['raise', 0, 400], ['channel', 400, 1600], ['release', 1600, 2200]]);
  assert.equal(acting.actor('caster').stance, 'plain:stand');
  assert.equal(put('caster', 'Roll ahead'), 2200);
  assert.deepEqual(acting.rows('caster'), ['body', 'over']);
  // the parts have their own names on the bars
  assert.deepEqual(acting.spans('caster').filter((s) => s.row === 'over').map((s) => acting.shortName('caster', s.move)), ['Start', 'Hold', 'End']);
  // taken back one by one, and nothing of it stays picked
  studio.undo();
  assert.equal(bars().length, 3);
  assert.equal(acting.pick, null);
  studio.undo();
  assert.equal('stage' in studio.project, false);
  studio.redo();
  assert.equal(bars().length, 3);
});

test('at the marker when nothing is there yet, and nobody has to be there first', needsLibrary, () => {
  const { studio, acting, put, bars } = make();
  studio.clock.time = 0.75;
  assert.equal(acting.actor('target'), null);
  assert.equal(put('target', 'Be hit'), 750);
  assert.equal(acting.actor('target').model, 'plain:person');
  assert.deepEqual(bars('target'), [['hit', 750, 1550]]);
  // being hit comes first in the list of whoever is hit, casting in that of whoever casts
  const first = (end) => acting.lines(end, 'ones', '')[0].put.clip.id;
  assert.deepEqual([first('caster'), first('target')], ['plain:cast', 'plain:hit']);
  assert.deepEqual(acting.lines('caster', 'all', 'nothing like it'), []);
});

test('a longer hold takes the end along, and one part alone goes its own way', needsLibrary, () => {
  const { studio, acting, put, bars } = make();
  put('caster', 'Channel ahead');
  const hold = acting.spans('caster')[1], free = (time) => ({ time, at: false });
  const from = { actor: acting.actor('caster'), span: hold };
  for (const by of [0.3, 0.8, 1.5]) acting.pull('caster', from, 'right', by, false, free);
  assert.deepEqual(bars(), [['raise', 0, 400], ['channel', 400, 3100], ['release', 3100, 3700]]);
  studio.settle();
  // one step back for the whole pull
  studio.undo();
  assert.deepEqual(bars()[1], ['channel', 400, 1600]);
  // the whole sequence is pulled as one, and never before 0
  acting.pull('caster', { actor: acting.actor('caster'), span: acting.spans('caster')[1] }, 'whole', -2, false, free);
  assert.equal(bars()[0][1], 0);
  acting.pull('caster', { actor: acting.actor('caster'), span: acting.spans('caster')[1] }, 'whole', 1, false, free);
  assert.deepEqual(bars().map((b) => b[1]), [1000, 1400, 2600]);
  studio.settle();
  // with Alt only the part itself
  acting.pull('caster', { actor: acting.actor('caster'), span: acting.spans('caster')[2] }, 'whole', 2, true, free);
  assert.deepEqual(bars().map((b) => b[1]), [1000, 1400, 4600]);
  assert.equal(acting.spans('caster')[2].move.set, null);
});

test('removed, copied and pasted: with the keys as in the app', needsLibrary, () => {
  const { studio, acting, put, bars } = make();
  put('caster', 'Channel ahead');
  acting.choose('caster', acting.spans('caster')[1].move.id);
  assert.ok(acting.remove());
  // the end closes the gap
  assert.deepEqual(bars(), [['raise', 0, 400], ['release', 400, 1000]]);
  studio.undo();
  acting.choose('caster', acting.spans('caster')[0].move.id);
  assert.ok(acting.copy());
  studio.clock.time = 5;
  assert.ok(acting.paste());
  assert.deepEqual(bars().map((b) => b[1]), [0, 400, 1600, 5000, 5400, 6600]);
  assert.equal(new Set(acting.spans('caster').map((s) => s.move.set)).size, 2);
});

test('another figure takes along what it can do, and says what it can’t', needsLibrary, () => {
  const { studio, acting, put } = make(), said = [];
  studio.on('note', (n) => n && said.push(n.text));
  put('caster', 'Swing');
  acting.stand('caster', 'plain:animal');
  assert.equal(acting.actor('caster').moves, undefined);
  assert.match(said.at(-1), /taken out/);
  studio.undo();
  assert.equal(acting.actor('caster').moves.length, 1);
  acting.stand('target', 'plain:person');
  acting.stand('target', null);
  assert.equal(acting.actor('target'), null);
});

test('the same limits as a file has: 200 effects on the time line and 500 movements', needsLibrary, () => {
  const { studio, acting, put } = make(), said = [];
  studio.on('note', (n) => n && said.push(n.text));
  let project = newProject();
  for (let i = 0; i < 200; i++) ({ project } = addStep(project, 'hit-star', { at: i }));
  studio.change(project);
  assert.equal(studio.add('hit-star'), null);
  assert.equal(studio.project.steps.length, 200);
  assert.match(said.at(-1), /200/);
  const one = { id: '', clip: 'plain:cast', at: 0, for: null, skip: 0, speed: 1, in: null, out: null, row: null, set: null };
  acting.set({ caster: { ...acting.actor('caster'), moves: Array.from({ length: 499 }, (_, i) => ({ ...one, id: `a${i}`, at: i * 10 })) } });
  assert.equal(put('caster', 'Channel ahead'), null);
  assert.equal(acting.actor('caster').moves.length, 499);
  assert.match(said.at(-1), /500/);
});
