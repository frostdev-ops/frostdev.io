// What the page decides without a browser: where things go, what the stage shows, how layers borrow their numbers. npm run test:effects
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { newProject, ownOf, updateStep } from '../model/project.ts';
import { library, load } from '../model/testlib.mjs';
import { fromText } from '../model/words.ts';
import { exampleOf, motionOf, withMotion, withPicture } from './borrow.ts';
import { finds, FIRST, NEW_BOLT, newRow, placeForNew, shelfTint } from './choices.ts';
import { together } from './export-sheet.ts';
import { flashesFast } from './flash.ts';
import { spanOf } from './light.ts';
import { sequencePictures } from './pictures.ts';
import { readAnything } from './open-sheet.ts';
import { lasting } from './rows.ts';
import { bestMoment, sceneOf } from './scene.ts';
import { SIGNS, hasSign, KINDS } from './signs.ts';
import { firstProject, Studio } from './state.ts';
import { alwaysSeen, isOn, switchesFor, turned, unseen } from './switches.ts';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = { library, motions: read('../data/motions.json'), pictures: read('../data/pictures.json'), switches: read('../data/switches.json') };
const named = (name) => library.effects.find((e) => e.name === name);
const studio = (text) => {
  const s = new Studio(data, text ? fromText(library, text).project : newProject());
  s.clock = { playing: false, time: 0 };
  return s;
};

test('the first visit has something to play', () => {
  const project = firstProject(library);
  assert.ok(library.sequences.some((x) => x.name === FIRST.sequence));
  assert.ok(project.steps.length > 1);
  assert.equal(flashesFast(library, project), false, 'it must not begin with fast flashes');
});

test('every effect has a sign and a kind on the shelf', () => {
  for (const e of library.effects) {
    assert.ok(SIGNS.some((x) => hasSign(e, x)), `${e.name}: ${e.tags}`);
    assert.ok(KINDS.some((k) => k.id === e.where), `${e.name}: ${e.where}`);
  }
});

test('search finds a name with and without its dash, its words and all tags', () => {
  const hole = named('hole-void');
  for (const query of ['hole-void', 'hole void', 'void', 'HOLE', '']) assert.ok(finds(hole, query), query);
  assert.ok(!finds(hole, 'chicken'));
  for (const e of library.effects) for (const tag of e.tags) assert.ok(finds(e, tag), `${e.name}: ${tag}`);
});

test('plus: at the marker while paused, after the chosen effect while playing', () => {
  const project = fromText(library, 'hit-star; hit-spark at=500').project, [step] = project.steps;
  const chosen = { step, ends: 1.2 };
  assert.equal(placeForNew({ playing: false, time: 0.75, chosen, project }), 750);
  assert.equal(placeForNew({ playing: true, time: 0.75, chosen, project }), 1200);
  assert.equal(placeForNew({ playing: true, time: 0.75, chosen: { step, ends: Infinity }, project }), step.at);
  assert.equal(placeForNew({ playing: false, time: 0.75, chosen: null, project: newProject() }), 0, 'the first one begins at the beginning');
});

test('a bolt flies, everything else stays', () => {
  const s = studio();
  s.add('bolt-venom');
  assert.equal(s.step.fly, 18);
  s.add('hit-star');
  assert.equal(s.step.fly, null);
  assert.deepEqual(newRow(library, undefined), {});
});

test('adding, undoing and a ready sequence', () => {
  const s = studio();
  s.add('portal-open');
  const { length } = s.project.steps;
  assert.ok(length > 1);
  assert.equal(s.project.name, 'portal-open');
  s.add('hit-star', 1234);
  assert.equal(s.step.at, 1234);
  s.undo();
  assert.equal(s.project.steps.length, length);
  s.undo();
  assert.equal(s.project.steps.length, 0);
  s.redo();
  assert.equal(s.project.steps.length, length);
});

test('the first change of a layer makes the effect one\'s own, and says so once', () => {
  const s = studio('hit-star'), said = [];
  s.on('note', (n) => said.push(n));
  s.open();
  assert.equal(s.alone, 'step');
  s.editLayer({ intensity: 3 }, 'intensity');
  s.editLayer({ intensity: 4 }, 'intensity');
  assert.equal(s.step.use, 'my-hit-star');
  assert.equal(said.length, 1);
  assert.ok(ownOf(s.project, 'my-hit-star'));
  assert.equal(s.layer.intensity, 4);
  said[0].action.run();
  assert.equal(s.step.use, 'hit-star', 'one step back is the library\'s effect again');
});

test('one step deeper the stage begins where the effect begins', () => {
  const s = studio('hit-star; hole-void at=1500 speed=2');
  s.choose(s.project.steps[1].id);
  s.open();
  let scene = sceneOf(s);
  assert.equal(scene.project.steps.length, 1);
  assert.equal(scene.project.steps[0].at, 0);
  assert.deepEqual([scene.origin, scene.rows, scene.pace], [1.5, 1.5, 2]);
  s.show('all');
  scene = sceneOf(s);
  assert.equal(scene.project, s.project);
  assert.deepEqual([scene.origin, scene.rows, scene.pace], [0, 1.5, 2]);
  s.show('part');
  assert.equal(sceneOf(s).layer, 0);
  if (s.light) {
    s.choosePart('light');
    scene = sceneOf(s);
    const own = scene.project.own[scene.project.steps[0].use];
    assert.equal(own.off.length, own.block.particles.length, 'only the light is left');
  }
  s.close();
  s.look('blast-dusk');
  assert.equal(sceneOf(s).key, 'look blast-dusk');
  assert.equal(s.project.steps.length, 2, 'looking changes nothing');
});

test('there is something to see at the best moment of every effect', () => {
  for (const e of library.effects) {
    const { project } = fromText(library, e.name), at = bestMoment(library, project), span = spanOf(library, project, project.steps[0]);
    assert.ok(at > 0 && at < Math.min(span.ends, 60), `${e.name}: ${at} of ${span.ends}`);
  }
});

test('every motion the page offers takes its numbers from a library layer', () => {
  const layer = named('hit-star').block.particles[0];
  let offered = 0;
  for (const m of data.motions) {
    if (!exampleOf(library, m)) {
      assert.equal(withMotion(data, layer, m), null);
      continue;
    }
    offered++;
    const next = withMotion(data, layer, m);
    assert.equal(motionOf(data.motions, next).id, m.id);
    assert.ok(next.shader.constants.length > 1 || !m.knobs.length, m.id);
    if (m.needs?.flipbook) assert.ok(next.flipbook, `${m.id} needs a film`);
    for (const color of ['#ffffff', '#ff7a2e', '#6a3dff']) assert.equal(unseen(data.switches, next, color), null, `${m.id} is not seen in ${color}`);
  }
  assert.ok(offered > 80, `${offered} motions`);
});

test('every picture comes with its own cut', () => {
  const layer = named('hit-star').block.particles[0];
  for (const p of data.pictures.filter((x) => library.files[x.file])) {
    const next = withPicture(data, layer, p.file);
    assert.equal(next.texture, p.file);
    const users = library.effects.flatMap((e) => e.block.particles ?? []).filter((l) => l.texture === p.file);
    if (users.length && users.every((l) => l.flipbook)) assert.ok(next.flipbook, `${p.file} is a film`);
  }
});

test('a layer of real fire says in which colors it is not seen', () => {
  const layers = named('aura-flame').block.particles, said = (color) => layers.map((l) => unseen(data.switches, l, color));
  assert.ok(said('#6a3dff').includes('only warm'));
  assert.ok(said('#ff7a2e').includes('never warm'));
  for (const layer of layers) {
    for (const color of ['#6a3dff', '#ff7a2e']) assert.equal(unseen(data.switches, alwaysSeen(data.switches, layer), color), null);
    for (const x of switchesFor(data.switches, layer)) {
      const other = { ...layer, shader: turned(data.switches, layer, x, !isOn(data.switches, layer, x)) };
      assert.notEqual(isOn(data.switches, other, x), isOn(data.switches, layer, x));
      assert.deepEqual(turned(data.switches, other, x, isOn(data.switches, layer, x)), layer.shader);
      assert.equal(motionOf(data.motions, other), motionOf(data.motions, layer));
    }
  }
});

test('a shorter effect is not longer than it was made', () => {
  const s = studio('hole-void');
  s.change(updateStep(s.project, s.step.id, { for: 1000 }));
  assert.equal(spanOf(library, s.project, s.step).ends, 1);
});

test('an effect comes in with the color it has on the shelf', () => {
  for (const e of library.effects) {
    const s = studio('');
    s.add(e.name);
    assert.equal(s.step.tint, e.fire ? null : shelfTint(library, e), e.name);
    assert.equal(s.step.fly, e.where === 'bolt' ? NEW_BOLT : null, e.name);
    s.look(e.name);
    assert.equal(s.preview.project.steps[0].tint, s.step.tint, `${e.name} looks as it will be`);
  }
  assert.equal(shelfTint(library, named('bolt-water')), library.tints.water, 'a color with a name in the library');
  assert.equal(shelfTint(library, named('column-light')), library.tints.holy);
});

test('the pictures of a sequence have its colors', () => {
  for (const s of library.sequences) {
    const shown = sequencePictures(library, s.name);
    assert.ok(shown.length > 0 && shown.length <= 3, s.name);
    for (const [name, tint] of shown) assert.ok(s.steps.some((x) => x.startsWith(`${name} `) || x === name) && (tint === null || s.steps.some((x) => x.startsWith(name) && x.includes('tint='))), `${s.name}: ${name} ${tint}`);
  }
  assert.deepEqual(sequencePictures(library, 'chain-bind')[0], ['ground-sigil', '#a8bcdc']);
});

test('what flies is over when it arrives', () => {
  const s = studio('');
  s.add('bolt-shadow');
  const span = spanOf(library, s.project, s.step), there = 10 / NEW_BOLT;
  assert.ok(Math.abs(span.ends - there) < 1e-6);
  assert.ok(bestMoment(library, s.project) < there, 'one sees it on its way');
  // the next one comes when it hits
  s.clock = { playing: true, time: 0.2 };
  s.add('hit-shadow');
  assert.equal(s.step.at, Math.round(there * 1000));
  // more time makes it slower
  const [bolt] = s.project.steps;
  s.editStep(lasting(bolt, span.natural, 1), undefined, bolt.id);
  assert.deepEqual([s.project.steps[0].fly, s.project.steps[0].for], [10, null]);
  assert.equal(spanOf(library, s.project, s.project.steps[0]).ends, 1);
  const stays = studio('hole-void').step;
  assert.deepEqual([lasting(stays, 3.6, 1), lasting(stays, 3.6, 3.6)], [{ for: 1000 }, { for: null }]);
});

test('notes that say the same of several effects are one note', () => {
  assert.equal(together(['The light of "a" is left out.', 'The light of "b" is left out.', 'Something else.', 'The light of "c" is left out.', 'The light of "a" is left out.']), 'The light of "a", "b" and "c" is left out. Something else.');
  assert.equal(together(['The light of "a" is left out.']), 'The light of "a" is left out.');
});

test('the effects of a block file come one after the other', async () => {
  const file = { vfx: Object.fromEntries(['hit-star', 'hit-spark', 'blast-dusk'].map((n) => [`mine-${n}`, named(n).block])) };
  const { project } = await readAnything(studio(), JSON.stringify(file), load, 'blocks.json');
  assert.equal(project.steps.length, 3);
  const spans = project.steps.map((s) => spanOf(library, project, s));
  assert.equal(spans[0].from, 0);
  for (const i of [1, 2]) assert.ok(Math.abs(spans[i].from - spans[i - 1].ends) < 0.002, `${i}: ${spans[i].from}, ${spans[i - 1].ends}`);
});

test('the addresses of old pictures are let go by number and by size, and the one that is shown stays', async () => {
  const { addressOf } = await import('./film.ts'), { createObjectURL, revokeObjectURL } = URL, alive = new Set();
  let made = 0;
  URL.createObjectURL = () => (alive.add(`blob:${++made}`), `blob:${made}`);
  URL.revokeObjectURL = (address) => assert.ok(alive.delete(address), 'let go twice');
  try {
    const picture = (i, size) => ({ png: String(i).padStart(4, '0').padEnd(size, 'A') }), shown = picture(0, 1000), address = addressOf(shown);
    for (let i = 1; i < 200; i++) (addressOf(picture(i, 1000)), assert.equal(addressOf(shown), address));
    assert.equal(alive.size, 96);
    for (let i = 200; i < 230; i++) addressOf(picture(i, 4 << 20));
    assert.equal(alive.size, 16);
  } finally {
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  }
});
