// What was exported, and what a mod holds, opened again. npm run test:effects
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { strToU8, unzipSync, zipSync } from 'fflate';
import * as m from './index.ts';
import { library, load, needsLibrary } from './testlib.mjs';

/** A PNG of one's own making: packed another way than the page packs its own. */
function png(width, height, data) {
  const chunk = (name, bytes) => { const out = Buffer.alloc(bytes.length + 12); out.writeUInt32BE(bytes.length, 0); out.write(name, 4, 'latin1'); out.set(bytes, 8); out.writeUInt32BE(crc32(out.subarray(4, bytes.length + 8)), bytes.length + 8); return out; };
  const head = Buffer.alloc(13), rows = Buffer.alloc(height * (width * 4 + 1));
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6, 0, 0, 0], 8);
  for (let y = 0; y < height; y++) rows.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 1 })), chunk('IEND', Buffer.alloc(0))]));
}
const gray = (value, side = 8) => png(side, side, new Uint8Array(side * side * 4).fill(value));
const keys = { place: [{ at: 0, to: [0, 0, 0] }, { at: 1, to: [0, 2, 0], ease: 'out' }], roll: [{ at: 0, to: -90, ease: 'soft' }, { at: 0.3333, to: 3600 }], color: [{ at: 0, to: '#40a0ff' }, { at: 1, to: '#010203' }], vary: 0.25, curved: true };

test('keyframes come back out of a mod’s copy of the module', needsLibrary, async () => {
  const template = await load(m.KEYS_TEMPLATE);
  for (const one of [keys, { size: [{ at: 0, to: 0.7 }], alpha: [{ at: 0, to: 0 }, { at: 0.5, to: 16 }], around: true }, { roll: [{ at: 0.5, to: 12.345, ease: 'hold' }] }])
    assert.deepEqual(m.readModule(template, m.keysModule(template, one)), m.checkLayerKeys(one));
  assert.equal(m.readModule(template, template.subarray(0, template.length - 4)), undefined);
  const other = m.keysModule(template, keys);
  other[other.length - 1] ^= 1;
  assert.equal(m.readModule(template, other), undefined, 'another module is no copy of it');
});

test('what the page exports opens again, with its keyframes and pictures', needsLibrary, async () => {
  const picture = { width: 8, height: 8, blend: 'additive', png: m.toBase64(gray(200)) };
  let { project, name } = m.openEffect(m.newProject('Ember gate'), library, 'hit-flame', 'mine');
  const added = m.addPicture(project, library, 'spark', picture);
  project = m.setLayer(added.project, name, 0, m.withPicture(m.ownOf(added.project, name).block.particles[0], added.path, picture));
  project = m.setLayerKeys(project, name, 0, keys).project;
  project = m.addStep(m.addStep(project, name).project, 'hit-star', { at: 300 }).project;
  const zips = [await m.zipOwn(m.exportOwn(library, project), load), await m.zipLibrary(m.exportLibrary(library, project).files, load), await m.zipTry(m.planTry(library, project), load)];
  for (const { name: file, bytes } of zips) {
    // as it is, and as the folder of the mod packed by somebody else (whose program packs the library's pictures another way)
    const files = unzipSync(bytes), folder = {};
    for (const [path, data] of Object.entries(files)) {
      const raw = Object.hasOwn(library.files, path) && path.endsWith('.png') ? m.readPng(data) : null;
      folder[`some-mod/${path}`] = raw ? png(raw.width, raw.height, raw.data) : data;
    }
    for (const zip of [bytes, zipSync(folder)]) {
      const got = await m.fromZipFile(library, zip, load), said = got.problems.map((p) => p.message).join('\n');
      assert.ok(got.project?.steps.length, `${file}: ${said}`);
      const own = Object.values(got.project.own);
      assert.ok(own.some((o) => o.keys?.some((k) => k && JSON.stringify(k) === JSON.stringify(m.checkLayerKeys(keys)))), `${file}: no keyframes`);
      assert.deepEqual(Object.values(got.project.pictures ?? {}).map((p) => [p.width, p.png === picture.png]), [[8, true]], `${file}: only one’s own picture is one of one’s own`);
      assert.ok(!/add that file/.test(said), said);
      // and it can be kept
      assert.deepEqual(m.fromFile(library, m.toFile(got.project)).project, got.project);
    }
  }
  // a project with its pictures is opened as before
  const saved = m.projectFile(project);
  assert.deepEqual((await m.fromZipFile(library, saved.bytes, load)).project, project);
});

test('GlimmerFX’s own file gives its lines and motions, with the layers of the block files or without', needsLibrary, async () => {
  const file = JSON.stringify({ glimmerfx: 1, effects: { 'hit-star': { where: 'ground', fire: true } }, motions: { slow: { size: [{ at: 0, to: 1 }, { at: 500, to: 3 }] } }, sequences: { first: ['hit-star at=200 motion=slow > hit-flame tint=frost'], second: ['aura-heal'] } });
  const alone = await m.fromLibraryFile(library, file, 'C:\\mods\\my-gate.json', load);
  assert.deepEqual(alone.project.steps.map((s) => [s.use, Boolean(s.keys)]), [['hit-star', true], ['hit-flame', false], ['aura-heal', false]]);
  assert.match(alone.problems[0].message, /layers of "hit-star" are not here/);
  assert.equal(alone.project.name, m.newProject('my-gate').name);
  const zip = zipSync({ 'glimmer/fx.json': strToU8(file), 'blocks/fx.json': strToU8('{ "vfx": { "hit-star": { "particles": [{ "burst": 3 }] } } } // mine') });
  const { project, problems } = await m.fromZipFile(library, zip, load), [own] = Object.keys(project.own);
  assert.deepEqual([project.steps[0].use, project.own[own].where, project.own[own].fire, problems], [own, 'ground', true, []]);
  assert.equal((await m.fromLibraryFile(library, '{ "glimmerfx": 2 }', 'x', load)).project, null);
});

test('pictures of a mod that change places are not mixed up', needsLibrary, async () => {
  const all = [['a b', 40], ['a-b', 90], ['A-b', 140]];
  // with two, the first one gets the name the second one had; the third is the second one's file on Windows
  for (const some of [all.slice(0, 2), all]) {
    const zip = zipSync({ 'blocks/x.json': strToU8(JSON.stringify({ vfx: { mine: { particles: some.map(([name]) => ({ burst: 1, texture: `vfx/${name}.png` })) } } })), ...Object.fromEntries(some.map(([name, value]) => [`vfx/${name}.png`, gray(value)])) });
    const { project } = await m.fromZipFile(library, zip, load), have = Object.keys(project.pictures);
    assert.equal(new Set(have.map((k) => k.toLowerCase())).size, some.length, have.join());
    some.forEach(([, value], i) => assert.equal(project.pictures[project.own.mine.block.particles[i].texture].png, m.toBase64(gray(value)), `layer ${i}`));
  }
  // one that has a name of the library's, but is another picture
  const [theirs] = Object.keys(library.files).filter((f) => f.endsWith('.png'));
  const { project } = await m.fromZipFile(library, zipSync({ 'blocks/x.json': strToU8(JSON.stringify({ vfx: { mine: { particles: [{ burst: 1, texture: theirs }] } } })), [theirs]: gray(7) }), load);
  assert.notEqual(project.own.mine.block.particles[0].texture, theirs);
  assert.equal(Object.keys(project.pictures).length, 1);
});

test('files from anybody stay within what a project holds, and end in words', needsLibrary, async () => {
  const lines = Array(64).fill('hit-flame'), began = performance.now();
  const many = await m.fromLibraryFile(library, JSON.stringify({ glimmerfx: 1, sequences: Object.fromEntries(Array.from({ length: 1200 }, (_, i) => [`s${i}`, lines])) }), 'x.json', load);
  assert.equal(many.project.steps.length <= 200, true);
  assert.match(many.problems.at(-1).message, /200 steps at most/);
  const block = strToU8(JSON.stringify({ vfx: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`e${i}`, { particles: [{ burst: 1 }] }])) }));
  const blocks = await m.fromZipFile(library, zipSync(Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`blocks/${i}.json`, block]))), load);
  assert.ok(Object.keys(blocks.project.own).length <= 64 && blocks.project.steps.length <= 200);
  assert.ok(performance.now() - began < 10_000);
  const said = async (bytes) => { const { project, problems } = await m.fromZipFile(library, bytes, load); assert.equal(project, null); return problems[0].message; };
  assert.match(await said(strToU8('PK\x05\x06')), /damaged, or it is not a zip/);
  assert.match(await said(zipSync({ 'readme.txt': strToU8('hello') })), /no project and no effect/);
  assert.match(await said(zipSync({ 'blocks/x.json': new Uint8Array(3 << 20) })), /too big/);
  assert.match(await said(zipSync({ 'blocks/x.json': strToU8('{ "vfx": ') })), /not readable/);
  // names that a page must not take for something of its own
  const odd = await m.fromZipFile(library, zipSync({ 'blocks/x.json': strToU8('{ "vfx": { "__proto__": { "particles": [{ "burst": 1 }] }, "constructor": { "particles": [{ "burst": 1, "texture": "__proto__", "shader": { "file": "constructor" } }] } } }') }), load);
  assert.equal({}.particles, undefined);
  assert.ok(odd.project === null || Object.keys(odd.project.own).every((k) => k !== '__proto__'));
});
