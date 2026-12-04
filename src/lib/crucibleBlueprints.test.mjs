// node --test src/lib/crucibleBlueprints.test.mjs (npm run test:crucible)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  BP_TAGS, bpCountLine, bpDescribe, bpEmpty, bpNarrowed, blueprintPath, isPng, parseAnyCode, readBlueprintFile, sizeText, toBase64, visibilityText,
} from './crucibleBlueprints.ts';

test('size reads in metres (cells are half a metre)', () => {
  assert.equal(sizeText([12, 10, 12]), '6 × 5 × 6 m');
  assert.equal(sizeText([1, 3, 2]), '0.5 × 1.5 × 1 m');
  assert.equal(sizeText([]), '');
  assert.equal(sizeText(null), '');
});

test('a blueprint page lives under /kiln/crucible/blueprints', () => {
  assert.equal(blueprintPath('KS-7H2K-9M3P'), '/kiln/crucible/blueprints/KS-7H2K-9M3P');
  assert.equal(blueprintPath('a/b?c'), '/kiln/crucible/blueprints/a%2Fb%3Fc');
});

test('"Got a code?" tells a blueprint code from a pack code', () => {
  assert.deepEqual(parseAnyCode('KS-7H2K-9M3P'), { kind: 'blueprint', code: 'KS-7H2K-9M3P' });
  assert.deepEqual(parseAnyCode('ks7h2k9m3p'), { kind: 'blueprint', code: 'KS-7H2K-9M3P' });
  assert.deepEqual(parseAnyCode(' ks 7h2k - 9m3p '), { kind: 'blueprint', code: 'KS-7H2K-9M3P' });
  assert.deepEqual(parseAnyCode('KS--7H2K9M3P'), { kind: 'blueprint', code: 'KS-7H2K-9M3P' });
  assert.deepEqual(parseAnyCode('h7qk-3mzp'), { kind: 'pack', code: 'H7QK-3MZP' });
  assert.deepEqual(parseAnyCode('KSQK3MZP'), { kind: 'pack', code: 'KSQK-3MZP' }, 'eight characters are a pack code, even starting with KS');
  // U is in pack codes but never in blueprint codes; 0, 1, O, I, L never appear
  assert.deepEqual(parseAnyCode('UUUU-UUUU'), { kind: 'pack', code: 'UUUU-UUUU' });
  for (const bad of ['KS-7H2K-9M3U', 'KS-OOOO-IIII', 'KS-0000-1111', 'Kſ7H2K9M3P', 'KS-7H2K-9M3', '../KS-7H2K-9M3P', 'https://x/KS-7H2K-9M3P', '', null]) {
    assert.equal(parseAnyCode(bad), null, String(bad));
  }
});

test('the count line and the filters in plain words', () => {
  assert.equal(bpCountLine(1, false, { q: 'hut' }), '1 blueprint matching “hut”');
  assert.equal(bpCountLine(24, true, {}), '24+ blueprints');
  assert.equal(bpCountLine(1, true, {}), '1+ blueprints');
  assert.equal(bpCountLine(0, false, {}), 'No blueprints found.');
  assert.equal(bpDescribe({ q: 'tower', tags: 'castle,tower' }), 'matching “tower”, tagged castle, tower');
  assert.equal(bpDescribe({ sort: 'new' }), '');
});

test('empty list: nothing listed yet vs nothing matches (the sort alone is not a filter)', () => {
  assert.equal(bpEmpty({}).kind, 'none');
  assert.equal(bpEmpty({ sort: 'new' }).kind, 'none');
  assert.equal(bpEmpty({ q: 'x' }).kind, 'nomatch');
  assert.equal(bpEmpty({ tags: 'garden' }).kind, 'nomatch');
  assert.equal(bpNarrowed({ sort: 'downloads' }), false);
});

test('who can see it, in plain words', () => {
  assert.equal(visibilityText('link'), 'Only people with the code');
  assert.equal(visibilityText('public'), 'Listed on Crucible');
  assert.match(visibilityText('hidden'), /Hidden/);
  assert.equal(visibilityText(undefined), 'Only people with the code');
});

// A saved build as Kiln Shaper writes it: KSCHEM\r\n, u32 version, u32 header length, header JSON, u32 payload length, payload.
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
function build(header, { version = 1 } = {}) {
  const json = new TextEncoder().encode(JSON.stringify(header));
  const out = new Uint8Array(16 + json.length + 4 + 2);
  out.set([0x4b, 0x53, 0x43, 0x48, 0x45, 0x4d, 0x0d, 0x0a]);
  const v = new DataView(out.buffer);
  v.setUint32(8, version, true); v.setUint32(12, json.length, true); out.set(json, 16); v.setUint32(16 + json.length, 2, true);
  return out;
}

test('the upload form reads the name, tags, size and picture a build carries', () => {
  const f = readBlueprintFile(build({ format: 'kiln.schematic', version: 1, name: ' Small\u0007 hut ', size: [12, 10, 12],
    shaper: { tags: ['house', 'garden', 'house', 'not-a-tag', 3], thumbnailPng: toBase64(PNG) } }));
  assert.ok(!('problem' in f));
  assert.equal(f.name, 'Small hut');
  assert.deepEqual(f.tags, ['house', 'garden']);
  assert.deepEqual(f.size, [12, 10, 12]);
  assert.deepEqual([...f.picture], [...PNG]);
  const bare = readBlueprintFile(build({ format: 'kiln.schematic', version: 1, size: [1, 1, 1], shaper: { thumbnailPng: 'bm90IGEgcG5n' } }));
  assert.equal(bare.picture, null, 'a picture that is not a PNG is left out');
  assert.equal(bare.name, '');
});

test('the upload form says plainly when a file is not a saved build', () => {
  for (const bytes of [new Uint8Array(0), new TextEncoder().encode('PK\u0003\u0004 a zip, not a build at all'), build({ format: 'something.else' })]) {
    assert.match(readBlueprintFile(bytes).problem, /isn't a saved Kiln Shaper build/);
  }
  assert.match(readBlueprintFile(build({ format: 'kiln.schematic' }, { version: 2 })).problem, /newer/);
  const bad = build({ format: 'kiln.schematic' });
  bad[16] = 0xff; // not UTF-8
  assert.match(readBlueprintFile(bad).problem, /isn't a saved/);
});

test('pictures and base64', () => {
  assert.ok(isPng(PNG));
  assert.ok(!isPng(new Uint8Array([1, 2, 3])));
  assert.equal(toBase64(new TextEncoder().encode('Small hut')), 'U21hbGwgaHV0');
  const big = new Uint8Array(100_000).map((_, i) => i % 251);
  assert.equal(toBase64(big), Buffer.from(big).toString('base64'));
});

test('the tag list is the API contract one', () => {
  assert.deepEqual([...BP_TAGS], ['house', 'castle', 'tower', 'village', 'garden', 'bridge', 'dungeon', 'decoration', 'terrain', 'other']);
});

test('players read blueprints: no "schematic" or "gallery" in what the Blueprint pages say', () => {
  const root = new URL('../', import.meta.url);
  const files = [
    'pages/kiln/crucible/shell/blueprints.astro', 'pages/kiln/crucible/shell/blueprint.astro',
    'scripts/crucible/blueprints.ts', 'scripts/crucible/blueprint.ts', 'scripts/crucible/bp.ts', 'scripts/crucible/missing.ts',
    'lib/crucibleBlueprints.ts', 'components/crucible/CrucibleSwitch.astro',
  ];
  for (const f of files) {
    // strings and markup text only: comments may name the file format
    const text = readFileSync(new URL(f, root), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    const said = [...text.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`|>([^<>{}]+)</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4])
      .filter((s) => s !== 'kiln.schematic') // the file format's own id inside the header, never shown
      .join('\n');
    assert.doesNotMatch(said, /schematic/i, f);
    assert.doesNotMatch(said, /\bgallery\b/i, f);
  }
});

test("M9's separate module is not here: Crucible serves blueprints", () => {
  const root = new URL('../../', import.meta.url);
  assert.ok(!readdirSync(new URL('server/', root)).some((f) => /schematic/i.test(f)), 'server/schematics*.mjs');
  assert.ok(!readdirSync(new URL('src/scripts/', root)).includes('schematics'), 'src/scripts/schematics');
  const nginx = readFileSync(new URL('ops/public-site.nginx.conf', root), 'utf8');
  // the only schematics route left is the alias Crucible itself answers (larger uploads), never the old gallery server
  for (const m of nginx.matchAll(/location[^{]*schematics[^{]*\{([^}]*)\}/g)) assert.match(m[1], /127\.0\.0\.1:8792/);
  assert.doesNotMatch(nginx, /8788[^\n]*schematic|schematic[^\n]*8788/);
});

test('nginx lets blueprint uploads (12 MiB JSON) through to Crucible', () => {
  const nginx = readFileSync(new URL('../../ops/public-site.nginx.conf', import.meta.url), 'utf8');
  for (const path of ['/kiln/crucible/api/v1/blueprints', '/kiln/crucible/api/v1/schematics', '/kiln/crucible/api/v1/anonymous/blueprints']) {
    const block = new RegExp(`location = ${path.replace(/\//g, '\\/')} \\{([^}]*)\\}`).exec(nginx);
    assert.ok(block, path);
    assert.match(block[1], /client_max_body_size 13m;/, path);
    assert.match(block[1], /proxy_pass http:\/\/127\.0\.0\.1:8792;/, path);
    assert.match(block[1], /proxy_set_header X-Real-IP \$remote_addr;/, path);
  }
});

test('the deploy check knows the blueprint shells', () => {
  const deploy = readFileSync(new URL('../../ops/deploy.sh', import.meta.url), 'utf8');
  assert.match(deploy, /\['browse', 'pack', 'creator', 'missing', 'blueprints', 'blueprint'\]/);
});

test("the upload form's picture preview fits Crucible's content security policy (data: pictures, no blob:)", () => {
  const script = readFileSync(new URL('../scripts/crucible/blueprints.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /createObjectURL/);
  assert.match(script, /data:image\/png;base64,/);
});

test('upvotes and comments are for blueprints open to everyone (not hidden ones, not even for their owner)', async () => {
  const { bpOpenToAll } = await import('./crucibleBlueprints.ts');
  assert.equal(bpOpenToAll({ visibility: 'public' }), true);
  assert.equal(bpOpenToAll({ visibility: 'public', state: 'public' }), true);
  assert.equal(bpOpenToAll({ visibility: 'public', state: 'hidden' }), false);
  assert.equal(bpOpenToAll({ visibility: 'link' }), false);
  assert.equal(bpOpenToAll({ visibility: 'link', state: 'link' }), false);
});

test("a blueprint page's address gives its code; a broken address gives none", async () => {
  const { codeFromPath } = await import('./crucibleBlueprints.ts');
  assert.equal(codeFromPath('/kiln/crucible/blueprints/KS-7H2K-9M3P'), 'KS-7H2K-9M3P');
  assert.equal(codeFromPath('/kiln/crucible/blueprints/ks%207h2k%209m3p/'), 'KS-7H2K-9M3P');
  assert.equal(codeFromPath('/kiln/crucible/blueprints/%E0%A4%A'), null); // not decodable: no throw
  assert.equal(codeFromPath('/kiln/crucible/blueprints/H7QK-3MZP'), null); // a pack code
  assert.equal(codeFromPath('/kiln/crucible/blueprints'), null);
});

test('the not-found page finds its link by a data attribute', () => {
  const page = readFileSync(new URL('../pages/kiln/crucible/shell/missing.astro', import.meta.url), 'utf8');
  const script = readFileSync(new URL('../scripts/crucible/missing.ts', import.meta.url), 'utf8');
  assert.match(page, /<a [^>]*data-missing-link/);
  assert.match(script, /\[data-missing-link\]/);
  assert.doesNotMatch(script, /\.c-empty a\.c-btn/);
});
