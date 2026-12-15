import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { fileHref, groups, release, stableLinks } from '../src/lib/kilnDownloads.ts';

const script = fileURLToPath(new URL('./kiln-release-data.mjs', import.meta.url));
const committed = JSON.parse(readFileSync(new URL('../src/data/kilnRelease.json', import.meta.url), 'utf8'));
const sha = (text) => createHash('sha256').update(text).digest('hex');
const temporary = [];
process.on('exit', () => { for (const dir of temporary) rmSync(dir, { recursive: true, force: true }); });

// A small release folder with the layout of Kiln's real one: every main file, a few others, and the folders and
// signatures the site never serves.
function makeRelease({ version = '0.2.0-dev.22', skip = [], extra = [], readme = 'Kiln 0.2.0-dev.22\n\nBuilt 2026-11-10 from commit abc1234.\n', fakeHash = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'kiln-release-test-'));
  temporary.push(root);
  const folder = join(root, `kiln-${version}`);
  const files = {
    [`windows/kiln-launcher_${version}_x64-setup.exe`]: 'setup',
    [`windows/kiln-launcher_${version}_x64-setup.exe.sig`]: 'signature',
    [`linux/kiln-launcher_${version}_amd64.AppImage`]: 'appimage',
    [`linux/kiln-launcher_${version}_amd64.AppImage.sig`]: 'signature',
    [`linux/kiln-launcher_${version}_amd64.deb`]: 'deb',
    [`runtime/kiln-runtime-${version}.zip`]: 'runtime',
    [`runtime/kiln-server-${version}.zip`]: 'server',
    'runtime/kilnctl': 'ctl',
    'runtime/kiln@.service': 'unit',
    'sdk/kiln-vscode-0.1.0.vsix': 'vsix',
    'samples/hello-0.1.0.zip': 'hello',
    'samples/quests-sample-2.0.0.zip': 'quests',
    'source/kiln-src.tar.gz': 'source',
    'RELEASE-NOTES.md': 'notes',
    'README.txt': readme,
    nexus: null,
    'nexus/linux/kiln-launcher.AppImage': 'nexus build',
    'updates/frostdev.io/dev/latest.json': '{}',
  };
  for (const path of skip) delete files[path];
  for (const path of extra) files[path] = `content of ${path}`;
  const listed = [];
  for (const [path, content] of Object.entries(files)) {
    if (content === null) continue;
    const file = join(folder, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    if (!path.endsWith('.sig') && path !== 'runtime/kilnctl') listed.push(`${fakeHash[path] ?? sha(content)}  ${path}`);
  }
  // SHA256SUMS lists everything but itself, runtime/kilnctl (so the script has to compute that one) and the .sig files.
  writeFileSync(join(folder, 'SHA256SUMS'), `${listed.join('\n')}\n`);
  return folder;
}

function run(folder, ...args) {
  const out = join(dirname(folder), 'out.json');
  rmSync(out, { force: true });
  const result = spawnSync(process.execPath, [script, folder, '--out', out, ...args], { encoding: 'utf8' });
  return { ...result, out, data: existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : undefined };
}
const paths = (data) => data.groups.flatMap((group) => group.files.map((file) => file.path));
const find = (data, path) => data.groups.flatMap((group) => group.files).find((file) => file.path === path);

test('a release folder gives the fields /kiln reads, the file list, sizes and hashes', () => {
  const folder = makeRelease();
  const { status, data, stderr } = run(folder);
  assert.equal(status, 0, stderr);
  assert.equal(data.version, '0.2.0-dev.22');
  assert.equal(data.channel, 'dev');
  assert.equal(data.released, '2026-11-10');
  assert.deepEqual(data.files, {
    windows: 'windows/kiln-launcher_0.2.0-dev.22_x64-setup.exe',
    appimage: 'linux/kiln-launcher_0.2.0-dev.22_amd64.AppImage',
    deb: 'linux/kiln-launcher_0.2.0-dev.22_amd64.deb',
    server: 'runtime/kiln-server-0.2.0-dev.22.zip',
    runtime: 'runtime/kiln-runtime-0.2.0-dev.22.zip',
    sums: 'SHA256SUMS',
  });
  assert.equal(data.github, 'https://github.com/frostdev-ops/kiln/releases/tag/v0.2.0-dev.22');
  assert.equal(data.nexus, 'https://www.nexusmods.com/enshrouded/mods/301');
  assert.deepEqual(data.groups.map((group) => group.id), ['launcher', 'servers', 'manual', 'authors', 'source']);
  const setup = find(data, data.files.windows);
  assert.deepEqual([setup.kind, setup.size, setup.sha256], ['windows', 5, sha('setup')]);
  assert.equal(find(data, 'samples/quests-sample-2.0.0.zip').label, 'quests-sample 2.0.0');
  assert.equal(find(data, 'SHA256SUMS').sha256, sha(readFileSync(join(folder, 'SHA256SUMS'))), 'a file SHA256SUMS does not list is computed');
  assert.equal(find(data, 'runtime/kilnctl').sha256, sha('ctl'));
});

test('nexus/, updates/ and the .sig signatures are left out, and no .rpm is invented', () => {
  const { data } = run(makeRelease());
  assert.deepEqual(paths(data).filter((path) => /^(nexus|updates)\/|\.sig$/.test(path)), []);
  assert.equal(paths(data).length, 14);
  assert.equal('rpm' in data.files, false);
  assert.equal(paths(data).some((path) => path.endsWith('.rpm')), false);
});

test('sdk/feed/ and sdk/api/ are left out without a warning for each file SHA256SUMS lists there', () => {
  const { data, stderr, status } = run(makeRelease({ extra: ['sdk/feed/index.json', 'sdk/feed/registration/kiln.api/index.json', 'sdk/api/index.html'] }));
  assert.equal(status, 0);
  assert.deepEqual(paths(data).filter((path) => /^sdk\/(feed|api)\//.test(path)), []);
  assert.doesNotMatch(stderr, /which is not in the folder/);
});

test('a file SHA256SUMS lists under sdk/feed/ or sdk/api/ that is missing still warns', () => {
  const missing = ['sdk/feed/index.json', 'sdk/api/index.html'];
  const folder = makeRelease({ extra: missing });
  for (const path of missing) rmSync(join(folder, path));
  const { stderr, status } = run(folder);
  assert.equal(status, 0, stderr);
  for (const path of missing) assert.match(stderr, new RegExp(`SHA256SUMS lists ${path.replace(/[.]/g, '\\.')}, which is not in the folder`));
});

test('SDK companions are listed as complete downloads and their unpacked copies are still checked', () => {
  const check = 'sdk/kiln-library-check-0.2.0-dev.22.zip';
  const examples = 'sdk/kiln-library-examples-0.2.0-dev.22.zip';
  const debug = 'sdk/kiln-debug-inspect-0.2.0-dev.22.zip';
  const dataZip = 'sdk/kiln-mcp-data-0.2.0-dev.22.zip';
  const control = 'runtime/kiln-control@.service';
  const parts = ['sdk/library-check/manifest.json', 'sdk/library-check/Kiln.Api.dll', 'sdk/tools/debug-inspect/win-x64/kiln.exe'];
  const folder = makeRelease({ extra: [check, examples, debug, dataZip, control, ...parts] });
  const { status, data, stderr } = run(folder, '--verify');
  assert.equal(status, 0, stderr);
  const authors = data.groups.find((group) => group.id === 'authors').files;
  for (const path of [check, examples, debug, dataZip]) {
    const item = authors.find((file) => file.path === path);
    assert.ok(item?.about, path);
    assert.equal(item.sha256, sha('content of ' + path));
  }
  assert.ok(data.groups.find((group) => group.id === 'servers').files.some((file) => file.path === control));
  for (const path of parts) assert.ok(!paths(data).includes(path), path);
  assert.doesNotMatch(stderr, /No label for (sdk|runtime)/);
  writeFileSync(join(folder, parts[0]), 'changed');
  assert.match(run(folder, '--verify').stderr, /does not match SHA256SUMS/);
});

test('a loose companion stays visible when its matching ZIP is absent', () => {
  const path = 'sdk/library-check/manifest.json';
  const { data } = run(makeRelease({ extra: [path, 'sdk/kiln-library-check-0.2.0-dev.21.zip'] }));
  assert.ok(paths(data).includes(path));
});

test('an .rpm in the folder is listed and named in files.rpm', () => {
  const { data } = run(makeRelease({ extra: ['linux/kiln-launcher-0.2.0.dev.22-1.x86_64.rpm'] }));
  assert.equal(data.files.rpm, 'linux/kiln-launcher-0.2.0.dev.22-1.x86_64.rpm');
  assert.equal(find(data, data.files.rpm).kind, 'rpm');
});

test('the hash comes from SHA256SUMS when the file is listed, and --verify catches a wrong one', () => {
  const wrong = 'f'.repeat(64);
  const path = 'RELEASE-NOTES.md';
  const folder = makeRelease({ fakeHash: { [path]: wrong } });
  assert.equal(find(run(folder).data, path).sha256, wrong);
  const verified = run(folder, '--verify');
  assert.notEqual(verified.status, 0);
  assert.match(verified.stderr, /RELEASE-NOTES\.md does not match SHA256SUMS/);
  assert.equal(verified.data, undefined, 'nothing is written');
  assert.equal(run(makeRelease(), '--verify').status, 0);
});

test('a missing main file fails with a clear message and writes nothing', () => {
  const folder = makeRelease({ skip: ['linux/kiln-launcher_0.2.0-dev.22_amd64.deb', 'runtime/kiln-server-0.2.0-dev.22.zip'] });
  const { status, stderr, data } = run(folder);
  assert.notEqual(status, 0);
  assert.match(stderr, /missing main files/);
  assert.match(stderr, /Debian package \(linux\/kiln-launcher_<version>_amd64\.deb\)/);
  assert.match(stderr, /server pack \(runtime\/kiln-server-<version>\.zip\)/);
  assert.doesNotMatch(stderr, /Windows setup/);
  assert.equal(data, undefined);
});

test('main files that name different versions fail', () => {
  const folder = makeRelease({ extra: [] });
  writeFileSync(join(folder, 'runtime/kiln-runtime-0.2.0-dev.21.zip'), 'old');
  rmSync(join(folder, 'runtime/kiln-runtime-0.2.0-dev.22.zip'));
  const { status, stderr } = run(folder);
  assert.notEqual(status, 0);
  assert.match(stderr, /different versions/);
});

test('a file the script does not know is listed under its own name with a warning', () => {
  const { data, stderr } = run(makeRelease({ extra: ['sdk/helper-1.0.tgz'] }));
  const file = find(data, 'sdk/helper-1.0.tgz');
  assert.equal(file.label, 'helper-1.0.tgz');
  assert.equal(data.groups.find((group) => group.files.includes(file)).id, 'authors');
  assert.match(stderr, /No label for sdk\/helper-1\.0\.tgz/);
});

test('a file the web server could not read is reported', () => {
  const folder = makeRelease();
  chmodSync(join(folder, 'source/kiln-src.tar.gz'), 0o600);
  assert.match(run(folder).stderr, /source\/kiln-src\.tar\.gz is not world-readable/);
});

test('--released wins, then the README date; a bad date fails', () => {
  assert.equal(run(makeRelease(), '--released', '2026-12-01').data.released, '2026-12-01');
  assert.equal(run(makeRelease({ readme: 'Kiln\nBuilt 2026-11-12 from commit abc.\n' })).data.released, '2026-11-12');
  const bad = run(makeRelease(), '--released', '2026-13-40');
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /--released must be a date/);
});

// Launcher-only releases omit both SDK tools/packages and sample mods; the README in the real folder says to keep
// the previous SDK. Do not treat the filename versions of the launcher/runtime as the SDK's version.
function makeLauncherOnly(version) {
  return makeRelease({ version, skip: ['sdk/kiln-vscode-0.1.0.vsix', 'samples/hello-0.1.0.zip', 'samples/quests-sample-2.0.0.zip'] });
}

test('a launcher-only folder keeps the site data authors, even with --out pointing elsewhere', () => {
  const { status, data, stderr } = run(makeLauncherOnly('0.2.0-dev.32.20'), '--verify');
  assert.equal(status, 0, stderr);
  assert.equal(data.version, '0.2.0-dev.32.20');
  const authors = committed.groups.find((group) => group.id === 'authors');
  assert.deepEqual(data.groups.find((group) => group.id === 'authors'), {
    ...authors, version: authors.version ?? committed.version,
  });
});

test('a launcher-only release keeps all author metadata from an explicit previous release', () => {
  const previous = run(makeRelease({ version: '0.2.0-dev.32.18', extra: ['sdk/Kiln.Sdk.0.2.46.nupkg'] }));
  const authors = previous.data.groups.find((group) => group.id === 'authors');
  authors.files[0].label = 'SDK label from the full release';
  writeFileSync(previous.out, JSON.stringify(previous.data));
  const { status, data, stderr, stdout } = run(makeLauncherOnly('0.2.0-dev.32.19'), '--previous', previous.out, '--verify');
  assert.equal(status, 0, stderr);
  assert.equal(data.version, '0.2.0-dev.32.19');
  assert.deepEqual(data.groups.map((group) => group.id), ['launcher', 'servers', 'manual', 'authors', 'source']);
  assert.deepEqual(data.groups.find((group) => group.id === 'authors'), { ...authors, version: '0.2.0-dev.32.18' });
  assert.match(stdout, /Mod authors.*0\.2\.0-dev\.32\.18/);
  for (const key of ['windows', 'appimage', 'deb', 'server', 'runtime']) assert(data.files[key].includes(data.version));
});

test('consecutive launcher-only releases keep the last full version, not the preceding launcher version', () => {
  const full = run(makeRelease({ version: '0.2.0-dev.32.18' }));
  const first = run(makeLauncherOnly('0.2.0-dev.32.19'), '--previous', full.out);
  assert.equal(first.status, 0, first.stderr);
  const second = run(makeLauncherOnly('0.2.0-dev.32.20'), '--previous', first.out);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(second.data.groups.find((group) => group.id === 'authors'), {
    ...full.data.groups.find((group) => group.id === 'authors'), version: '0.2.0-dev.32.18',
  });
});

test('a full release uses only its own author files and does not need previous data', () => {
  const folder = makeRelease({ version: '0.2.0-dev.32.21' });
  const original = run(folder);
  const previous = run(makeRelease({ version: '0.2.0-dev.32.18', extra: ['sdk/Kiln.Sdk.0.2.46.nupkg'] }));
  const rebuilt = run(folder, '--previous', previous.out);
  assert.equal(rebuilt.status, 0, rebuilt.stderr);
  assert.deepEqual(rebuilt.data, original.data);
  assert.equal(rebuilt.data.groups.find((group) => group.id === 'authors').version, undefined);
  const withoutPrevious = run(folder, '--previous', join(dirname(folder), 'missing.json'));
  assert.equal(withoutPrevious.status, 0, withoutPrevious.stderr);
  assert.deepEqual(withoutPrevious.data, original.data);
});

test('a launcher-only release without usable previous authors fails and writes nothing', () => {
  const folder = makeLauncherOnly('0.2.0-dev.32.20');
  const previous = join(dirname(folder), 'previous.json');
  for (const content of [undefined, { version: '0.2.0-dev.32.18', groups: [] }, { version: '0.2.0-dev.32.18', groups: [{ id: 'authors', files: [] }] }]) {
    if (content) writeFileSync(previous, JSON.stringify(content));
    const { status, stderr, data } = run(folder, '--previous', previous);
    assert.notEqual(status, 0);
    assert.match(stderr, /previous.*Mod authors|Mod authors.*previous/i);
    assert.equal(data, undefined);
  }
});

test('download URLs use the group version for carried authors and the current version otherwise', () => {
  const carried = { id: 'authors-test', title: 'Mod authors', about: '', version: '0.2.0-dev.32.18', files: [
    { kind: 'sdk', path: 'sdk/test package.nupkg', label: 'Test SDK' },
    { kind: 'sample', path: 'samples/test.zip', label: 'Test sample' },
  ] };
  groups.push(carried);
  try {
    for (const group of groups) {
      for (const file of group.files) assert.equal(fileHref(file.path), `/kiln/downloads/${group.version ?? release.version}/${encodeURI(file.path)}`);
    }
    assert.equal(fileHref('SHA256SUMS', carried.version), '/kiln/downloads/0.2.0-dev.32.18/SHA256SUMS');
    assert.equal(fileHref('SHA256SUMS'), `/kiln/downloads/${release.version}/SHA256SUMS`);
    for (const link of stableLinks) assert.equal(fileHref(link.file.path), `/kiln/downloads/${release.version}/${link.file.path}`);
  } finally { groups.pop(); }
});

test('the committed kilnRelease.json is complete and consistent', () => {
  const all = paths(committed);
  assert.equal(new Set(all).size, all.length, 'a path is listed twice');
  for (const key of ['windows', 'appimage', 'deb', 'server', 'runtime', 'sums']) assert(all.includes(committed.files[key]), `files.${key} is in no group`);
  if (committed.files.rpm) assert(all.includes(committed.files.rpm));
  assert(all.includes(committed.files.windows) && committed.files.windows.includes(committed.version));
  assert.deepEqual(all.filter((path) => /^(nexus|updates)\/|\.sig$/.test(path)), []);
  assert(committed.github.endsWith(`/v${committed.version}`));
  for (const file of committed.groups.flatMap((group) => group.files)) {
    assert(file.label, file.path);
    // Sizes and hashes come from the real run; until then neither is there, and never only one of them.
    assert.equal(file.size === undefined, file.sha256 === undefined, file.path);
    if (file.sha256) assert.match(file.sha256, /^[0-9a-f]{64}$/);
  }
});
