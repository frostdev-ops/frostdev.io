import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  classifySection,
  compareVersionsDesc,
  loadWikiSlugs,
  normalizeMarkdownLinks,
  parseReleaseNotesMarkdown,
  seriesInfo,
  splitBullet,
  upsertReleaseNotesFromFolder,
  versionId,
  versionShort,
} from './kiln-release-notes.mjs';

const temporary = [];
process.on('exit', () => {
  for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
});

test('version helpers match kilnRoadmap conventions and sort newest first', () => {
  assert.equal(versionShort('0.2.0-dev.33.9'), 'dev.33.9');
  assert.equal(versionId('0.2.0-dev.33.9'), 'dev-33-9');
  assert.equal(versionId('0.2.0-dev.32.36.1'), 'dev-32-36-1');
  assert.equal(versionId('1.0.0'), '1-0-0');

  assert.deepEqual(seriesInfo('0.2.0-dev.33.9'), { id: 'dev-33', label: 'dev.33' });
  assert.deepEqual(seriesInfo('0.2.0-dev.27'), { id: 'dev-21-28', label: 'dev.21–28' });
  assert.deepEqual(seriesInfo('0.2.0-dev.14'), { id: 'dev-10-20', label: 'dev.10–20' });
  assert.deepEqual(seriesInfo('1.0.0'), { id: 'v1-0', label: '1.0' });

  const sorted = [
    '0.2.0-dev.29',
    '0.2.0-dev.33.9',
    '0.2.0-dev.32.36.1',
    '0.2.0-dev.32.36',
    '1.0.0',
    '0.2.0-dev.33',
    '0.2.0-dev.33.10',
  ].sort(compareVersionsDesc);

  assert.deepEqual(sorted, [
    '1.0.0',
    '0.2.0-dev.33.10',
    '0.2.0-dev.33.9',
    '0.2.0-dev.33',
    '0.2.0-dev.32.36.1',
    '0.2.0-dev.32.36',
    '0.2.0-dev.29',
  ]);
});

test('relative links rewrite sibling release notes, map wiki docs, and avoid broken repo paths', () => {
  const wiki = new Set(['dedicated-servers', 'install']);
  const input = [
    'See [32.28](0.2.0-dev.32.28.md#known-issues),',
    '[Dedicated servers](../dedicated-servers.md),',
    '[queries.md](../services/queries.md),',
    '[timing diagnostics](../architecture.md),',
    'and [PR #322](https://github.com/frostdev-ops/kiln/pull/322).',
    'Keep `[literal](../foo.md)` inside code.',
  ].join(' ');

  const out = normalizeMarkdownLinks(input, wiki);
  assert.match(out, /\[32\.28\]\(\/kiln\/announcements\/dev-32-28#known-issues\)/);
  assert.match(out, /\[Dedicated servers\]\(\/kiln\/wiki\/dedicated-servers\)/);
  assert.match(out, /`queries\.md`/);
  assert.match(out, /timing diagnostics,/);
  assert.match(out, /\[PR #322\]\(https:\/\/github\.com\/frostdev-ops\/kiln\/pull\/322\)/);
  assert.match(out, /`\[literal\]\(\.\.\/foo\.md\)`/);
  assert.doesNotMatch(out.replace(/`[^`]+`/g, ''), /\(\.\.\//);
});

test('committed release notes link only wiki pages that exist, including 33.24 to the files page', () => {
  const slugs = loadWikiSlugs();
  const dir = 'src/data/kiln-release-notes';
  const linked = new Set();
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    for (const m of readFileSync(join(dir, file), 'utf8').matchAll(/\]\(\/kiln\/wiki\/([a-z0-9-]+)/g)) linked.add(m[1]);
  }
  for (const slug of linked) assert.ok(slugs.has(slug), `release notes link /kiln/wiki/${slug}, which has no page`);
  assert.match(readFileSync(join(dir, 'dev-33.json'), 'utf8'), /\[Where Kiln keeps your files\]\(\/kiln\/wiki\/files\)/);
});

test('splitBullet extracts bold lead-ins and linked PR/issue tags cleanly', () => {
  const linked = splitBullet(
    '**One mod entry for paired settings companions ([#317](https://github.com/frostdev-ops/kiln/issues/317)).** Gameplay mods now group cleanly.',
  );
  assert.equal(linked.lead, 'One mod entry for paired settings companions');
  assert.deepEqual(linked.tags, [{ label: '#317', href: 'https://github.com/frostdev-ops/kiln/issues/317' }]);
  assert.equal(linked.body, 'Gameplay mods now group cleanly.');

  const bare = splitBullet('**Two-way skill bridges (#323).** Works across respecs.');
  assert.equal(bare.lead, 'Two-way skill bridges');
  assert.deepEqual(bare.tags, [{ label: '#323' }]);

  const plain = splitBullet('A plain bullet without a bold title.');
  assert.equal(plain.lead, undefined);
  assert.equal(plain.body, 'A plain bullet without a bold title.');
});

test('parseReleaseNotesMarkdown parses sections, subheadings, nested lists, code fences, and Mod API metadata', () => {
  const md = [
    '# Kiln 0.2.0-dev.33.10',
    '',
    'A test patch with smoother builds. Mod API 0.2.64 is unchanged from 0.2.0-dev.33.8.',
    '',
    '## Players and server admins',
    '',
    '- **Faster saves ([#401](https://github.com/frostdev-ops/kiln/issues/401)).** Keeps worlds safe.',
    '  - Handles nested bullets cleanly.',
    '',
    '## Mod authors',
    '',
    '### CLI helper',
    '',
    '```bash',
    'kiln build --release',
    '```',
    '',
    '## Not yet seen in a real game',
    '',
    '- Verified offline in test suites.',
  ].join('\n');

  const { index, detail } = parseReleaseNotesMarkdown(md, {
    version: '0.2.0-dev.33.10',
    date: '2026-12-17',
    roadmapEntry: { title: 'Faster saves and CLI polish', summary: 'Fallback' },
  });

  assert.equal(index.id, 'dev-33-10');
  assert.equal(index.apiVersion, '0.2.64');
  assert.equal(index.apiUnchanged, true);
  assert.equal(index.title, 'Faster saves and CLI polish');
  assert.equal(classifySection('Players and server admins'), 'players');
  assert.equal(detail.sections.length, 3);
  assert.equal(detail.sections[0].blocks[0].type, 'list');
  assert.equal(detail.sections[0].blocks[0].items[0].children.length, 1);
  assert.equal(detail.sections[1].blocks[0].type, 'subheading');
  assert.equal(detail.sections[1].blocks[1].type, 'code');
  assert.equal(detail.sections[2].kind, 'pending');
});

test('upsertReleaseNotesFromFolder adds a new release folder cleanly without losing history', () => {
  const root = mkdtempSync(join(tmpdir(), 'kiln-notes-test-'));
  temporary.push(root);
  const indexOut = join(root, 'kilnReleaseNotes.json');
  const seriesDir = join(root, 'series');
  const rel1 = join(root, 'kiln-0.2.0-dev.33.9');
  const rel2 = join(root, 'kiln-0.2.0-dev.33.10');
  mkdirSync(rel1, { recursive: true });
  mkdirSync(rel2, { recursive: true });

  writeFileSync(join(rel1, 'README.txt'), 'Kiln 0.2.0-dev.33.9\nBuilt 2026-12-16 from commit abc1234.\n');
  writeFileSync(join(rel1, 'RELEASE-NOTES.md'), '# Kiln 0.2.0-dev.33.9\n\nFirst release.\n\n## Players\n\n- **One.** First.\n');
  writeFileSync(join(rel2, 'README.txt'), 'Kiln 0.2.0-dev.33.10\nBuilt 2026-12-17 from commit def5678.\n');
  writeFileSync(join(rel2, 'RELEASE-NOTES.md'), '# Kiln 0.2.0-dev.33.10\n\nSecond release.\n\n## Players\n\n- **Two.** Second.\n');

  const r1 = upsertReleaseNotesFromFolder(rel1, { indexOut, seriesDir, roadmapPath: join(root, 'none.json') });
  assert.equal(r1.count, 1);
  const r2 = upsertReleaseNotesFromFolder(rel2, { indexOut, seriesDir, roadmapPath: join(root, 'none.json') });
  assert.equal(r2.count, 2);
  assert.equal(r2.latestVersion, '0.2.0-dev.33.10');

  const savedIndex = JSON.parse(readFileSync(indexOut, 'utf8'));
  assert.deepEqual(savedIndex.releases.map((r) => r.version), ['0.2.0-dev.33.10', '0.2.0-dev.33.9']);
  assert.equal(existsSync(join(seriesDir, 'dev-33.json')), true);
});

test('committed kilnReleaseNotes.json stays consistent with kilnRelease.json and kilnRoadmap.json', () => {
  const idx = JSON.parse(readFileSync(new URL('../src/data/kilnReleaseNotes.json', import.meta.url), 'utf8'));
  const rel = JSON.parse(readFileSync(new URL('../src/data/kilnRelease.json', import.meta.url), 'utf8'));
  const rm = JSON.parse(readFileSync(new URL('../src/data/kilnRoadmap.json', import.meta.url), 'utf8'));

  assert.equal(idx.latestVersion, rel.version, 'Latest release notes must match current kilnRelease.json');
  assert.ok(idx.releases.length >= rm.released.length, 'All shipped roadmap releases should have release notes');
  for (const r of idx.releases) {
    assert.ok(r.date, `${r.version} must have a release date`);
    assert.ok(r.id && r.series, `${r.version} must have id and series`);
  }
});
