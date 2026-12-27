import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from './index.ts';
import { importedAt, library, load, needsLibrary } from './testlib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { Studio } from '../ui/state.ts';
import { sceneOf } from '../ui/scene.ts';
import { carriedTick, Crew } from '../engine/crew.ts';
import { known, partOf, placeAt } from '../engine/rules.ts';
import { playOf, Score } from '../engine/score.ts';
import { Sprites } from '../engine/sim.ts';
import { inside } from '../engine/rig.ts';
import { degrees, plus, STILL, turned } from '../engine/turn.ts';
import { itemSkin } from '../engine/items.ts';
import { keysHooks } from '../engine/keys.ts';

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
  for (const [item, stance] of [['sword', 'swing'], ['staff', 'cast'], ['bow', 'draw'], ['heavy', 'chop']]) {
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
const examples = ['at-grip', 'star-sword', 'star-gloves', 'star-crown'];
for (const folder of [...examples, ...examples.map((name) => 'held/' + name), 'fitted/flame-daggers', 'fitted/flame-greatsword']) {
  test('the desktop and page export the same files for ' + folder, needsLibrary, async () => {
    const root = new URL('./fixtures/gear/' + folder + '/', import.meta.url);
    const read = (name) => fs.readFileSync(new URL(name, root));
    const { project: expected, problems } = m.fromFile(library, read('project.effect.json').toString());
    assert.deepEqual(problems, []);
    const { item, kind, ...fields } = JSON.parse(read('item.json'));
    let project = expected;
    if (folder.startsWith('fitted/')) {
      // Glimmer fitted these two examples with the drawing from 3aefa23.
      const original = m.fromFile(library, read('../flame-blade.json').toString()).project;
      project = kind === 'daggers' ? m.fitStarter(original, 'daggers', 'weapon') : m.fitWeapon(original, 1.5);
      assert.deepEqual(project, expected);
      assert.equal(m.toFile(project), read('project.effect.json').toString());
    }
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

test('stay and rise use the same launch rules as Glimmer and restore the project on release', needsLibrary, () => {
  for (const [layer, rise] of [
    [{ speed: [0.2, 0.6], spread: 'up', gravity: -1.2, lifetime: [0.3, 0.5] }, 0.64],
    [{ speed: 0.8, spread: 'sphere', acceleration: [0, 0.2, 0], gravity: 2, lifetime: 0.5 }, -0.45],
    [{ speed: 1, spread: { cone: 60 }, lifetime: 1 }, 0.75],
  ]) assert.deepEqual(m.stayOn(layer), { stay: 0.6, rise });
  assert.deepEqual(m.stayOn({}), { stay: 0.6 });
  for (const layer of [{ speed: [0.8, 1.6] }, { align: 'velocity' }, { shader: { file: 'a' } }]) assert.equal(m.stayOn(layer), undefined);
  const p = m.newEffect(m.newProject(), library).project;
  const set = (p, keys) => m.setLayerKeys(p, 'my-effect', 0, keys).project;
  const next = set(p, { stay: 2, rise: -11 });
  assert.equal(next.format, 3);
  assert.deepEqual(m.layerKeysOf(next, 'my-effect', 0), { stay: 1, rise: -8 });
  assert.deepEqual(m.fromFile(library, m.toFile(next)).project, next);
  assert.deepEqual(set(next, { stay: 0 }), p);
});

test('the blend at release rounds once as in the built motion-hold module', () => {
  // A frame partway through release from the shader comparison, with a nontrivial rotation and scale.
  const state = new Float32Array([39.75610733, -43.77695847, -21.0401516, 0.51322782, -2.1625936, -1.81478941, -1.0033654, 1.6901902, 0, 0, 0]);
  const context = new Float32Array(32);
  context.set([0.05639338866, -36.79727936, 55.79967117, -6.37337685, 0.496142894, -0.350291997, 0.436349094, -0.663880408, 2.089194298]);
  context.set([3.12171125, 1], 19);
  context.set([0.0743363723, 0.757795513], 25);
  const [, travel] = keysHooks(m.keysTable({}), true);
  travel(state, 0, new Int32Array(1), 0, context, 0);
  assert.deepEqual([...state.slice(0, 3)], [-3.9253039360046387, 13.135842323303223, -11.338940620422363]);
});

test('the three sprites of motion-hold match the reference through their release over 60 ticks', needsLibrary, () => {
  const reference = {
    1: [[0, 0.504167], [0, 0.504167], [0, 0.504167]],
    15: [[0, 0.562500], [-0.101232, 0.434072], [-0.101232, 0.434072]],
    30: [[0, 0.625000], [-0.015981, 0.151168], [-0.015981, 0.151168]],
    33: [[0, 0.637500], [0.036071, 0.085237], [0.036072, 0.085236]],
    36: [[0, 0.650000], [0.099066, 0.022051], [0.100370, 0.020590]],
    42: [[0, 0.675000], [0.247807, -0.085094], [0.263998, -0.097320]],
    48: [[0, 0.700000], [0.393447, -0.149551], [0.468673, -0.188573]],
    54: [[0, 0.725000], [0.447843, -0.149121], [0.704149, -0.241790]],
    60: [[0, 0.750000], [0.447843, -0.124121], [0.957165, -0.249315]],
  };
  for (const [i, stay] of [0, 0.45, 1].entries()) {
    const { p } = play('weapon');
    p.own.sparks.block.particles[0].lifetime = 1.2;
    p.own.sparks.keys = [{ stay, rise: 0.25, place: [{ at: 0, to: [0, 0.5, 0] }] }];
    const sim = playOf(partOf(p.steps[0], p, known(library)));
    for (let n = 1; n <= 60; n++) {
      const d = (n - 1) / 60;
      sim.place({ position: [d, 0, 0], rotation: [0, 0, Math.sin(Math.PI * d / 2), Math.cos(Math.PI * d / 2)], scale: 1 });
      sim.tick();
      if (reference[n]) {
        const sprites = new Sprites();
        sim.draw(sprites, STILL);
        assert.equal(sprites.count, 1);
        close([...sprites.data.slice(0, 3)], [...reference[n][i], 0]);
      }
    }
  }
});

test('the held sprite and the drawn sword tip move in the same picture, even at peak speed', needsLibrary, (t) => {
  const { p, crew } = play('weapon', 'sword', { up: 0.94 });
  p.own.sparks.keys = [{ stay: 1 }];
  const parts = crew.give([partOf(p.steps[0], p, known(library))], 'place');
  const score = new Score(), out = new Sprites();
  score.set(parts);
  const skin = itemSkin(p.stage.caster.holds), wrist = crew.somebody('caster').body.rest[9];
  const vertices = Array.from({ length: skin.position.length / 3 }, (_, i) => [...skin.position.slice(3 * i, 3 * i + 3)]);
  const tip = vertices.reduce((a, b) => a[2] > b[2] ? a : b).map((v, i) => v - wrist[i]);
  const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  let last, fastest = 0, peak, worst = 0;
  for (let tick = 1; tick <= 72; tick++) {
    const [{ joints }] = crew.standing(carriedTick(tick) * 1000 / 60, false);
    const blade = inside(joints[9], tip);
    score.to(tick, Infinity);
    score.collect(out, STILL, null, null);
    assert.equal(out.count, 1);
    const glow = [...out.data.slice(0, 3)];
    worst = Math.max(worst, distance(blade, glow));
    if (last && distance(last, blade) > fastest) {
      fastest = distance(last, blade);
      peak = { tick, blade, glow };
    }
    last = blade;
  }
  assert.ok(fastest > 0.1);
  assert.ok(worst < 0.00001);
  t.diagnostic(JSON.stringify({ fastest, worst, ...peak }));
});

test('the held module travels with the zip and restores its keys on opening', needsLibrary, async () => {
  const { p } = play('weapon');
  const layer = { burst: 12, speed: 0.6, spread: 'up', lifetime: 1, gravity: -0.5, acceleration: [1, 2, 3], drag: 1, align: 'velocity', stretch: 2, size: 1, spin: 40 };
  p.own.sparks.block.particles = [structuredClone(layer)];
  p.own.sparks.keys = [{ stay: 0.6, rise: 0.4 }];
  const out = m.exportGear(library, p, 'burning');
  assert.ok(out.vfx);
  const block = out.blocks.text;
  assert.match(block, /"speed": 0/);
  assert.doesNotMatch(block, /"(?:gravity|spread|align|stretch|acceleration|drag)"/);
  assert.match(block, /"constants": \[12, 0, 0.6, 0.4\]/);
  assert.deepEqual(p.own.sparks.block.particles[0], layer);
  const { bytes } = await m.zipGear(out, load), files = unzipSync(bytes);
  assert.ok(files['shaders/motion-hold.hlsl']);
  assert.ok(!files['shaders/motion-keys.hlsl']);
  const read = await m.fromZipFile(library, bytes, load);
  assert.deepEqual(Object.values(read.project.own)[0].keys, p.own.sparks.keys);
});

test('all starters open, save and export with their own pictures and motion', needsLibrary, async () => {
  const starters = path.join(importedAt, 'starters');
  const names = fs.readdirSync(starters).filter((f) => f.endsWith('.json'));
  assert.equal(names.length, 12);
  for (const name of names) {
    const { project, problems } = m.fromFile(library, fs.readFileSync(path.join(starters, name), 'utf8'));
    assert.deepEqual(problems, [], name);
    assert.ok(project.steps.length && project.steps.every((s) => s.on), name);
    const saved = m.toFile(project);
    assert.equal(JSON.parse(saved).format, 3, name);
    assert.deepEqual(m.fromFile(library, saved).project, project, name);
    const out = m.exportGear(library, project, 'example');
    assert.notEqual(typeof out, 'string', name + ' ' + out);
    const { bytes } = await m.zipGear(out, load), files = unzipSync(bytes);
    assert.ok(files['shaders/motion-hold.hlsl'], name);
    assert.equal(m.toFile(project), saved, name);
  }
});

test('each blade reaches from above the guard to the tip on a dagger, sword and greatsword', needsLibrary, () => {
  for (const name of ['flame', 'frost', 'holy', 'shadow', 'storm', 'venom']) {
    const file = path.join(importedAt, 'starters', name + '-blade.json');
    const original = m.fromFile(library, fs.readFileSync(file, 'utf8')).project;
    const saved = m.toFile(original);
    for (const length of [0.35, 0.94, 1.5]) {
      const p = m.fitWeapon(original, length), step = p.steps[0], effect = p.own[step.use];
      if (length === 0.94) assert.deepEqual(p, original);
      let low = Infinity, high = -Infinity;
      for (const [i, layer] of effect.block.particles.entries()) {
        const half = (layer.shape?.box?.[1] ?? 0) / 2;
        const places = effect.keys?.[i]?.place?.map((k) => k.to[1]) ?? [];
        for (const up of places.length ? places : [0]) {
          low = Math.min(low, step.up + up - half);
          high = Math.max(high, step.up + up + half);
        }
      }
      assert.ok(low > 0.105 && low < 0.24, `${name} at ${length} starts at ${low}`);
      assert.ok(Math.abs(high - length) < length * 0.08, `${name} at ${length} ends at ${high}`);
      assert.equal(m.toFile(original), saved);
    }
  }
});

test('only staves and weapons under 20 cm scale all the way from the hand', () => {
  const blade = m.addStep(m.newProject(), 'sparks', { on: 'weapon', up: 0.11 }).project;
  assert.equal(m.fitWeapon(blade, 0.2).steps[0].up, 0.11);
  assert.equal(m.fitWeapon(blade, 0.15).steps[0].up, 0.0176);
  assert.equal(m.fitWeapon({ ...blade, name: 'Arcane Staff' }, 0.6).steps[0].up, 0.055);
  for (const length of [0, 65, NaN]) assert.deepEqual(m.fitWeapon(blade, length), blade);
});
