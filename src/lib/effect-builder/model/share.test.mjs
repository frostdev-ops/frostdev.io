// A project as a file, as a link and out of a block file. All of them come from anybody.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync, strToU8, unzipSync } from 'fflate';
import { writePng } from '../engine/original.ts';
import * as m from './index.ts';
import { library, needsLibrary } from './testlib.mjs';

/** Every effect as one of one's own, and every ready sequence: a few projects that use all there is. */
function projects() {
  const all = [];
  let own = m.newProject('All of them');
  for (const [i, effect] of library.effects.entries()) {
    const opened = m.openEffect(own, library, effect.name, `mine-${effect.name}`);
    own = m.addStep(opened.project, opened.name, { at: i * 10, size: 1.5, tint: '#40a0ff' }).project;
    if (Object.keys(own.own).length === 64 || i === library.effects.length - 1) {
      all.push(own);
      own = m.newProject('All of them');
    }
  }
  for (const sequence of library.sequences) all.push(m.renameProject(m.fromText(library, sequence.name).project, sequence.name));
  return all;
}

test('a project comes back from its file and from its link as it was', needsLibrary, () => {
  let links = 0;
  for (const project of projects()) {
    const file = m.fromFile(library, m.toFile(project));
    assert.deepEqual(file.problems.filter((p) => !p.message.includes('at once')), [], project.name);
    assert.deepEqual(file.project, project, project.name);
    const link = m.toLink(project);
    if (link === null) continue;
    links++;
    assert.match(link, /^p=[A-Za-z0-9_-]+$/);
    assert.deepEqual(m.fromLink(library, `https://example.org/page#${link}`).project, project, project.name);
  }
  assert.ok(links >= library.sequences.length, 'the sequences fit into a link');
});

test('a link that would be too long is not made', () => {
  const big = m.newProject();
  let noise = 1;
  big.own.x = { from: null, where: 'hit', fire: false, block: { particles: Array.from({ length: 27 }, () => ({ burst: 1, alpha: Array.from({ length: 64 }, () => (noise = (noise * 48271) % 2147483647) / 2147483647) })) } };
  assert.equal(m.toLink(big), null);
});

test('damaged and hostile files and links are refused or cleaned, never an exception', needsLibrary, () => {
  const bomb = `p=${Buffer.from(deflateSync(new Uint8Array(20 << 20))).toString('base64url')}`;
  for (const link of ['', '#', 'p=', 'p=AAAA', 'p=!!!!', 'p=' + 'A'.repeat(100000), bomb.slice(0, 40000), `p=${Buffer.from(deflateSync(strToU8('[1]'))).toString('base64url')}`]) {
    const got = m.fromLink(library, link);
    assert.equal(got.project, null, link.slice(0, 40));
    assert.equal(got.problems[0].level, 'error');
  }
  for (const text of ['', '{', 'null', '7', '"x"', '[]', '{}', '{"format":3}', '['.repeat(100000), 'x'.repeat(5 << 20)]) assert.equal(m.fromFile(library, text).project, null, text.slice(0, 20));
  const hostile = m.fromFile(
    library,
    '{"format":1,"name":"a\\u2028b","steps":[null,{"use":"__proto__"},{"use":"constructor","id":"__proto__"},{"use":"../x","id":"s1","size":"9"}],' +
      '"own":{"__proto__":{"block":{"particles":[{"burst":1,"texture":"../../x.png","shader":{"file":"/etc/a.spv"}}]}},"../x":{"block":{}},"a":null}}',
  );
  assert.equal(hostile.project.name, 'a b');
  for (const name of Object.keys(hostile.project.own)) assert.ok(m.isName(name), name);
  assert.ok(!JSON.stringify(hostile.project.own).match(/\.\.\/|etc/));
  assert.equal(Object.getPrototypeOf(hostile.project.own), Object.prototype);
});

test('two pictures whose names differ only in capitals get two files', needsLibrary, async () => {
  const png = Buffer.from(await writePng(8, 8, new Uint8Array(256))).toString('base64');
  const one = { width: 8, height: 8, blend: 'additive', png };
  const { project, problems } = m.fromFile(library, JSON.stringify({ format: 2, name: 'x', steps: [], own: {}, pictures: { 'vfx/Blaze.png': one, 'vfx/blaze.png': one, 'vfx/Glow.png': one } }));
  assert.deepEqual([Object.keys(project.pictures ?? {}), problems], [['vfx/Blaze.png', 'vfx/blaze-2.png', 'vfx/glow-2.png'], []]);
});

test('whatever is made of a project by chance, nothing throws and no name is a path', needsLibrary, async () => {
  let seed = 7;
  const chance = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const odd = [null, true, -1, 0, 1.5, 1e300, '', 'x', '../x', '__proto__', 'constructor', 'vfx/../a.png', '#fff', [], [1], [[0, 1]], {}, { keys: [] }, { linear: [1] }, 'a'.repeat(3000)];
  const spoil = (value) => {
    if (chance(12) === 0) return odd[chance(odd.length)];
    if (Array.isArray(value)) return value.map(spoil);
    if (value === null || typeof value !== 'object') return value;
    const out = Object.fromEntries(Object.entries(value).map(([k, v]) => [chance(40) === 0 ? String(odd[chance(odd.length)]) : k, spoil(v)]));
    if (chance(15) === 0) out[String(odd[chance(odd.length)])] = odd[chance(odd.length)];
    return out;
  };
  const real = projects().slice(-6);
  const load = async () => new Uint8Array([1, 2, 3]);
  let exported = 0;
  for (let round = 0; round < 600; round++) {
    const { project } = m.fromFile(library, JSON.stringify(spoil(real[chance(real.length)])));
    if (!project) continue;
    m.advise(library, project);
    m.exportLibrary(library, project);
    const own = m.exportOwn(library, project);
    if (!own) continue;
    exported++;
    const zips = [await m.zipOwn(own, load)];
    const plan = m.planTry(library, project);
    if (plan) zips.push(await m.zipTry(plan, load));
    for (const zip of zips) {
      assert.match(zip.name, /^[a-z0-9_.-]+\.(zip|kiln)$/);
      for (const entry of Object.keys(unzipSync(zip.bytes))) assert.ok(entry.split('/').every((part) => /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(part)), entry);
    }
    for (const effect of Object.values(own.effects)) assert.deepEqual(m.checkEffect(effect.block).problems.filter((p) => p.level === 'error'), []);
  }
  assert.ok(exported > 200, `only ${exported} of the spoiled projects could be exported`);
});

test('a block file with comments becomes effects of its own', needsLibrary, () => {
  const text = `{
    // mine
    "vfx": {
      "hit-mine": { "particles": [ { "burst": 3, "texture": "vfx/glow.png", }, { "burst": 1, "model": "x", "texture": "vfx/not-there.png" } ] },
      "hit-star": ${JSON.stringify(library.effects.find((e) => e.name === 'hit-star').block)}
    },
  }`;
  const got = m.readBlockFile(library, m.newProject(), text);
  assert.deepEqual(got.names, ['hit-mine', 'hit-star-2']);
  assert.equal(got.project.own['hit-star-2'].from, 'hit-star');
  assert.deepEqual(got.project.own['hit-mine'].off, [1]);
  const said = got.problems.map((p) => p.message).join('\n');
  assert.match(said, /draws a model of the game/);
  assert.match(said, /has no "vfx\/not-there.png"/);
  assert.match(m.readBlockFile(library, m.newProject(), '{\n"vfx": {').problems[0].message, /line 2/);
  assert.match(m.readBlockFile(library, m.newProject(), '{}').problems[0].message, /no effect in this file/);
  assert.deepEqual(m.readBlockFile(library, m.newProject(), '{"particles":[{"burst":1}]}').names, ['my-effect']);
});
