// The address of the Effect Builder's files changes with the files. node --test scripts/effect-files.test.mjs
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { giveAddress, PAGE, PLAIN } from './effect-files.mjs';

function built(files, html = `<div data-assets="${PLAIN}" data-guide="/x"></div>`) {
  const root = mkdtempSync(join(tmpdir(), 'effect-files-'));
  const put = (name, text) => { mkdirSync(dirname(join(root, name)), { recursive: true }); writeFileSync(join(root, name), text); };
  put(PAGE, html);
  for (const [name, text] of Object.entries(files)) put(`${PLAIN}/${name}`, text);
  return root;
}

test('the page names the folder that is there, and the plain name is gone', () => {
  const root = built({ 'library.json': '{}', 'files/a.spv': 'a' }), address = giveAddress(root);
  assert.match(address, /^\/projects\/kiln\/effect-builder-[0-9a-f]{12}$/);
  assert.equal(readFileSync(join(root, PAGE), 'utf8'), `<div data-assets="${address}" data-guide="/x"></div>`);
  assert.ok(existsSync(join(root, address, 'files/a.spv')));
  assert.ok(!existsSync(join(root, PLAIN)));
});

test('the same files give the same address; a changed, moved or added one gives another', () => {
  const same = { 'library.json': '{}', 'files/a.spv': 'a' }, first = giveAddress(built(same));
  assert.equal(giveAddress(built(same)), first);
  for (const other of [{ ...same, 'files/a.spv': 'b' }, { 'library.json': '{}', 'files/b.spv': 'a' }, { ...same, 'c.txt': '' }]) assert.notEqual(giveAddress(built(other)), first);
});

test('a page without the address, or with two, stops the build', () => {
  for (const html of ['<div></div>', `<div data-assets="${PLAIN}"></div><div data-assets="${PLAIN}"></div>`]) assert.throws(() => giveAddress(built({ 'library.json': '{}' }, html)), /must name data-assets/);
});
