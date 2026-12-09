// The PC's applier (ops/requests-apply.mjs) on temporary copies of an invented list: what it writes, how it survives a
// hand edit at the worst moment, what it reports, what it acknowledges. Never the real list, server or events log.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { logTitle, run, sshRemote, writeDecisions } from '../ops/requests-apply.mjs';
import { requestDecisions } from './request-decisions.mjs';
import { applyDecisions, parseRequests } from './requests.mjs';

const LIST = `# Kiln request list

One line per request.

## Waiting for the owner
- 12-02 Pebble (#suggestions 1000000000000000001): **shared progression between players** like another mod.
- **[OWNER CALL] kiln#44 bisdot: standalone command browser** (comment 2026-11-30 5:04 am EST): a window of commands.
- **[OWNER OK 12-02 · lane chat-offline]** **Better chat**: offline chat too.
- **[NEW, owner picks]** **${'A very long request title that goes on and on '.repeat(5)}** (Quill, Nexus 438 123456790).

## 12-03 9:12 am: Hadley (#mod-requests 1000000000000000009): Spark Altar visit tracker
- His words.
`;
const AT = Date.parse('2026-12-03T20:40:00Z'); // 3:40 pm Eastern
const NOW = Date.parse('2026-12-03T20:41:07Z');
const parsedList = parseRequests(LIST, { modified: NOW }).entries;
const id = (needle) => (parsedList.find((e) => e.text.includes(needle)) || assert.fail(`no entry ${needle}`)).id;
const ids = { pebble: id('12-02 Pebble'), kiln: id('kiln#44 bisdot'), Spark: id('Spark Altar'), A: id('A very long'), Better: id('Better chat') };

const fixture = (t, text = LIST) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'requests-apply-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'REQUESTS.md'), events = path.join(dir, 'triage', 'events.log'), stateFile = path.join(dir, 'state', 'requests-apply.json');
  writeFileSync(file, text);
  mkdirSync(path.dirname(events));
  writeFileSync(events, '2026-12-03T18:55:42Z SWEEP due\n');
  return { dir, file, events, stateFile };
};
/** A stand-in for the HQ server: hands out `decisions` once, records what it hears. */
const fakeRemote = (decisions) => {
  const calls = { pending: 0, ack: [], fail: [] };
  let queue = [...decisions];
  return {
    calls,
    pending: () => { calls.pending++; const out = queue; queue = []; return out; },
    ack: (seqs) => { calls.ack.push(seqs); return { acked: seqs, refused: [] }; },
    fail: (seq, reason) => { calls.fail.push([seq, reason]); return { failed: true, state: 'failed' }; },
  };
};
const quiet = { log() {}, warn() {} };
const eventLines = (events) => readFileSync(events, 'utf8').split('\n').filter(Boolean).slice(1);

test('a run writes each decision into its entry, tells the support session, syncs, and acknowledges only what it wrote', async (t) => {
  const f = fixture(t);
  const remote = fakeRemote([
    { seq: 11, card: ids.pebble, decision: 'approve', at: AT, title: 'shared progression between players' },
    { seq: 12, card: ids.kiln, decision: 'later', at: AT, title: 'kiln#44' },
    { seq: 13, card: ids.Spark, decision: 'decline', at: AT, title: 'Spark Altar visit tracker' },
    { seq: 14, card: ids.A, decision: 'approve', at: AT, title: 'long' },
    { seq: 15, card: 'ZZZZZZZZZZ', decision: 'approve', at: AT, title: 'Gone from the list' },
    { seq: 16, card: ids.Better, decision: 'decline', at: AT, title: 'Better chat' },
    { seq: 17, card: 'not an id', decision: 'approve', at: AT },
  ]);
  let synced = 0;
  const warnings = [];
  const out = await run({ ...f, remote, sync: () => { synced++; }, now: () => NOW, log() {}, warn: (w) => warnings.push(w) });
  assert.deepEqual(out, { applied: 4, failed: 2, acked: 4 });
  const text = readFileSync(f.file, 'utf8');
  assert.match(text, /^- \*\*\[OWNER GO via HQ 12-03 3:40 pm\]\*\* 12-02 Pebble /m);
  assert.match(text, /^- \*\*\[LATER via HQ 12-03 3:40 pm\]\*\* \*\*kiln#44 bisdot: standalone command browser\*\* \(comment/m);
  assert.match(text, /^## \[DECLINED via HQ 12-03 3:40 pm\] 12-03 9:12 am: Hadley/m);
  assert.match(text, /^- \*\*\[OWNER GO via HQ 12-03 3:40 pm\]\*\* \*\*A very long/m);
  assert.match(text, /^- \*\*\[OWNER OK 12-02 · lane chat-offline\]\*\* \*\*Better chat\*\*/m, 'a picked entry is left alone');
  assert.equal(text.split('\n').length, LIST.split('\n').length);
  const lines = eventLines(f.events);
  assert.deepEqual(lines.slice(0, 4), [
    '2026-12-03T20:41:07Z HQ DECISION approve: shared progression between players',
    '2026-12-03T20:41:07Z HQ DECISION later: kiln#44 bisdot: standalone command browser',
    '2026-12-03T20:41:07Z HQ DECISION decline: Spark Altar visit tracker',
    `2026-12-03T20:41:07Z HQ DECISION approve: ${logTitle(parsedList.find((e) => e.id === ids.A).title)}`,
  ]);
  assert.ok(lines[3].length <= '2026-12-03T20:41:07Z HQ DECISION approve: '.length + 120); assert.ok(lines[3].endsWith('…'));
  assert.deepEqual(lines.slice(4), [
    '2026-12-03T20:41:07Z HQ DECISION NOT WRITTEN approve: Gone from the list (its entry is not in REQUESTS.md any more)',
    '2026-12-03T20:41:07Z HQ DECISION NOT WRITTEN decline: Better chat (the entry was decided in the file meanwhile)',
  ]);
  assert.equal(synced, 1);
  assert.deepEqual(remote.calls.ack, [[11, 12, 13, 14]]);
  assert.deepEqual(remote.calls.fail, [[15, 'not-found'], [16, 'not-open']]);
  assert.ok(warnings.some((w) => /does not understand/.test(w)));
  assert.deepEqual(JSON.parse(readFileSync(f.stateFile, 'utf8')), { written: {} });
  assert.deepEqual(readdirSync(path.dirname(f.file)).filter((n) => n.includes('.tmp')), [], 'no temporary file left');
  // nothing waiting: nothing happens
  const idle = await run({ ...f, remote: fakeRemote([]), sync: () => assert.fail('no sync'), now: () => NOW, ...quiet });
  assert.deepEqual(idle, { applied: 0, failed: 0, acked: 0 });
  assert.equal(eventLines(f.events).length, 6);
});

test('a hand edit between the read and the rename is kept: the run starts over from the edited file', async (t) => {
  const f = fixture(t);
  let edits = 0;
  const handEdit = () => {
    edits++;
    writeFileSync(f.file, readFileSync(f.file, 'utf8').replace('- His words.', '- His words.\n- NOTE 12-03: asked again.')
      .replace('## Waiting for the owner\n', '## Waiting for the owner\n- 12-03 Moss (#general 1000000000000000010): **a brand new request**.\n'));
  };
  const remote = fakeRemote([{ seq: 21, card: ids.pebble, decision: 'approve', at: AT, title: 'x' }]);
  await run({ ...f, remote, sync() {}, now: () => NOW, ...quiet, write: { beforeRename: (attempt) => { if (attempt === 1) handEdit(); }, pause: async () => {} } });
  assert.equal(edits, 1);
  const text = readFileSync(f.file, 'utf8');
  assert.match(text, /^- \*\*\[OWNER GO via HQ 12-03 3:40 pm\]\*\* 12-02 Pebble .*like another mod\.$/m, 'the decision');
  assert.match(text, /^- 12-03 Moss .*a brand new request/m, 'and the edit, both');
  assert.match(text, /- NOTE 12-03: asked again\./);
  assert.deepEqual(remote.calls.ack, [[21]]);
  assert.deepEqual(readdirSync(path.dirname(f.file)).filter((n) => n.includes('.tmp')), []);
});

test('a list that keeps changing is never overwritten; the decisions stay with HQ for the next run', async (t) => {
  const f = fixture(t);
  let n = 0;
  const remote = fakeRemote([{ seq: 31, card: ids.kiln, decision: 'approve', at: AT, title: 'x' }]);
  await assert.rejects(run({ ...f, remote, sync: () => assert.fail('no sync'), now: () => NOW, ...quiet,
    write: { beforeRename: () => writeFileSync(f.file, `${LIST}\n<!-- edit ${++n} -->\n`), pause: async () => {} } }), /kept changing/);
  assert.equal(n, 5);
  assert.equal(readFileSync(f.file, 'utf8'), `${LIST}\n<!-- edit 5 -->\n`, 'the last hand edit, untouched');
  assert.deepEqual(remote.calls.ack, []); assert.deepEqual(remote.calls.fail, []);
  assert.equal(eventLines(f.events).length, 0);
  assert.deepEqual(readdirSync(path.dirname(f.file)).filter((n) => n.includes('.tmp')), []);
  // a list that isn't UTF-8 text is not touched at all
  const bytes = Buffer.concat([Buffer.from(LIST), Buffer.from([0xff, 0xfe, 0x0a])]);
  writeFileSync(f.file, bytes);
  await assert.rejects(writeDecisions(f.file, [{ seq: 32, card: ids.kiln, decision: 'approve', at: AT }]), /not UTF-8/);
  assert.ok(readFileSync(f.file).equals(bytes));
});

test('written but not acknowledged (server out of reach): acknowledged next run, never written or announced twice', async (t) => {
  const f = fixture(t);
  const remote = fakeRemote([{ seq: 41, card: ids.kiln, decision: 'decline', at: AT, title: 'x' }]);
  let down = true;
  const ack = remote.ack;
  remote.ack = (seqs) => { if (down) throw new Error('loothing-vps: exit 255'); return ack(seqs); };
  await assert.rejects(run({ ...f, remote, sync() {}, now: () => NOW, ...quiet }), /exit 255/);
  const written = readFileSync(f.file, 'utf8');
  assert.match(written, /DECLINED via HQ 12-03 3:40 pm/);
  assert.equal(eventLines(f.events).length, 1);
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(f.stateFile, 'utf8')).written), ['41']);
  // still out of reach: nothing new is taken
  const pending = remote.calls.pending;
  await assert.rejects(run({ ...f, remote, sync() {}, now: () => NOW, ...quiet }), /exit 255/);
  assert.equal(remote.calls.pending, pending);
  // the lease ran out and it was handed out again before the PC could acknowledge it: not written twice
  down = false;
  remote.ack = (seqs) => { remote.calls.ack.push(seqs); return { acked: [], refused: [] }; };
  remote.pending = () => [{ seq: 41, card: ids.kiln, decision: 'decline', at: AT, title: 'x' }];
  assert.deepEqual(await run({ ...f, remote, sync: () => assert.fail('nothing new to sync'), now: () => NOW, ...quiet }), { applied: 0, failed: 0, acked: 0 });
  // next run: the server is back
  remote.ack = ack;
  remote.calls.ack.length = 0;
  remote.pending = () => [];
  const out = await run({ ...f, remote, sync: () => assert.fail('nothing new to sync'), now: () => NOW, ...quiet });
  assert.deepEqual(out, { applied: 0, failed: 0, acked: 1 });
  assert.equal(readFileSync(f.file, 'utf8'), written);
  assert.equal(eventLines(f.events).length, 1, 'announced once');
  assert.deepEqual(remote.calls.ack, [[41]]);
});

test('a run that stopped after writing (before it could note it) finds its tag, announces once and acknowledges', async (t) => {
  const f = fixture(t);
  const d = { seq: 51, card: ids.Spark, decision: 'approve', at: AT, title: 'x' };
  writeFileSync(f.file, applyDecisions(LIST, [d], { modified: NOW }).text);
  const before = readFileSync(f.file, 'utf8');
  const remote = fakeRemote([d]);
  const out = await run({ ...f, remote, sync: () => assert.fail('nothing written'), now: () => NOW, ...quiet });
  assert.deepEqual(out, { applied: 1, failed: 0, acked: 1 });
  assert.equal(readFileSync(f.file, 'utf8'), before);
  assert.deepEqual(eventLines(f.events), ['2026-12-03T20:41:07Z HQ DECISION approve: Spark Altar visit tracker']);
  // and the events log missing: the decision is written and noted, announced on the next run
  const g = fixture(t);
  rmSync(path.dirname(g.events), { recursive: true });
  const remote2 = fakeRemote([{ ...d, seq: 52 }]);
  await assert.rejects(run({ ...g, remote: remote2, sync() {}, now: () => NOW, ...quiet }), /ENOENT/);
  assert.match(readFileSync(g.file, 'utf8'), /OWNER GO via HQ/);
  assert.deepEqual(remote2.calls.ack, []);
  mkdirSync(path.dirname(g.events));
  writeFileSync(g.events, 'first\n');
  await run({ ...g, remote: remote2, sync() {}, now: () => NOW, ...quiet });
  assert.deepEqual(eventLines(g.events), ['2026-12-03T20:41:07Z HQ DECISION approve: Spark Altar visit tracker']);
  assert.deepEqual(remote2.calls.ack, [[52]]);
});

test('end to end: the CLI over a stand-in ssh runs the server CLI on a database, writes the list and acknowledges', (t) => {
  const f = fixture(t);
  const bin = path.join(f.dir, 'bin'), db = path.join(f.dir, 'gallery.db'), synced = path.join(f.dir, 'synced');
  mkdirSync(bin);
  const store = requestDecisions({ db: new DatabaseSync(db), now: () => AT });
  store.decide({ card: ids.kiln, title: 'kiln#44 bisdot: standalone command browser', decision: 'approve', email: 'owner@example.edu' });
  store.decide({ card: 'ZZZZZZZZZZ', title: 'Gone', decision: 'decline', email: 'owner@example.edu' });
  const repo = path.resolve('.');
  // ssh <options> <host> "<command>": only the decisions CLI, run here on the test database
  writeFileSync(path.join(bin, 'ssh'), `#!${process.execPath}
const { appendFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2), command = args.at(-1);
appendFileSync(${JSON.stringify(path.join(f.dir, 'ssh.log'))}, JSON.stringify(args) + '\\n');
const m = /^docker exec glaze-gallery node request-decisions\\.mjs((?: [\\w-]+)+)$/.exec(command);
if (!m || args.at(-2) !== 'hq-test-host' || !args.includes('BatchMode=yes')) process.exit(255);
const r = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', ${JSON.stringify(path.join(repo, 'server/request-decisions.mjs'))}, ...m[1].trim().split(' ')],
  { env: { PATH: process.env.PATH, DB: ${JSON.stringify(db)} }, stdio: 'inherit' });
process.exit(r.status ?? 1);
`, { mode: 0o755 });
  writeFileSync(path.join(bin, 'sync'), `#!/bin/sh\necho "$KILN_REQUESTS_FILE" >> ${JSON.stringify(synced)}\n`, { mode: 0o755 });
  const env = { PATH: `${bin}:${process.env.PATH}`, HOME: f.dir, XDG_STATE_HOME: path.join(f.dir, 'xdg'), KILN_REQUESTS_FILE: f.file, KILN_REQUESTS_EVENTS: f.events,
    KILN_REQUESTS_HOST: 'hq-test-host', KILN_REQUESTS_SYNC: path.join(bin, 'sync') };
  const r = spawnSync(process.execPath, ['ops/requests-apply.mjs'], { encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /wrote 1 decision into/);
  assert.match(r.stderr, /decision \d+ \(decline: Gone\) not written: its entry is not in REQUESTS\.md any more/);
  assert.match(readFileSync(f.file, 'utf8'), /^- \*\*\[OWNER GO via HQ 12-03 3:40 pm\]\*\* \*\*kiln#44 bisdot/m);
  assert.deepEqual(eventLines(f.events).map((l) => l.replace(/^\S+ /, '')), ['HQ DECISION approve: kiln#44 bisdot: standalone command browser',
    'HQ DECISION NOT WRITTEN decline: Gone (its entry is not in REQUESTS.md any more)']);
  assert.equal(readFileSync(synced, 'utf8'), `${f.file}\n`);
  const rows = new DatabaseSync(db).prepare('SELECT card, applied IS NOT NULL applied, failed IS NOT NULL failed, failure FROM request_decisions ORDER BY seq').all();
  assert.deepEqual(rows.map((x) => ({ ...x })), [{ card: ids.kiln, applied: 1, failed: 0, failure: '' }, { card: 'ZZZZZZZZZZ', applied: 0, failed: 1, failure: 'not-found' }]);
  const calls = readFileSync(path.join(f.dir, 'ssh.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l).at(-1));
  assert.deepEqual(calls.map((c) => c.replace(/\d+/g, 'N')), ['docker exec glaze-gallery node request-decisions.mjs --pending',
    'docker exec glaze-gallery node request-decisions.mjs --fail N not-found', 'docker exec glaze-gallery node request-decisions.mjs --ack N']);
  // a second run has nothing to do and leaves no lock behind
  const again = spawnSync(process.execPath, ['ops/requests-apply.mjs'], { encoding: 'utf8', env });
  assert.equal(again.status, 0, again.stderr); assert.equal(again.stdout, '');
  assert.ok(!existsSync(path.join(f.dir, 'xdg', 'frostdev-hq', 'requests-apply.lock')));
  // another copy of the list is never synced over HQ's unless a sync is named
  const { KILN_REQUESTS_SYNC, ...noSync } = env;
  store.decide({ card: ids.Spark, title: 'Spark', decision: 'later', email: 'owner@example.edu' });
  const third = spawnSync(process.execPath, ['ops/requests-apply.mjs'], { encoding: 'utf8', env: noSync });
  assert.equal(third.status, 0, third.stderr); assert.match(third.stdout, /is not the real list; not syncing it/);
  assert.equal(readFileSync(synced, 'utf8'), `${f.file}\n`);
  // the server out of reach: a failed run, nothing touched
  const before = readFileSync(f.file, 'utf8');
  const down = spawnSync(process.execPath, ['ops/requests-apply.mjs'], { encoding: 'utf8', env: { ...env, KILN_REQUESTS_HOST: 'elsewhere' } });
  assert.equal(down.status, 1); assert.match(down.stderr, /elsewhere: exit 255/);
  assert.equal(readFileSync(f.file, 'utf8'), before);
  assert.equal(spawnSync(process.execPath, ['ops/requests-apply.mjs', '--bogus'], { encoding: 'utf8', env }).status, 2);
});

test('the units run it every minute from the installed copy; ssh is BatchMode and carries only numbers and fixed words', () => {
  const service = readFileSync('ops/frostdev-requests-apply.service', 'utf8'), timer = readFileSync('ops/frostdev-requests-apply.timer', 'utf8');
  assert.match(service, /^ExecStart=\/usr\/bin\/env node %h\/\.local\/share\/frostdev-hq\/requests-apply\.mjs$/m);
  assert.match(service, /^Type=oneshot$/m);
  assert.match(timer, /^OnUnitActiveSec=1min$/m); assert.match(timer, /^Unit=frostdev-requests-apply\.service$/m);
  const remote = sshRemote('hq-test-host');
  assert.throws(() => remote.ack([1, '2; rm -rf /']), /bad decision number/);
  assert.throws(() => remote.fail(1, 'because; reboot'), /bad reason/);
  assert.equal(logTitle('a\nb\u2028c\td'), 'a b c d');
  assert.equal(logTitle('x'.repeat(200)).length, 120);
});

test('a custom note: kept by a database from before notes, written in front of its entry as an OWNER NOTE tag that sets no status, and told with its words', async (t) => {
  const f = fixture(t);
  const db = new DatabaseSync(path.join(f.dir, 'gallery.db'));
  t.after(() => db.close());
  // the table as the first release made it (the live one), with a decision already applied
  db.exec(`CREATE TABLE request_decisions (seq INTEGER PRIMARY KEY, card TEXT NOT NULL, title TEXT NOT NULL, decision TEXT NOT NULL, at INTEGER NOT NULL,
      email TEXT NOT NULL, applied INTEGER, claimed INTEGER, undone INTEGER, failed INTEGER, failure TEXT NOT NULL DEFAULT '');
    CREATE UNIQUE INDEX request_decisions_open ON request_decisions (card) WHERE applied IS NULL AND undone IS NULL AND failed IS NULL;
    INSERT INTO request_decisions (card, title, decision, at, email, applied) VALUES ('${ids.Better}', 'Better chat', 'approve', ${AT}, 'owner@example.edu', ${AT});`);
  let clock = AT;
  const store = requestDecisions({ db, now: () => clock });
  const remote = { pending: () => store.claim(), ack: (s) => store.ack(s), fail: (s, r) => store.fail(s, r) };
  const decide = (card, decision, note) => store.decide({ card, title: 'x', decision, email: 'owner@example.edu', ...(note !== undefined && { note }) });
  assert.equal(decide(ids.kiln, 'custom', ' approve but for 32.17 ] **merge** [with] kiln#163\r\nask X first\u0007‮ ').value.note,
    'approve but for 32.17 ] **merge** [with] kiln#163 ask X first', 'one line, no control characters, trimmed');
  assert.equal(decide(ids.Spark, 'custom', 'later, maybe: DECLINED?').value.state, 'waiting');
  for (const bad of [undefined, '', ' \n\t ', 'x'.repeat(501)]) assert.equal(decide(ids.pebble, 'custom', bad).status, 400, String(bad));
  assert.equal(decide(ids.pebble, 'approve', 'stray').status, 400, 'only custom carries a note');

  assert.deepEqual(await run({ ...f, remote, sync() {}, now: () => NOW, ...quiet }), { applied: 2, failed: 0, acked: 2 });
  let text = readFileSync(f.file, 'utf8');
  // ] [ and * can't end the tag or the bold run: ( ) and ∗
  assert.match(text, /^- \*\*\[OWNER NOTE via HQ 12-03 3:40 pm: approve but for 32\.17 \) ∗∗merge∗∗ \(with\) kiln#163 ask X first\]\*\* \*\*\[OWNER CALL\] kiln#44 bisdot/m);
  assert.match(text, /^## \[OWNER NOTE via HQ 12-03 3:40 pm: later, maybe: DECLINED\?\] 12-03 9:12 am: Hadley/m);
  assert.equal(text.split('\n').length, LIST.split('\n').length);
  const card = (list, key) => parseRequests(list, { modified: NOW }).entries.find((e) => e.id === ids[key]);
  assert.deepEqual(['kiln', 'Spark'].map((k) => [card(text, k).status, card(text, k).decidable, card(text, k).later]), [['waiting', true, false], ['waiting', true, false]],
    'the same cards, still waiting: a note decides nothing, whatever it says');
  assert.deepEqual(eventLines(f.events), [
    '2026-12-03T20:41:07Z HQ DECISION custom: kiln#44 bisdot: standalone command browser :: approve but for 32.17 ] **merge** [with] kiln#163 ask X first',
    '2026-12-03T20:41:07Z HQ DECISION custom: Spark Altar visit tracker :: later, maybe: DECLINED?',
  ]);

  // a decision afterwards is written as before, and the note stays
  clock += 60e3;
  assert.equal(decide(ids.kiln, 'approve').value.state, 'waiting');
  assert.deepEqual(await run({ ...f, remote, sync() {}, now: () => NOW, ...quiet }), { applied: 1, failed: 0, acked: 1 });
  text = readFileSync(f.file, 'utf8');
  assert.match(text, /^- \*\*\[OWNER GO via HQ 12-03 3:41 pm\]\*\* \*\*\[OWNER NOTE via HQ 12-03 3:40 pm: approve but for 32\.17 [^\]]*\]\*\* \*\*kiln#44 bisdot/m);
  assert.equal(card(text, 'kiln').status, 'picked');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM request_decisions WHERE applied IS NOT NULL').get().n, 4);
});

test('run() applies HQ decisions cleanly on NEW, QUEUED owner picks, IDEA, OWNER PICKS, LATER, and PARKED entries and refuses RELEASED / IN PROGRESS', async (t) => {
  const modernList = `# Kiln request list

## [NEW · 12-09 4:00 AM ET · GitHub frostdev-ops/kiln#236 (tester)] Full skill-tree control
- Waiting on owner pick.

## [QUEUED · owner picks · 12-08 9:09 PM ET] Launcher GitHub update check
- Skips .kiln archive hashing.

## [IDEA 12-06 4:57 PM · Mod Alpha (Nexus 400) · owner picks] Cross-base linking
- Reach across bases.

## [OWNER PICKS · idea · after the pause] 12-04 ~10:15 pm: Fluid options
- Material behaviour patch first.

## [RELEASED 0.2.0-dev.32.30 · 12-09 2:55 AM ET] Wrapped tooltips
- Shipped.

## [IN PROGRESS · 12-09 11:34 AM ET · owner] Client-side equip
- Lane running.

## [PARKED by owner 12-07 ~1:55 pm: "no effort right now"] Slow startup pass
- Parked.

## Open bullets
- [LATER] 12-08 5:47 AM ET, Pebble: Secret stair placement issue.
`;
  const f = fixture(t, modernList);
  const dec9At = Date.parse('2026-12-09T17:10:00Z'); // 12:10 pm Eastern
  const dec9Now = Date.parse('2026-12-09T17:11:00Z');
  const entries = parseRequests(modernList, { modified: dec9Now }).entries;
  const cardId = (needle) => (entries.find((e) => e.text.includes(needle)) || assert.fail(`no ${needle}`)).id;
  const remote = fakeRemote([
    { seq: 101, card: cardId('Full skill-tree'), decision: 'approve', at: dec9At, title: 'Full skill-tree control' },
    { seq: 102, card: cardId('Launcher GitHub'), decision: 'later', at: dec9At, title: 'Launcher GitHub update check' },
    { seq: 103, card: cardId('Cross-base linking'), decision: 'decline', at: dec9At, title: 'Cross-base linking' },
    { seq: 104, card: cardId('Fluid options'), decision: 'custom', at: dec9At, note: 'do material behaviour first', title: 'Fluid options' },
    { seq: 105, card: cardId('Secret stair'), decision: 'approve', at: dec9At, title: 'Secret stair placement issue' },
    { seq: 106, card: cardId('Slow startup pass'), decision: 'decline', at: dec9At, title: 'Slow startup pass' },
    { seq: 107, card: cardId('Wrapped tooltips'), decision: 'approve', at: dec9At, title: 'Wrapped tooltips' },
    { seq: 108, card: cardId('Client-side equip'), decision: 'decline', at: dec9At, title: 'Client-side equip' },
  ]);
  let synced = 0;
  const out = await run({ ...f, remote, sync: () => { synced++; }, now: () => dec9Now, ...quiet });
  assert.deepEqual(out, { applied: 6, failed: 2, acked: 6 });
  assert.equal(synced, 1);
  assert.deepEqual(remote.calls.ack, [[101, 102, 103, 104, 105, 106]]);
  assert.deepEqual(remote.calls.fail, [[107, 'not-open'], [108, 'not-open']]);

  const written = readFileSync(f.file, 'utf8');
  assert.equal(written.split('\n').length, modernList.split('\n').length);
  assert.match(written, /^## \[OWNER GO via HQ 12-09 12:10 pm\] \[was: NEW · 12-09 4:00 AM ET · GitHub frostdev-ops\/kiln#236 \(tester\)\] Full skill-tree control$/m);
  assert.match(written, /^## \[LATER via HQ 12-09 12:10 pm\] \[was: QUEUED · owner picks · 12-08 9:09 PM ET\] Launcher GitHub update check$/m);
  assert.match(written, /^## \[DECLINED via HQ 12-09 12:10 pm\] \[was: IDEA 12-06 4:57 PM · Mod Alpha \(Nexus 400\) · owner picks\] Cross-base linking$/m);
  assert.match(written, /^## \[OWNER NOTE via HQ 12-09 12:10 pm: do material behaviour first\] \[OWNER PICKS · idea · after the pause\] 12-04 ~10:15 pm: Fluid options$/m);
  assert.match(written, /^- \*\*\[OWNER GO via HQ 12-09 12:10 pm\]\*\* 12-08 5:47 AM ET, Pebble: Secret stair placement issue\.$/m);
  assert.match(written, /^## \[DECLINED via HQ 12-09 12:10 pm\] \[was: PARKED by owner 12-07 ~1:55 pm: "no effort right now"\] Slow startup pass$/m);
  assert.match(written, /^## \[RELEASED 0\.2\.0-dev\.32\.30 · 12-09 2:55 AM ET\] Wrapped tooltips$/m, 'RELEASED card untouched');
  assert.match(written, /^## \[IN PROGRESS · 12-09 11:34 AM ET · owner\] Client-side equip$/m, 'IN PROGRESS card untouched');

  const reparsed = parseRequests(written, { modified: dec9Now }).entries;
  const byId = (needle) => reparsed.find((e) => e.id === cardId(needle)) || assert.fail(`lost id ${needle}`);
  assert.equal(byId('Full skill-tree').status, 'picked');
  assert.equal(byId('Launcher GitHub').status, 'declined');
  assert.equal(byId('Launcher GitHub').later, true);
  assert.equal(byId('Cross-base linking').status, 'declined');
  assert.equal(byId('Cross-base linking').later, false);
  assert.equal(byId('Fluid options').status, 'waiting');
  assert.equal(byId('Secret stair').status, 'picked');
  assert.equal(byId('Slow startup pass').status, 'declined');
  assert.equal(byId('Slow startup pass').later, false);
});
