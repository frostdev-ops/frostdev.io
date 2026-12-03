// The owner's decisions on Kiln's request list (server/request-decisions.mjs): the store HQ writes and the CLI the PC runs
// in the container over ssh. A temporary database only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { CARD_ID, CLAIM_LEASE, FAILED_SHOWN, FAILURES, OPEN_MAX, requestDecisions } from './request-decisions.mjs';

const fresh = (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'request-decisions-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'gallery.db');
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  t.after(() => db.close());
  let clock = Date.parse('2026-12-03T20:40:00Z');
  const store = requestDecisions({ db, now: () => clock });
  return { db, file, store, tick: (ms) => { clock += ms; return clock; }, now: () => clock };
};
const A = 'AAAAAAAAAA', B = 'BBBBBBBBBB-2', EMAIL = 'owner@example.edu';

test('card ids are what the parser makes, and nothing else', () => {
  for (const id of ['AAAAAAAAAA', 'a_b-C0123z', 'AAAAAAAAAA-2', 'AAAAAAAAAA-9999']) assert.ok(CARD_ID.test(id), id);
  for (const id of ['', 'AAAAAAAAA', 'AAAAAAAAAAA', 'AAAAAAAAAA-0', 'AAAAAAAAAA-10000', 'AAAAAAAAA/', 'AAAAAAAAA.', '../../etc/x', 'AAAAAAAAAA\n']) assert.ok(!CARD_ID.test(id), id);
});

test('decide, change, undo: one open decision per card, waiting until the PC takes it', (t) => {
  const { store, db, tick } = fresh(t);
  const first = store.decide({ card: A, title: 'First', decision: 'approve', email: EMAIL });
  assert.deepEqual(Object.keys(first.value).sort(), ['at', 'by', 'decision', 'seq', 'state']);
  assert.equal(first.value.state, 'waiting'); assert.equal(first.value.decision, 'approve');
  tick(1000);
  // changing your mind replaces it
  const second = store.decide({ card: A, title: 'First', decision: 'later', email: EMAIL });
  assert.equal(second.value.decision, 'later');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM request_decisions WHERE undone IS NOT NULL').get().n, 1);
  assert.deepEqual([...store.shown().keys()], [A]);
  assert.equal(store.shown().get(A).decision, 'later');
  assert.deepEqual(store.undo(A), { value: null });
  assert.equal(store.shown().size, 0);
  assert.equal(store.undo(A).status, 404, 'nothing left to undo');
  assert.equal(store.hasOpen(A), false);
  assert.equal(store.decide({ card: 'nope', title: '', decision: 'approve', email: EMAIL }).status, 400);
  assert.equal(store.decide({ card: A, title: '', decision: 'undo', email: EMAIL }).status, 400);
  // the database refuses a second open decision for a card even if code didn't
  store.decide({ card: B, title: 'B', decision: 'decline', email: EMAIL });
  assert.throws(() => db.prepare("INSERT INTO request_decisions (card, title, decision, at, email) VALUES (?, '', 'approve', 1, '')").run(B), /UNIQUE/);
});

test('the PC takes, writes and acknowledges; a taken decision cannot be undone or changed; leases run out', (t) => {
  const { store, tick } = fresh(t);
  store.decide({ card: A, title: 'Alpha', decision: 'approve', email: EMAIL });
  store.decide({ card: B, title: 'Beta', decision: 'decline', email: EMAIL });
  const taken = store.claim();
  assert.deepEqual(taken.map((d) => [d.card, d.decision, d.title]), [[A, 'approve', 'Alpha'], [B, 'decline', 'Beta']]);
  assert.ok(taken.every((d) => !('email' in d)), 'the PC gets no email address');
  assert.deepEqual(store.claim(), [], 'taken once');
  assert.equal(store.shown().get(A).state, 'writing');
  assert.equal(store.undo(A).status, 409);
  assert.equal(store.decide({ card: A, title: 'Alpha', decision: 'later', email: EMAIL }).status, 409);
  tick(CLAIM_LEASE + 1);
  assert.deepEqual(store.claim().map((d) => d.card), [A, B], 'handed out again after the lease');
  assert.equal(store.undo(A).status, 409, 'still not undoable: the PC may have written it');
  assert.deepEqual(store.ack([taken[0].seq, 999]), { acked: [taken[0].seq], refused: [{ seq: 999, state: 'unknown' }] });
  assert.deepEqual(store.ack([taken[0].seq]), { acked: [taken[0].seq], refused: [] }, 'acknowledging twice is fine');
  assert.equal(store.shown().has(A), false, 'applied: the file says it now');
  // the PC couldn't place B: shown for a day with why, then gone; the card can be decided again
  assert.deepEqual(store.fail(taken[1].seq, 'not-found'), { failed: true, state: 'failed' });
  assert.deepEqual(store.fail(taken[1].seq, 'not-found'), { failed: false, state: 'failed' });
  assert.deepEqual(store.ack([taken[1].seq]), { acked: [], refused: [{ seq: taken[1].seq, state: 'failed' }] });
  assert.equal(store.fail(1, 'made-up').failed, false);
  assert.deepEqual(store.shown().get(B), { seq: taken[1].seq, decision: 'decline', at: taken[1].at, by: EMAIL, state: 'failed', failure: FAILURES['not-found'], title: 'Beta' });
  const again = store.decide({ card: B, title: 'Beta', decision: 'approve', email: EMAIL });
  assert.equal(store.shown().get(B).state, 'waiting');
  // undoing that does not bring the old failure back
  store.undo(B);
  assert.equal(store.shown().has(B), false);
  assert.ok(again.value.seq > taken[1].seq);
  const c = 'CCCCCCCCCC';
  store.decide({ card: c, title: 'Gamma', decision: 'approve', email: EMAIL });
  store.fail(store.claim()[0].seq, 'not-open');
  assert.equal(store.shown().get(c).state, 'failed');
  tick(FAILED_SHOWN + 1);
  assert.equal(store.shown().has(c), false);
  // an undone decision (never taken) can't be acknowledged: the PC hears so
  const delta = store.decide({ card: 'DDDDDDDDDD', title: 'Delta', decision: 'later', email: EMAIL }).value;
  store.undo('DDDDDDDDDD');
  assert.deepEqual(store.ack([delta.seq]), { acked: [], refused: [{ seq: delta.seq, state: 'undone' }] });
});

test('open decisions are capped', (t) => {
  const { store } = fresh(t);
  for (let i = 0; i < OPEN_MAX; i++) assert.ok(store.decide({ card: `card${String(i).padStart(6, '0')}`, title: '', decision: 'later', email: EMAIL }).value);
  assert.equal(store.decide({ card: 'ZZZZZZZZZZ', title: '', decision: 'approve', email: EMAIL }).status, 429);
  // changing one that is already open is still fine
  assert.ok(store.decide({ card: 'card000000', title: '', decision: 'approve', email: EMAIL }).value);
});

test('the CLI: --pending takes and prints JSON, --ack and --fail answer in JSON; anything else is refused', (t) => {
  const { store, file } = fresh(t);
  const cli = (...args) => spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/request-decisions.mjs', ...args],
    { encoding: 'utf8', env: { PATH: process.env.PATH, DB: file, SECRET_SHOULD_NOT_PRINT: 'hunter2' } });
  const none = cli('--pending');
  assert.equal(none.status, 0, none.stderr); assert.deepEqual(JSON.parse(none.stdout), { decisions: [] });
  store.decide({ card: A, title: 'Alpha <b>', decision: 'approve', email: EMAIL });
  const got = cli('--pending');
  const { decisions } = JSON.parse(got.stdout);
  assert.deepEqual(decisions.map((d) => [d.card, d.decision, d.title]), [[A, 'approve', 'Alpha <b>']]);
  assert.ok(!got.stdout.includes(EMAIL) && !got.stdout.includes('hunter2'));
  assert.equal(JSON.parse(cli('--pending').stdout).decisions.length, 0, 'taken');
  assert.deepEqual(JSON.parse(cli('--ack', String(decisions[0].seq), '77').stdout), { acked: [decisions[0].seq], refused: [{ seq: 77, state: 'unknown' }] });
  store.decide({ card: B, title: 'Beta', decision: 'later', email: EMAIL });
  const [beta] = JSON.parse(cli('--pending').stdout).decisions;
  assert.deepEqual(JSON.parse(cli('--fail', String(beta.seq), 'not-found').stdout), { failed: true, state: 'failed' });
  for (const args of [[], ['--list'], ['--pending', 'x'], ['--ack'], ['--ack', '1;rm'], ['--ack', '-1'], ['--ack', '1.5'], ['--fail', '1'], ['--fail', '1', 'because'], ['--fail', 'x', 'not-found']]) {
    const r = cli(...args);
    assert.equal(r.status, 2, args.join(' ')); assert.equal(r.stdout, '');
  }
});
