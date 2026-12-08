import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import vm from 'node:vm';
import { Worker } from 'node:worker_threads';
import { runnerSchema, runnerService, runnerEnv, memberId, branchRef, validateKey } from './hq-runner.mjs';
import { hetzner, FIREWALL_RULES, ensureFirewall } from './hetzner.mjs';
import { gallery } from './gallery.mjs';
import { ROUTES, sectionFor, shellFor } from './hq-access.mjs';

const MEMBER = 'collaborator@example.org', OTHER = 'other@example.org', ORIGIN = 'https://frostdev.io';
const HCLOUD = 'fake-provider-credential-not-for-output';
const part = (b) => { const p = Buffer.alloc(4); p.writeUInt32BE(b.length); return Buffer.concat([p, b]); };
const KEY = 'ssh-ed25519 ' + Buffer.concat([part(Buffer.from('ssh-ed25519')), part(Buffer.alloc(32, 1))]).toString('base64');
class Cloud {
  calls = []; servers = []; seq = 10; firewall = null; error = false; timeoutCreate = false; refuseCreate = false; delayedDelete = false;
  fetch = async (url, init) => {
    const u = new URL(url), p = u.pathname.replace('/v1', ''), b = init.body ? JSON.parse(init.body) : undefined;
    assert.equal(u.origin, 'https://api.hetzner.cloud');
    assert.equal(init.headers.authorization, `Bearer ${HCLOUD}`);
    this.calls.push({ method: init.method, path: p, query: u.searchParams, body: b });
    if (this.error) throw new Error(`${HCLOUD}: provider error containing credentials`);
    let data;
    if (p === '/servers' && init.method === 'GET') data = { servers: this.servers, meta: { pagination: { next_page: null } } };
    else if (p === '/images') data = { images: [{ id: 5, created: '2026-12-01T00:00:00Z', type: 'snapshot', architecture: 'x86' }] };
    else if (p === '/server_types') data = { server_types: [{ id: 7, name: 'cpx41', architecture: 'x86' }, { id: 8, name: 'cax41', architecture: 'arm' }] };
    else if (p === '/firewalls' && init.method === 'GET') data = { firewalls: this.firewall ? [this.firewall] : [] };
    else if (p === '/firewalls' && init.method === 'POST') { this.firewall = { id: 9, ...b }; data = { firewall: this.firewall }; }
    else if (p === '/firewalls/9/actions/set_rules') { this.firewall.rules = b.rules; data = { actions: [] }; }
    else if (p === '/servers' && init.method === 'POST' && this.refuseCreate) return Response.json({ error: { code: 'resource_limit_exceeded', message: HCLOUD } }, { status: 403 });
    else if (p === '/servers' && init.method === 'POST') {
      const s = { id: ++this.seq, ...b, created: new Date(this.time).toISOString(), status: 'running', public_net: { ipv4: { ip: '192.0.2.1' } } };
      this.servers.push(s); if (this.timeoutCreate) throw new Error(HCLOUD); data = { server: s };
    } else if (/^\/servers\/\d+$/.test(p) && init.method === 'DELETE') {
      if (!this.delayedDelete) this.servers = this.servers.filter((s) => String(s.id) !== p.split('/')[2]);
      data = { action: { id: 100, status: 'running' } };
    } else throw new Error(`Unexpected fake API call ${init.method} ${p}`);
    return Response.json(data);
  };
}
function fixture(t, over = {}) {
  const db = new DatabaseSync(':memory:'); t.after(() => db.close());
  const cloud = new Cloud(), logs = [];
  let time = Date.parse('2026-12-07T12:00:00Z'), members = `${MEMBER}=runner;${OTHER}=runner`;
  cloud.time = time;
  const config = { ...runnerEnv({}), token: HCLOUD, hourly: '1', ...over };
  const service = runnerService({ db, now: () => time, config, fetcher: cloud.fetch, members: () => members, log: (s) => logs.push(s) });
  const call = (sub, method = 'GET', body, email = MEMBER, extra = {}) => service.handle({ method, headers: { origin: ORIGIN, 'x-csrf-token': 'csrf' } }, {}, sub,
    { email, csrf: 'csrf', who: { role: 'member' }, ...extra }, { siteOrigin: ORIGIN, readJson: async () => body,
      reply: (_r, code, body) => ({ code, body }) });
  const key = async (email = MEMBER) => { assert.equal((await call('/key', 'PUT', { publicKey: KEY }, email)).code, 200); };
  return { db, cloud, service, config, logs, call, key, advance: (sec) => { time += sec * 1000; cloud.time = time; },
    at: (iso) => { time = Date.parse(iso); cloud.time = time; }, members: (value) => { members = value; },
    audits: () => db.prepare("SELECT * FROM admin_audit WHERE kind='runner'").all() };
}

test('gallery and reaper can migrate the same legacy runner token schema concurrently', async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'runner-schema-')), file = path.join(dir, 'g.db');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db = new DatabaseSync(file);
  try {
    runnerSchema(db);
    db.exec('ALTER TABLE runner_tokens DROP COLUMN github_alias');
    db.prepare('INSERT INTO runner_tokens VALUES (?, ?, ?, ?, ?)').run('legacy', memberId(MEMBER), MEMBER, 'fake-hash', 1);
  } finally { db.close(); }
  const barrier = new SharedArrayBuffer(4);
  const source = new URL('data:text/javascript,' + encodeURIComponent(`
    import { DatabaseSync } from 'node:sqlite';
    import { parentPort, workerData } from 'node:worker_threads';
    const { runnerSchema } = await import(workerData.module);
    const db = new DatabaseSync(workerData.file), barrier = new Int32Array(workerData.barrier);
    db.exec('PRAGMA busy_timeout=5000');
    // Pause the first missing-column observation so another connection can observe it too, unless the schema
    // check is already protected by a write transaction (in which case this bounded wait simply expires).
    const prepare = db.prepare.bind(db);
    db.prepare = (query) => {
      const statement = prepare(query);
      if (query === 'PRAGMA table_info(runner_tokens)') {
        const all = statement.all.bind(statement);
        statement.all = () => {
          const rows = all();
          if (!rows.some(({ name }) => name === 'github_alias')) {
            const seen = Atomics.add(barrier, 0, 1);
            Atomics.notify(barrier, 0);
            if (!seen) Atomics.wait(barrier, 0, 1, 1000);
          }
          return rows;
        };
      }
      return statement;
    };
    try { runnerSchema(db); parentPort.postMessage('ok'); }
    catch (error) { parentPort.postMessage(error.message); }
    finally { db.close(); }
  `));
  const results = await Promise.all([0, 1].map(() => new Promise((resolve, reject) => {
    const worker = new Worker(source, { workerData: { file, barrier, module: new URL('./hq-runner.mjs', import.meta.url).href } });
    t.after(() => worker.terminate());
    let result;
    worker.once('message', (value) => { result = value; });
    worker.once('error', reject);
    worker.once('exit', (code) => code ? reject(new Error(`Migration worker exited ${code}`)) : resolve(result));
  })));
  assert.deepEqual(results, ['ok', 'ok']);
  const migrated = new DatabaseSync(file);
  try {
    runnerSchema(migrated); // repeated startup remains idempotent
    assert.deepEqual({ ...migrated.prepare('SELECT email, github_alias FROM runner_tokens').get() }, { email: MEMBER, github_alias: '' });
  } finally { migrated.close(); }
});

test('SSH public key validation checks wire type, sizes, trailing bytes, multiline and private keys', () => {
  assert.equal(validateKey(KEY + ' placeholder@example.org'), KEY);
  for (const text of ['not a key', 'ssh-ed25519 YQ==', KEY + '\n' + KEY, '-----BEGIN PRIVATE KEY-----', KEY.replace('ssh-ed25519', 'ssh-rsa')]) assert.throws(() => validateKey(text));
});
test('branch/PR values become refs, never shell or a user-supplied repo', () => {
  assert.equal(branchRef({}), 'refs/heads/main'); assert.equal(branchRef({ branch: 'dev/feature-1' }), 'refs/heads/dev/feature-1'); assert.equal(branchRef({ pr: 123 }), 'refs/pull/123/head');
  for (const b of [{ branch: '$(touch /tmp/x)' }, { branch: '-x' }, { branch: 'a..b' }, { branch: 'a/.hidden' }, { branch: 'a.lock' }, { pr: '4' }, { pr: 0 }, { branch: 'a', pr: 3 }, { repo: 'https://example.org' }]) assert.throws(() => branchRef(b));
});
test('create from snapshot sets non-email member/lease labels, exact firewall, user key, and ref data', async (t) => {
  const f = fixture(t); await f.key();
  const r = await f.call('/server', 'POST', { pr: 123 }); assert.equal(r.code, 201);
  const sent = f.cloud.calls.find((c) => c.method === 'POST' && c.path === '/servers').body;
  assert.equal(sent.labels['frostdev-runner'], '1'); assert.equal(sent.labels.member, memberId(MEMBER)); assert.ok(!JSON.stringify(sent).includes(MEMBER));
  assert.equal(Number(sent.labels.lease_until), f.cloud.time / 1000 + 8 * 3600);
  assert.deepEqual(f.cloud.firewall.rules, FIREWALL_RULES); assert.deepEqual(sent.firewalls, [{ firewall: 9 }]); assert.equal(sent.image, 5);
  const ci = JSON.parse(sent.user_data.slice('#cloud-config\n'.length));
  assert.equal(ci.ssh_pwauth, false); assert.equal(ci.disable_root, true); assert.deepEqual(ci.users[0].ssh_authorized_keys, [KEY]);
  assert.equal(ci.users[0].lock_passwd, true);
  const expiry = ci.runcmd.findIndex((cmd) => cmd[0] === 'chage');
  assert.ok(expiry >= 0, 'clear inherited password expiry without setting a password');
  assert.deepEqual(ci.runcmd[expiry], ['chage', '-d', '-1', '-M', '-1', '-I', '-1', '-E', '-1', 'runner']);
  assert.ok(expiry < ci.runcmd.findIndex((cmd) => cmd[0] === 'systemctl' && cmd[1] === 'restart' && cmd[2] === 'ssh'));
  assert.equal(JSON.parse(ci.write_files.find((f) => f.path.endsWith('runner-request.json')).content).ref, 'refs/pull/123/head');
  assert.ok(ci.runcmd.every(Array.isArray)); assert.ok(!sent.user_data.includes(HCLOUD));
});
test('status and delete are scoped to the actor; running seconds count and deletion persists daily ledger', async (t) => {
  const f = fixture(t); await f.key(); await f.service.create(MEMBER, {}); await f.key(OTHER); await f.service.create(OTHER, {});
  f.advance(3600);
  const s = await f.service.status(MEMBER); assert.equal(s.servers.length, 1); assert.equal(s.secondsLeftToday, 7 * 3600); assert.equal(s.monthSpendEur, 2);
  await f.service.remove(MEMBER); assert.equal(f.cloud.servers.length, 1); assert.equal(f.cloud.servers[0].labels.member, memberId(OTHER));
  assert.equal(f.db.prepare('SELECT seconds FROM runner_days WHERE member=?').get(memberId(MEMBER)).seconds, 3600);
  assert.equal((await f.service.status(MEMBER)).secondsLeftToday, 7 * 3600);
});
test('daily UTC rollover splits closed intervals and counts live seconds only in the new day', async (t) => {
  const f = fixture(t); f.at('2026-12-07T23:00:00Z'); await f.key(); await f.service.create(MEMBER, {}); f.advance(2 * 3600);
  assert.equal((await f.service.status(MEMBER)).secondsLeftToday, 7 * 3600);
  await f.service.remove(MEMBER);
  assert.deepEqual(f.db.prepare('SELECT day,seconds FROM runner_days ORDER BY day').all().map((r) => ({ ...r })), [{ day: '2026-12-07', seconds: 3600 }, { day: '2026-12-08', seconds: 3600 }]);
});
test('daily budget refuses exhaustion and new leases use the remaining seconds', async (t) => {
  const f = fixture(t); await f.key(); await f.service.create(MEMBER, {}); f.advance(7 * 3600); await f.service.remove(MEMBER);
  let r = await f.service.create(MEMBER, {}); assert.equal(r.server.leaseUntil, f.cloud.time / 1000 + 3600);
  f.advance(3600); await f.service.remove(MEMBER); await assert.rejects(f.service.create(MEMBER, {}), /No runner time/);
});
test('per-member daily budgets are configured by stable id, not email labels', async (t) => {
  const f = fixture(t, { memberHours: JSON.stringify({ [memberId(MEMBER)]: 2 }) }); await f.key(); const r = await f.service.create(MEMBER, {});
  assert.equal(r.server.leaseUntil, f.cloud.time / 1000 + 7200);
});
test('GitHub identity keeps its own key, budget, server ownership and lifecycle audit', async (t) => {
  const actor = 'github:123456789', other = 'github:987654321';
  const f = fixture(t, { memberHours: JSON.stringify({ [memberId(actor)]: 2 }) });
  f.members(`${actor}=runner;${other}=runner;${MEMBER}=runner`);
  await f.key(actor);
  for (const identity of [other, MEMBER]) assert.equal((await f.call('/key', 'GET', undefined, identity)).body.publicKey, '');
  const r = await f.call('/server', 'POST', {}, actor); assert.equal(r.code, 201);
  assert.equal(r.body.server.leaseUntil, f.cloud.time / 1000 + 7200);
  assert.equal(f.cloud.servers[0].labels.member, memberId(actor));
  await f.service.remove(MEMBER); await f.service.remove(other); assert.equal(f.cloud.servers.length, 1);
  f.advance(1800); await f.service.remove(actor);
  assert.equal(f.db.prepare('SELECT seconds FROM runner_days WHERE member=?').get(memberId(actor)).seconds, 1800);
  assert.equal((await f.service.status(actor)).secondsLeftToday, 5400);
  assert.ok(f.audits().some((r) => r.email === actor && r.action === 'runner: created server'));
  assert.ok(f.audits().some((r) => r.email === actor && r.action === 'runner: deleted server'));
});
test('one machine is checked against live Hetzner after local lease state is lost', async (t) => {
  const f = fixture(t); await f.key(); await f.service.create(MEMBER, {}); f.db.exec('DELETE FROM runner_leases');
  await assert.rejects(f.service.create(MEMBER, {}), /already have/); assert.equal(f.cloud.servers.length, 1);
});
test('parallel creates serialize across two SQLite connections and reserve all members against one cap', async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'runner-lock-')); t.after(() => rmSync(dir, { recursive: true, force: true }));
  const db1 = new DatabaseSync(path.join(dir, 'g.db')), db2 = new DatabaseSync(path.join(dir, 'g.db')); t.after(() => { db1.close(); db2.close(); });
  const cloud = new Cloud(); cloud.time = Date.parse('2026-12-07T12:00:00Z');
  const options = { now: () => cloud.time, config: { ...runnerEnv({}), token: HCLOUD, hourly: '1' }, fetcher: cloud.fetch };
  const a = runnerService({ db: db1, ...options }), b = runnerService({ db: db2, ...options });
  db1.prepare('INSERT INTO runner_keys VALUES (?,?)').run(memberId(MEMBER), KEY);
  const results = await Promise.allSettled([a.create(MEMBER, {}), b.create(MEMBER, {})]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1); assert.equal(cloud.servers.length, 1);
});
test('monthly ceiling rounds billable hours, includes live reservations and trims a lease with reaper grace', async (t) => {
  const f = fixture(t, { cap: '3' }); await f.key(); const r = await f.service.create(MEMBER, {});
  assert.equal(r.server.leaseUntil, f.cloud.time / 1000 + 3 * 3600 - 300);
  assert.equal((await f.service.status(MEMBER)).monthReservedEur, 3);
  await f.key(OTHER); await assert.rejects(f.service.create(OTHER, {}), /monthly runner budget/);
  f.advance(60); await f.service.remove(MEMBER); assert.equal((await f.service.status(MEMBER)).monthSpendEur, 1);
});
test('month boundary stops new lease before rollover including deletion grace; next month has a new cap', async (t) => {
  const f = fixture(t); f.at('2026-12-31T23:00:00Z'); await f.key(); const r = await f.service.create(MEMBER, {});
  assert.equal(r.server.leaseUntil, Date.parse('2027-01-01T00:00:00Z') / 1000 - 300);
  f.advance(3600); await f.service.remove(MEMBER); assert.equal((await f.service.status(MEMBER)).monthSpendEur, 0);
});
test('budget is recomputed immediately before create if provider setup crosses a UTC month boundary', async (t) => {
  const f = fixture(t); f.at('2026-12-31T23:59:00Z'); await f.key();
  const original = f.cloud.fetch;
  // Still enough old-month room with deletion grace: start six minutes before midnight, spend seven in setup.
  f.at('2026-12-31T23:54:00Z');
  const service = runnerService({ db: f.db, config: f.config, now: () => f.cloud.time, fetcher: async (url, init) => {
    if (new URL(url).pathname === '/v1/firewalls' && init.method === 'POST') f.advance(7 * 60);
    return original(url, init);
  } });
  const r = await service.create(MEMBER, {});
  assert.equal(r.server.leaseUntil, f.cloud.time / 1000 + 8 * 3600, 'new month/day gets its current budget, not the old minute');
});

test('missing key, invalid budgets, missing snapshot and ARM configuration fail closed without creating', async (t) => {
  const f = fixture(t); await assert.rejects(f.service.create(MEMBER, {}), /SSH public key/);
  await f.key(); f.config.hourly = ''; await assert.rejects(f.service.create(MEMBER, {}), /hourly price/);
  f.config.hourly = '1'; f.config.serverType = 'cax41'; await assert.rejects(f.service.create(MEMBER, {}), /not x86/);
  f.config.serverType = 'cpx41'; f.config.snapshot = '99'; await assert.rejects(f.service.create(MEMBER, {}), /snapshot/);
  assert.equal(f.cloud.servers.length, 0);
});
test('provider failures are sanitised, with no credentials in errors, logs or audit entries', async (t) => {
  const f = fixture(t); f.cloud.error = true; const r = await f.call('/status'); assert.equal(r.code, 503);
  assert.ok(!JSON.stringify([r, f.logs, f.audits()]).includes(HCLOUD));
});
test('timed-out create reconciles by name and never duplicates a billable VM', async (t) => {
  const f = fixture(t); await f.key(); f.cloud.timeoutCreate = true;
  await assert.rejects(f.service.create(MEMBER, {}), /provider/);
  assert.equal((await f.service.status(MEMBER)).servers.length, 1);
  await assert.rejects(f.service.create(MEMBER, {}), /already have/); assert.equal(f.cloud.servers.length, 1);
});
test('uncertain create with no observed server remains blocked and reserved', async (t) => {
  const f = fixture(t); await f.key(); f.cloud.timeoutCreate = true; await assert.rejects(f.service.create(MEMBER, {})); f.cloud.servers = [];
  const s = await f.service.status(MEMBER); assert.equal(s.pending, true); assert.equal(s.monthReservedEur, 9);
  await assert.rejects(f.service.create(MEMBER, {}), /already have/);
});
test('a create the provider refuses (4xx) made nothing: no reservation, no charge, no block', async (t) => {
  const f = fixture(t); await f.key(); f.cloud.refuseCreate = true;
  const r = await f.call('/server', 'POST', {}); assert.equal(r.code, 503); assert.ok(!JSON.stringify(r).includes(HCLOUD));
  const s = await f.service.status(MEMBER); assert.equal(s.pending, false); assert.equal(s.monthReservedEur, 0); assert.equal(s.secondsLeftToday, 8 * 3600);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM runner_leases').get().n, 0);
  f.cloud.refuseCreate = false; assert.equal((await f.service.create(MEMBER, {})).server.leaseUntil, f.cloud.time / 1000 + 8 * 3600);
});
test('an uncertain create never seen is released after the hold at no charge, and reopened if its server turns up late', async (t) => {
  const f = fixture(t); await f.key(); f.cloud.timeoutCreate = true; await assert.rejects(f.service.create(MEMBER, {}));
  const late = f.cloud.servers; f.cloud.servers = []; f.cloud.timeoutCreate = false;
  f.advance(1799); assert.equal((await f.service.status(MEMBER)).pending, true);
  f.advance(1); const s = await f.service.status(MEMBER);
  assert.equal(s.pending, false); assert.equal(s.secondsLeftToday, 8 * 3600); assert.equal(s.monthSpendEur, 0); assert.equal(s.monthReservedEur, 0);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM runner_days').get().n, 0);
  f.cloud.servers = late; const back = await f.service.status(MEMBER);
  assert.equal(back.servers.length, 1); assert.equal(back.secondsLeftToday, 8 * 3600 - 1800, 'the late server is charged from its start');
  await assert.rejects(f.service.create(MEMBER, {}), /already have/);
});
test('reaper leaves a just-created server that is briefly off between create and start, then reaps it once it stays off', async (t) => {
  const f = fixture(t); const now = f.cloud.time / 1000, at = (sec) => new Date((now - sec) * 1000).toISOString();
  f.cloud.servers = [{ id: 1, status: 'off', created: at(60), labels: { lease_until: String(now + 3600) } },
    { id: 2, status: 'off', created: at(300), labels: { lease_until: String(now + 3600) } }];
  assert.deepEqual((await f.service.reap()).deleted, [2]);
  f.advance(240); assert.deepEqual((await f.service.reap()).deleted, [1]);
});
test('async deletion keeps charging and blocks recreation until disappearance is confirmed', async (t) => {
  const f = fixture(t); await f.key(); await f.service.create(MEMBER, {}); f.cloud.delayedDelete = true; await f.service.remove(MEMBER);
  f.advance(30); assert.equal((await f.service.status(MEMBER)).secondsLeftToday, 8 * 3600 - 30);
  await assert.rejects(f.service.create(MEMBER, {}), /already have/); f.cloud.servers = [];
  assert.equal((await f.service.status(MEMBER)).servers.length, 0); assert.equal(f.db.prepare('SELECT seconds FROM runner_days').get().seconds, 30);
});
test('reaper works from API labels alone: expired, missing/malformed lease, off and over-age; preserves healthy', async (t) => {
  const f = fixture(t); const now = f.cloud.time / 1000;
  f.cloud.servers = [
    { id: 1, labels: { lease_until: String(now - 1) } }, { id: 2, labels: {} }, { id: 3, labels: { lease_until: 'garbage' } },
    { id: 4, status: 'off', created: new Date((now - 600) * 1000).toISOString(), labels: { lease_until: String(now + 1000) } },
    { id: 5, created: new Date((now - 12 * 3600) * 1000).toISOString(), labels: { lease_until: String(now + 1000) } },
    { id: 6, labels: { lease_until: String(now + 1000) } },
  ].map((s) => ({ created: new Date(f.cloud.time).toISOString(), name: `recovered-${s.id}`, status: 'running', ...s, labels: { 'frostdev-runner': '1', member: memberId(MEMBER), ...s.labels } }));
  const r = await f.service.reap(); assert.deepEqual(r.deleted, [1, 2, 3, 4, 5]); assert.deepEqual(r.failed, []); assert.deepEqual(f.cloud.servers.map((s) => s.id), [6]);
  assert.equal(f.audits().filter((r) => r.action === 'runner: deleted server').length, 5);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM runner_leases WHERE ended IS NOT NULL').get().n, 5);
  assert.ok(f.cloud.calls.filter((c) => c.path === '/servers' && c.method === 'GET').every((c) => c.query.get('label_selector') === 'frostdev-runner=1'));
});
test('status warns ten minutes before lease and reaper closes usage only once', async (t) => {
  const f = fixture(t); await f.key(); await f.service.create(MEMBER, {}); f.advance(8 * 3600 - 600);
  assert.match((await f.service.status(MEMBER)).warning, /ten minutes/); f.advance(600); await f.service.reap(); await f.service.reap();
  assert.equal(f.db.prepare('SELECT seconds FROM runner_days').get().seconds, 8 * 3600);
});
test('token creation is one-time; hash only is stored; revoke and current member grants checked every request', async (t) => {
  const f = fixture(t); const created = await f.call('/tokens', 'POST'); assert.equal(created.code, 201);
  const { token, id } = created.body; assert.equal(f.service.authenticate(`Bearer ${token}`), MEMBER);
  const rows = f.db.prepare('SELECT * FROM runner_tokens').all(); assert.ok(!JSON.stringify(rows).includes(token)); assert.equal(rows[0].hash, crypto.createHash('sha256').update(token).digest('hex'));
  assert.ok(!JSON.stringify((await f.call('/tokens')).body).includes(token)); assert.ok(!JSON.stringify(f.audits()).includes(token));
  f.members(`${MEMBER}=requests`); assert.equal(f.service.authenticate(`Bearer ${token}`), null);
  f.members(`${MEMBER}=runner`); assert.equal(f.service.authenticate(`Bearer ${token}`), MEMBER);
  await f.call(`/tokens/${id}`, 'DELETE'); assert.equal(f.service.authenticate(`Bearer ${token}`), null);
});
test('session mutations require Origin + CSRF, bearer tokens cannot mint/list other tokens or override member scope', async (t) => {
  const f = fixture(t); assert.equal((await f.call('/tokens', 'POST', {}, MEMBER, { csrf: 'wrong' })).code, 403);
  assert.equal((await f.call('/tokens', 'POST', {}, MEMBER, { bearer: true })).code, 403);
  assert.equal((await f.call('/tokens', 'GET', undefined, MEMBER, { bearer: true })).code, 403);
  await f.key(OTHER); assert.equal((await f.call('/key')).body.publicKey, '');
});
test('every runner API attempt is audited without submitted key or token; server events include id', async (t) => {
  const f = fixture(t); await f.key(); await f.call('/key'); await f.call('/server', 'POST', {}); await f.call('/status'); await f.call('/server', 'DELETE'); await f.call('/unknown');
  const rows = f.audits(); assert.ok(rows.some((r) => r.action === 'runner: created server' && r.id === '11'));
  assert.ok(rows.some((r) => r.action === 'runner: GET /status' && r.email === MEMBER)); assert.ok(rows.some((r) => r.action === 'runner: unknown route'));
  assert.ok(!JSON.stringify(rows).includes(KEY)); assert.ok(!JSON.stringify(f.logs).includes(KEY));
});
test('Hetzner client follows all pages and sanitises non-JSON provider errors and reflected credentials', async () => {
  let calls = 0;
  const api = hetzner({ token: HCLOUD, fetcher: async (url) => { calls++; const page = Number(new URL(url).searchParams.get('page')); return Response.json({ servers: [{ id: page }], meta: { pagination: { next_page: page < 3 ? page + 1 : null } } }); } });
  assert.deepEqual((await api.list('servers')).map((s) => s.id), [1, 2, 3]); assert.equal(calls, 3);
  const bad = hetzner({ token: HCLOUD, fetcher: async () => new Response(HCLOUD, { status: 401 }) });
  await assert.rejects(bad.call('GET', '/servers'), (e) => e.status === 503 && !e.message.includes(HCLOUD));
});

test('real HQ server: Bearer is refused on EVERY non-runner table route, unmapped/public routes and cannot fall back to admin cookie', async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'runner-hq-')); const file = path.join(dir, 'g.db'), cloud = new Cloud(); cloud.time = Date.parse('2026-12-07T12:00:00Z');
  let members = `${MEMBER}=runner`;
  const g = gallery({ db: file, now: () => cloud.time, googleClientId: 'fake', googleClientSecret: 'fake', adminEmails: 'owner@example.org', hqMembers: () => members,
    runnerConfig: { ...runnerEnv({}), token: HCLOUD, hourly: '1' }, runnerFetch: cloud.fetch });
  const a = await g.listen(0, '127.0.0.1'); const base = `http://127.0.0.1:${a.port}`;
  t.after(async () => { await g.close(); rmSync(dir, { recursive: true, force: true }); });
  const db = new DatabaseSync(file); t.after(() => db.close());
  const session = crypto.randomBytes(32).toString('base64url'), cookie = `__Secure-fd_hq=${session}`;
  db.prepare('INSERT INTO admin_sessions (token,email,csrf,expires) VALUES (?,?,?,?)').run(crypto.createHash('sha256').update(session).digest('base64url'), MEMBER, 'csrf', cloud.time + 3600000);
  const make = await fetch(base + '/hq/api/runner/tokens', { method: 'POST', headers: { cookie, origin: ORIGIN, 'x-csrf-token': 'csrf' } });
  assert.equal(make.status, 201); const created = await make.json(); const headers = { authorization: `Bearer ${created.token}`, cookie };
  assert.equal((await fetch(base + '/hq/api/runner/status', { headers })).status, 200);
  const lowerScheme = { authorization: `bearer ${created.token}` };
  assert.equal((await fetch(base + '/hq/api/runner/status', { headers: lowerScheme })).status, 200, 'HTTP auth schemes are case-insensitive');
  assert.equal((await fetch(base + '/glaze/looks/api/looks', { headers: lowerScheme })).status, 403);
  const nonRunner = [...ROUTES.filter((r) => r.section !== 'runner').flatMap((r) => r.sample), '/api/new-unmapped', '/login', '/style.css', '/login.js', '/frostdev-icon.webp'];
  for (const route of nonRunner) for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
    const r = await fetch(base + '/hq' + route, { method, redirect: 'manual', headers }); assert.equal(r.status, 403, `${method} ${route}`);
  }
  for (const route of ['/glaze/looks/api/looks', '/glaze/admin/callback', '/kiln/anything']) assert.equal((await fetch(base + route, { headers, redirect: 'manual' })).status, 403, route);
  members = `${MEMBER}=requests`; assert.equal((await fetch(base + '/hq/api/runner/status', { headers })).status, 401);
  members = `${MEMBER}=runner`; db.prepare('DELETE FROM runner_tokens WHERE id=?').run(created.id);
  assert.equal((await fetch(base + '/hq/api/runner/status', { headers })).status, 401);
  const audit = JSON.stringify(db.prepare("SELECT * FROM admin_audit WHERE kind='runner'").all()); assert.ok(!audit.includes(created.token)); assert.ok(!audit.includes(HCLOUD));
});
test('runner section is explicit and unknown child paths remain default-deny', () => {
  for (const p of ['/runner.js', '/api/runner/status', '/api/runner/server', '/api/runner/key', '/api/runner/tokens']) assert.equal(sectionFor(p), 'runner');
  for (const p of ['/api/runner', '/api/runner/anything', '/api/runner/tokens/../../audit']) assert.equal(sectionFor(p), 'admin');
});
test('snapshot builder dry-run is offline, token-free and enumerates cleanup and snapshot API calls', () => {
  const r = spawnSync('bash', [new URL('../ops/runner/build-snapshot.sh', import.meta.url).pathname, '--dry-run'], { encoding: 'utf8', env: { PATH: process.env.PATH } });
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /create_image/); assert.match(r.stdout, /DELETE \/v1\/servers/); assert.ok(!r.stdout.includes(HCLOUD));
  assert.match(r.stdout, /POST \/v1\/ssh_keys/); assert.match(r.stdout, /DELETE \/v1\/ssh_keys/); assert.match(r.stdout, /bounded detach retry/);
  assert.match(r.stdout, /durable receipt/); assert.match(r.stdout, /actions\/shutdown/); assert.match(r.stdout, /status=off before snapshot/);
});
// Exercise the actual CLI in an isolated child: fake provider, SSH/keygen and waits, never real cloud IO.
const SNAPSHOT_FAKE = `
import child from 'node:child_process';
import timers from 'node:timers/promises';
import { syncBuiltinESMExports } from 'node:module';
import { writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
const scenario = process.argv[1], entry = process.argv[2];
const calls = [], commands = [], waits = [], resources = {}, deletes = {};
for (const kind of ['servers', 'firewalls', 'ssh_keys']) resources[kind] = [{ id: 900, name: 'runner-snapshot-other-build' }];
let work, shutdown = false, offReads = 0;
child.spawnSync = (cmd, argv, opts) => {
  commands.push({ cmd, argv, env: opts.env });
  if (cmd === 'ssh-keygen') {
    const key = argv[argv.indexOf('-f') + 1]; work = path.dirname(key);
    writeFileSync(key, 'FAKE-PRIVATE-KEY'); writeFileSync(key + '.pub', ${JSON.stringify(KEY)});
  } else if (cmd === 'ssh' && !resources.servers.find((s) => s.id === 21)?.ssh_keys?.length) {
    // The observed failure: key authenticates, but PAM refuses all commands before execution.
    return { status: 255 };
  } else if (cmd === 'ssh' && argv.at(-1).includes('bash /root/runner-provision/provision.sh')) {
    if (scenario === 'provision-failed') return { status: 1 };
    if (scenario === 'provision-truncated') return { status: argv.at(-1).includes('/var/lib/runner-image-ready') ? 1 : 0, stdout: '' };
    return { status: 0, stdout: scenario === 'missing-marker' ? '' : 'RUNNER_IMAGE_READY\\n' };
  } else if (!['ssh', 'scp'].includes(cmd)) throw new Error('Unexpected subprocess');
  return { status: 0 };
};
timers.setTimeout = async (ms) => { waits.push(ms); };
syncBuiltinESMExports();
globalThis.fetch = async (url, init) => {
  const u = new URL(url), route = u.pathname.replace('/v1', ''), method = init.method;
  const body = init.body && JSON.parse(init.body);
  calls.push({ method, route, query: Object.fromEntries(u.searchParams), body });
  if (u.origin !== 'https://api.hetzner.cloud') throw new Error('Unexpected origin');
  if (route === '/server_types') return Response.json({ server_types: [{ id: 7, architecture: 'x86' }] });
  if (route === '/images') return Response.json({ images: [{ id: 5 }] });
  if (route.startsWith('/actions/')) return Response.json({ action: { status: 'success' } });
  if (route === '/servers/21' && method === 'GET') {
    const state = !shutdown || scenario === 'shutdown-never-off' || (scenario === 'shutdown-delayed' && ++offReads < 3) ? 'running' : 'off';
    calls.at(-1).state = state;
    return Response.json({ server: { status: state, public_net: { ipv4: { ip: '192.0.2.1' } } } });
  }
  if (route === '/servers/21/actions/shutdown') {
    if (scenario === 'shutdown-failed') return new Response('', { status: 500 });
    shutdown = true; return Response.json({ action: { id: 3 } });
  }
  if (route === '/servers/21/actions/poweroff') return Response.json({ action: { id: 1 } });
  if (route === '/servers/21/actions/create_image') return Response.json({ action: { id: 2 }, image: { id: 25 } });
  const [, kind, id] = route.split('/'), singular = { servers: 'server', firewalls: 'firewall', ssh_keys: 'ssh_key' }[kind];
  if (!singular) throw new Error('Unexpected provider route');
  if (method === 'GET') return Response.json({ [kind]: resources[kind] }); // Include a decoy: recover by exact name only.
  if (method === 'POST') {
    const item = { ...body, id: { servers: 21, firewalls: 19, ssh_keys: 17 }[kind] };
    resources[kind].push(item);
    if (scenario === 'lost-' + kind) throw new Error('Lost create response');
    return Response.json({ [singular]: item, action: { id: 1 } });
  }
  if (method === 'DELETE') {
    deletes[kind] = (deletes[kind] || 0) + 1;
    if (kind === 'servers' && (scenario === 'delete-server-failed' || (scenario === 'delete-server-transient' && deletes[kind] === 1))) return new Response('', { status: 500 });
    if (kind === 'firewalls' && (scenario === 'firewall-stuck' || scenario === 'delete-server-failed' || (scenario === 'firewall-detaching' && deletes[kind] <= 2))) return new Response('', { status: 422 });
    if (!resources[kind].some((r) => r.id === Number(id))) return new Response('', { status: 404 });
    resources[kind] = resources[kind].filter((r) => r.id !== Number(id));
    return new Response(null, { status: 204 });
  }
  throw new Error('Unexpected provider method');
};
process.argv = [process.execPath, entry];
await import(entry);
console.log('SNAPSHOT_FAKE=' + JSON.stringify({ calls, commands, waits, resources, deletes, workRemoved: !!work && !existsSync(work) }));
`;
function snapshotFake(t, scenario) {
  const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.snapshot-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const entry = new URL('../ops/runner/snapshot-build.mjs', import.meta.url).href;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', SNAPSHOT_FAKE, scenario, entry], {
    encoding: 'utf8', timeout: 10000, cwd: dir,
    env: { PATH: process.env.PATH, TMPDIR: dir, HCLOUD_TOKEN: HCLOUD, RUNNER_SERVER_TYPE: 'cpx42', RUNNER_LOCATION: 'hel1' },
  });
  assert.equal(r.error, undefined, r.error?.message);
  const result = r.stdout.split('\n').find((line) => line.startsWith('SNAPSHOT_FAKE='));
  assert.ok(result, r.stderr);
  const data = JSON.parse(result.slice('SNAPSHOT_FAKE='.length));
  assert.equal(data.workRemoved, true, 'always remove the local throwaway private key');
  assert.ok(!JSON.stringify(data.calls).includes('FAKE-PRIVATE-KEY'), 'never upload a private key');
  assert.ok(!JSON.stringify(data.commands).includes(HCLOUD), 'never pass the provider token to subprocesses');
  assert.ok(!(r.stdout + r.stderr).includes(HCLOUD));
  return { ...r, ...data };
}
function assertSnapshotClean(r) {
  for (const kind of ['servers', 'firewalls', 'ssh_keys']) assert.deepEqual(r.resources[kind], [{ id: 900, name: 'runner-snapshot-other-build' }], kind);
}
test('snapshot builder registers only the generated public key and attaches it at VM creation', (t) => {
  const r = snapshotFake(t, 'success'); assert.equal(r.status, 0, r.stderr); assertSnapshotClean(r);
  const key = r.calls.find((c) => c.method === 'POST' && c.route === '/ssh_keys').body;
  assert.equal(key.public_key, KEY);
  const keygen = r.commands.find((c) => c.cmd === 'ssh-keygen').argv;
  assert.equal(keygen[keygen.indexOf('-C') + 1], 'runner-snapshot', 'no local user/hostname in the public key comment');
  const server = r.calls.find((c) => c.method === 'POST' && c.route === '/servers').body;
  assert.deepEqual(server.ssh_keys, [17]); assert.equal(server.name, key.name);
  assert.equal(server.server_type, 7); assert.equal(server.image, 5); assert.equal(server.location, 'hel1');
  const ci = JSON.parse(server.user_data.slice('#cloud-config\n'.length));
  assert.equal(ci.ssh_pwauth, false); assert.equal(ci.users[0].lock_passwd, true);
  assert.deepEqual(ci.users[0].ssh_authorized_keys, [KEY]);
  assert.deepEqual(r.calls.find((c) => c.method === 'POST' && c.route === '/firewalls').body.rules,
    [{ direction: 'in', protocol: 'tcp', port: '22', source_ips: ['0.0.0.0/0', '::/0'] }]);
  assert.deepEqual(r.calls.filter((c) => c.method === 'DELETE').map((c) => c.route), ['/servers/21', '/firewalls/19', '/ssh_keys/17']);
});
for (const scenario of ['provision-failed', 'lost-ssh_keys', 'lost-firewalls', 'lost-servers', 'delete-server-transient', 'firewall-detaching']) {
  test('snapshot builder cleans temporary resources: ' + scenario, (t) => {
    const r = snapshotFake(t, scenario);
    assert.equal(r.status, ['delete-server-transient', 'firewall-detaching'].includes(scenario) ? 0 : 1, r.stderr);
    assertSnapshotClean(r);
    if (scenario === 'firewall-detaching') {
      assert.equal(r.deletes.firewalls, 3, 'retry 422 after VM disappearance until attachment clears');
      assert.deepEqual(r.waits, [2000, 2000]);
    }
    if (scenario.startsWith('lost-')) {
      const kind = scenario.slice('lost-'.length);
      assert.equal(r.calls.filter((c) => c.method === 'POST' && c.route === '/' + kind).length, 1, 'never retry a create');
      assert.ok(r.calls.some((c) => c.method === 'GET' && c.route === '/' + kind && c.query.name.startsWith('runner-snapshot-')));
    }
  });
}
test('snapshot firewall detach wait is bounded and still removes the project and local SSH keys', (t) => {
  const r = snapshotFake(t, 'firewall-stuck'); assert.equal(r.status, 1);
  assert.equal(r.deletes.firewalls, 60); assert.deepEqual(r.waits, Array(59).fill(2000));
  assert.match(r.stderr, /cleanup incomplete.*firewalls.*runner-snapshot-/);
  assert.equal(r.resources.servers.length, 1); assert.equal(r.resources.ssh_keys.length, 1); assert.equal(r.resources.firewalls.length, 2);
});
test('snapshot cleanup continues to the SSH key even when server and firewall deletion fail', (t) => {
  const r = snapshotFake(t, 'delete-server-failed'); assert.equal(r.status, 1);
  assert.equal(r.deletes.servers, 3); assert.equal(r.deletes.firewalls, 60); assert.equal(r.resources.ssh_keys.length, 1);
  assert.match(r.stderr, /cleanup incomplete.*servers.*runner-snapshot-/);
});
test('snapshot requires a verified end marker, graceful shutdown and observed off state', (t) => {
  const r = snapshotFake(t, 'shutdown-delayed'); assert.equal(r.status, 0, r.stderr); assertSnapshotClean(r);
  const provision = r.commands.find((c) => c.cmd === 'ssh' && c.argv.at(-1).includes('bash /root/runner-provision/provision.sh'));
  assert.match(provision.argv.at(-1), /cat \/var\/lib\/runner-image-ready/);
  // Execute that actual remote shell command locally with a stub script: stale receipt + early zero must fail.
  const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.completion-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const receipt = path.join(dir, 'ready'), script = path.join(dir, 'provision.sh');
  const command = provision.argv.at(-1).replaceAll('/var/lib/runner-image-ready', JSON.stringify(receipt))
    .replaceAll('/root/runner-provision/provision.sh', JSON.stringify(script));
  const invoke = () => spawnSync('bash', ['-c', command], { encoding: 'utf8', cwd: dir, env: { PATH: '/usr/bin:/bin', RECEIPT: receipt } });
  writeFileSync(receipt, 'runner-image-ready-v1\n'); writeFileSync(script, 'echo partial-progress; exit 0\n');
  const early = invoke(); assert.notEqual(early.status, 0); assert.equal(early.stdout, '');
  writeFileSync(script, 'echo complete-progress; printf "runner-image-ready-v1\\n" > "$RECEIPT"\n');
  const complete = invoke(); assert.equal(complete.status, 0, complete.stderr);
  assert.equal(complete.stdout, 'RUNNER_IMAGE_READY\n'); assert.match(complete.stderr, /complete-progress/);
  const shutdown = r.calls.findIndex((c) => c.route.endsWith('/actions/shutdown'));
  const image = r.calls.findIndex((c) => c.route.endsWith('/actions/create_image'));
  assert.ok(shutdown >= 0 && image > shutdown);
  assert.deepEqual(r.calls.slice(shutdown, image).filter((c) => c.route === '/servers/21').map((c) => c.state), ['running', 'running', 'off']);
  assert.ok(!r.calls.some((c) => c.route.endsWith('/actions/poweroff')));
});
for (const scenario of ['provision-truncated', 'missing-marker', 'shutdown-failed', 'shutdown-never-off']) {
  test('snapshot fails closed without creating an image: ' + scenario, (t) => {
    const r = snapshotFake(t, scenario); assert.equal(r.status, 1, r.stderr); assertSnapshotClean(r);
    assert.ok(!r.calls.some((c) => c.route.endsWith('/actions/create_image')));
    if (scenario === 'shutdown-never-off') assert.equal(r.calls.filter((c) => c.method === 'GET' && c.route === '/servers/21').length, 121, 'off-state polling is bounded');
    if (['provision-truncated', 'missing-marker'].includes(scenario)) assert.ok(!r.calls.some((c) => /actions\/(shutdown|poweroff)$/.test(c.route)));
  });
}
for (const fault of ['', 'helper', 'unit', 'unit-verify', 'unit-load', 'wine-wait', 'game', 'toolchain', 'toolchain-probe', 'cleanup', 'sync']) {
  test('image finalization validates artifacts before scrubbing and syncing: ' + (fault || 'success'), (t) => {
    const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.image-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
    const start = provision.indexOf('\nverify_image() {');
    assert.ok(start >= 0, 'validate all post-wineboot artifacts before removing access');
    const put = (p, text = 'fixture', mode = 0o644) => {
      const file = path.join(dir, p); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text, { mode });
    };
    for (const [source, target] of [['runner-watch.py', '/usr/local/sbin/runner-watch'], ['runner-checkout.py', '/usr/local/bin/runner-checkout'],
      ['runner-lab.sh', '/usr/local/bin/runner-lab'], ['runner-help', '/home/runner/runner-help']]) {
      const text = readFileSync(new URL('../ops/runner/' + source, import.meta.url), 'utf8');
      put('/root/runner-provision/' + source, text); put(target, text, 0o755);
    }
    for (const match of provision.matchAll(/cat > (\/etc\/systemd\/system\/runner-[^ ]+) <<'EOF'\n([\s\S]*?)\nEOF/g)) put(match[1], match[2]);
    for (const file of ['lab/enshrouded_server.exe', 'lab.pfx/system.reg', 'lab.pfx/user.reg', 'dotnet-win-x64/dotnet.exe',
      'dotnet-win-x64/host/fxr/10.0.14/hostfxr.dll', 'dotnet-win-x64/shared/Microsoft.NETCore.App/10.0.14/System.Private.CoreLib.dll',
      '.cache/cargo-xwin/xwin/crt/include/vcruntime.h', '.cache/cargo-xwin/xwin/sdk/include/um/windows.h', '.cache/cargo-xwin/xwin/sdk/include/ucrt/stdio.h',
      '.cache/cargo-xwin/xwin/crt/lib/x86_64/libcmt.lib', '.cache/cargo-xwin/xwin/sdk/lib/um/x86_64/kernel32.lib', '.cache/cargo-xwin/xwin/sdk/lib/ucrt/x86_64/libucrt.lib']) put('/home/runner/' + file);
    put('/home/runner/lab/enshrouded_server.json', '{}'); put('/etc/profile.d/runner.sh');
    for (const tool of ['/home/runner/.cargo/bin/rustup', '/home/runner/.cargo/bin/rustc', '/home/runner/.cargo/bin/cargo',
      '/home/runner/.cargo/bin/cargo-xwin', '/home/runner/.cargo/bin/xwin', '/home/runner/.dotnet/dotnet', '/usr/local/bin/bun']) put(tool, '#!/bin/sh\nexit 0\n', 0o755);
    for (const file of ['/root/.ssh/authorized_keys', '/etc/ssh/ssh_host_test_key', '/var/lib/cloud/instances/old/user-data', '/etc/machine-id']) put(file);
    if (fault === 'helper') put('/usr/local/bin/runner-checkout', 'wrong helper', 0o755);
    if (fault === 'unit') rmSync(path.join(dir, '/etc/systemd/system/runner-watch.timer'));
    if (fault === 'game') rmSync(path.join(dir, '/home/runner/lab/enshrouded_server.exe'));
    if (fault === 'toolchain') rmSync(path.join(dir, '/home/runner/.dotnet/dotnet'));
    const log = path.join(dir, 'phases');
    const mocks = `set -euo pipefail
as_runner() {
  echo runner >> "$PHASES"
  if [[ ( $1 == env && $FAULT == wine-wait ) || ( $1 == bash && $FAULT == toolchain-probe ) ]]; then return 1; fi
}
systemd-analyze() { echo units >> "$PHASES"; [[ $FAULT != unit-verify ]]; }
systemctl() {
  if [[ $1 == show ]]; then
    if [[ $2 == --property=LoadState ]]; then [[ $FAULT == unit-load ]] && echo not-found || echo loaded;
    else echo "$ROOT/etc/systemd/system/\${@: -1}"; fi
  fi
}
cloud-init() {
  echo cleanup >> "$PHASES"
  if [[ $FAULT != cleanup ]]; then rm -rf "$ROOT/var/lib/cloud/instances"; fi
  printf 'uninitialized\\n' > "$ROOT/etc/machine-id"
}
sync() { echo sync >> "$PHASES"; [[ $FAULT != sync ]]; }
`;
    const tail = provision.slice(start).replaceAll(/\/(?:usr|etc|home|root|var|tmp)\//g, (p) => dir + p);
    const r = spawnSync('bash', ['-c', mocks + tail], { encoding: 'utf8', timeout: 10000, cwd: path.join(dir, 'root/runner-provision'),
      env: { PATH: '/usr/bin:/bin', ROOT: dir, PHASES: log, FAULT: fault } });
    assert.equal(r.error, undefined, r.error?.message); assert.equal(r.status, fault ? 1 : 0, r.stderr);
    assert.equal(existsSync(path.join(dir, 'var/lib/runner-image-ready')), !fault);
    if (['helper', 'unit', 'unit-verify', 'unit-load', 'wine-wait', 'game', 'toolchain', 'toolchain-probe'].includes(fault)) assert.equal(existsSync(path.join(dir, 'root/.ssh/authorized_keys')), true, 'validate before removing imaging access');
    if (!fault) {
      assert.equal(existsSync(path.join(dir, 'root/runner-provision')), false);
      assert.equal(existsSync(path.join(dir, 'root/.ssh/authorized_keys')), false);
      assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n').slice(-2), ['cleanup', 'sync']);
      assert.equal(readFileSync(path.join(dir, 'var/lib/runner-image-ready'), 'utf8'), 'runner-image-ready-v1\n');
    }
  });
}
for (const [mode, status, attempts] of [['missing-config-once', 0, 2], ['persistent-failure', 1, 2],
  ['success-bad-exit', 1, 2], ['stale-success', 1, 2], ['first-success', 0, 1]]) {
  test('runner SteamCMD install validates each attempt and cleans its log: ' + mode, (t) => {
    const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.steam-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const home = path.join(dir, 'runner home'), calls = path.join(dir, 'calls'), tmp = path.join(dir, 'tmp');
    for (const p of [path.join(home, 'lab'), calls, tmp]) mkdirSync(p, { recursive: true });
    // A leftover executable is NOT evidence that this installation succeeded.
    writeFileSync(path.join(home, 'lab/enshrouded_server.exe'), 'stale');
    writeFileSync(path.join(calls, 'count'), '0');
    const fake = path.join(dir, 'steamcmd');
    writeFileSync(fake, `#!/usr/bin/env bash
set -euo pipefail
n=$(cat "$TEST_CALLS/count"); n=$((n + 1)); printf '%s' "$n" > "$TEST_CALLS/count"
printf '%s\\0' "$@" > "$TEST_CALLS/$n.args"
printf '%s\\n%s\\n' "$PWD" "$HOME" > "$TEST_CALLS/$n.cwd"
if [[ $TEST_MODE == persistent-failure || ( $TEST_MODE == missing-config-once && $n == 1 ) || ( $TEST_MODE == stale-success && $n == 2 ) ]]; then
  echo "ERROR! Failed to install app '2278520' (Missing configuration)"
  [[ $TEST_MODE != missing-config-once ]] || exit 8
  exit 0
fi
printf MZ > "$HOME/lab/enshrouded_server.exe"
printf "\\033[0mSuccess! App '2278520' fully installed.\\n"
[[ $TEST_MODE != success-bad-exit && $TEST_MODE != stale-success ]] || exit 1
`, { mode: 0o755 });
    const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
    const helper = provision.match(/^as_runner\(\) \{\n[\s\S]*?^\}/m)[0];
    const start = provision.indexOf('\nEOF\n', provision.indexOf('cat > /etc/profile.d/runner.sh')) + 5;
    const end = provision.indexOf('\ncat > /home/runner/lab/enshrouded_server.json');
    assert.ok(start >= 5 && end > start);
    const script = `set -euo pipefail\nrunuser() { [[ "$1 $2 $3" == '-u runner --' ]]; shift 3; HOME="$TEST_HOME" "$@"; }\n${helper}\n${provision.slice(start, end)}`
      .replaceAll('/home/runner', JSON.stringify(home)).replaceAll('/usr/games/steamcmd', JSON.stringify(fake));
    const r = spawnSync('bash', ['-c', script], { encoding: 'utf8', timeout: 10000, cwd: dir,
      env: { PATH: '/usr/bin:/bin', HOME: dir, TMPDIR: tmp, TEST_MODE: mode, TEST_CALLS: calls, TEST_HOME: home } });
    assert.equal(r.error, undefined, r.error?.message); assert.equal(r.status, status, r.stderr);
    assert.equal(Number(readFileSync(path.join(calls, 'count'), 'utf8')), attempts, 'at most two SteamCMD runs');
    for (let n = 1; n <= attempts; n++) {
      assert.deepEqual(readFileSync(path.join(calls, `${n}.args`), 'utf8').split('\0').slice(0, -1),
        ['+@NoPromptForPassword', '1', '+@sSteamCmdForcePlatformType', 'windows', '+force_install_dir', path.join(home, 'lab'),
          '+login', 'anonymous', '+app_info_update', '1', '+app_update', '2278520', 'validate', '+quit']);
      assert.deepEqual(readFileSync(path.join(calls, `${n}.cwd`), 'utf8').trim().split('\n'), [home, home]);
    }
    assert.deepEqual(readdirSync(tmp), [], 'remove temporary logs on success and persistent failure');
    if (mode === 'missing-config-once') assert.match(r.stdout, /Missing configuration/);
  });
}
test('Noble no-recommends install explicitly includes Wine wrappers and checks their command paths', () => {
  const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
  const packages = provision.match(/apt-get install -y --no-install-recommends \\\n((?:[^\n]*\\\n)*[^\n]*)/)[1].replaceAll('\\\n', ' ').trim().split(/\s+/);
  // Noble wine64 only RECOMMENDS wine; /usr/bin/wine{,boot} are alternatives from the wine package.
  for (const pkg of ['wine', 'wine64', 'wine32:i386', 'xvfb', 'xauth']) assert.ok(packages.includes(pkg), pkg);
  assert.match(provision, /for tool in wine wineboot wineserver xvfb-run xauth; do test -x "\/usr\/bin\/\$tool"; done/);
  assert.ok(provision.indexOf('for tool in wine ') < provision.indexOf('as_runner bash /tmp/runner-rustup.sh'), 'fail before costly SDK/depot installs');
});
test('runner install commands leave the provisioning cwd and use an explicit writable xwin cache', (t) => {
  const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.provision-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const home = path.join(dir, 'runner home'), inputs = path.join(dir, 'inputs'), root = path.join(dir, 'root-provision');
  for (const p of [home, inputs, root, path.join(home, '.cargo/bin'), path.join(home, '.cache'), path.join(home, 'bin')]) mkdirSync(p, { recursive: true });
  // Stub tools only: execute the provisioner's real runner-user command lines, never apt/downloads/installers.
  const stub = `#!/usr/bin/env bash
set -euo pipefail
printf '%s\\t%s\\t%s\\n' "\${0##*/}" "$PWD" "$HOME" >> "$TEST_LOG"
if [[ \${0##*/} == xwin ]]; then
  [[ $PWD == "$HOME" ]] || { echo 'Error: Permission denied (os error 13): xwin inherited the provisioning cwd' >&2; exit 13; }
  cache= output=
  while (($#)); do
    case $1 in --cache-dir) cache=$2; shift ;; --output) output=$2; shift ;; esac
    shift
  done
  [[ $cache == "$HOME/.cache/cargo-xwin" && $output == "$cache/xwin" ]] || { echo 'Wrong xwin cache/output' >&2; exit 1; }
  mkdir -p "$cache" "$output"
  touch "$cache/write-probe"
fi
`;
  for (const file of ['.cargo/bin/rustup', '.cargo/bin/cargo', '.cargo/bin/xwin', 'bin/steamcmd', 'bin/xvfb-run']) writeFileSync(path.join(home, file), stub, { mode: 0o755 });
  for (const file of ['runner-rustup.sh', 'runner-dotnet.sh']) writeFileSync(path.join(inputs, file), stub);
  const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
  const helper = provision.match(/^as_runner\(\) \{\n[\s\S]*?^\}/m)?.[0] || '';
  const commands = provision.split('\n').filter((line) => /^(?:runuser -u runner -- |as_runner )/.test(line));
  assert.equal(commands.length, 6, 'cover direct runner-user install steps; SteamCMD cwd is covered by its retry tests');
  const script = `set -euo pipefail\nrunuser() { [[ "$1 $2 $3" == '-u runner --' ]]; shift 3; HOME="$TEST_HOME" "$@"; }\n${helper}\n${commands.join('\n')}`
    .replaceAll('/home/runner', JSON.stringify(home)).replaceAll('/tmp/runner-', JSON.stringify(inputs) + '/runner-')
    .replaceAll('/usr/games/steamcmd', JSON.stringify(path.join(home, 'bin/steamcmd')));
  const log = path.join(dir, 'commands.log');
  const r = spawnSync('bash', ['-c', script], { encoding: 'utf8', cwd: root,
    env: { PATH: `${path.join(home, 'bin')}:/usr/bin:/bin`, HOME: root, TEST_HOME: home, TEST_LOG: log } });
  assert.equal(r.status, 0, r.stderr);
  const rows = readFileSync(log, 'utf8').trim().split('\n').map((line) => line.split('\t'));
  assert.equal(rows.length, 6);
  for (const [tool, cwd, userHome] of rows) { assert.equal(cwd, home, tool); assert.equal(userHome, home, tool); }
});
test('runner compiler selection uses LLVM 19 packages and puts its binaries first', () => {
  const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
  const lab = readFileSync(new URL('../ops/runner/runner-lab.sh', import.meta.url), 'utf8');
  const packages = provision.match(/apt-get install -y --no-install-recommends \\\n((?:[^\n]*\\\n)*[^\n]*)/)[1].replaceAll('\\\n', ' ').trim().split(/\s+/);
  for (const pkg of ['clang-19', 'clang-tools-19', 'llvm-19', 'lld-19']) assert.ok(packages.includes(pkg), pkg);
  for (const pkg of ['clang', 'lld', 'llvm']) assert.ok(!packages.includes(pkg), 'do not install distro-default ' + pkg);
  for (const source of [provision, lab]) assert.match(source, /export PATH="\/usr\/lib\/llvm-19\/bin:/);
  const call = provision.indexOf('\nverify_xwin_compiler\n');
  assert.ok(call >= 0 && call < provision.indexOf('# Match steam-watch:'), 'reject incompatible headers before fetching the game');
});
for (const mode of ['compatible', 'stl1000', 'missing-object']) {
  test('image compiler probe actually compiles the baked STL and cleans temporary files: ' + mode, (t) => {
    const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.stl-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
    const probe = provision.match(/^verify_xwin_compiler\(\) \(\n[\s\S]*?^\)/m)?.[0];
    assert.ok(probe, 'image build must compile a Microsoft STL header, not just print compiler versions');
    assert.match(probe, /#include <cstdint>/);
    if (!existsSync('/usr/bin/clang-cl')) { t.skip('Local clang-cl unavailable for offline C++ fixture compile'); return; }
    const root = path.join(dir, 'xwin'), bin = path.join(dir, 'llvm-19/bin'), tmp = path.join(dir, 'tmp');
    const includes = ['crt/include', 'sdk/include/ucrt', 'sdk/include/um', 'sdk/include/shared', 'sdk/include/winrt'];
    for (const p of [bin, tmp, ...includes.map((p) => path.join(root, p))]) mkdirSync(p, { recursive: true });
    writeFileSync(path.join(root, 'crt/include/cstdint'), mode === 'stl1000'
      ? '#error STL1000: Unexpected compiler version, expected Clang 19.0.0 or newer\n'
      : '#pragma once\nnamespace std { using uint64_t = unsigned long long; }\n');
    // Capture argv, then use the real local compiler on fixtures. Never define/suppress compiler-version guards.
    writeFileSync(path.join(bin, 'clang-cl'), `#!/usr/bin/env bash
set -euo pipefail
printf '%s\\0' "$@" > "$PROBE_ARGS"
for arg; do if [[ $arg == *.cpp ]]; then cp "$arg" "$PROBE_SOURCE"; fi; done
[[ $PROBE_MODE != missing-object ]] || exit 0
exec /usr/bin/clang-cl "$@"
`, { mode: 0o755 });
    const argvFile = path.join(dir, 'args'), sourceFile = path.join(dir, 'source');
    const script = probe.replaceAll('/home/runner/.cache/cargo-xwin/xwin', JSON.stringify(root))
      .replaceAll('/usr/lib/llvm-19/bin/clang-cl', JSON.stringify(path.join(bin, 'clang-cl'))) + '\nverify_xwin_compiler\n';
    const r = spawnSync('bash', ['-euc', script], { encoding: 'utf8', timeout: 10000, cwd: dir,
      env: { PATH: '/usr/bin:/bin', TMPDIR: tmp, PROBE_ARGS: argvFile, PROBE_SOURCE: sourceFile, PROBE_MODE: mode } });
    assert.equal(r.error, undefined, r.error?.message);
    assert.equal(r.status, mode === 'compatible' ? 0 : 1, r.stderr);
    const args = readFileSync(argvFile, 'utf8').split('\0').slice(0, -1);
    for (const flag of ['--target=x86_64-pc-windows-msvc', '/std:c++latest', '/MT', '/c']) assert.ok(args.includes(flag), flag);
    assert.deepEqual(args.flatMap((arg, i) => arg === '/imsvc' ? [args[i + 1]] : []), includes.map((p) => path.join(root, p)));
    assert.ok(!args.some((arg) => arg.startsWith('/D') || arg.startsWith('-D')), 'no guard overrides');
    assert.match(readFileSync(sourceFile, 'utf8'), /#include <cstdint>/);
    assert.deepEqual(readdirSync(tmp), [], 'remove probe source/object even on compiler failure or a missing object');
    if (mode === 'stl1000') assert.match(r.stderr, /STL1000/);
  });
}
test('prepared xwin layout matches the native toolchain and rejects a missing x64 library', (t) => {
  const dir = mkdtempSync(path.join(new URL('..', import.meta.url).pathname, '.xwin-layout-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
  const check = provision.match(/^xwin_root=.*\nfor file in [\s\S]*?^done/m)?.[0];
  assert.ok(check, 'check the splatted CRT and SDK layout before snapshotting');
  const root = path.join(dir, '.cache/cargo-xwin/xwin');
  const files = ['crt/include/vcruntime.h', 'sdk/include/um/windows.h', 'sdk/include/ucrt/stdio.h',
    'crt/lib/x86_64/libcmt.lib', 'sdk/lib/um/x86_64/kernel32.lib', 'sdk/lib/ucrt/x86_64/libucrt.lib'];
  for (const file of files) {
    const target = path.join(root, file); mkdirSync(path.dirname(target), { recursive: true }); writeFileSync(target, 'fixture');
    assert.ok(check.includes(file), file);
  }
  const script = 'set -euo pipefail\n' + check.replaceAll('/home/runner', JSON.stringify(dir));
  const run = () => spawnSync('bash', ['-c', script], { encoding: 'utf8', cwd: dir, env: { PATH: '/usr/bin:/bin' } });
  assert.equal(run().status, 0);
  rmSync(path.join(root, 'sdk/lib/um/x86_64/kernel32.lib'));
  assert.notEqual(run().status, 0, 'missing library fails provisioning rather than producing a broken image');
});
test('shell scripts parse, snapshot is scrubbed and reaper is independent of the running HQ process', () => {
  for (const file of ['build-snapshot.sh', 'provision.sh', 'runner-lab.sh']) {
    const r = spawnSync('bash', ['-n', new URL(`../ops/runner/${file}`, import.meta.url).pathname], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  }
  const provision = readFileSync(new URL('../ops/runner/provision.sh', import.meta.url), 'utf8');
  for (const value of ['--accept-license', '1.99.1', 'ssh_host_*', 'cloud-init clean', '2278520', 'dotnet-runtime-10.0.14-win-x64.zip', 'sha512sum -c -']) assert.ok(provision.includes(value), value);
  // The Windows cross-build needs LLVM 19, with clang-cl supplied by clang-tools-19 on Ubuntu.
  assert.match(provision, /\bclang-tools-19\b/); assert.match(provision, /PATH="[^"]*\/usr\/lib\/llvm-19\/bin/);
  assert.match(readFileSync(new URL('../ops/runner/runner-lab.sh', import.meta.url), 'utf8'), /PATH="[^"]*\/usr\/lib\/llvm-19\/bin/);
  const unit = readFileSync(new URL('../ops/frostdev-runner-reap.service', import.meta.url), 'utf8');
  assert.match(unit, /docker run --rm/); assert.match(unit, /--env-file \/etc\/glaze-gallery.env/); assert.match(unit, /glaze-gallery:\/data/);
});
test('VM idle watcher: SSH, players, unknown query and high CPU all keep it awake; quiet 30 min shuts down', () => {
  const script = new URL('../ops/runner/runner-watch.py', import.meta.url).pathname;
  const code = `import runpy,sys\nm=runpy.run_path(sys.argv[1]); f=m['next_state']\nold={'at':1790,'cpu':[1000,900],'since':0}\nassert f(old,1800,[1100,1000],False,0)[1]\nfor ssh,players,cpu in [(True,0,[1100,1000]),(False,1,[1100,1000]),(False,None,[1100,1000]),(False,0,[1100,901])]:\n assert not f(old,1800,cpu,ssh,players)[1]\nassert not f({},1800,[1100,1000],False,0)[1]\np=m['players_from_info']; assert p(b'\\xff'*4+b'I'+b'\\x11name\\0map\\0folder\\0game\\0'+b'\\0\\0'+b'\\x03')==3\nprint('6 idle cases and A2S parser passed')\n`;
  const r = spawnSync('python3', ['-I', '-B', '-c', code, script], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
});

test('reaper continues after one provider deletion fails and audits the failed server id', async (t) => {
  const f = fixture(t); await f.key(); await f.key(OTHER); await f.service.create(MEMBER, {}); await f.service.create(OTHER, {}); f.advance(8 * 3600);
  const original = f.cloud.fetch;
  const svc = runnerService({ db: f.db, config: f.config, now: () => f.cloud.time, log: (s) => f.logs.push(s), fetcher: async (url, init) => {
    if (new URL(url).pathname === '/v1/servers/11' && init.method === 'DELETE') return new Response(HCLOUD, { status: 500 });
    return original(url, init);
  } });
  const r = await svc.reap(); assert.deepEqual(r, { deleted: [12], failed: [11] });
  assert.ok(f.audits().some((a) => a.action === 'runner: delete failed' && a.id === '11'));
  assert.ok(!JSON.stringify(f.logs).includes(HCLOUD));
});

test('runner UI honors strict CSP, avoids unsafe sinks, and keeps #nav-runner icon inside the section marker', () => {
  const html = readFileSync(new URL('./admin/index.html', import.meta.url), 'utf8');
  const navLine = html.split('\n').find((line) => line.includes('id="nav-runner"'));
  assert.ok(navLine, '#nav-runner present');
  assert.match(navLine, /<svg viewBox="0 0 24 24" aria-hidden="true">.*<\/svg>Runner<\/a><!--hq:runner-->$/);
  const withoutRunner = shellFor(html, { role: 'member', sections: new Set(['requests']) });
  assert.ok(!withoutRunner.includes('nav-runner'));
  const withRunner = shellFor(html, { role: 'member', sections: new Set(['runner']) });
  assert.ok(withRunner.includes('id="nav-runner"') && withRunner.includes('<svg viewBox="0 0 24 24"') && !withRunner.includes('<!--hq:runner-->'));

  const js = readFileSync(new URL('./admin/runner.js', import.meta.url), 'utf8');
  assert.ok(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage)\b/.test(js), 'no HTML or web-storage sinks');
  assert.ok(!/\b(?:window\.)?confirm\s*\(/.test(js), 'use HQ modal dialog instead of window.confirm');
  assert.ok(!/\.style\b|style\s*:/.test(js), 'no inline styles under style-src self');
});

test('runner page renders overview, reactive VM lifecycle, modal confirms, copy helpers, key validation, in-place tokens, and hide() cleanup', async () => {
  class ClassList {
    constructor(el) { this.el = el; }
    _set() { return new Set(String(this.el.className || '').split(/\s+/).filter(Boolean)); }
    _save(set) { this.el.className = [...set].join(' '); }
    add(...names) { const s = this._set(); for (const n of names) s.add(n); this._save(s); }
    remove(...names) { const s = this._set(); for (const n of names) s.delete(n); this._save(s); }
    toggle(name, force) {
      const s = this._set();
      const on = force === undefined ? !s.has(name) : Boolean(force);
      if (on) s.add(name); else s.delete(name);
      this._save(s);
      return on;
    }
    contains(name) { return this._set().has(name); }
  }
  class Element {
    constructor(tag) {
      this.tag = tag; this.children = []; this.attrs = {}; this.events = {}; this.text = '';
      this.parent = null; this.className = ''; this.disabled = false; this.hidden = false; this.open = false;
      this.classList = new ClassList(this);
    }
    get isConnected() { let cur = this; while (cur.parent) cur = cur.parent; return cur === host || cur === body; }
    set innerHTML(_) { throw new Error('innerHTML is forbidden'); }
    setAttribute(k, v) {
      if (k === 'style') throw new Error('inline style attribute violates CSP');
      this.attrs[k] = String(v);
      if (k === 'value') this.value = String(v);
      if (k === 'open') this.open = true;
    }
    removeAttribute(k) { delete this.attrs[k]; }
    getAttribute(k) { return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; }
    set textContent(v) { this.text = String(v); this.children = []; }
    get textContent() { return this.text + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
    append(...children) { for (const c of children) { if (!(c instanceof Element)) { this.children.push(String(c)); continue; } this.children.push(c); c.parent = this; } }
    replaceChildren(...children) { this.children = []; this.text = ''; this.append(...children); }
    addEventListener(name, fn) { (this.events[name] ||= []).push(fn); }
    async dispatch(name, event = { preventDefault() {} }) { for (const fn of [...(this.events[name] || [])]) await fn(event); }
    showModal() { this.open = true; }
    close() { if (!this.open) return; this.open = false; for (const fn of [...(this.events.close || [])]) fn(); }
    focus() { focused = this; }
    remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } }
  }
  const all = (n) => [n, ...n.children.filter((c) => typeof c !== 'string').flatMap(all)];
  const host = new Element('main'), body = new Element('body');
  let focused = null;
  const calls = [], notices = [], copied = [];
  const docListeners = new Map();
  let nextTimerId = 1;
  const timeouts = new Map(), intervals = new Map();
  let fakeNow = Date.parse('2026-12-08T17:00:00Z');
  let savedKey = '', vmState = null, tokenList = [];
  const status = () => ({
    member: 'ea545113b7eac2dc33d510a72c7141c6',
    servers: vmState ? [vmState] : [],
    pending: false,
    secondsLeftToday: 28656, // 7h 57m 36s
    monthSpendEur: 0.58,
    monthReservedEur: vmState ? 1.58 : 0.58,
    monthlyCapEur: 50,
    warning: null,
  });

  const ctx = vm.createContext({
    Date: class extends Date {
      static now() { return fakeNow; }
      constructor(...args) { super(...(args.length ? args : [fakeNow])); }
    },
    document: {
      body, hidden: false,
      createElement: (tag) => new Element(tag),
      createElementNS: (_, tag) => new Element(tag),
      getElementById: (id) => [...all(host), ...all(body)].find((n) => n.attrs.id === id) || null,
      addEventListener: (name, fn) => { docListeners.set(name, (docListeners.get(name) || new Set()).add(fn)); },
      removeEventListener: (name, fn) => { docListeners.get(name)?.delete(fn); },
    },
    navigator: { clipboard: { writeText: async (text) => { copied.push(text); } } },
    setTimeout: (fn, ms) => { const id = nextTimerId++; timeouts.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => { timeouts.delete(id); },
    setInterval: (fn, ms) => { const id = nextTimerId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval: (id) => { intervals.delete(id); },
    confirm: () => assert.fail('window.confirm must not be used'),
    location: { assign: () => assert.fail('unexpected signout') },
    fetch: async (url, init = {}) => {
      calls.push({ url, method: init.method || 'GET', headers: init.headers, body: init.body });
      let bodyOut;
      if (url.endsWith('/status')) bodyOut = status();
      else if (url.endsWith('/key')) {
        if (init.method === 'PUT') { savedKey = validateKey(JSON.parse(init.body).publicKey); bodyOut = { ok: true }; }
        else bodyOut = { publicKey: savedKey };
      } else if (url.endsWith('/tokens') && init.method === 'POST') {
        const id = 'a'.repeat(24);
        tokenList.push({ id, created: fakeNow });
        bodyOut = { id, token: 'one-time-test-credential' };
      } else if (url.endsWith('/tokens')) {
        bodyOut = { tokens: [...tokenList] };
      } else if (/\/tokens\/[a-f0-9]{24}$/.test(url) && init.method === 'DELETE') {
        const id = url.split('/').pop();
        tokenList = tokenList.filter((t) => t.id !== id);
        bodyOut = { ok: true };
      } else if (url.endsWith('/server')) {
        if (init.method === 'POST') {
          vmState = { id: 11, state: 'initializing', ip: null, leaseUntil: Math.floor(fakeNow / 1000) + 605 };
          bodyOut = { server: vmState, secondsLeftToday: 28656 };
        } else {
          vmState = null;
          bodyOut = { ok: true };
        }
      } else bodyOut = { ok: true };
      return Response.json(bodyOut);
    },
  });

  vm.runInContext(readFileSync(new URL('./admin/charts.js', import.meta.url), 'utf8'), ctx);
  vm.runInContext(readFileSync(new URL('./admin/runner.js', import.meta.url), 'utf8'), ctx);
  const context = { csrf: () => 'page-csrf', toast: (s, err) => notices.push({ s, err: !!err }), head: (_e, title) => ctx.HQCharts.el('h1', { text: title }) };
  const findButton = (label, root = host) => all(root).find((n) => n.tag === 'button' && n.textContent === label);

  await ctx.HQRunner.view(host, context);
  assert.match(host.textContent, /7h 57m/);
  assert.match(host.textContent, /€0\.58 \/ €50\.00/);
  assert.match(host.textContent, /No runner/);
  assert.ok(!host.textContent.includes('null'), 'optional content must not render a literal null');
  assert.equal(all(host).filter((n) => n.tag === 'progress').length, 2, 'semantic CSP-safe meters rendered');
  assert.equal([...timeouts.values()].some((t) => t.ms === 30000), true, 'steady 30s poll when idle');
  assert.equal([...intervals.values()].some((t) => t.ms === 1000), true, '1s local ticker running');

  // Missing SSH key disables Create runner with an inline hint until saved.
  const createBtn = findButton('Create runner');
  assert.equal(createBtn.disabled, true);
  assert.match(host.textContent, /Save an SSH public key before creating a runner/);

  // Live SSH key validation catches private keys and enables Create runner immediately upon save.
  const keyBox = all(host).find((n) => n.tag === 'textarea');
  keyBox.value = '-----BEGIN OPENSSH PRIVATE KEY-----';
  await keyBox.dispatch('input');
  assert.match(host.textContent, /Private key/);
  keyBox.value = `${KEY} user@laptop`;
  await keyBox.dispatch('input');
  assert.match(host.textContent, /Ed25519/);
  assert.match(host.textContent, /Unsaved/);
  await findButton('Save key').dispatch('click');
  assert.equal(calls.at(-1).method, 'PUT');
  assert.equal(calls.at(-1).headers['x-csrf-token'], 'page-csrf');
  assert.equal(keyBox.value, KEY, 'comment stripped to match saved server key');
  assert.equal(createBtn.disabled, false, 'Create runner unlocks reactively after saving SSH key');

  // Copy budget ID button works.
  const idCopy = all(host).find((n) => n.tag === 'button' && n.textContent === 'Copy');
  await idCopy.dispatch('click');
  assert.equal(copied.at(-1), 'ea545113b7eac2dc33d510a72c7141c6');

  // Launch form supports PR mode and transitions to fast 3s polling while initializing without an IP.
  await findButton('Pull request').dispatch('click');
  const refInput = all(host).find((n) => n.tag === 'input');
  refInput.value = '42';
  await refInput.dispatch('input');
  assert.match(host.textContent, /refs\/pull\/42\/head/);
  const launchForm = all(host).find((n) => n.tag === 'form');
  await launchForm.dispatch('submit', { preventDefault() {} });
  const createCall = calls.find((c) => c.url.endsWith('/server') && c.method === 'POST');
  assert.deepEqual(JSON.parse(createCall.body), { pr: 42 });
  assert.match(host.textContent, /Initializing/);
  assert.match(host.textContent, /IP is being assigned/);
  assert.equal([...timeouts.values()].some((t) => t.ms === 3000), true, 'fast 3s poll while initializing');

  // Once Hetzner assigns IP and reaches running, poll drops to 30s and lease countdown ticks live into amber warning <= 10 min.
  vmState = { id: 11, state: 'running', ip: '192.0.2.1', leaseUntil: Math.floor(fakeNow / 1000) + 605 };
  const pollEntry = [...timeouts.entries()].find(([, t]) => t.ms === 3000);
  timeouts.delete(pollEntry[0]);
  await pollEntry[1].fn();
  assert.match(host.textContent, /ssh runner@192\.0\.2\.1/);
  assert.match(host.textContent, /192\.0\.2\.1:15637/);
  assert.match(host.textContent, /10m 05s/);
  assert.equal([...timeouts.values()].some((t) => t.ms === 30000), true, 'steady 30s poll once running with IP');
  fakeNow += 10000; // cross into <= 10 min lease warning locally on 1s tick
  await [...intervals.values()][0].fn();
  assert.match(host.textContent, /09m 55s/);
  assert.ok(all(host).some((n) => n.className.includes('rn-lease-box') && n.className.includes('warn')), 'lease box turns amber at <= 10 min');
  assert.match(host.textContent, /less than ten minutes/);

  // Create API token updates in place (no full remount) and mounts #runner-secret; revoking uses modal confirm and clears secret.
  const callsBeforeToken = calls.length;
  await findButton('Create API token').dispatch('click');
  assert.equal(calls.length, callsBeforeToken + 1, 'token creation updates in place without refetching status/key');
  assert.match(host.textContent, /one-time-test-credential/);
  assert.match(host.textContent, /1 \/ 20/);
  assert.match(host.textContent, /hz1 auth/);
  await findButton('Copy token').dispatch('click');
  assert.equal(copied.at(-1), 'one-time-test-credential');

  // Cancel Delete runner modal does NOT call DELETE /server.
  const deleteCallsBefore = calls.filter((c) => c.url.endsWith('/server') && c.method === 'DELETE').length;
  const pendingDeleteCancel = findButton('Delete runner').dispatch('click');
  const cancelDialog = all(body).find((n) => n.tag === 'dialog');
  assert.ok(cancelDialog && cancelDialog.open, 'styled modal dialog opens for Delete runner');
  await findButton('Cancel', cancelDialog).dispatch('click');
  await pendingDeleteCancel;
  assert.equal(calls.filter((c) => c.url.endsWith('/server') && c.method === 'DELETE').length, deleteCallsBefore);
  assert.equal(all(body).filter((n) => n.tag === 'dialog').length, 0, 'cancelled dialog removed');

  // Confirm Delete runner modal calls DELETE /server with CSRF and returns to idle state.
  const pendingDeleteOk = findButton('Delete runner').dispatch('click');
  const confirmDel = all(body).find((n) => n.tag === 'dialog');
  await all(confirmDel).find((n) => n.tag === 'form').dispatch('submit', { preventDefault() {} });
  await pendingDeleteOk;
  assert.equal(calls.filter((c) => c.url.endsWith('/server') && c.method === 'DELETE').length, deleteCallsBefore + 1);
  assert.match(host.textContent, /No runner/);

  // Revoke token via modal confirm removes token and clears its #runner-secret callout in place.
  const callsBeforeRevoke = calls.length;
  const pendingRevoke = findButton('Revoke').dispatch('click');
  const revokeDialog = all(body).find((n) => n.tag === 'dialog');
  assert.ok(revokeDialog && revokeDialog.open);
  await all(revokeDialog).find((n) => n.tag === 'form').dispatch('submit', { preventDefault() {} });
  await pendingRevoke;
  assert.equal(calls.length, callsBeforeRevoke + 1, 'revoke updates tokens in place without full page reload');
  assert.match(host.textContent, /0 \/ 20/);
  assert.ok(!host.textContent.includes('one-time-test-credential'), 'revoking the newly minted token removes #runner-secret');

  // Mint another token, open a modal, then call hide(): secret, dialog, ALL timers and listeners are cleaned up.
  await findButton('Create API token').dispatch('click');
  assert.match(host.textContent, /one-time-test-credential/);
  const openBeforeHide = findButton('Revoke').dispatch('click');
  assert.equal(all(body).filter((n) => n.tag === 'dialog').length, 1);
  ctx.HQRunner.hide();
  await openBeforeHide;
  assert.ok(!host.textContent.includes('one-time-test-credential'), '#runner-secret removed on hide()');
  assert.equal(all(body).filter((n) => n.tag === 'dialog').length, 0, 'open modal dialog closed on hide()');
  assert.equal(timeouts.size, 0, 'all timeouts cleared on hide()');
  assert.equal(intervals.size, 0, 'all intervals cleared on hide()');
  assert.equal(docListeners.get('visibilitychange')?.size || 0, 0, 'visibility listener removed on hide()');
});

test('existing firewall rule updates finish before a VM may attach it', async () => {
  const calls = [];
  const api = { list: async () => [{ id: 9 }], call: async (method, route) => {
    calls.push([method, route]);
    return method === 'POST' ? { actions: [{ id: 123, status: 'running' }] } : { action: { id: 123, status: 'success' } };
  } };
  assert.equal(await ensureFirewall(api), 9);
  assert.deepEqual(calls, [['POST', '/firewalls/9/actions/set_rules'], ['GET', '/actions/123']]);
});
