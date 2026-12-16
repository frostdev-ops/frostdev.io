// Run after npm run build. Compare published fragment targets, including headings deeper than the search index.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { paths, readingMinutes, topics, validateWiki } from '../src/data/kilnWiki.ts';

const files = new Set(readdirSync('src/content/kiln-wiki').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)));
const html = (path) => readFileSync(`dist/kiln/wiki/${path}/index.html`, 'utf8');

test('all readings and references are real pages and every page has one chapter', () => {
  validateWiki(files);
  assert.deepEqual(topics.flatMap((t) => t.chapters.flatMap((c) => c.pages)).sort(), [...files].sort());
  for (const path of paths) {
    for (const slug of [...path.items.map(([slug]) => slug), ...path.extras]) {
      const missing = new Set(files);
      missing.delete(slug);
      assert.throws(() => validateWiki(missing), new RegExp(`needs ${slug}\\.md`));
    }
  }
  assert.equal(readingMinutes('<!-- ' + 'word '.repeat(500) + '-->\n![long ' + 'caption '.repeat(500) + '](a.jpg)'), 1);
  assert.equal(readingMinutes('word '.repeat(440)), 2);
});

test('the four paths start with short guides and lead to the right release steps', () => {
  const starts = { play: 'quick-start', make: 'data-pack-or-code', packs: 'first-modpack', host: 'first-modded-server' };
  assert.deepEqual(paths.map(({ id }) => id).sort(), Object.keys(starts).sort());
  for (const { id, items } of paths) {
    const steps = items.map(([slug]) => slug);
    assert.equal(steps[0], starts[id], id);
    assert.ok(steps.length <= 7, id);
    if (id === 'make') assert.deepEqual(steps.slice(-2), ['packages', 'release-your-mod']);
    if (id === 'packs') assert.equal(steps[steps.indexOf('crucible-install') + 1], 'update-a-modpack');
  }
  for (const slug of [...Object.values(starts), 'release-your-mod', 'update-a-modpack']) {
    assert.match(html(slug), />[2-5] min read</, slug);
  }
});

test('published wiki URLs and heading IDs still resolve', () => {
  const baseline = JSON.parse(readFileSync(new URL('./kiln-wiki-headings.json', import.meta.url), 'utf8'));
  for (const [path, ids] of Object.entries(baseline)) {
    const built = html(path);
    const current = new Set([...built.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const id of ids) assert.ok(current.has(id), `Lost /kiln/wiki/${path}#${id}`);
  }
});

test('every wiki page is in the sitemap', () => {
  const sitemap = readFileSync('public/sitemap.xml', 'utf8');
  const pages = [...files, ...topics.map(({ id }) => `topics/${id}`), ...paths.map(({ id }) => `paths/${id}`)];
  for (const page of pages) assert.ok(sitemap.includes(`<loc>https://frostdev.io/kiln/wiki/${page}</loc>`), `public/sitemap.xml has no /kiln/wiki/${page}`);
});

test('headings step down one level at a time', () => {
  for (const path of ['', 'hooks', ...topics.map(({ id }) => `topics/${id}`), ...paths.map(({ id }) => `paths/${id}`)]) {
    const main = /<main[\s\S]*<\/main>/.exec(html(path))[0];
    const levels = [...main.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(levels[0], 1, path);
    levels.reduce((before, level) => { assert.ok(level <= before + 1, `${path}: h${before} then h${level}`); return level; });
  }
});

test('every topic and audience index is published at a distinct URL', () => {
  for (const { id, pages } of topics) {
    const index = html(`topics/${id}`);
    for (const slug of pages) assert.ok(index.includes(`href="/kiln/wiki/${slug}"`));
  }
  for (const path of paths) assert.ok(html(`paths/${path.id}`).includes(path.label));
});
