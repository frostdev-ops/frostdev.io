// What a modder gets: the words and C# for a mod with the library, the files for one without, and the small mod to try it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'jsonc-parser';
import { strFromU8, unzipSync } from 'fflate';
import * as m from './index.ts';
import { library, load, manifest, needsLibrary } from './testlib.mjs';

const of = (text, name) => {
  const { project } = m.fromText(library, text);
  return name ? m.renameProject(project, name) : project;
};
const info = (name) => library.effects.find((e) => e.name === name);
const blocksOf = (out) => parse(out.blocks.text).vfx;

test('every effect goes from the library to one of its own, into a block file and back, the same', needsLibrary, () => {
  let burning = 0;
  for (const effect of library.effects) {
    const opened = m.openEffect(m.newProject(effect.name), library, effect.name, 'mine');
    assert.deepEqual(opened.project.own.mine.block, effect.block, `${effect.name}: the checks change nothing`);
    const out = m.exportOwn(library, m.addStep(opened.project, 'mine').project);
    assert.ok(out, effect.name);
    assert.deepEqual(out.problems, [], effect.name);
    const got = m.readBlockFile(library, m.newProject(), out.blocks.text);
    assert.equal(got.names.length, 1, effect.name);
    const back = got.project.own[got.names[0]].block;
    if (effect.fire) {
      // the color of fire is written in, as the library plays it: a mod without it says no color
      burning++;
      assert.deepEqual(back, m.tidyNumbers(m.bake(effect.block, { tint: m.bareColor(library, true), size: 1, speed: 1, brightness: 1, count: 1 }).block), effect.name);
      assert.deepEqual(back.particles.map((l) => l.texture), effect.block.particles.filter((l) => back.particles.some((b) => b.texture === l.texture)).map((l) => l.texture), effect.name);
    } else assert.deepEqual(back, m.tidyNumbers(effect.block), effect.name);
    // and with every number as it is, the library's words for it are the plain name
    assert.equal(m.toText(library, m.addStep(opened.project, 'mine').project), effect.name);
    for (const layer of back.particles ?? []) for (const file of [layer.texture, layer.shader?.file]) if (file) assert.ok(out.files.some((f) => f.path === file), `${effect.name}: ${file}`);
    assert.match(out.files[0].path, /^LICENSE-.+\.txt$/);
  }
  assert.ok(burning > 5 && burning < library.effects.length / 2, `${burning} burn`);
});

test('every ready sequence exports both ways', needsLibrary, () => {
  for (const sequence of library.sequences) {
    const project = of(sequence.name, sequence.name);
    const lib = m.exportLibrary(library, project);
    assert.equal(lib.text, sequence.name);
    const own = m.exportOwn(library, project);
    assert.deepEqual(own.problems.filter((p) => p.level === 'error'), [], sequence.name);
    for (const made of own.effects) {
      assert.ok(m.isName(made.name), made.name);
      assert.deepEqual(m.checkEffect(made.block).problems.filter((p) => p.level === 'error'), [], made.name);
    }
    assert.deepEqual(Object.keys(blocksOf(own)).sort(), [...new Set(own.effects.map((e) => e.name))].sort(), sequence.name);
    assert.equal(own.combined, own.effects.length === 1 && own.effects[0].steps.length > 1);
    assert.match(own.why, /^(The \d+ steps are one effect|It is one effect|Each step is an effect of its own).+\.$/);
    assert.ok(m.planTry(library, project), sequence.name);
  }
});

test('steps at one place become one effect, others stay apart', needsLibrary, () => {
  // two that bring no light, so that nothing stands in the way
  const two = 'ground-smoke; ground-frost at=200';
  const one = m.exportOwn(library, of(two, 'Two'));
  assert.equal(one.combined, true);
  assert.match(one.why, /The 2 steps are one effect/);
  const smoke = info('ground-smoke').block.particles.length;
  const delay = info('ground-frost').block.particles[0].delay ?? 0;
  assert.equal(one.effects[0].block.particles[smoke].delay, m.tidyNumbers(delay + 0.2));
  assert.equal(one.effects[0].block.particles.length, smoke + info('ground-frost').block.particles.length);
  for (const [words, why] of [
    ['ground-smoke; ground-frost up=2', 'same place'],
    ['ground-smoke; ground-frost size=2', 'different numbers'],
    ['bolt-flame fly=20; blast-flame at=500', 'fly'],
    ['ground-smoke; ground-frost at=200 for=300', 'their own end'],
    ['hit-star; hit-spark at=200', 'lights'],
  ]) {
    const out = m.exportOwn(library, of(words, 'Two'));
    assert.equal(out.combined, false, words);
    assert.match(out.why, new RegExp(why), words);
    assert.equal(out.effects.length, 2, words);
  }
});

test('a keyed effect that is played in two places keeps its keyframes in both', needsLibrary, () => {
  const size = [{ at: 0, to: 1 }, { at: 1, to: 2 }];
  const keyed = (name) => m.setLayerKeys(m.renameLayer(m.openEffect(m.newProject(name), library, 'ground-smoke', 'mine').project, 'mine', 0, 'flow'), 'mine', 0, { size }).project;
  const out = m.exportOwn(library, m.addStep(m.addStep(keyed('Twins'), 'mine', {}).project, 'mine', { side: 2 }).project);
  assert.deepEqual(out.effects.map((e) => [e.name, e.block.particles[0].shader?.file]), Array(2).fill(['twins-mine', 'shaders/build/twins-mine-flow.spv']));
  assert.equal(blocksOf(out)['twins-mine'].particles[0].shader.file, 'shaders/build/twins-mine-flow.spv');
  assert.equal(out.files.filter((f) => f.keys).length, 1);
  // and a copy of the module never takes the place of a motion of the library
  const alone = m.exportOwn(library, m.addStep(keyed('Motion'), 'mine', {}).project);
  assert.deepEqual(alone.files.filter((f) => f.keys).map((f) => f.path), ['shaders/build/motion-flow-2.spv']);
});

test('what stands at the target goes there in every export, also when nothing flies', needsLibrary, () => {
  const plays = (text) => m.exportOwn(library, of(text)).csharp.code.split('\n').filter((l) => / Play\(| Vfx\.Play/.test(l)).map((l) => l.trim());
  const uses = (text) => m.exportLibrary(library, of(text, 'Two')).csharp.code.map((c) => c.code).filter((c) => /^Fx\./.test(c));

  // somebody casts, somebody else is hit
  const [head, cast, hit] = plays('cast-spark; hit-star along=1 at=300');
  assert.match(head, /Play\(EntityId who, EntityId target\)$/);
  assert.match(cast, /cast-spark"\), who, Slot\.HandR/);
  assert.match(hit, /hit-star"\), target, Slot\.Root, new Offset\(new Vector3\(0f, 1\.05f, 0f\)\)/);
  assert.deepEqual(uses('cast-spark; hit-star along=1 at=300'), ['Fx.Add("my-mod:two",\n    "cast-spark",\n    "hit-star along=1 at=300");', 'Fx.Line("my-mod:two", who, target);']);
  // the contract too: with two places the cast would not be in a hand
  const pair = m.exportLibrary(library, of('cast-spark; hit-star along=1'));
  assert.match(pair.contract.code[0].code, /server\.between/);
  assert.match(pair.contract.code[2].code, /\.Server\.Between\)[\s\S]*\("cast-spark; hit-star along=1", who\.Value, target\.Value\)/);
  assert.match(pair.game.note, /Both ends are in front of you/);

  // two places, and one on the way: nothing of it is on a body, or not on one of the two
  const ground = plays('ground-smoke; ground-frost along=1');
  assert.match(ground[0], /Play\(WorldPosition from, WorldPosition to\)$/);
  assert.match(ground[1], /, from, facing/);
  assert.match(ground[2], /, to, facing/);
  assert.match(plays('cast-spark; hit-star along=0.5').at(-1), /Between\(from, to, 0\.5\)/);
  assert.deepEqual(uses('hit-star along=0.5'), ['Fx.Line("hit-star along=0.5", from, to);']);
  assert.match(m.exportLibrary(library, of('hit-star along=0.5')).block.note, /leaves out the place on the way/);

  // all of it at the target: that is the one place, and it can be one effect again
  assert.match(plays('hit-star along=1')[0], /Play\(WorldPosition at\)$/);
  assert.deepEqual(uses('hit-star along=1'), ['Fx.Play("hit-star", at);']);
  assert.match(m.exportLibrary(library, of('hit-star along=1')).csharp.note, /^Everything here stands at the target/);
  const both = m.exportOwn(library, of('ground-smoke along=1; ground-frost along=1 at=200'));
  assert.deepEqual([both.combined, both.notes], [true, ['Everything here stands at the target: give Play the target as "at".']]);
  // the same place on the way is one place, the two ends are not
  assert.deepEqual(['ground-smoke along=0.5; ground-frost along=0.5', 'ground-smoke; ground-frost along=1', 'cast-spark; cast-spark along=1'].map((t) => m.exportOwn(library, of(t)).combined), [true, false, false]);

  // what flies takes the rest along, as before
  assert.match(plays('cast-spark; bolt-flame fly=20; hit-star along=1 at=500').at(-1), /, to, facing/);
  // the start is where everything stands that says nothing
  assert.equal(m.exportOwn(library, m.addStep(m.addStep(m.newProject(), 'ground-smoke', { along: 0 }).project, 'ground-frost').project).combined, true);

  // what shows nothing has no say in it
  const alone = m.exportOwn(library, of('ground-smoke count=0; hit-star along=1'));
  assert.match(alone.csharp.code, / Play\(WorldPosition at\)/);
  assert.match(alone.notes.join(), /^Everything here stands at the target/);
});

test('a bolt with a place of its own stands there, and what is told to fly flies', needsLibrary, () => {
  const all = (text) => {
    const { csharp, contract, game } = m.exportLibrary(library, of(text));
    return [csharp.code[0].code, /\("[^)]*\)/.exec(contract.code[2].code)[0], game.code[0].code];
  };
  assert.deepEqual(all('bolt-flame along=1'), ['Fx.Play("bolt-flame", at);', '("bolt-flame", at.X, at.Y, at.Z)', '/fx bolt-flame']);
  assert.deepEqual(all('bolt-flame along=0'), all('bolt-flame along=1'));
  assert.deepEqual(all('bolt-flame along=0.5'), ['Fx.Line("bolt-flame along=0.5", from, to);', '("bolt-flame along=0.5", from.X, from.Y, from.Z, to.X, to.Y, to.Z)', '/fx bolt-flame along=0.5 line']);
  assert.equal(m.toText(library, of('bolt-flame along=0; hit-star')), 'bolt-flame along=0; hit-star');
  assert.deepEqual(all('bolt-flame'), ['Fx.Fly("bolt-flame", from, to);', '("bolt-flame fly=20", from.X, from.Y, from.Z, to.X, to.Y, to.Z)', '/fx bolt-flame line fly=20']);
  // a place says nothing about what flies, and a line can fly too
  assert.doesNotMatch(m.exportLibrary(library, of('hit-star along=1 fly=20')).block.note, /place on the way/);
  for (const text of ['hit-star fly=20', 'beam-ray fly=20']) assert.match(m.exportOwn(library, of(text)).csharp.code, /_ = Fly\(bolt1, from, to/, text);
});

test('the place at the target stays in the words', needsLibrary, () => {
  for (const text of ['hit-star along=1', 'cast-spark; hit-star along=1 at=300', 'hit-star along=0.25; hit-star along=0.75 at=100']) assert.equal(m.toText(library, of(text)), text);
});

test('the words, the C# and the block line for a mod that uses the library', needsLibrary, () => {
  const one = m.exportLibrary(library, of('aura-motes tint=holy'));
  assert.equal(one.csharp.code[0].code, 'Fx.Play("aura-motes tint=holy", who);');
  assert.match(one.csharp.code.at(-1).code, new RegExp(`Include="${library.id}"[\\s\\S]*lib/${library.name}\\.dll`));
  assert.match(one.block.code[0].code, new RegExp(`"name": "${library.id}:aura-motes"`));
  assert.ok(parse(`{${one.block.code[0].code}}`).vfx.tint);
  assert.equal(one.game.code[0].code, '/fx aura-motes tint=holy on me');
  assert.match(one.contract.code.at(-1).code, new RegExp(`Kiln\\.Contracts\\.${m.contractClass(library.id)}\\.Server\\.PlayOn`));
  const part = parse(`{${one.contract.code[0].code}}`);
  assert.ok(part.libraries.uses[0].id.endsWith(':server.playOn'));
  // without these two Kiln's build refuses the contract
  assert.deepEqual([part.apiVersion, part.gate], [m.CONTRACT_API, 1]);

  const many = m.exportLibrary(library, of('ground-sigil tint=#6a3dff; hit-star at=480 up=1.6', 'Ember gate'));
  assert.match(many.csharp.code[0].code, /^Fx\.Add\("my-mod:ember-gate",/);
  assert.equal(many.csharp.code[1].code, 'Fx.Play("my-mod:ember-gate", at);');
  assert.equal(many.block.code.length, 0);
  // pasting what was written gives the same project
  assert.deepEqual(m.fromText(library, many.csharp.code[0].code).project, of('ground-sigil tint=#6a3dff; hit-star at=480 up=1.6', 'ember-gate'));

  assert.equal(m.exportLibrary(library, of('bolt-flame')).csharp.code[0].code, 'Fx.Fly("bolt-flame", from, to);');
  assert.equal(m.exportLibrary(library, of('beam-hold')).csharp.code[0].code, 'Fx.Line("beam-hold", from, to);');
  const nothing = m.exportLibrary(library, m.newEffect(m.newProject(), library, 'mine').project);
  assert.equal(nothing.text, null);
});

test('one effect that the library plays otherwise when it is alone goes along as a sequence of one line', needsLibrary, () => {
  // words for one play lose a time longer than the effect, so here it is given to the step as the page does
  const out = (text, change) => m.exportLibrary(library, change ? m.addStep(m.newProject('Lone one'), text, change).project : of(text, 'Lone one'));
  const code = (text, change) => out(text, change).csharp.code.map((c) => c.code).filter((c) => /^Fx\./.test(c));
  const added = (text, call) => assert.deepEqual(code(text), [`Fx.Add("my-mod:lone-one",\n    "${text.replace(' along=1', '')}");`, call], text);
  const plain = (text, call) => {
    assert.deepEqual(code(text), [call], text);
    assert.equal(out(text).needs.dependency, `"${library.id}": "^0.1"`, text);
  };
  // alone in a text its turn would turn its place too
  for (const text of ['hit-star side=1 yaw=90', 'hit-star ahead=1 spin=90', 'hit-star up=1 pitch=30', 'hit-star side=-1 pitch=-30']) added(text, 'Fx.Play("my-mod:lone-one", at);');
  for (const text of ['aura-motes side=1 yaw=45', 'aura-motes side=1 spin=90']) added(text, 'Fx.Play("my-mod:lone-one", who);');
  added('hit-star side=1 along=0.5 yaw=90', 'Fx.Line("my-mod:lone-one", from, to);');
  added('bolt-flame side=1 along=1 yaw=90', 'Fx.Play("my-mod:lone-one", at);');
  // nothing to turn, or nothing that turns it: up stays up when it turns to the side
  for (const text of ['hit-star yaw=90', 'hit-star side=1', 'hit-star up=1 yaw=90 spin=90']) plain(text, `Fx.Play("${text}", at);`);
  // a line and what flies keep their place whatever their turn is
  plain('beam-ray side=1 spin=90', 'Fx.Line("beam-ray side=1 spin=90", from, to);');
  plain('bolt-flame side=1 spin=90', 'Fx.Fly("bolt-flame side=1 spin=90", from, to);');

  // out= would fade it before its own end, though it was asked for more time
  const { seconds } = library.effects.find((e) => e.name === 'hit-star'), over = Math.round(seconds * 1000) + 500;
  assert.deepEqual(code('hit-star', { for: over, out: 300 }), [`Fx.Add("my-mod:lone-one",\n    "hit-star for=${over} out=300");`, 'Fx.Play("my-mod:lone-one", at);']);
  assert.equal(code('hit-star', { speed: 2, for: over - 600, out: 300 }).length, 2);
  for (const change of [{ for: over }, { for: 200, out: 100 }, { speed: 0.5, for: over, out: 300 }, { out: 300 }]) assert.equal(code('hit-star', change).length, 1, JSON.stringify(change));
  plain('aura-motes for=9000 out=300', 'Fx.Play("aura-motes for=9000 out=300", who);');
  // beside others every step keeps its words to itself
  assert.equal(out('hit-star side=1 yaw=90; hit-star').text, 'hit-star side=1 yaw=90; hit-star');

  // what the C# has comes back as it was
  const longer = m.addStep(m.newProject('Lone one'), 'hit-star', { for: over, out: 300 }).project;
  assert.deepEqual(m.fromText(library, m.exportLibrary(library, longer).csharp.code[0].code).project.steps, longer.steps);
  assert.deepEqual(m.fromText(library, code('hit-star side=1 yaw=90')[0]).project.steps, of('hit-star side=1 yaw=90').steps);
  // the contract cannot add one, so it reads it from a file; the first version that does is asked for
  const { needs, contract, game, csharp, ...rest } = out('hit-star side=1 yaw=90');
  assert.equal('files' in rest, false);
  assert.equal(needs.dependency, `"${library.id}": "^0.1.1"`);
  const [manifestPart, , call, file] = contract.code.map((c) => c.code);
  assert.ok(manifestPart.includes(needs.dependency) && manifestPart.includes(':server.addFile'));
  assert.ok(call.includes('add.TryCall(Context.Libraries.World, "glimmer/lone-one.json");') && call.includes('("my-mod:lone-one", at.X, at.Y, at.Z)'), call);
  assert.deepEqual(JSON.parse(file), { glimmerfx: 1, sequences: { 'lone-one': ['hit-star side=1 yaw=90'] } });
  assert.match(contract.note, /Save the last text here as glimmer\/lone-one\.json in your mod/);
  assert.match(csharp.note, /^Keep the Fx\.Add/);
  assert.deepEqual([game.code[0].code, /once your mod has added it/.test(game.note)], ['/fx my-mod:lone-one', true]);
});

test('what flies says no time of its own: it ends when it arrives', needsLibrary, () => {
  const { csharp, contract } = m.exportLibrary(library, of('bolt-flame for=300'));
  assert.equal(csharp.code[0].code, 'Fx.Fly("bolt-flame", from, to);');
  assert.ok(contract.code[2].code.includes('"bolt-flame fly=20"'));
  assert.equal(m.exportLibrary(library, of('hit-star for=300 fly=10')).text, 'hit-star fly=10');
  // a bolt that stands somewhere keeps it
  assert.equal(m.exportLibrary(library, of('bolt-flame along=1 for=300')).text, 'bolt-flame for=300');
});

test('the name and the id of the library come from the library', needsLibrary, () => {
  const other = { ...library, id: 'other-fx', name: 'OtherFX', version: '2.5.1' };
  const project = of('aura-motes tint=holy');
  const all = JSON.stringify([m.exportLibrary(other, project), m.exportOwn(other, project), m.planTry(other, project)]);
  assert.match(all, /other-fx:aura-motes/);
  assert.match(all, /\^2\.5/);
  assert.match(all, /OtherFX 2\.5\.1/);
  assert.match(all, /Kiln\.Contracts\.Other_2Dfx\./);
  assert.ok(!all.toLowerCase().includes(library.id.toLowerCase()), 'no trace of the real one');
});

test('the contract takes what the library says it takes', { skip: needsLibrary.skip || (manifest ? false : 'needs the library source: EFFECT_LIBRARY') }, () => {
  assert.equal(m.CONTRACT_API, manifest.apiVersion);
  for (const [member, fields] of Object.entries(m.MEMBERS)) {
    const provided = manifest.libraries.provides.find((p) => p.name === `server.${member}`);
    assert.deepEqual(provided.input.fields, fields, member);
    assert.deepEqual([provided.version, provided.kind, provided.role, provided.thread, provided.scope, provided.effect, provided.output, provided.units], ['1.0.0', 'call', 'authority', 'serverTick', 'world', 'query', 'i32', 'playNumber']);
  }
});

test('the zip has the blocks, the C#, a short help and the library files at their own paths', needsLibrary, async () => {
  const out = m.exportOwn(library, of('ground-sigil; hit-star at=300', 'Ember gate'), { modId: 'some-mod' });
  const { name, bytes } = await m.zipOwn(out, load);
  assert.equal(name, 'ember-gate.zip');
  const files = unzipSync(bytes);
  assert.deepEqual(Object.keys(files).sort(), [...out.files.map((f) => f.path), 'blocks/ember-gate.json', 'EmberGate.cs', 'README.txt'].sort());
  assert.match(strFromU8(files['EmberGate.cs']), /private const string Mod = "some-mod";/);
  assert.match(strFromU8(files[`LICENSE-${library.name}.txt`]), /Permission is hereby granted/);
  for (const [path, data] of Object.entries(files)) if (path.endsWith('.png')) assert.equal(strFromU8(data.subarray(1, 4), true), 'PNG', path);
  assert.match(strFromU8(files['README.txt']), /Copy the folders blocks, vfx and shaders/);
  assert.equal(m.exportOwn(library, of('hit-star'), { modId: '"; }' }).csharp.code.includes('Mod = "my-mod"'), true);
});

test('the C# says when something ends that Kiln would not end by itself, or too early', needsLibrary, () => {
  const line = (text) => m.exportOwn(library, of(text)).csharp.code.split('\n').find((l) => l.includes(' Vfx.Play'));
  const told = (text) => Number(/lifetime: TimeSpan\.FromMilliseconds\((\d+)\)/.exec(line(text))?.[1] ?? 0);
  const once = library.effects.find((e) => e.where === 'aura' && e.seconds > 0), hit = info('hit-star');
  // on somebody a play goes on until it is stopped, also one that plays once
  assert.ok(told(once.name) >= once.seconds * 1000, line(once.name));
  assert.equal(told('aura-motes'), 10000);
  assert.equal(told(`${once.name} for=300`), 300);
  // at a place Kiln ends it as at speed 1
  assert.equal(told('hit-star'), 0);
  assert.equal(told('hit-star speed=2'), 0);
  assert.ok(told('hit-star speed=0.5') >= hit.seconds * 2000, line('hit-star speed=0.5'));
});

test('a class has a name that nothing else in a mod has', () => {
  for (const [slug, name] of [['ember-gate', 'EmberGate'], ['my-effect', 'MyEffect'], ['world', 'WorldEffect'], ['play', 'PlayEffect'], ['time-span', 'TimeSpanEffect'], ['3-stars', 'Fx3Stars'], ['a.b_c', 'ABC'], ['--', 'MyEffect']]) assert.equal(m.className(slug), name, slug);
});

test('the id of a mod is one that Kiln takes', needsLibrary, () => {
  for (const [typed, id] of [['My Mod', 'my-mod'], ['Über.Mod_2', 'uber.mod_2'], ['', 'my-mod'], ['"; }', 'my-mod'], ['__x', 'x'], ['kiln', 'my-kiln'], [undefined, 'my-mod'], ['a'.repeat(200), 'a'.repeat(48)]]) {
    assert.equal(m.modIdOf(typed), id);
    assert.match(id, /^[a-z0-9][a-z0-9._-]{0,63}$/);
  }
  assert.match(m.exportLibrary(library, of('hit-star; hit-spark at=100', 'Two'), 'My Mod').csharp.code[0].code, /^Fx\.Add\("my-mod:two"/);
  assert.match(m.exportOwn(library, of('hit-star'), { modId: 'My Mod' }).csharp.code, /Mod = "my-mod"/);
});

test('a block line sits where the effect belongs, and says what it cannot hold', needsLibrary, () => {
  const block = (text) => m.exportLibrary(library, of(text)).block;
  const vfx = (text) => parse(`{${block(text).code[0].code}}`).vfx;
  // a block file starts at the feet
  assert.deepEqual(vfx('hit-star').offset, [0, 1.05, 0]);
  assert.deepEqual(vfx('hit-star up=2 side=-1').offset, [-1, 2, 0]);
  assert.equal(vfx('ground-sigil').offset, undefined);
  assert.deepEqual([vfx('cast-spark').slot, vfx('cast-spark').offset], ['rightHand', undefined]);
  assert.equal(vfx('aura-motes for=2500').seconds, 2.5);
  assert.match(block('aura-motes').note, /until it is stopped/);
  assert.doesNotMatch(block('aura-motes for=2500').note, /until it is stopped|leaves out/);
  assert.match(block('hit-star at=200 yaw=20 in=100').note, /leaves out the start, the turn and the fades/);
  assert.doesNotMatch(block('hit-star size=2').note, /leaves out/);
});

test('what is too much for the library or for the chat is said, and there is nothing to copy', needsLibrary, () => {
  let many = m.newProject('Many');
  for (let i = 0; i < 65; i++) many = m.addStep(many, 'hit-star', { at: i * 100 }).project;
  const out = m.exportLibrary(library, many);
  assert.deepEqual([out.csharp, out.contract, out.block, out.game].map((w) => w.code.length), [0, 0, 0, 0]);
  assert.match(out.csharp.note, /64 effects at once/);
  assert.equal(m.exportOwn(library, many).effects.length, 65);
  // the first 20 of them fit into the contract and not into the chat
  const some = m.exportLibrary(library, { ...many, steps: many.steps.slice(0, 20) });
  assert.deepEqual([some.contract.code.length, some.game.code.length], [3, 0]);
  assert.match(some.game.note, /256/);
});

test('the mod to try it has an ability that shows it, and no code', needsLibrary, async () => {
  const project = of('ground-sigil; bolt-flame fly=20 at=100; hit-star at=600 up=2', 'Ember gate');
  const plan = m.planTry(library, project, { key: 'F9' });
  const { name, bytes } = await m.zipTry(plan, load);
  assert.equal(name, 'try-ember-gate.kiln');
  const files = unzipSync(bytes);
  const own = parse(strFromU8(files['kiln.mod.json']));
  assert.match(own.id, /^[a-z0-9][a-z0-9._-]{0,63}$/);
  assert.equal(own.entryAssembly, undefined);
  const blocks = parse(strFromU8(files['blocks/ember-gate.json']));
  const shown = blocks.abilities.show.delivery.effects;
  assert.equal(blocks.abilities.show.key, 'F9');
  assert.equal(shown.length, 3);
  for (const { vfx } of shown) assert.ok(blocks.vfx[vfx.name], vfx.name);
  assert.deepEqual(shown[2].vfx.offset, [0, 2, 5]);
  assert.equal(blocks.vfx[shown[1].vfx.name].particles[0].delay >= 0.1, true);
  assert.ok(!Object.keys(files).some((f) => f.endsWith('.dll') || f.endsWith('.hlsl') || f.endsWith('.cs')));
  assert.match(plan.readme, /Nothing flies here/);
});

test('numbers are written into the layers as Kiln would apply them', () => {
  const play = { tint: '#ffffff', size: 2, speed: 0.5, brightness: 3, count: 3 };
  const effect = { particles: [{ burst: 10, maxCount: 24, size: [1, 0], speed: [2, 4] }, { rate: 5, intensity: 2 }], light: { brightness: 2 } };
  const { block, parameters } = m.bake(effect, play);
  assert.deepEqual(parameters, {});
  // a burst goes no further than the room the layer has, as in a play
  assert.deepEqual(block.particles, [{ burst: 24, maxCount: 24, size: [2, 0], speed: [1, 2], intensity: 3 }, { rate: 15, intensity: 6, size: 0.5, speed: 0.5 }]);
  assert.equal(block.light.brightness, 6);
  assert.equal(effect.particles[0].burst, 10, 'the effect itself stays');
});

test('the switches that are written into layers are the ones the shaders read', needsLibrary, async () => {
  // Neither keyframe template takes tint switches. Both multiply whatever color the layer has.
  const files = Object.keys(library.files).filter((f) => f.endsWith('.spv') && f !== m.KEYS_TEMPLATE && f !== m.HOLD_TEMPLATE);
  assert.deepEqual(files.sort(), Object.keys(m.SHADER_FLAGS).sort());
  for (const spv of files) {
    const source = strFromU8(await load(spv.replace('build/', '').replace('.spv', '.hlsl')));
    const flags = m.SHADER_FLAGS[spv];
    assert.equal(Number(/k\.p\.x - [\w.]+\) \* (\d+)\.0f \+ 0\.1f/.exec(source)[1]), flags.unit, `${spv}: unit`);
    const bits = Object.fromEntries([...source.matchAll(/k\.(\w+) = \(bits & (\d+)u\) != 0u;/g)].map((x) => [x[1], Number(x[2])]));
    for (const bit of ['pale', 'dust', 'real', 'cold']) assert.equal(bits[bit], flags[bit], `${spv}: ${bit}`);
    // "own" means two things: a color of the layer's own that a tint replaces (lines), and no tint at all (shapes)
    assert.equal(bits.own, flags.own ?? flags.keep, `${spv}: own`);
    assert.equal(/l\.color \*= k\.own \? 1\.0f \/ tint/.test(source), flags.keep !== undefined, `${spv}: keeps the picture's colors`);
    assert.equal(Number(/k\.dust \? (?:\(mode == 14\.0f \? 0\.33f : )?([\d.]+)f\)? : 0\.5f/.exec(source)[1]), flags.dustShare, `${spv}: dust`);
    if (flags.own) assert.match(source, /\* 1\.3f \* lift\(tint\) \* tint \/ most/, `${spv}: the own color`);
    assert.equal(source.includes('play.count'), spv.endsWith('motion-lines.spv'), `${spv}: reads the count`);
  }
});
