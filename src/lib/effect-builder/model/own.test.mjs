// Own pictures and keyframes: in the document, in files and links, and in what a modder takes away.
import assert from 'node:assert/strict';
import test from 'node:test';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { library, load, needsLibrary } from './testlib.mjs';
import * as m from './index.ts';

const dot = (size) => {
  const out = m.blank(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (Math.hypot(x - size / 2, y - size / 2) < size / 3) out.data.set([255, 200, 90, 255], (y * size + x) * 4);
  return out;
};
const pictureOf = async (frames = 1, choices = {}) => {
  const source = { name: 'my-dot', frames: new Array(frames).fill(dot(32)) };
  return m.encodePicture(m.makePicture(source, { grid: null, background: 'keep', trim: false, white: false, blend: 'alpha', size: 512, fit: 'pad', fps: null, ...choices }));
};
/** A project with a picture, an effect made of it, a library effect and both kinds of keyframes. */
async function everything() {
  let project = m.newProject('Ember Gate');
  const added = m.addPicture(project, library, 'My Slash.png', await pictureOf(4));
  const made = m.effectFromPicture(added.project, library, added.path);
  project = m.addStep(made.project, made.name).project;
  project = m.addStep(project, 'aura-flame', { at: 200 }).project;
  project = m.setStepKeys(project, project.steps[1].id, { place: [{ at: 0, to: [0, 0, 0] }, { at: 400, to: [0, 1.5, 2], ease: 'soft' }], curved: true });
  project = m.addLayer(project, made.name, m.newLayer(library), Infinity, 'sparks');
  project = m.setLayerKeys(project, made.name, 1, { place: [{ at: 0, to: [0, 0, 0] }, { at: 1, to: [0, 2, 0] }], size: [{ at: 0, to: 0 }, { at: 1, to: 2 }] }).project;
  assert.equal(made.name, 'my-slash');
  return { project, path: added.path, name: made.name };
}

test('a picture gets a clean path, and a new effect shows it', needsLibrary, async () => {
  const empty = m.newProject();
  const added = m.addPicture(empty, library, '../../My Slash!.PNG', await pictureOf(4));
  assert.equal(added.path, 'vfx/my-slash.png');
  assert.equal(added.project.format, 2);
  assert.equal(m.addPicture(added.project, library, 'my-slash', await pictureOf()).path, 'vfx/my-slash-2.png');
  assert.equal(m.addPicture(empty, library, 'glow.png', await pictureOf()).path, 'vfx/glow-2.png');
  const { project, name } = m.effectFromPicture(added.project, library, added.path);
  const [layer] = project.own[name].block.particles;
  assert.deepEqual([layer.texture, layer.blend, layer.flipbook], [added.path, 'alpha', added.project.pictures[added.path].frames]);
  assert.deepEqual(m.usesOfPicture(project, added.path), [{ effect: name, layer: 0 }]);
  const renamed = m.renamePicture(project, library, added.path, 'cut');
  assert.equal(renamed.project.own[name].block.particles[0].texture, 'vfx/cut.png');
  const gone = m.removePicture(renamed.project, library, 'vfx/cut.png');
  assert.equal(gone.own[name].block.particles[0].texture, 'vfx/glow.png');
  assert.equal(gone.format, 1);
  assert.equal('pictures' in gone, false);
});

test('a layer has a motion of the library or keyframes of its own, and keys go where the layer goes', needsLibrary, async () => {
  let { project, name } = await everything();
  assert.deepEqual(Object.keys(project.own[name].keys[1]), ['place', 'size']);
  project = m.moveLayer(project, name, 1, 0);
  assert.deepEqual([!!project.own[name].keys[0], !!project.own[name].keys[1]], [true, false]);
  project = m.copyLayer(project, name, 0);
  assert.equal(project.own[name].keys.filter(Boolean).length, 2);
  // a library motion put on takes the keys, and keys take the motion, which is said
  const layer = project.own[name].block.particles[0];
  const moved = m.setLayer(project, name, 0, { ...layer, shader: { file: 'shaders/build/motion.spv', constants: [1] } });
  assert.equal(moved.own[name].keys?.[0] ?? null, null);
  const back = m.setLayerKeys(moved, name, 0, { alpha: [{ at: 0, to: 1 }] });
  assert.deepEqual(back.lost, { file: 'shaders/build/motion.spv', constants: [1] });
  assert.equal(back.project.own[name].block.particles[0].shader, undefined);
});

test('a project is format 1 until something needs more, and then says 2', needsLibrary, () => {
  let project = m.addStep(m.newProject(), 'hit-star').project;
  assert.equal(project.format, 1);
  project = m.setStepKeys(project, 's1', { size: [{ at: 0, to: 2 }] });
  assert.equal(project.format, 2);
  assert.deepEqual(m.updateStep(project, 's1', { at: 100 }).steps[0].keys, { size: [{ at: 0, to: 2 }] });
  project = m.setStepKeys(project, 's1', null);
  assert.equal(project.format, 1);
  assert.equal('keys' in project.steps[0], false);
});

test('a project with pictures is a zip that comes back as it was', needsLibrary, async () => {
  const { project, path } = await everything();
  const file = m.projectFile(project);
  assert.deepEqual([file.name, file.type], ['ember-gate.effect.zip', 'application/zip']);
  assert.deepEqual(Object.keys(unzipSync(file.bytes)).sort(), ['project.json', path].sort());
  const read = m.fromFile(library, file.bytes);
  assert.deepEqual(read.problems, []);
  assert.deepEqual(read.project, project);
  // the JSON with the pictures inside is read as well
  assert.deepEqual(m.fromFile(library, m.toFile(project)).project, project);
  const plain = m.addStep(m.newProject('Plain'), 'hit-star').project;
  assert.deepEqual([m.projectFile(plain).name, m.projectFile(plain).bytes], ['plain.effect.json', m.toFile(plain)]);
});

test('the library is told of a loop that keeps its sprites at any speed', needsLibrary, () => {
  const file = (change, keys) => {
    let { project, name } = m.newEffect(m.newProject('Ring'), library, 'ring', 'aura');
    project = m.addStep(m.setLayer(project, name, 0, { rate: 5, loop: true, lifetime: 1, size: 1, ...change }), name).project;
    if (keys) project = m.setLayerKeys(project, name, 0, keys).project;
    return JSON.parse(m.exportLibrary(library, project).files.text).effects.ring;
  };
  assert.deepEqual([file({}).seconds, file({}).steady], [0, true]);
  assert.equal(file({}, { alpha: [{ at: 0, to: 1 }] }).steady, undefined);       // the module makes them live longer
  assert.equal(file({ loop: false, rate: undefined, burst: 3 }).steady, undefined);
});

test('a link carries keyframes and says when it cannot carry pictures', needsLibrary, async () => {
  const { project } = await everything();
  assert.equal(m.toLink(project), null);
  assert.match(m.whyNoLink(project), /cannot carry your own pictures/);
  const keyed = m.setStepKeys(m.addStep(m.newProject(), 'hit-star').project, 's1', { turn: [{ at: 0, to: [0, 0] }, { at: 500, to: [180, 0], ease: 'out' }] });
  assert.equal(m.whyNoLink(keyed), null);
  assert.deepEqual(m.fromLink(library, m.toLink(keyed)).project, keyed);
});

test('a damaged, hostile or huge file is refused with a sentence, and odd names do not become paths', needsLibrary, async () => {
  const { project, path } = await everything();
  const good = m.projectFile(project).bytes;
  const refused = (data) => {
    const read = m.fromFile(library, data);
    assert.equal(read.project, null);
    assert.ok(read.problems[0].message.endsWith('.'));
    return read.problems[0].message;
  };
  refused(good.subarray(0, 200));
  refused(zipSync({ 'other.txt': strToU8('hello') }));
  refused('{"format":2');
  assert.match(refused(new Uint8Array(33 << 20).fill(0x50, 0, 1).fill(0x4b, 1, 2)), /too big/);
  // a zip that unpacks to far more than a project is
  assert.match(refused(zipSync({ 'project.json': new Uint8Array(20 << 20) })), /too big|damaged/);

  // one that says it is small and is not, in its project and in a picture
  const lying = (name, data) => {
    const zip = zipSync({ 'project.json': strToU8(JSON.stringify({ format: 2, name: 'x', steps: [], own: {}, pictures: { 'vfx/a.png': {} } })), [name]: data }), view = new DataView(zip.buffer);
    let at = view.getUint32(zip.length - 6, true);
    for (;; at += 46 + view.getUint16(at + 28, true)) if (strFromU8(zip.subarray(at + 46, at + 46 + view.getUint16(at + 28, true))) === name) break;
    view.setUint32(at + 24, 100, true);
    view.setUint32(view.getUint32(at + 42, true) + 22, 100, true);
    return zip;
  };
  // making them takes seconds; refusing them must not
  const liars = ['project.json', 'vfx/a.png'].map((name) => lying(name, new Uint8Array(300 << 20)));
  const start = performance.now();
  for (const liar of liars) refused(liar);
  const took = performance.now() - start;
  assert.ok(took < 3000, `refused after ${Math.round(took)} ms`);
  // the list of files says more than there is, or points nowhere
  for (const [from, to] of [[good.length - 12, 0xffff], [good.length - 6, 0xfffffff0]]) {
    const bad = good.slice(), view = new DataView(bad.buffer);
    if (to === 0xffff) view.setUint16(from, to, true); else view.setUint32(from, to, true);
    refused(bad);
  }

  const entries = unzipSync(good);
  const value = JSON.parse(strFromU8(entries['project.json']));
  const about = value.pictures[path];
  value.pictures = { '../../evil.png': about };
  value.own[Object.keys(value.own)[0]].block.particles[0].texture = '../../evil.png';
  const odd = m.fromFile(library, zipSync({ 'project.json': strToU8(JSON.stringify(value)), '../../evil.png': entries[path] }));
  for (const key of Object.keys(odd.project?.pictures ?? {})) assert.match(key, /^vfx\/[a-z0-9_-][a-z0-9_.-]*\.png$/i);
  // a picture that is not what it says is left out, the rest stays
  value.pictures = { [path]: about };
  value.own[Object.keys(value.own)[0]].block.particles[0].texture = path;
  const broken = m.fromFile(library, zipSync({ 'project.json': strToU8(JSON.stringify(value)), [path]: strToU8('not a picture') }));
  assert.equal(broken.project.pictures, undefined);
  assert.ok(broken.problems.some((p) => /is not a PNG|damaged/.test(p.message)));
});

test('on its own: the pictures, a module for each keyed layer and C# that moves the keyed step', needsLibrary, async () => {
  const { project, path, name } = await everything();
  const out = m.exportOwn(library, project, { modId: 'My Mod' });
  const modules = out.files.filter((f) => f.keys);
  assert.equal(modules.length, 1);
  assert.match(modules[0].path, new RegExp(`^shaders/build/.*sparks\\.spv$`));
  assert.ok(out.files.some((f) => f.path === path && f.data));
  assert.ok(out.blocks.text.includes(modules[0].path));
  assert.ok(out.csharp.code.includes('Vfx.Move'), out.csharp.code);
  assert.ok(out.notes.some((n) => /keyframes of a whole effect/.test(n)));
  const zip = unzipSync((await m.zipOwn(out, load)).bytes);
  assert.ok(zip[path].length > 0);
  assert.notDeepEqual(zip[modules[0].path], await load(m.KEYS_TEMPLATE), 'the keys are written into the copy');
  assert.equal(zip[modules[0].path].length, (await load(m.KEYS_TEMPLATE)).length);
  assert.ok(Object.keys(zip).includes(`LICENSE-${library.name}.txt`));
  assert.ok(Object.keys(out.effects).length && name);
});

test('the small mod to try it takes pictures and keyed layers along, and says that a whole effect stays still', needsLibrary, async () => {
  const { project, path } = await everything();
  const plan = m.planTry(library, project);
  assert.ok(plan.notes.some((n) => /keyframes of a whole effect/.test(n)));
  const zip = unzipSync((await m.zipTry(plan, load)).bytes);
  const module = plan.files.find((f) => f.keys);
  assert.ok(zip[path].length > 0 && zip[module.path].length > 0);
  assert.ok(strFromU8(zip[plan.blocks.path]).includes(module.path));
  assert.ok(Object.keys(zip).every((p) => !p.endsWith('.hlsl')));
});

test('with the library: own effects and keyframes go into its file, their blocks beside it', needsLibrary, async () => {
  const { project, path, name } = await everything();
  const out = m.exportLibrary(library, project, 'My Mod');
  assert.equal(out.needs.dependency, `"${library.id}": "^0.1.1"`);
  assert.ok(out.csharp.note.includes('from version 0.1.1 on') && out.files.readme.includes('0.1.1 or newer'), out.csharp.note);
  assert.equal(out.text, 'my-mod:ember-gate');
  const file = JSON.parse(out.files.text);
  assert.equal(out.files.path, 'glimmer/ember-gate.json');
  assert.deepEqual(Object.keys(file), ['glimmerfx', 'sequences', 'motions', 'effects']);
  // in the file the mod's own names need no id, so the file holds whatever the mod is called
  assert.deepEqual(file.sequences['ember-gate'], [name, 'aura-flame at=200 motion=aura-flame-motion']);
  assert.ok(!out.files.text.includes('my-mod'));
  assert.ok(out.csharp.code.some((c) => c.code.includes(m.COPY_LINE)), 'the build has to take the file along');
  assert.deepEqual(file.motions['aura-flame-motion'], project.steps[1].keys);
  assert.equal(file.effects[name].where, 'hit');
  assert.ok(file.effects[name].seconds > 0);
  assert.ok(out.files.blocks.text.includes(`"${name}": {`));
  assert.deepEqual(out.csharp.code.map((c) => c.code).slice(0, 2), ['Fx.AddFile("glimmer/ember-gate.json");', 'Fx.Play("my-mod:ember-gate", who);']);
  const [manifest, , csharp] = out.contract.code.map((c) => c.code);
  assert.ok(manifest.includes(`"${library.id}:server.addFile"`) && manifest.includes(`"${library.id}:server.playOn"`));
  assert.ok(csharp.includes('add.TryCall(Context.Libraries.World, "glimmer/ember-gate.json");'), csharp);
  assert.equal(out.block.code.length, 0);
  assert.equal(out.game.code[0].code, '/fx my-mod:ember-gate on me');
  const zip = unzipSync((await m.zipLibrary(out.files, load)).bytes);
  // the added layer shows the library's soft dot, so that goes along too
  assert.deepEqual(Object.keys(zip).filter((p) => !p.startsWith('shaders/')).sort(), ['LICENSE-GlimmerFX.txt', 'README.txt', 'blocks/ember-gate.json', 'glimmer/ember-gate.json', 'vfx/glow.png', path].sort());
  assert.ok(Object.keys(zip).some((p) => p.startsWith('shaders/build/')));
});

test('with the library: keyframes on a library effect need only its file, one step needs no sequence', needsLibrary, () => {
  const keyed = m.setStepKeys(m.addStep(m.newProject('Spin'), 'hit-star', { size: 2 }).project, 's1', { turn: [{ at: 0, to: [0, 0] }, { at: 300, to: [90, 0] }] });
  const out = m.exportLibrary(library, keyed);
  assert.deepEqual(Object.keys(JSON.parse(out.files.text)), ['glimmerfx', 'motions']);
  assert.equal(out.text, 'hit-star size=2 motion=my-mod:hit-star-motion');
  assert.equal(out.files.blocks, null);
  assert.deepEqual(out.files.taken, []);
  assert.match(out.block.note, /the keyframes/);
  // without keys and own effects nothing changes: no file, and the library as it is now is enough
  const plain = m.exportLibrary(library, m.setStepKeys(keyed, 's1', null));
  assert.equal('files' in plain, false);
  assert.equal(plain.needs.dependency, `"${library.id}": "${m.versionRange(library.version)}"`);
  // an effect that was opened and never changed is still the library's
  const opened = m.openStep(m.addStep(m.newProject(), 'hit-star').project, library, 's1');
  assert.equal('files' in m.exportLibrary(library, opened.project), false);
});

test('with the library: one step that would play otherwise alone is a sequence of one line in its file', needsLibrary, async () => {
  const keys = { size: [{ at: 0, to: 1 }, { at: 300, to: 2 }] };
  const one = (use, change, project = m.newProject('Lone')) => {
    const added = m.addStep(project, use, change).project;
    return m.exportLibrary(library, m.setStepKeys(added, added.steps[0].id, keys));
  };
  const out = one('hit-star', { side: 1, spin: 90 }), file = JSON.parse(out.files.text);
  assert.deepEqual(file.sequences, { lone: ['hit-star side=1 spin=90 motion=hit-star-motion'] });
  assert.equal(out.csharp.code[1].code, 'Fx.Play("my-mod:lone", at);');
  assert.ok(out.contract.code[2].code.includes('("my-mod:lone", at.X, at.Y, at.Z)'));
  assert.equal(out.game.code[0].code, '/fx my-mod:lone');
  assert.match(out.csharp.note, /Copy the folder glimmer into your mod/);
  assert.equal(JSON.parse(one('hit-star', { side: 1 }).files.text).sequences, undefined);
  assert.equal(JSON.parse(one('hit-star', { for: 9000, out: 200 }).files.text).sequences.lone.length, 1);
  // an effect of one's own that plays once, by how long it really is
  const mine = (change) => {
    const { project, name } = m.newEffect(m.newProject('Lone'), library, 'pop', 'hit');
    return JSON.parse(one(name, change, m.setLayer(project, name, 0, { burst: 3, rate: undefined, loop: false, lifetime: 1 })).files.text).sequences;
  };
  assert.deepEqual(mine({ for: 1500, out: 200 }), { lone: ['pop for=1500 out=200 motion=pop-motion'] });
  assert.equal(mine({ for: 800, out: 200 }), undefined);
});

test('own effects and keyframes ask for the first version that plays them, everything else for what it asked for before', () => {
  for (const [version, own, plain] of [['0.1.0', '^0.1.1', '^0.1'], ['0.1.1', '^0.1.1', '^0.1'], ['0.1.10', '^0.1.1', '^0.1'], ['0.2.0', '^0.2', '^0.2'], ['0.10.3', '^0.10', '^0.10']]) {
    assert.equal(m.ownRange(version), own, version);
    assert.equal(m.versionRange(version), plain, version);
  }
});

test('two steps with the same keys share one motion, two of one own effect one block', needsLibrary, () => {
  let project = m.newEffect(m.newProject('Twice'), library, 'puff').project;
  const keys = { size: [{ at: 0, to: 1 }, { at: 200, to: 2 }] };
  for (const at of [0, 500]) project = m.setStepKeys(m.addStep(project, 'puff', { at }).project, `s${at ? 2 : 1}`, keys);
  const file = JSON.parse(m.exportLibrary(library, project).files.text);
  assert.deepEqual(Object.keys(file.motions), ['puff-motion']);
  assert.deepEqual(Object.keys(file.effects), ['puff']);
  assert.deepEqual(file.sequences.twice, ['puff motion=puff-motion', 'puff at=500 motion=puff-motion']);
});

test('advice: own pictures and keyframes', needsLibrary, async () => {
  const said = (project) => m.advise(library, project).filter((p) => p.level !== 'note').map((p) => p.message);
  const { project, name, path } = await everything();
  assert.ok(!said(project).some((s) => s.includes('the library has no')), said(project).join('\n'));

  // black behind a picture that covers
  const black = m.blank(32, 32);
  for (let i = 3; i < black.data.length; i += 4) black.data[i] = 255;
  black.data.set([255, 255, 255, 255], (16 * 32 + 16) * 4);
  const on = m.replacePicture(project, path, await m.encodePicture({ picture: black, blend: 'alpha', used: 1, scale: 1, notes: [] })).project;
  assert.ok(said(on).some((s) => /black squares/.test(s)), said(on).join('\n'));
  const light = m.setLayer(on, name, 0, { ...on.own[name].block.particles[0], blend: 'additive' });
  assert.ok(!said(light).some((s) => /black squares/.test(s)));

  // a sheet whose end is empty
  const sheet = m.blank(64, 32);
  sheet.data.set([255, 0, 0, 255], (8 * 64 + 8) * 4);
  const half = m.replacePicture(project, path, await m.encodePicture({ picture: sheet, frames: { columns: 2, rows: 1 }, blend: 'alpha', used: 2, scale: 1, notes: [] })).project;
  assert.ok(said(half).some((s) => /frame of its sheet is empty/.test(s)), said(half).join('\n'));

  // a sprite that faces its speed does not face a keyed way
  const facing = m.setLayer(project, name, 1, { ...project.own[name].block.particles[1], align: 'velocity', stretch: 0.1 });
  assert.ok(said(facing).some((s) => /may point wrong/.test(s)), said(facing).join('\n'));
  assert.ok(!said(project).some((s) => /may point wrong/.test(s)));
  // but with nothing else that moves it, it does
  const led = m.setLayer(facing, name, 1, { ...facing.own[name].block.particles[1], speed: 0 });
  assert.ok(!said(led).some((s) => /may point wrong/.test(s)));
  assert.deepEqual(m.keysShader('x.spv', led.own[name].block.particles[1]).constants[1], 1);

  // keys that go on after the effect is over
  const late = m.setStepKeys(m.addStep(m.newProject(), 'hit-star').project, 's1', { size: [{ at: 0, to: 1 }, { at: 60000, to: 2 }] });
  assert.ok(said(late).some((s) => /never seen/.test(s)), said(late).join('\n'));

  // or after it was told to end
  const { seconds } = library.effects.find((e) => e.name === 'hit-star'), end = Math.round(seconds * 1000), short = { size: [{ at: 0, to: 1 }, { at: Math.round(end * 0.9), to: 2 }] };
  const told = (change) => said(m.setStepKeys(m.addStep(m.newProject(), 'hit-star', change).project, 's1', short)).some((s) => /never seen/.test(s));
  assert.deepEqual([told({}), told({ for: Math.round(end * 0.4) }), told({ for: end * 3 })], [false, true, false]);

  // more keyed steps than the server should carry without the library
  let many = m.newProject();
  for (let i = 1; i <= 5; i++) many = m.setStepKeys(m.addStep(many, 'hit-star').project, `s${i}`, { size: [{ at: 0, to: 2 }] });
  assert.ok(said(many).some((s) => /30 times a second/.test(s)));
});
