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
  assert.match(visibilityText('removed'), /Taken down by the Kiln team/);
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

test('upvotes, comments and reports work on any blueprint one can open, link ones too (not hidden or taken-down ones)', async () => {
  const { bpCommunity } = await import('./crucibleBlueprints.ts');
  assert.equal(bpCommunity({ visibility: 'public' }), true);
  assert.equal(bpCommunity({ visibility: 'public', state: 'public' }), true);
  assert.equal(bpCommunity({ visibility: 'link' }), true);
  assert.equal(bpCommunity({ visibility: 'link', state: 'link' }), true);
  assert.equal(bpCommunity({ visibility: 'public', state: 'hidden' }), false);
  assert.equal(bpCommunity({ visibility: 'link', state: 'removed' }), false);
  const page = readFileSync(new URL('../scripts/crucible/blueprint.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /bpOpenToAll|Comments open when the builder lists/);
});

test("Crucible's newer refusals read in plain words: under review, account full, busy", async () => {
  const { bpErrorText } = await import('./crucibleBlueprints.ts');
  const said = 'Server words.';
  assert.match(bpErrorText({ status: 409, code: 'under-review', message: said }), /Kiln team/);
  assert.match(bpErrorText({ status: 413, code: 'quota', message: said }), /20 GB/);
  assert.match(bpErrorText({ status: 429, code: 'slow-down', message: said }), /a minute/);
  assert.equal(bpErrorText({ status: 422, code: 'bad-blueprint', message: said }), said);
  for (const code of ['under-review', 'quota', 'slow-down']) assert.notEqual(bpErrorText({ status: 400, code, message: said }), said);
  for (const file of ['blueprints.ts', 'blueprint.ts', 'bp.ts']) {
    const src = readFileSync(new URL(`../scripts/crucible/${file}`, import.meta.url), 'utf8');
    assert.match(src, /bpErrorText\(/, `${file} shows Crucible's refusals through bpErrorText`);
    assert.doesNotMatch(src, /instanceof ApiError \? e\.message|instanceof ApiError \? x\.message/, `${file}: no raw messages`);
  }
});

test('with words and no sort chosen the menu shows Best match (Crucible ranks best matches first); without words it is hidden', async () => {
  const { BP_BEST, bpCleanState, bpSortSent, bpSortShown } = await import('./crucibleBlueprints.ts');
  assert.deepEqual([...BP_BEST], ['best', 'Best match']);
  assert.equal(bpSortShown(bpCleanState({ q: 'tower' })), 'best');
  assert.equal(bpSortShown(bpCleanState({ q: 'tower', sort: 'top' })), 'top', 'a chosen sort stays chosen');
  assert.equal(bpSortShown(bpCleanState({ q: 'tower', sort: 'new' })), 'new');
  assert.equal(bpSortShown(bpCleanState({})), 'top', 'no words: Top this month, as before');
  assert.equal(bpSortShown(bpCleanState({ sort: 'downloads' })), 'downloads');
  assert.equal(bpSortShown(bpCleanState({ q: 'tower', sort: 'best' })), 'best', 'best is never in an address; it falls back');
  // what a search sends: Best match is Crucible's own order (no sort); Top with words is a choice and is sent
  assert.equal(bpSortSent('best', 'tower'), '');
  assert.equal(bpSortSent('best', ''), '');
  assert.equal(bpSortSent('top', 'tower'), 'top');
  assert.equal(bpSortSent('top', ''), '');
  assert.equal(bpSortSent('new', ''), 'new');
  for (const s of [{ q: 'tower' }, { q: 'tower', sort: 'top' }, { sort: 'new' }, {}]) {
    const clean = bpCleanState(s);
    assert.equal(bpSortSent(bpSortShown(clean), clean.q), clean.sort, `round trip ${JSON.stringify(s)}`);
  }
  const page = readFileSync(new URL('../scripts/crucible/blueprints.ts', import.meta.url), 'utf8');
  assert.match(page, /bpSortShown\(/); assert.match(page, /bpSortSent\(/);
  assert.match(page, /best\.hidden = /, 'the Best match option hides without words');
});

test('unknown values in a Blueprints address are left out, as the page does (never a failed load)', async () => {
  const { bpCleanState } = await import('./crucibleBlueprints.ts');
  assert.deepEqual(bpCleanState({ q: '  tower ', tags: 'castle,nope,tower,castle', sort: 'votes' }), { q: 'tower', tags: 'castle,tower', sort: '' });
  assert.deepEqual(bpCleanState({ q: 'x'.repeat(300), tags: '', sort: 'new' }), { q: 'x'.repeat(200), tags: '', sort: 'new' });
  assert.equal(bpCleanState({ q: '', tags: [...BP_TAGS, 'house'].join(','), sort: '' }).tags.split(',').length, 8);
  assert.deepEqual(bpCleanState({}), { q: '', tags: '', sort: '' });
  const page = readFileSync(new URL('../scripts/crucible/blueprints.ts', import.meta.url), 'utf8');
  assert.match(page, /bpCleanState\(/);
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
