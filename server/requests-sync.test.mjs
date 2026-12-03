// Run the real sync script against a local SSH stand-in; never contact a server or use the private request list.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';

const script = new URL('../ops/requests-sync.sh', import.meta.url).pathname;
const fixture = (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'requests-sync-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = path.join(dir, 'bin'), dest = path.join(dir, 'dest');
  mkdirSync(bin); mkdirSync(dest);
  const executable = (name, source) => writeFileSync(path.join(bin, name), `#!${process.execPath}\n${source}`, { mode: 0o755 });
  executable('ssh', `
    const { spawn } = require('node:child_process');
    const { readFileSync, writeFileSync } = require('node:fs');
    if (process.env.FAIL_SSH) process.exit(255);
    const command = process.argv.at(-1).replaceAll('/var/lib/frostdev-stats/out/requests', process.env.SYNC_DEST);
    const child = spawn('/bin/bash', ['-c', command], { stdio: 'inherit' });
    child.on('exit', (code) => {
      if (process.env.SYNC_ID) writeFileSync(process.env.SYNC_DEST + '/complete-' + process.env.SYNC_ID,
        readFileSync(process.env.SYNC_DEST + '/REQUESTS.md'));
      process.exit(code ?? 1);
    });
  `);
  executable('cat', `
    const { existsSync, writeFileSync } = require('node:fs');
    const { setTimeout } = require('node:timers/promises');
    (async () => {
      if (process.env.FAIL_CAT) { process.stdout.write('incomplete'); process.exitCode = 1; return; }
      for await (const chunk of process.stdin) process.stdout.write(chunk);
      const id = process.env.SYNC_ID;
      if (!id) return;
      writeFileSync(process.env.SYNC_DEST + '/ready-' + id, '');
      const wait = process.env.SYNC_DEST + (id === 'first' ? '/ready-second' : '/complete-first');
      const deadline = Date.now() + 5000;
      while (!existsSync(wait)) {
        if (Date.now() > deadline) throw new Error('overlap barrier timed out');
        await setTimeout(10);
      }
    })().catch((e) => { console.error(e.message); process.exitCode = 1; });
  `);
  writeFileSync(path.join(dest, 'REQUESTS.md'), 'old list');
  writeFileSync(path.join(dest, 'meta.json'), '{"sourceModified":1}\n');
  const run = (text, extra = {}) => {
    const src = path.join(dir, `request list ${extra.SYNC_ID || 'one'}.md`);
    writeFileSync(src, text);
    const child = spawn('/bin/bash', [script], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}`,
      KILN_REQUESTS_FILE: src, KILN_REQUESTS_HOST: 'local-test', SYNC_DEST: dest, ...extra }, timeout: 10000 });
    let output = '';
    child.stdout.on('data', (b) => { output += b; }); child.stderr.on('data', (b) => { output += b; });
    return new Promise((resolve, reject) => { child.once('error', reject); child.once('close', (code) => resolve({ code, output })); });
  };
  return { dest, run };
};

test('request sync quotes the source, publishes complete files, and logs no request text', async (t) => {
  const { dest, run } = fixture(t);
  const text = '## Waiting for the owner\n- private fixture note\n';
  const result = await run(text);
  assert.equal(result.code, 0, result.output);
  assert.equal(readFileSync(path.join(dest, 'REQUESTS.md'), 'utf8'), text);
  assert.ok(JSON.parse(readFileSync(path.join(dest, 'meta.json'))).sourceModified > 0);
  assert.doesNotMatch(result.output, /private fixture note/);
  assert.deepEqual(readdirSync(dest).sort(), ['REQUESTS.md', 'meta.json']);
});

test('failed connections and writes leave the previous request list and metadata intact', async (t) => {
  const { dest, run } = fixture(t);
  for (const failure of [{ FAIL_SSH: '1' }, { FAIL_CAT: '1' }]) {
    const result = await run('replacement private note', failure);
    assert.notEqual(result.code, 0);
    assert.equal(readFileSync(path.join(dest, 'REQUESTS.md'), 'utf8'), 'old list');
    assert.equal(readFileSync(path.join(dest, 'meta.json'), 'utf8'), '{"sourceModified":1}\n');
    assert.doesNotMatch(result.output, /replacement private note|requests-sync: .*bytes to/);
    assert.deepEqual(readdirSync(dest).sort(), ['REQUESTS.md', 'meta.json']);
  }
});

test('overlapping request uploads use separate staging files and both publish successfully', async (t) => {
  const { dest, run } = fixture(t);
  const first = run('first complete list', { SYNC_ID: 'first' });
  const deadline = Date.now() + 5000;
  while (!existsSync(path.join(dest, 'ready-first'))) {
    assert.ok(Date.now() < deadline, 'first upload reached staging');
    await setTimeout(10);
  }
  const second = run('second complete list', { SYNC_ID: 'second' });
  const a = await first;
  const firstText = readFileSync(path.join(dest, 'complete-first'), 'utf8');
  const b = await second;
  assert.equal(a.code, 0, a.output);
  assert.equal(firstText, 'first complete list');
  assert.equal(b.code, 0, b.output);
  assert.equal(readFileSync(path.join(dest, 'REQUESTS.md'), 'utf8'), 'second complete list');
});
