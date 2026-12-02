import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { applyPublicNames, examples, fieldsFor, matchingEntries, numericResult, readCatalog, searchEntries, usePublicDropSources } from './catalog.ts';
import { changesIn, fieldDraft, fieldValue, formatJson, initialSettings, manifestFor, putChange, removeChange, starters } from './content.ts';
import { balanceFields } from './balance.ts';
import { lintPack, parsePack } from './lint.ts';
import { launcherDatapack, launcherDatapackUrl, launcherPayloadError } from './launcher.ts';
import { archiveManifest, exportPackZip, openPackJson, openPackZip } from './import.ts';
import { validateRegistry } from './registry-validator.generated.js';

const catalog = readCatalog({
  format: 1,
  kind: 'kiln.catalog',
  game: { side: 'client', build: 'test' },
  sections: {
    items: [
      { name: 'Material_T1_Wood_Logs', id: '0x2b0cf1d5', displayName: 'Wood Logs', maxStack: 250, icon: 'wood.webp' },
      { name: 'Ammo_Arrow_T1_Flint', id: '0xd83c909a', displayName: 'Flint Arrow', icon: 'arrow.webp' },
    ],
    recipes: [{ name: 'Ammo_Arrow_T1_Flint', outputs: [{ item: 'Ammo_Arrow_T1_Flint', count: 10 }] }],
    drops: [{ guid: '00645e44-6e5d-49f7-a153-2632a611d1f9' }],
  },
  fields: { items: [{ path: 'maxStackSize', kind: 'uint16' }, { path: 'itemId', writable: false }] },
});
const defaultManifest = pack => manifestFor(initialSettings, pack, false);

test('opening an editable pack ZIP preserves its changes, metadata, and icon', () => {
  const pack = { format: 1, recipes: { '*': { outputs: { mul: 2 } } } };
  const manifest = { ...defaultManifest(pack), name: 'Faster crafting', id: 'faster-crafting', version: '2.0.0', apiVersion: '0.2.40', description: 'Craft twice as much', icon: 'mod-icon.png' };
  const icon = Uint8Array.of(1, 2, 3);
  const files = {
    'faster-crafting/kiln.mod.json': strToU8(formatJson(manifest)),
    'faster-crafting/content/changes.json': strToU8(formatJson(pack)),
    'faster-crafting/mod-icon.png': icon,
  };
  const opened = openPackZip(zipSync(files));
  assert.equal(opened.content.get(opened.firstFile).text, formatJson(pack));
  assert.equal(opened.settings.id, 'faster-crafting');
  assert.deepEqual(opened.icon, icon);
  assert.deepEqual(manifestFor({ ...opened.settings, version: '2.1.0' }, pack, true, opened.manifest), { ...manifest, version: '2.1.0' });
  assert.throws(() => openPackZip(zipSync({ ...files, 'faster-crafting/kiln.mod.json': strToU8(formatJson({ ...manifest, entryAssembly: 'mod.dll' })) })), /data-only/);
  assert.throws(() => openPackZip(zipSync({ ...files, 'faster-crafting/content/changes.json': new Uint8Array(512 * 1024 + 1) })), /up to 512 KiB/);
  assert.deepEqual(openPackJson('{"format":1}'), { text: '{"format":1}', hasGearRules: false });
  assert.throws(() => openPackJson('[]'), /must be a JSON object/);
});

test('ZIP export replaces only edited content files and keeps the original manifest, paths, assets, and folders', () => {
  const root = 'release/Forge Pack/';
  const original = {
    [root + 'kiln.mod.json']: strToU8('// keep manifest formatting\r\n{"id":"forge","version":"1","apiVersion":"0.2","icon":"images/icon.png",}'),
    [root + 'content/01-items.json']: strToU8('{ "format": 1 }\n'),
    [root + 'content/02-recipes.json']: strToU8('{ "format": 1 }\n'),
    [root + 'content/03-untouched.json']: strToU8('\uFEFF// keep this comment\r\n  {"format":1}\r\n'),
    [root + 'content/04-unreadable.json']: Uint8Array.of(255, 1, 64),
    [root + 'content/05-large.json']: new Uint8Array(512 * 1024 + 1),
    [root + 'images/icon.png']: Uint8Array.of(2, 253, 254, 255),
    [root + 'assets/shader.bin']: Uint8Array.of(6, 8, 231, 4),
    [root + 'assets/rules.json']: strToU8('{ "data": true }'),
    [root + 'notes/']: new Uint8Array(),
    'release/README.txt': strToU8('Keep the release readme.'),
  };
  const opened = openPackZip(zipSync(original));
  assert.equal(opened.content.size, 5);
  assert.equal(opened.content.get(root + 'content/04-unreadable.json').text, undefined);
  assert.equal(opened.content.get(root + 'content/05-large.json').text, undefined);
  assert.equal(opened.canSendDirectly, false);
  assert.equal(opened.iconPath, root + 'images/icon.png');
  const edits = new Map([
    [root + 'content/01-items.json', '{"format":1,"items":{"*":{"maxStackSize":400}}}\n'],
    [root + 'content/02-recipes.json', '{"format":1,"recipes":{"*":{"outputs":{"mul":2}}}}\n'],
    [root + 'content/03-untouched.json', opened.content.get(root + 'content/03-untouched.json').text],
  ]);
  const manifest = archiveManifest(opened, manifestFor(opened.settings, { format: 1 }, true, opened.manifest), opened.settings, false);
  const result = unzipSync(exportPackZip(opened, edits, manifest));
  assert.deepEqual(result, { ...original,
    [root + 'content/01-items.json']: strToU8(edits.get(root + 'content/01-items.json')),
    [root + 'content/02-recipes.json']: strToU8(edits.get(root + 'content/02-recipes.json')),
  });
  const renamedSettings = { ...opened.settings, version: '2.0.0' };
  const renamed = archiveManifest(opened, manifestFor(renamedSettings, { format: 1 }, false, opened.manifest), renamedSettings, true);
  const withoutIcon = unzipSync(exportPackZip(opened, edits, renamed, null));
  assert.equal(withoutIcon[opened.iconPath], undefined);
  assert.deepEqual(withoutIcon[root + 'assets/shader.bin'], original[root + 'assets/shader.bin']);
  assert.deepEqual(openPackZip(zipSync(withoutIcon)).manifest, { id: 'forge', version: '2.0.0', apiVersion: '0.2' });
  assert.throws(() => openPackZip(zipSync({ ...original, '../outside.txt': strToU8('unsafe') })), /invalid file path/);
  assert.throws(() => openPackZip(zipSync({ ...original, [root + 'content/01-ITEMS.json']: strToU8('{}') })), /duplicate file paths/);
});

test('opening a ZIP keeps implicit client admission and fail-closed boot even after edits', () => {
  const changes = { format: 1, gearRules: { example: {} } };
  const manifest = { id: 'boot-example', name: 'Boot example', version: '1.1.0', apiVersion: '0.2', side: 'both', boot: 'required' };
  const manifestJsonc = '// Kiln JSONC manifest\n' + formatJson(manifest).replace(/\n}\n$/, ',\n}\n');
  const opened = openPackZip(zipSync({ 'kiln.mod.json': strToU8(manifestJsonc), 'content/changes.json': strToU8(formatJson(changes)) }));
  assert.equal(opened.settings.clients, 'default');
  assert.deepEqual(manifestFor(opened.settings, changes, false, opened.manifest), manifest);
  const edited = { ...changes, items: { 'Material_T1_Wood_Logs': { maxStackSize: 500 } } };
  assert.deepEqual(manifestFor(opened.settings, edited, false, opened.manifest), manifest);
  assert.deepEqual(manifestFor({ ...opened.settings, clients: 'mod' }, edited, false, opened.manifest), { ...manifest, clients: 'mod' });
  assert.throws(() => openPackJson(formatJson(manifest)), /mod manifest/);
  assert.throws(() => openPackJson('{"kind":"kiln.catalog","format":1}'), /game catalog/);
  assert.equal(lintPack(manifest, defaultManifest({}), catalog)[0].severity, 'error');
});

test('adding gear rules or progression to an imported pack sets the required compatibility defaults', () => {
  const source = { ...defaultManifest({ format: 1 }), apiVersion: '0.1' };
  const changes = { format: 1 };
  putChange(changes, { section: 'balance', selector: 'skillPointsPerLevel', body: 4 });
  assert.equal(manifestFor(initialSettings, changes, false, source).apiVersion, '0.2.17');
  const ranged = manifestFor(initialSettings, changes, false, { ...source, apiVersion: '>=0.1 <1' });
  assert.equal(ranged.apiVersion, '>=0.1 <1');
  assert.ok(lintPack(changes, ranged, catalog).some(issue => issue.severity === 'warning' && issue.path.endsWith('apiVersion')));
  const gear = { format: 1, gearRules: { example: {} } };
  assert.equal(manifestFor(initialSettings, gear, false, source).boot, true);
  assert.equal(manifestFor(initialSettings, gear, false, source, true).boot, undefined);
  const explicitOff = manifestFor(initialSettings, gear, false, { ...source, boot: false });
  assert.equal(explicitOff.boot, false);
  assert.ok(lintPack(gear, explicitOff, catalog).some(issue => issue.severity === 'warning' && issue.path.endsWith('boot')));
  assert.equal(manifestFor({ ...initialSettings, boot: 'on' }, gear, false, explicitOff).boot, true);
});

test('a launcher link carries the same pack and manifest, with a ZIP fallback for oversized data', () => {
  const pack = { format: 1, recipes: { '*': { outputs: { mul: 2 } } } };
  const manifest = manifestFor({ ...initialSettings, name: 'Recettes de braise · Édition' }, pack, false);
  const manifestText = formatJson(manifest);
  const packText = formatJson(pack);
  const link = launcherDatapackUrl(manifestText, packText);
  assert.match(link, /^kiln:\/\/datapack\/v1\/[\w-]+$/);
  assert.deepEqual(JSON.parse(gunzipSync(Buffer.from(link.split('/').at(-1), 'base64url'))), { manifest: manifestText, pack: packText });
  assert.equal(launcherDatapackUrl(manifestText, formatJson({ ...pack, comment: 'a'.repeat(512 * 1024) })), undefined);
  assert.equal(launcherDatapackUrl(manifestText, formatJson({ ...pack, comment: randomBytes(8192).toString('hex') })), undefined);
});

// Ported from kiln-manage/src/datapack.rs at dev32/rel3210 (22122dae).
const launcherChanges = '{"format":1,"recipes":{"*":{"outputs":{"mul":2}}}}';
const launcherManifest = (id = 'test-pack', version = '1.0.0') => JSON.stringify({ id, name: 'Test pack', version, apiVersion: '0.2', side: 'both', clients: 'kiln' });

test('launcher parity refuses unsafe manifest components before offering a link or ZIP', () => {
  const devices = ['con', 'prn', 'aux', 'nul', ...Array.from({ length: 9 }, (_, i) => `com${i + 1}`), ...Array.from({ length: 9 }, (_, i) => `lpt${i + 1}`)];
  for (const id of ['../escape', '/absolute', 'c:\\escape', 'pack\n', 'pack.', 'pack ', ...devices.flatMap(id => [id, id + '.txt', id.toUpperCase(), id.toUpperCase() + '.txt'])]) {
    assert.equal(launcherDatapackUrl(launcherManifest(id), launcherChanges), undefined, `link id ${JSON.stringify(id)}`);
    assert.ok(lintPack(JSON.parse(launcherChanges), JSON.parse(launcherManifest(id)), examples).some(issue => issue.severity === 'error' && issue.path.endsWith('id')), `ZIP id ${JSON.stringify(id)}`);
  }
  for (const id of ['com0', 'com10', 'lpt0', 'lpt10', 'conifer', 'pack.con', 'a'.repeat(64)]) {
    assert.ok(launcherDatapackUrl(launcherManifest(id), launcherChanges), id);
  }
  assert.equal(launcherDatapackUrl(launcherManifest('a'.repeat(65)), launcherChanges), undefined);
  for (const version of [' 1.0.0', '1.0.0\n', '../escape', '1.0.0/escape', '1.0.0.', '1.0.0-01', '2147483648.0.0']) {
    assert.equal(launcherDatapackUrl(launcherManifest('test-pack', version), launcherChanges), undefined, `version ${JSON.stringify(version)}`);
  }
});

test('launcher parity rejects invalid and ambiguous source files instead of repairing them', () => {
  for (const pack of ['{"format":2,"recipes":{"*":{"outputs":{"mul":2}}}}',
    '{"recpies":{"*":{"outputs":{"mul":2}}}}', '{"recipes":{"*":{"outputs":{"mul":2,"mul":3}}}}',
    '{"recipes":false}', '{"recipes":{"*":{"outputs":{"mul":2}}},"comment":"first","comment":"last"}',
    '{"options":{"misspelled":true}}', '{"drops":{"*":{"count":2,"misspelled":true}}}',
    '{"format":1}', '{"recipes":{}}', '{"recipes":{"add":[]}}', '[]', 'null',
    '// comment\n' + launcherChanges, launcherChanges.replace(/}$/, ',}')]) {
    assert.equal(launcherDatapackUrl(launcherManifest(), pack), undefined, pack);
  }
  const duplicate = launcherManifest().replace('{', '{"id":"another-pack",');
  assert.equal(launcherDatapackUrl(duplicate, launcherChanges), undefined);
  for (const patch of [{ entryAssembly: 'code.dll' }, { description: 'ZIP only' }, { boot: 'optional' }, { apiVersion: 'not a range' }, { apiVersion: '>=2147483648' },
    { name: ' ' }, { name: 'line\nbreak' }, { name: 'x'.repeat(101) }]) {
    assert.equal(launcherDatapackUrl(JSON.stringify({ ...JSON.parse(launcherManifest()), ...patch }), launcherChanges), undefined, JSON.stringify(patch));
  }
});

test('launcher bounds count JSON values, not object keys or parser syntax nodes', () => {
  const nested = depth => JSON.stringify({ ...JSON.parse(launcherChanges), comment: Array.from({ length: depth - 2 }).reduce(value => [value], 0) });
  const wide = values => JSON.stringify({ ...JSON.parse(launcherChanges), comment: Array(values - 7).fill(0) });
  assert.ok(launcherDatapackUrl(launcherManifest(), nested(64)));
  assert.equal(launcherDatapackUrl(launcherManifest(), nested(65)), undefined);
  const nestedObjects = depth => JSON.stringify({ ...JSON.parse(launcherChanges), comment: Array.from({ length: depth - 2 }).reduce(value => ({ nested: value }), 0) });
  assert.ok(launcherDatapackUrl(launcherManifest(), nestedObjects(64)));
  assert.equal(launcherDatapackUrl(launcherManifest(), nestedObjects(65)), undefined);
  assert.ok(launcherDatapackUrl(launcherManifest(), wide(16_384)));
  assert.equal(launcherDatapackUrl(launcherManifest(), wide(16_385)), undefined);
  // These are still valid content files for a ZIP; only website links have the tighter bounds.
  assert.ok(parsePack(nested(65)).pack);
  assert.equal(lintPack(JSON.parse(wide(16_385)), JSON.parse(launcherManifest()), examples).some(issue => issue.severity === 'error'), false);
});

test('site output matches the exact website fixture the Rust launcher installs', () => {
  // datapack.rs:200, accepted by website_pack_installs_then_replaces_one_profile_entry.
  const fixture = 'kiln://datapack/v1/H4sIACuaD2sAA02OwQ6DIAyGX4VwXNSoRx9jh524INasmRQCuB2M7z4Qx7zQ9Pu_lm5cS8IZfOAD3wQxJjhOgg-xfmD0GKAOMa2tVC_Bq2yQ1JCdOygIUWATsNFJ9JGf0hucR0PZ65q2aUskLT6uadv0JfM4nbtHE54FqwWBgs8JGYqOoF0Qr3g67X_9bJyWIXndOepAoYVj9HASu1261Js12DWvLzRxvS6J9T8WfywlPumA_QsDxEdERAEAAA';
  const compressed = Buffer.from(fixture.split('/').at(-1), 'base64url');
  const envelope = JSON.parse(gunzipSync(compressed));
  const manifest = manifestFor({ ...initialSettings, id: 'website-test-pack', name: 'Recettes de braise' }, JSON.parse(launcherChanges), false);
  const url = launcherDatapackUrl(formatJson(manifest), formatJson(JSON.parse(launcherChanges)));
  assert.deepEqual({ manifest: formatJson(manifest), pack: formatJson(JSON.parse(launcherChanges)) }, envelope);
  // Gzip timestamp is metadata, not compressed content. The generator now uses zero for reproducibility.
  compressed.writeUInt32LE(0, 4);
  assert.equal(url, 'kiln://datapack/v1/' + compressed.toString('base64url'));
  const encoded = url.slice('kiln://datapack/v1/'.length);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  assert.equal(Buffer.from(encoded, 'base64url').toString('base64url'), encoded);
  assert.deepEqual([...compressed.subarray(0, 4)], [0x1f, 0x8b, 8, 0]);
  const inflated = inflateRawSync(compressed.subarray(10), { info: true });
  assert.equal(10 + inflated.engine.bytesWritten + 8, compressed.length, 'one gzip member, with no appended bytes');
  assert.deepEqual(Object.keys(JSON.parse(inflated.buffer)).sort(), ['manifest', 'pack']);
});

test('payload, URL byte length and expansion ratio use inclusive launcher boundaries', () => {
  const maxCompressed = Math.floor((8192 - 'kiln://datapack/v1/'.length) * 3 / 4);
  assert.equal(launcherPayloadError(512 * 1024, maxCompressed), undefined);
  assert.match(launcherPayloadError(512 * 1024 + 1, maxCompressed), /too large/);
  assert.match(launcherPayloadError(512 * 1024, maxCompressed + 1), /too large/);
  assert.equal(launcherPayloadError(508 * 1032, 508), undefined);
  assert.match(launcherPayloadError(508 * 1032 + 1, 508), /compresses beyond/);
  const manifest = launcherManifest();
  const changes = JSON.parse(launcherChanges);
  const overhead = Buffer.byteLength(JSON.stringify({ manifest, pack: JSON.stringify({ ...changes, comment: '' }) }));
  const pack = JSON.stringify({ ...changes, comment: 'x'.repeat(512 * 1024 - overhead) });
  assert.equal(Buffer.byteLength(JSON.stringify({ manifest, pack })), 512 * 1024);
  assert.ok(launcherDatapackUrl(manifest, pack));
  assert.equal(launcherDatapackUrl(manifest, pack + ' '), undefined);
  assert.ok(launcherDatapackUrl(manifest, JSON.stringify({ ...changes, comment: 'x'.repeat(128 * 1024) })));
  assert.equal(launcherDatapackUrl(manifest, JSON.stringify({ ...changes, comment: 'é'.repeat(256 * 1024) })), undefined, 'UTF-8 bytes, not UTF-16 length');
});

test('link refusals have a reason without turning link-only rules into ZIP errors', () => {
  const pack = JSON.parse(launcherChanges);
  const manifest = JSON.parse(launcherManifest());
  for (const changes of [{ ...pack, comment: Array(16_384).fill(0) }, { ...pack, comment: 'x'.repeat(512 * 1024) },
    { ...pack, comment: randomBytes(8192).toString('hex') }, { ...pack, options: { misspelled: true } }]) {
    const result = launcherDatapack(JSON.stringify(manifest), JSON.stringify(changes));
    assert.equal(result.url, undefined);
    assert.match(result.reason, /ZIP/);
    assert.equal(lintPack(changes, manifest, examples).some(issue => issue.severity === 'error'), false);
  }
  const extra = { ...manifest, description: 'Keep my metadata' };
  assert.match(launcherDatapack(JSON.stringify(extra), launcherChanges).reason, /extra manifest/);
  assert.equal(lintPack(pack, extra, examples).some(issue => issue.severity === 'error'), false);
  assert.match(launcherDatapack(launcherManifest('con'), launcherChanges).reason, /different Mod ID/);
  assert.match(launcherDatapack(launcherManifest('pack.'), launcherChanges).reason, /end in a dot/);
});

test('launcher accepts optional format and metadata but rejects unknown definition keys and invalid Unicode', () => {
  const manifest = launcherManifest();
  for (const pack of [launcherChanges.replace('"format":1,', ''),
    '{"options":{"stackGuard":true}}', '{"recipes":{"*":{"outputs":{"mul":2}}},"@metadata":[]}',
    '{"recipes":{"*":{"outputs":{"mul":2}}},"comment":"😀"}']) {
    assert.ok(launcherDatapackUrl(manifest, pack), pack);
  }
  const definition = { guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', base: 'Npc_Crafter_Hunter', name: 'modpack_hunter', displayName: 'Test Hunter' };
  const pack = { templates: { add: [definition] } };
  assert.ok(launcherDatapackUrl(manifest, JSON.stringify(pack)), 'ordinary warning-only annotations remain accepted');
  assert.equal(launcherDatapackUrl(manifest, JSON.stringify({ templates: { add: [{ ...definition, misspelled: true }] } })), undefined);
  const kitbash = { items: { add: [{ guid: definition.guid, name: 'test_item', base: 'Material_T1_Wood_Logs', model: 'item:Material_T1_Wood_Logs' }] } };
  assert.ok(launcherDatapackUrl(manifest, JSON.stringify(kitbash)), 'known properties inherited through allOf stay accepted');
  kitbash.items.add[0].misspelled = true;
  assert.equal(launcherDatapackUrl(manifest, JSON.stringify(kitbash)), undefined);
  assert.equal(launcherDatapackUrl(manifest, JSON.stringify({ ...JSON.parse(launcherChanges), comment: '\uD800' })), undefined);
  assert.equal(launcherDatapackUrl(manifest, JSON.stringify({ ...JSON.parse(launcherChanges), '@\uD800': true })), undefined);
  assert.equal(launcherDatapackUrl(manifest, '{"registry":{"alter":[]}}', validateRegistry), undefined, 'no preview changes');
  const registry = '{"registry":{"alter":[{"registry":"balance","select":{"id":"game:balance"},"field":"levelCap","op":60}]}}';
  assert.ok(launcherDatapackUrl(manifest, registry, validateRegistry));
  assert.equal(launcherDatapackUrl(manifest, '{"registry":{"alter":[{"registry":"balance","misspelled":true}]}}', validateRegistry), undefined);
});

test('warning display limits never hide a later launcher rejection', () => {
  const definitions = Array.from({ length: 20 }, (_, i) => ({ guid: `ddb7e57a-5940-481b-8ea3-${String(i).padStart(12, '0')}`, name: `test_${i}`, base: 'Npc_Crafter_Hunter', displayName: 'Warning only' }));
  assert.ok(launcherDatapackUrl(launcherManifest(), JSON.stringify({ templates: { add: definitions } })));
  definitions.at(-1).misspelled = true;
  assert.equal(launcherDatapackUrl(launcherManifest(), JSON.stringify({ templates: { add: definitions } })), undefined);
  definitions.at(-1).base = false;
  assert.ok(lintPack({ templates: { add: definitions } }, JSON.parse(launcherManifest()), examples).some(issue => issue.severity === 'error'), 'ZIP checks also retain errors after many warnings');
});

test('launcher manifest reader checks API ranges, names and reserved namespaces', () => {
  for (const apiVersion of ['', '*', '0.2', '>= 0.2 <1', '0.2 - 0.3', '^0.2 || ~0.3', '[0.2,1)', '[0.2]', '(,1.0], [2.0,)', '~>0.2', '0.*', 'V0.2']) {
    assert.ok(launcherDatapackUrl(JSON.stringify({ ...JSON.parse(launcherManifest()), apiVersion }), launcherChanges), apiVersion);
  }
  for (const apiVersion of ['nope', '1 ||', '|| 1', '[1', '(1)', '[1,2,3)', '>=', '1.0.0-01', '1.\n0', '1\n.0']) {
    assert.equal(launcherDatapackUrl(JSON.stringify({ ...JSON.parse(launcherManifest()), apiVersion }), launcherChanges), undefined, apiVersion);
  }
  for (const id of ['kiln', 'kiln.api', 'game', 'enshrouded', 'native', 'permissions', 'native.example']) {
    assert.equal(launcherDatapackUrl(launcherManifest(id), launcherChanges), undefined, id);
  }
  for (const name of ['😀'.repeat(100), ' Test pack ']) {
    assert.ok(launcherDatapackUrl(JSON.stringify({ ...JSON.parse(launcherManifest()), name }), launcherChanges));
  }
  for (const name of ['😀'.repeat(101), '\u0085', 'name\u007f']) {
    assert.equal(launcherDatapackUrl(JSON.stringify({ ...JSON.parse(launcherManifest()), name }), launcherChanges), undefined);
  }
  const noName = JSON.parse(launcherManifest());
  delete noName.name;
  assert.ok(launcherDatapackUrl(JSON.stringify(noName), launcherChanges), 'name defaults to id in the launcher');
});

test('launcher content rules reject duplicate definitions, GUID hash collisions and missing local variants', () => {
  const first = { guid: 'd02b209d-0259-b2e4-366d-e2c60eabe065', name: 'test_first', base: 'Npc_Crafter_Hunter' };
  const second = { guid: '3a5659f8-92a4-4a5b-7e89-552d6b08f1d9', name: 'test_second', base: first.base };
  const collisions = [
    { templates: { add: [first, { ...first, name: 'test_second' }] } },
    { templates: { add: [first, { ...second, guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', name: first.name }] } },
    { templates: { add: [first, second] } }, // Both GUIDs hash to 0x5cafd69b in Kiln's .NET byte order.
    { templates: { add: [first] }, buffs: { add: [{ ...second, name: 'test_buff' }] } }, // Shared gamedata ID namespace.
    { creatures: { spawnRules: [{ replace: 'Enemy_Vukah_Melee', with: 'missing_variant' }] } },
  ];
  for (const pack of collisions) {
    assert.equal(launcherDatapackUrl(launcherManifest(), JSON.stringify(pack)), undefined, JSON.stringify(pack));
    assert.ok(lintPack(pack, defaultManifest(pack), examples).some(issue => issue.severity === 'error'), 'invalid ZIP needs a repair too');
  }
  const separateNamespaces = { items: { add: [{ ...first, base: 'Material_T1_Wood_Logs' }] }, recipes: { add: [{ ...first, base: 'Ammo_Arrow_T1_Flint', inputs: ['Material_T1_Wood_Logs'], outputs: ['Material_T1_Wood_Logs'] }] } };
  assert.ok(launcherDatapackUrl(launcherManifest(), JSON.stringify(separateNamespaces)), 'items and recipes have separate GUID/name namespaces');
  const valid = { creatures: { variants: [{ id: 'local_variant', base: first.base }], spawnRules: [{ replace: first.base, with: 'local_variant' }] } };
  assert.ok(launcherDatapackUrl(launcherManifest(), JSON.stringify(valid)));
  // Duplicate variant IDs are only a warning in Kiln; do not invent a new link restriction.
  valid.creatures.variants.push(valid.creatures.variants[0]);
  assert.ok(launcherDatapackUrl(launcherManifest(), JSON.stringify(valid)));
});

test('launcher links also obey the combined manifest checks at staging', () => {
  const definition = { guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', name: 'test_definition', base: 'Npc_Crafter_Hunter' };
  for (const section of ['items', 'recipes', 'templates', 'sequences', 'buffs', 'perks']) {
    const entry = section === 'items' ? { ...definition, base: 'Material_T1_Wood_Logs' }
      : section === 'recipes' ? { ...definition, base: 'Ammo_Arrow_T1_Flint', inputs: ['Material_T1_Wood_Logs'], outputs: ['Material_T1_Wood_Logs'] } : definition;
    const pack = { [section]: { add: [entry] } };
    for (const side of ['server', 'both', 'client']) {
      const manifest = { ...JSON.parse(launcherManifest()), side, clients: 'none' };
      assert.equal(launcherDatapackUrl(JSON.stringify(manifest), formatJson(pack)), undefined, section + ' ' + side);
      assert.ok(lintPack(pack, manifest, examples).some(issue => issue.severity === 'error'), section + ' needs a client policy repair');
    }
    const implicit = JSON.parse(launcherManifest());
    delete implicit.side;
    delete implicit.clients;
    assert.equal(launcherDatapackUrl(JSON.stringify(implicit), formatJson(pack)), undefined, section + ' defaults to server/none');
    for (const side of ['both', 'client']) {
      assert.ok(launcherDatapackUrl(JSON.stringify({ ...implicit, side }), formatJson(pack)), section + ' defaults to mod on ' + side);
    }
    assert.equal(defaultManifest(pack).clients, 'kiln', section + ' uses a safe automatic policy');
  }
});

test('PNG item files require the ZIP, while borrowed icons can use a link', () => {
  const item = { guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', name: 'test_item', base: 'Material_T1_Wood_Logs', icon: 'icons/item.PNG' };
  const pack = { items: { add: [item] } };
  const manifest = defaultManifest(pack);
  const result = launcherDatapack(formatJson(manifest), formatJson(pack));
  assert.equal(result.url, undefined);
  assert.match(result.reason, /PNG/);
  assert.match(result.reason, /ZIP/);
  assert.equal(lintPack(pack, manifest, examples).some(issue => issue.severity === 'error'), false, 'keep the ZIP fallback');
  assert.ok(lintPack(pack, manifest, examples).some(issue => issue.severity === 'warning' && /PNG/.test(issue.message)), 'explain which file to add');
  item.icon = 'item:Material_T1_Wood_Logs';
  assert.ok(launcherDatapackUrl(formatJson(manifest), formatJson(pack)));
});

test('launcher integer fields use Rust source syntax, not JS numeric equality', () => {
  for (const value of ['1.0', '1e0', '1E+0']) {
    const pack = launcherChanges.replace('"format":1', '"format":' + value);
    assert.equal(launcherDatapackUrl(launcherManifest(), pack), undefined, pack);
  }
  for (const value of ['2.0', '2e0']) {
    const pack = '{"creatures":{"variants":[{"id":"v","base":"Npc_Crafter_Hunter","level":' + value + '}]}}';
    assert.equal(launcherDatapackUrl(launcherManifest(), pack), undefined, pack);
    const slots = '{"creatures":{"variants":[{"id":"v","base":"Npc_Crafter_Hunter","loot":{"slots":[' + value + ',3]}}]}}';
    assert.equal(launcherDatapackUrl(launcherManifest(), slots), undefined, slots);
    const registry = '{"registry":{"alter":[{"registry":"balance","select":{"id":"game:balance"},"field":"levelCap","op":' + value + '}]}}';
    assert.ok(launcherDatapackUrl(launcherManifest(), registry, validateRegistry), 'registry number fields accept decimal and exponent tokens');
  }
  const pack = { creatures: { variants: [{ id: 'v', base: 'Npc_Crafter_Hunter', level: 1e21 }] } };
  assert.equal(launcherDatapackUrl(launcherManifest(), formatJson(pack)), undefined, 'export would write an exponent');
  assert.ok(lintPack(pack, JSON.parse(launcherManifest()), examples).some(issue => issue.severity === 'error'), 'invalid exported ZIP needs a repair');
  assert.ok(launcherDatapackUrl(launcherManifest(), launcherChanges.replace('"mul":2', '"mul":2e0')), 'number fields accept exponents');
  assert.ok(launcherDatapackUrl(launcherManifest(), '{"creatures":{"variants":[{"id":"v","base":"Npc_Crafter_Hunter","level":1000000000000000000000}]}}'), 'an integer source token remains an integer');
});

test('link-only name restrictions do not block a valid ZIP', () => {
  const pack = JSON.parse(launcherChanges);
  for (const name of ['', ' '.repeat(10), 'x'.repeat(101), '😀'.repeat(101), 'name\nwith a line break']) {
    const manifest = { ...JSON.parse(launcherManifest()), name };
    assert.equal(lintPack(pack, manifest, examples).some(issue => issue.severity === 'error'), false, JSON.stringify(name));
    assert.equal(launcherDatapack(JSON.stringify(manifest), launcherChanges).url, undefined);
  }
  const manifest = JSON.parse(launcherManifest());
  delete manifest.name;
  assert.equal(lintPack(pack, manifest, examples).some(issue => issue.severity === 'error'), false, 'name defaults to id');
});

test('the name input does not apply a UTF-16 length limit before the scalar-aware link check', () => {
  const page = readFileSync(new URL('../../pages/kiln/datapack-generator.astro', import.meta.url), 'utf8');
  const nameInput = page.match(/<input\b[^>]*\bid="dp-name"[^>]*>/)?.[0];
  assert.ok(nameInput);
  assert.doesNotMatch(nameInput, /\bmaxlength=/i);
});

// Keep hostile-input regressions out of this process so a slow regex cannot hang the suite.
function completesPromptly(source) {
  execFileSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', '--input-type=module', '-e', source],
    { cwd: new URL('../../../', import.meta.url), timeout: 3000, stdio: 'pipe' });
}

test('Kiln whitespace trimming stays bounded on long internal whitespace', () => {
  completesPromptly(`
    import assert from 'node:assert/strict';
    import { trimKiln } from './src/lib/datapack/manifest.ts';
    const text = 'x' + ' '.repeat(200_000) + 'x';
    assert.equal(trimKiln(text), text);
    assert.equal(trimKiln('\\u0085 value \\u0085'), 'value');
    assert.equal(trimKiln('\\uFEFFvalue\\uFEFF'), '\\uFEFFvalue\\uFEFF');
  `);
});

test('recipe category validation stays bounded on long invalid hexadecimal text', () => {
  completesPromptly(`
    import assert from 'node:assert/strict';
    import { validatePack } from './src/lib/datapack/validators.generated.js';
    assert.equal(validatePack({ recipes: { add: [{ guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', name: 'test_recipe',
      inputs: [{ category: '1'.repeat(200_000) + 'z' }], outputs: ['Material_T1_Wood_Logs'] }] } }), false);
  `);
});

test('manifest asset validation stays bounded on long invalid filenames', () => {
  completesPromptly(`
    import { validateManifest } from './src/lib/datapack/validators.generated.js';
    validateManifest({ id: 'test-pack', version: '1.0.0', apiVersion: '0.2',
      updates: { provider: 'github', repository: 'example/mod', asset: 'a'.repeat(200_000) + '/' } });
  `);
});

test('linear schema patterns preserve the upstream rules on ordinary inputs', () => {
  completesPromptly(`
    import assert from 'node:assert/strict';
    import { readFileSync } from 'node:fs';
    import { validatePack, validateManifest } from './src/lib/datapack/validators.generated.js';
    const schema = name => JSON.parse(readFileSync('./src/lib/datapack/schema/' + name + '.schema.json'));
    const category = new RegExp(schema('content-pack').$defs.definitionStack.oneOf[1].properties.category.pattern, 'u');
    const asset = new RegExp(schema('kiln.mod').properties.updates.allOf[0].then.properties.asset.pattern, 'u');
    const values = ['', '.', '..', '0x', '0X0', '0x01', '000', 'a0', 'g', '{version}', 'pack-{version}.zip', 'a{version}b{version}c', 'pack.zip', 'a/b', 'x\\\\y', 'name\\n'];
    for (const a of ['', '0', '1', 'f', 'x', '0x', '.', '-', '{version}']) {
      for (const b of ['', '0', '1', 'f', 'z', '.', '.zip', '{version}']) values.push(a + b);
    }
    for (const value of values) {
      validatePack({ recipes: { add: [{ guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', name: 'test_recipe', inputs: [{ category: value }], outputs: ['Material_T1_Wood_Logs'] }] } });
      assert.equal(!validatePack.errors?.some(e => e.keyword === 'pattern' && e.instancePath.endsWith('/category')), category.test(value), 'category ' + JSON.stringify(value));
      validateManifest({ id: 'test-pack', version: '1.0.0', apiVersion: '0.2', updates: { provider: 'github', repository: 'example/mod', asset: value } });
      assert.equal(!validateManifest.errors?.some(e => e.keyword === 'pattern' && e.instancePath === '/updates/asset'), asset.test(value), 'asset ' + JSON.stringify(value));
    }
  `);
});

test('all documented presets create a clean format 1 pack', () => {
  const pack = { format: 1 };
  for (const { category, selector, fields } of starters) {
    putChange(pack, { section: category, selector, body: Object.fromEntries(fields.map(field => [field.path, fieldValue(field)])) });
  }
  assert.deepEqual(lintPack(pack, defaultManifest(pack), catalog), []);
  assert.deepEqual(parsePack(formatJson(pack)).pack, pack);
  assert.equal(changesIn(pack).length, 3);
});

test('Kiln warning-only annotations do not prevent export', () => {
  const pack = { format: 1, templates: { add: [{ guid: 'ddb7e57a-5940-481b-8ea3-5996d7a988e9', base: 'Npc_Crafter_Hunter', name: 'modpack_hunter', displayName: 'Test Hunter' }] } };
  const issues = lintPack(pack, defaultManifest(pack), catalog);
  assert.equal(issues.some(issue => issue.severity === 'error'), false);
  assert.ok(issues.some(issue => issue.severity === 'warning' && issue.path.endsWith('displayName') && issue.message.includes('ignored on templates')));
});

test('reserved ID namespaces and versions Kiln cannot parse block export', () => {
  const pack = { format: 1, recipes: { '*': { outputs: { mul: 2 } } } };
  const base = defaultManifest(pack);
  for (const [key, value] of [['id', 'native.example'], ['version', '1.0.0-01'], ['version', '999999999999.1.1']]) {
    const issues = lintPack(pack, { ...base, [key]: value }, catalog);
    assert.ok(issues.some(issue => issue.severity === 'error' && issue.path.endsWith(key)), value);
  }
  assert.deepEqual(lintPack(pack, { ...base, version: '1.0.0-beta-2.0+098' }, catalog), []);
});

test('public Buffs, Sequences, Arsenals and Item data have readable settings without a local catalog', () => {
  for (const [section, path] of [['buffs', 'defaultLifeTime'], ['sequences', 'length'], ['arsenals', 'attacks[*].description.maxRange'], ['itemdata', 'impactValues.ManaCost']]) {
    const field = fieldsFor(examples, section).find(field => field.path === path);
    assert.ok(field?.label, section);
    assert.equal(fieldValue({ path, op: 'set', value: '2' }, field), 2);
  }
  const publicCatalog = readCatalog({ format: 1, kind: 'kiln.catalog', game: { side: 'client' }, sections: {
    arsenals: [{ id: '0x6f36e11d', guid: 'bc353fa3-a6ad-43c4-a4db-7e5829e39549', templates: ['Base_Enemy_Fogger_Ranger', 'Enemy_Fogger_Ranger'] }],
  } });
  const arsenal = publicCatalog.sections.get('arsenals')[0];
  assert.equal(arsenal.displayName, 'Fogger Ranger');
  assert.equal(arsenal.key, 'bc353fa3-a6ad-43c4-a4db-7e5829e39549');
});

test('colliding names select the exact catalog entry by ID', () => {
  const name = 'Enemy_Skeleton_Elite_Melee01_Dungeon_Hound';
  const ids = ['0x85760262', '0x51a6025f'];
  const index = { format: 1, kind: 'kiln.catalog', game: { build: '1' }, sections: { templates: ids.map(id => ({ name, id })) } };
  const result = applyPublicNames(index, undefined);
  const rows = result.sections.get('templates');
  assert.deepEqual(rows.map(row => [row.key, row.variant]), ids.map(id => [id, id]));
  assert.equal(rows[0].displayName, rows[1].displayName);
  assert.deepEqual(matchingEntries(result, 'templates', ids[1]), [rows[1]]);
});

test('reads the Kiln catalog and resolves names, IDs, wildcards and localized result titles', () => {
  assert.equal(searchEntries(catalog, 'items', 'wood logs')[0].name, 'Material_T1_Wood_Logs');
  assert.match(searchEntries(catalog, 'recipes', 'flint arrow')[0].art, /assets\.kiln\.nexus\/v1\/items\/latest\/Ammo_Arrow_T1_Flint\.webp$/);
  assert.equal(matchingEntries(catalog, 'items', '0X2B0CF1D5').length, 1);
  assert.equal(matchingEntries(catalog, 'items', String(0x2b0cf1d5)).length, 1);
  assert.equal(matchingEntries(catalog, 'items', 'material_?1_*').length, 1);
  assert.equal(matchingEntries(catalog, 'drops', '00645*').length, 1);
  assert.equal(numericResult(250, { mul: 4, max: 600 }), 600);
  assert.equal(numericResult(250, { mul: 0.5, raiseOnly: true }), 250);
});

test('editing and deleting a guided change preserves unrelated and advanced sections', () => {
  const pack = parsePack('{"format":1,"items":{"__proto__":{"maxStackSize":10}},"options":{"stackGuard":true}}').pack;
  assert.equal(Object.getPrototypeOf(pack.items), Object.prototype);
  const [first] = changesIn(pack);
  assert.equal(first.selector, '__proto__');
  putChange(pack, { ...first, body: { maxStackSize: 12 } });
  assert.equal(pack.items.__proto__.maxStackSize, 12);
  removeChange(pack, first);
  assert.deepEqual(pack, { format: 1, options: { stackGuard: true } });
  for (const value of [{ mul: 2, max: 4 }, { reset: true }, '100', ['+Run']]) {
    assert.deepEqual(fieldValue(fieldDraft('field', value)), value);
  }
});

test('JSON with comments works, with paths for syntax faults and duplicate keys', () => {
  assert.equal(parsePack('{"format":1,// comment\n"items":{}}').pack.format, 1);
  assert.match(parsePack('{"format":1,}').issues[0].path, /line 1/);
  assert.match(parsePack('{"format":1,\n"format":2}').issues[0].message, /appears twice/);
  assert.match(parsePack('{"example":1e999}').issues[0].message, /finite/);
  assert.match(parsePack('{"a":' + '['.repeat(50_000) + '0' + ']'.repeat(50_000) + '}').issues[0].message, /too deeply/);
});

test('lint flags invalid pack/manifest values and catalog misses', () => {
  const invalid = { format: 2, items: { Ghost: { maxStackSize: -1 } } };
  const findings = lintPack(invalid, { ...defaultManifest(invalid), version: 'one' }, catalog);
  assert.ok(findings.some(issue => issue.path.includes('format')));
  assert.ok(findings.some(issue => issue.path.includes('version')));
  assert.ok(findings.some(issue => issue.path.includes('maxStackSize')));
  const unknown = { items: { Ghost: { maxStackSize: 1 } } };
  assert.deepEqual(lintPack(unknown, defaultManifest(unknown), examples), []);
  assert.ok(lintPack(unknown, defaultManifest(unknown), catalog).some(issue => issue.severity === 'warning' && issue.path.includes('Ghost')));
  const readOnly = { items: { Material_T1_Wood_Logs: { itemId: 1 } } };
  assert.ok(lintPack(readOnly, defaultManifest(readOnly), catalog).some(issue => issue.severity === 'error'));
});

test('new definitions configure clients and retain their supplied GUIDs', () => {
  const pack = { format: 1 };
  const guid = '7d3e9b52-1c84-4f0a-a6d7-5e2b8c9f1a03';
  const item = { section: 'items', selector: 'Tool', index: 0, body: { guid, name: 'MyPack_Tool', base: 'Material_T1_Wood_Logs' } };
  putChange(pack, item);
  putChange(pack, { ...item, body: { ...item.body, displayName: 'Updated Tool' } });
  assert.equal(pack.items.add[0].guid, guid);
  assert.equal(defaultManifest(pack).clients, 'kiln');
  assert.deepEqual(lintPack(pack, defaultManifest(pack), catalog), []);
  assert.equal(manifestFor(initialSettings, { gearRules: {} }, true).boot, true);
  assert.equal(manifestFor(initialSettings, pack, true).icon, 'mod-icon.png');
});

test('registry validation uses the separately compiled Kiln definition', () => {
  const pack = { registry: { alter: [{ registry: 'nonexistent' }] } };
  const findings = lintPack(pack, defaultManifest(pack), examples, validateRegistry);
  assert.ok(findings.some(issue => issue.severity === 'error' && issue.path.includes('registry')));
  const valid = { registry: { alter: [] } };
  assert.deepEqual(lintPack(valid, defaultManifest(valid), examples, validateRegistry), []);
});

test('case-insensitive Kiln enum values stay accepted in the browser', () => {
  const pack = { creatures: { variants: [{ id: 'test', base: 'Enemy_Vukah_Melee', faction: 'VUKAH', features: ['-fleeHOME'] }] } };
  assert.deepEqual(lintPack(pack, defaultManifest(pack), examples), []);
});

test('the public catalog joins localized names by numeric item ID and creature template', () => {
  const index = {
    format: 1, kind: 'kiln.catalog', game: { side: 'client', build: '1287369' },
    sections: {
      items: [{ name: 'Material_T1_Wood_Logs', id: '0x2b0cf1d5' }, { name: 'Unknown_Item', id: '0x1' }],
      templates: [{ name: 'Enemy_Boss_GiantLizard', id: '0x2' }],
    },
  };
  const remote = { format: 1, build: '1287369', names: { items: { [Number('0x2b0cf1d5')]: 'Wood Logs' }, creatures: { Enemy_Boss_GiantLizard: 'Fell Wispwyvern' } } };
  const result = applyPublicNames(index, remote);
  const wood = matchingEntries(result, 'items', 'Material_T1_Wood_Logs')[0];
  assert.equal(wood.displayName, 'Wood Logs');
  assert.match(wood.art, /\/items\/1287369\/Material_T1_Wood_Logs\.webp$/);
  const creature = searchEntries(result, 'templates', 'fell wispwyvern')[0];
  assert.match(creature.art, /\/creatures\/1287369\/Enemy_Boss_GiantLizard@128\.webp$/);
  assert.equal(searchEntries(result, 'items', 'unknown item')[0].displayName, 'Unknown Item');
});

test('guided progression writes a balance registry edit and keeps other registry edits', () => {
  const neighbor = { registry: 'balance', select: { id: 'game:balance' }, field: 'levelCap', op: 60 };
  const pack = { format: 1, registry: { final: [neighbor] } };
  putChange(pack, { section: 'balance', selector: 'skillPointsPerLevel', body: 4 });
  assert.deepEqual(pack.registry.alter, [{ registry: 'balance', select: { id: 'game:balance' }, field: 'skillPointsPerLevel', op: 4 }]);
  const manifest = defaultManifest(pack);
  assert.equal(manifest.apiVersion, '0.2.17');
  assert.equal(manifest.clients, 'mod');
  assert.equal(manifest.side, 'both');
  assert.deepEqual(lintPack(pack, manifest, examples, validateRegistry), []);
  const [saved] = changesIn(pack);
  putChange(pack, { ...saved, body: 1001 });
  assert.ok(lintPack(pack, manifest, examples, validateRegistry).some(issue => issue.path.includes('Skill points per level') && issue.severity === 'error'));
  removeChange(pack, saved);
  assert.deepEqual(pack.registry, { final: [neighbor] });
});

test('the first progression controls export the 2/4/3 skill reward example', () => {
  const [root, well, level] = balanceFields;
  assert.deepEqual([root, well, level].map(field => [field.path, field.group]), [
    ['skillPoints.shroudRoot', 'Player progression'], ['skillPoints.elixirWell', 'Player progression'],
    ['skillPointsPerLevel', 'Player progression'],
  ]);
  const pack = { format: 1 };
  const rewards = [[root.path, 2], [well.path, 4], [level.path, 3]];
  for (const [selector, body] of rewards) putChange(pack, { section: 'balance', selector, body });
  assert.deepEqual(pack.registry.alter, rewards.map(([field, op]) => ({ registry: 'balance', select: { id: 'game:balance' }, field, op })));
  const manifest = defaultManifest(pack);
  assert.equal(manifest.apiVersion, '0.2.38');
  assert.equal(manifest.clients, 'mod');
  assert.deepEqual(lintPack(pack, manifest, examples, validateRegistry), []);
  assert.ok(lintPack(pack, { ...manifest, apiVersion: '0.2.37' }, examples, validateRegistry)
    .some(issue => issue.severity === 'error' && issue.path.endsWith('apiVersion')));
  const manifestText = formatJson(manifest);
  const packText = formatJson(pack);
  const link = launcherDatapackUrl(manifestText, packText, validateRegistry);
  assert.match(link, /^kiln:\/\/datapack\/v1\/[\w-]+$/);
  assert.deepEqual(JSON.parse(gunzipSync(Buffer.from(link.split('/').at(-1), 'base64url'))), { manifest: manifestText, pack: packText });
  putChange(pack, { section: 'balance', selector: root.path, body: 256 });
  assert.ok(lintPack(pack, manifest, examples, validateRegistry).some(issue => issue.severity === 'error' && issue.path.includes('Shroud Root')));
});

test('adding skill rewards does not change an imported pack’s Gate generation', () => {
  const pack = { format: 1, registry: { alter: [{ registry: 'balance', select: 'game:balance', field: 'skillPoints.shroudRoot', op: 2 }] } };
  const upgraded = original => manifestFor(initialSettings, pack, false, original);
  assert.deepEqual([upgraded({ apiVersion: '0.2.17' }).apiVersion, upgraded({ apiVersion: '0.2.17' }).gate], ['0.2.38', 0]);
  assert.equal(upgraded({ apiVersion: '0.2.17', gate: 1 }).gate, 1);
  assert.equal(upgraded({ apiVersion: '0.2.37', gate: 0 }).gate, 0);
  assert.equal(upgraded({ apiVersion: '0.2.37' }).gate, undefined);
  assert.equal(upgraded({ apiVersion: '0.2.17', kilnBuild: { api: '0.2.37' } }).gate, undefined);
});

test('drop labels distinguish shared sources, unlinked tables and unavailable metadata', () => {
  const guid = 'a20e8eae-7833-462e-9ea9-59d1e17a1b98';
  const unnamed = '03269f6c-914d-42ed-ba4b-cf4109410767';
  const input = sections => ({ format: 1, kind: 'kiln.catalog', game: { side: 'client', build: '1287369' }, sections });
  const source = readCatalog(input({ drops: [
    { guid, namedBy: ['lootcontainer_enemy_scavenger_melee01', 'lootcontainer_enemy_scavenger_ranger02'] },
    { guid: unnamed, namedBy: [] },
  ] }));
  const local = readCatalog(input({ drops: [{ guid }, { guid: unnamed }] }));
  assert.equal(local.sections.get('drops')[0].kind, 'Source data unavailable');
  const [first, second] = usePublicDropSources(local, source).sections.get('drops');
  assert.equal(first.key, guid);
  assert.equal(first.displayName, 'Scavenger Melee 01');
  assert.equal(first.kind, 'Enemy drops');
  assert.equal(first.dropSources.length, 2);
  assert.equal(second.kind, 'No linked template');
  const differentBuild = { ...local, build: 'other' };
  assert.equal(usePublicDropSources(differentBuild, source), differentBuild);
});
