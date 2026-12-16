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

test('published wiki URLs and heading IDs still resolve', () => {
  const baseline = JSON.parse(readFileSync(new URL('./kiln-wiki-headings.json', import.meta.url), 'utf8'));
  for (const [path, ids] of Object.entries(baseline)) {
    const built = html(path);
    const current = new Set([...built.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const id of ids) assert.ok(current.has(id), `Lost /kiln/wiki/${path}#${id}`);
  }
});

test('every topic and audience index is published at a distinct URL', () => {
  for (const { id, pages } of topics) {
    const index = html(`topics/${id}`);
    for (const slug of pages) assert.ok(index.includes(`href="/kiln/wiki/${slug}"`));
  }
  for (const path of paths) assert.ok(html(`paths/${path.id}`).includes(path.label));
});
