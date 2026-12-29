// Glimmer's page: the release data, the question for a newer version, the guard before a deploy and, after a build, the page itself.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { NEWEST, fileAddress, newestRelease, older, readRelease, sumsAddress } from '../src/lib/glimmer/release.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const built = JSON.parse(readFileSync(path.join(root, 'src/data/glimmer-release.json'), 'utf8'));
const good = (version = '0.2.0') => ({
  version, date: '2027-01-05', commit: 'abcdef1',
  files: [
    { system: 'windows', name: `glimmer-${version}-windows-setup.exe`, bytes: 55536536, sha256: 'a'.repeat(64) },
    { system: 'linux', name: `glimmer-${version}-linux.AppImage`, bytes: 58005110, sha256: 'B'.repeat(64) },
  ],
});
const but = (change) => { const r = structuredClone(good()); change(r, r.files[0]); return r; };

test('versions are compared as numbers', () => {
  assert(older('0.9.0', '0.10.0'));
  assert(!older('0.10.0', '0.9.9'));
  assert(!older('1.0.0', '1.0.0'));
});

test('a release that fits is taken, without anything else that lies in it', () => {
  const r = readRelease({ ...good(), url: 'https://example.com', files: good().files.map((f) => ({ ...f, url: 'https://example.com' })) });
  assert.deepEqual(Object.keys(r), ['version', 'date', 'files']);
  assert.deepEqual(r.files.map((f) => Object.keys(f).join()), ['system,name,bytes,sha256', 'system,name,bytes,sha256']);
  assert.equal(r.files[1].sha256, 'b'.repeat(64));
  assert.equal(fileAddress(r.version, r.files[0].name), 'https://glimmer-dl.frostdev.io/0.2.0/glimmer-0.2.0-windows-setup.exe');
  assert.equal(sumsAddress('0.2.0'), 'https://glimmer-dl.frostdev.io/0.2.0/SHA256SUMS');
});

test('anything that does not fit is refused', () => {
  const bad = {
    'not an object': 'hello', 'nothing': null, 'a list': [],
    'an older version': [good('0.0.9'), '0.1.0'],
    'a version with more in it': but((r) => { r.version = '0.2.0-beta'; }),
    'a version that is a path': but((r) => { r.version = '../0.2.0'; }),
    'a date in words': but((r) => { r.date = 'today'; }),
    'a day that is none': but((r) => { r.date = '2027-13-45'; }),
    'no files': but((r) => { delete r.files; }),
    'one file': but((r) => { r.files.pop(); }),
    'windows twice': but((r) => { r.files[1] = r.files[0]; }),
    'a third file': but((r) => { r.files.push({ ...r.files[0], system: 'mac' }); }),
    'an empty file entry': but((r) => { r.files[0] = null; }),
    'a foreign address as a name': but((_, f) => { f.name = 'https://example.com/0.2.0.zip'; }),
    'a path as a name': but((_, f) => { f.name = '../../0.2.0.zip'; }),
    'the two files swapped': but((r) => { [r.files[0].name, r.files[1].name] = [r.files[1].name, r.files[0].name]; }),
    'a name of another version': but((_, f) => { f.name = 'glimmer-0.1.0-windows-setup.exe'; }),
    'markup in a name': but((_, f) => { f.name = '<b>0.2.0</b>'; }),
    'no size': but((_, f) => { f.bytes = 0; }),
    'a size in words': but((_, f) => { f.bytes = '55536536'; }),
    'half a byte': but((_, f) => { f.bytes = 1.5; }),
    'a short hash': but((_, f) => { f.sha256 = 'abc'; }),
    'a hash that is none': but((_, f) => { f.sha256 = 'z'.repeat(64); }),
  };
  for (const [what, value] of Object.entries(bad)) {
    const [data, atLeast] = what === 'an older version' ? value : [value, '0.1.0'];
    assert.equal(readRelease(data, atLeast), null, what);
  }
});

test('the newest version is asked for once, and only when there is an address', async () => {
  let asked = 0;
  const says = (body, ok = true) => async () => { asked++; return { ok, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) }; };
  assert.equal(NEWEST, '', 'the address is off in this version');
  assert.equal(await newestRelease('0.1.0', undefined, says(good())), null);
  assert.equal(asked, 0);
  assert.equal((await newestRelease('0.1.0', 'https://x.test/n.json', says(good()))).version, '0.2.0');
  assert.equal(asked, 1);
  assert.equal(await newestRelease('0.2.0', 'https://x.test/n.json', says(good())), null, 'the same version changes nothing');
  assert.equal(await newestRelease('0.3.0', 'https://x.test/n.json', says(good())), null, 'older');
  assert.equal(await newestRelease('0.1.0', 'https://x.test/n.json', says('{ "version":')), null, 'broken');
  assert.equal(await newestRelease('0.1.0', 'https://x.test/n.json', says(good(), false)), null, 'an error page');
  assert.equal(await newestRelease('0.1.0', 'https://x.test/n.json', says(' '.repeat(10_001) + JSON.stringify(good()))), null, 'far too long');
  assert.equal(await newestRelease('0.1.0', 'https://x.test/n.json', async () => { throw new TypeError('offline'); }), null, 'no network');
  let stopped = false;
  const silent = (_, { signal }) => new Promise(() => signal.addEventListener('abort', () => { stopped = true; }));
  assert.equal(await newestRelease('0.1.0', 'https://x.test/n.json', silent, 30), null, 'too slow');
  assert(stopped);
});

test('no deploy with placeholders', () => {
  const folder = mkdtempSync(path.join(os.tmpdir(), 'glimmer-page-'));
  const guard = (data) => {
    writeFileSync(path.join(folder, 'r.json'), JSON.stringify(data));
    return spawnSync(process.execPath, ['--experimental-strip-types', path.join(root, 'scripts/glimmer-release.mjs'), path.join(folder, 'r.json')], { encoding: 'utf8' });
  };
  try {
    assert.equal(guard(good()).status, 0);
    assert.equal(guard({ ...good(), commit: '' }).status, 1);
    const empty = guard(but((_, f) => { f.bytes = 0; f.sha256 = ''; }));
    assert.equal(empty.status, 1);
    assert.match(empty.stderr, /no real release data/);
  } finally { rmSync(folder, { recursive: true, force: true }); }
  assert.match(readFileSync(path.join(root, 'ops/deploy.sh'), 'utf8'), /^\s*node .*scripts\/glimmer-release\.mjs$/m, 'the deploy asks the guard');
});

const page = path.join(root, 'dist/kiln/glimmer/index.html');
test('the built page', { skip: !existsSync(page) && 'npm run build first' }, () => {
  const html = readFileSync(page, 'utf8');
  for (const f of built.files) assert(html.includes(`href="${fileAddress(built.version, f.name)}"`), `${f.system} can be downloaded without a script`);
  assert(html.includes(`href="${sumsAddress(built.version)}"`));
  assert(html.includes('href="/kiln/effect-builder"'), 'the browser version is linked');
  if (readRelease(built)) for (const f of built.files) assert(html.includes(f.sha256), `the hash of ${f.name} stands there`);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  // the buttons can follow a newer version by themselves, so no sentence names one
  assert(!main.replace(/<div class="gl-get"[\s\S]*?<\/details>/, '').includes(`Glimmer ${built.version}`), 'a sentence names the version');
  assert(!/<script|\son[a-z]+=|\sstyle=/i.test(main), 'no script or style in the text');
  for (const [, attributes] of main.matchAll(/<img([^>]*)>/g)) { assert.match(attributes, /\salt(=|\s|$)/); assert.match(attributes, /\swidth="\d+"/); }
  // what the page shows itself comes from this site; other addresses are links
  for (const [, address] of main.matchAll(/\s(?:src|srcset|poster|data-film)="([^"]+)"/g)) assert(address.split(',').every((a) => a.trim().startsWith('/')), address);
  for (const [, file] of main.matchAll(/\s(?:src|poster|data-film)="(\/kiln\/glimmer\/[^"]+)"/g)) assert(existsSync(path.join(root, 'dist', file)), file);
  for (const word of ['kiln.nexus/', '/home/', 'Keen Games']) assert.equal(html.includes(word), word === 'Keen Games', word);
  assert(readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8').includes('https://frostdev.io/kiln/glimmer<'));
});
