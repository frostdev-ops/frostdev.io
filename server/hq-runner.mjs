// HQ runner: SQLite lives beside the gallery data; live provider labels are the lifecycle authority.
import crypto from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { hetzner, ensureFirewall, RUNNER_LABEL, RunnerError } from './hetzner.mjs';
import { runnerCloudInit } from './runner-cloud-init.mjs';
import { parseMembers } from './hq-access.mjs';

// PENDING_HOLD: how long a create whose answer was lost blocks and reserves, waiting for its server to show up in the list.
// Hetzner records a server when it accepts the POST, so one not listed by then was never made.
const DAY = 86400, HARD_MAX = 12 * 3600, REAP_GRACE = 300, PENDING_HOLD = 1800, OFF_GRACE = 300;
const billed = (seconds, hourly) => Math.ceil(Math.max(0, seconds) / 3600) * hourly;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
// Hash the canonical account key (legacy Google email or github:<id>); existing Google ids must not change.
export const memberId = (email) => sha(email.trim().toLowerCase()).slice(0, 32);
const utcDay = (t) => new Date(t * 1000).toISOString().slice(0, 10);
const monthStart = (t) => Date.parse(utcDay(t).slice(0, 7) + '-01T00:00:00Z') / 1000;
const monthEnd = (t) => { const d = new Date(t * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1000; };
const overlap = (a, b, start, end) => Math.max(0, Math.min(b, end) - Math.max(a, start));
const positive = (s) => Number.isFinite(Number(s)) && Number(s) > 0;
export function runnerEnv(env = process.env) {
  return { token: env.HCLOUD_TOKEN || '', snapshot: env.RUNNER_SNAPSHOT || '', serverType: env.RUNNER_SERVER_TYPE || 'cpx41',
    location: env.RUNNER_LOCATION || 'nbg1', dailyHours: env.RUNNER_DAILY_HOURS ?? '8', memberHours: env.RUNNER_MEMBER_HOURS || '{}',
    cap: env.RUNNER_MONTHLY_CAP_EUR ?? '30', hourly: env.RUNNER_HOURLY_EUR || '' };
}
export function runnerSchema(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS runner_keys (member TEXT PRIMARY KEY, public_key TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS runner_tokens (id TEXT PRIMARY KEY, member TEXT NOT NULL, email TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS runner_leases (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, member TEXT NOT NULL, started INTEGER NOT NULL,
      lease INTEGER NOT NULL, ended INTEGER, hourly REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS runner_days (member TEXT NOT NULL, day TEXT NOT NULL, seconds INTEGER NOT NULL, eur REAL NOT NULL, PRIMARY KEY(member, day));
    CREATE TABLE IF NOT EXISTS runner_lock (id INTEGER PRIMARY KEY CHECK(id=1), owner TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_audit (seq INTEGER PRIMARY KEY, email TEXT NOT NULL, action TEXT NOT NULL, kind TEXT NOT NULL,
      id TEXT NOT NULL, hash TEXT NOT NULL, at INTEGER NOT NULL, reason TEXT NOT NULL);`);
  // HQ and the independent reaper can start together against the same legacy database. Serialize the schema
  // observation with its alteration, not just the ALTER itself, so the second process sees the committed column.
  db.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(db.prepare('PRAGMA table_info(runner_tokens)').all().map(({ name }) => name));
    if (!columns.has('github_alias')) db.exec("ALTER TABLE runner_tokens ADD COLUMN github_alias TEXT NOT NULL DEFAULT ''");
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}
export function runnerService({ db, now = Date.now, config = runnerEnv(), fetcher = fetch, members = '', githubAliasValid = () => false, log = (s) => console.log(s) }) {
  runnerSchema(db);
  const sql = (s) => db.prepare(s);
  const seconds = () => Math.floor(now() / 1000);
  const api = hetzner({ token: config.token, fetcher });
  const currentMembers = () => parseMembers(typeof members === 'function' ? members() : members);
  const permitted = (email) => currentMembers().get(email.trim().toLowerCase())?.has('runner') === true;
  const audit = (actor, action, id = '', result = '') => sql('INSERT INTO admin_audit (email, action, kind, id, hash, at, reason) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(actor, `runner: ${action}`, 'runner', String(id), '', now(), result);
  // A cross-process lock shared by HTTP and docker-exec reaper. The heartbeat expires after a crashed process.
  const locked = async (fn) => {
    const owner = crypto.randomUUID();
    let held = false;
    for (let n = 0; n < 600; n++) {
      const r = sql(`INSERT INTO runner_lock VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner, expires=excluded.expires
        WHERE runner_lock.expires < ?`).run(owner, Date.now() + 120000, Date.now());
      if (r.changes) { held = true; break; }
      await pause(50);
    }
    if (!held) throw new RunnerError(503, 'Runner is busy. Try again shortly.');
    const beat = setInterval(() => sql('UPDATE runner_lock SET expires=? WHERE owner=?').run(Date.now() + 120000, owner), 10000);
    beat.unref();
    try { return await fn(); }
    finally { clearInterval(beat); sql('DELETE FROM runner_lock WHERE owner=?').run(owner); }
  };
  const close = (row, end) => {
    if (row.ended !== null) return;
    const until = Math.max(row.started, end);
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = sql('UPDATE runner_leases SET ended=? WHERE id=? AND ended IS NULL').run(until, row.id);
      if (r.changes) for (let at = row.started; at < until;) {
        const next = Math.min(until, (Math.floor(at / DAY) + 1) * DAY), used = next - at;
        sql(`INSERT INTO runner_days VALUES (?, ?, ?, ?) ON CONFLICT(member, day) DO UPDATE SET seconds=seconds+excluded.seconds, eur=eur+excluded.eur`)
          .run(row.member, utcDay(at), used, until === row.started ? 0 : billed(until - row.started, row.hourly) * used / (until - row.started));
        at = next;
      }
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  };
  const open = () => sql('SELECT * FROM runner_leases WHERE ended IS NULL').all();
  const leaseOf = (s) => /^\d{1,12}$/.test(s.labels?.lease_until || '') ? Number(s.labels.lease_until) : 0;
  const startedOf = (s) => Math.floor(Date.parse(s.created) / 1000);
  // Adopt live servers after a lost database, and close vanished servers conservatively at the observation time.
  const reconcile = (servers) => {
    for (const s of servers) {
      const name = s.name || `recovered-${s.id}`;
      const pending = sql('SELECT * FROM runner_leases WHERE name=?').get(name);
      if (pending && pending.id !== String(s.id) && pending.id.startsWith('pending:')) {
        // a create that was given up on (closed at no charge) whose server turns up after all is open and charged again
        sql('UPDATE runner_leases SET id=?, ended=NULL WHERE id=?').run(String(s.id), pending.id);
      } else if (!pending) {
        const start = startedOf(s);
        sql('INSERT OR IGNORE INTO runner_leases VALUES (?, ?, ?, ?, ?, NULL, ?)')
          .run(String(s.id), name, /^[a-f0-9]{32}$/.test(s.labels?.member || '') ? s.labels.member : 'unknown',
            Number.isFinite(start) ? start : seconds() - HARD_MAX, leaseOf(s), positive(config.hourly) ? Number(config.hourly) : 0);
      }
    }
    const ids = new Set(servers.map((s) => String(s.id)));
    for (const row of open()) {
      if (ids.has(row.id)) continue;
      // A timed-out create may still reach Hetzner: hold its reservation and block another for PENDING_HOLD. A server
      // that never showed up never ran, so the reservation is then released without charging its time.
      if (row.id.startsWith('pending:')) { if (seconds() >= row.started + PENDING_HOLD) close(row, row.started); continue; }
      close(row, seconds());
    }
  };
  const live = async () => { const list = await api.list('servers', { label_selector: RUNNER_LABEL }); reconcile(list); return list; };
  const dailyLimit = (id) => {
    let per;
    try { per = JSON.parse(config.memberHours); } catch { throw new RunnerError(503, 'Runner member budgets are not configured correctly.'); }
    const hours = per[id] ?? config.dailyHours;
    if (!positive(hours) || Number(hours) > 12) throw new RunnerError(503, 'Runner daily budget must be greater than zero and at most 12 hours.');
    return Math.floor(Number(hours) * 3600);
  };
  const usage = (id) => {
    const t = seconds(), start = Math.floor(t / DAY) * DAY;
    let used = sql('SELECT seconds FROM runner_days WHERE member=? AND day=?').get(id, utcDay(t))?.seconds || 0;
    for (const row of open()) if (row.member === id) used += overlap(row.started, t, start, start + DAY);
    return Math.max(0, dailyLimit(id) - used);
  };
  const month = (reserve = false) => {
    const t = seconds(), start = monthStart(t), end = monthEnd(t);
    let eur = sql('SELECT SUM(eur) eur FROM runner_days WHERE day>=? AND day<?').get(utcDay(start), utcDay(end))?.eur || 0;
    for (const row of open()) eur += billed(overlap(row.started, reserve ? Math.max(t, row.lease + REAP_GRACE) : t, start, end), row.hourly);
    return eur;
  };
  const summary = (s) => ({ id: s.id, state: s.status, ip: s.public_net?.ipv4?.ip || s.public_net?.ipv6?.ip || null, leaseUntil: leaseOf(s) });
  const status = async (email) => locked(async () => {
    const id = memberId(email), servers = (await live()).filter((s) => s.labels?.member === id);
    const until = servers.length ? Math.min(...servers.map(leaseOf)) : null;
    return { member: id, servers: servers.map(summary), pending: open().some((r) => r.member === id && r.id.startsWith('pending:')),
      secondsLeftToday: usage(id), monthSpendEur: month(), monthReservedEur: month(true), monthlyCapEur: Number(config.cap),
      warning: until !== null && until - seconds() <= 600 ? 'Your lease ends in less than ten minutes. Save your work.' : null };
  });
  const create = async (email, body) => locked(async () => {
    if (!positive(config.hourly) || !positive(config.cap)) throw new RunnerError(503, 'Runner hourly price and monthly cap must be configured.');
    const ref = branchRef(body);
    const id = memberId(email), servers = await live();
    if (servers.some((s) => s.labels?.member === id) || open().some((r) => r.member === id)) throw new RunnerError(409, 'You already have a runner or a create awaiting reconciliation.');
    const key = sql('SELECT public_key FROM runner_keys WHERE member=?').get(id)?.public_key;
    if (!key) throw new RunnerError(400, 'Save your SSH public key first.');
    const allowance = () => {
      let duration = usage(id);
      if (!duration) throw new RunnerError(429, 'No runner time remains today (UTC).');
      duration = Math.min(duration, Math.floor((Number(config.cap) - month(true) + 1e-9) / Number(config.hourly)) * 3600 - REAP_GRACE, monthEnd(seconds()) - seconds() - REAP_GRACE);
      if (duration <= 0) throw new RunnerError(429, 'The monthly runner budget is exhausted.');
      return duration;
    };
    allowance(); // fail early, but provider setup can cross a UTC day/month boundary
    // Reject ARM and accidental non-snapshot images before spending money.
    const images = await api.list('images', config.snapshot && /^\d+$/.test(config.snapshot)
      ? { type: 'snapshot' } : { type: 'snapshot', label_selector: config.snapshot || 'frostdev-runner-snapshot' });
    const image = images.filter((i) => i.type === 'snapshot' && i.architecture === 'x86' && (!/^\d+$/.test(config.snapshot) || String(i.id) === config.snapshot))
      .sort((a, b) => Date.parse(b.created) - Date.parse(a.created))[0];
    if (!image) throw new RunnerError(503, 'No x86 runner snapshot was found.');
    const types = await api.list('server_types');
    const type = types.find((s) => s.name === config.serverType && s.architecture === 'x86');
    if (!type) throw new RunnerError(503, 'The configured runner server type is not x86.');
    const firewall = await ensureFirewall(api);
    const start = seconds(), lease = start + allowance(), name = `runner-${id.slice(0, 12)}-${crypto.randomBytes(6).toString('hex')}`;
    const pending = `pending:${name}`;
    sql('INSERT INTO runner_leases VALUES (?, ?, ?, ?, ?, NULL, ?)').run(pending, name, id, start, lease, Number(config.hourly));
    // No automatic POST retry. Preserve the reservation on ALL uncertain failures; status reconciles by name. A refusal
    // (4xx) made nothing, so its reservation goes at once instead of blocking and charging the member.
    let result;
    try {
      result = await api.call('POST', '/servers', { name, server_type: type.name, location: config.location, image: image.id,
        labels: { 'frostdev-runner': '1', member: id, lease_until: String(lease) }, firewalls: [{ firewall }],
        public_net: { enable_ipv4: true, enable_ipv6: true }, start_after_create: true,
        user_data: runnerCloudInit({ key, lease, ref }) });
    } catch (e) {
      if (e?.refused) sql('DELETE FROM runner_leases WHERE id=? AND ended IS NULL').run(pending);
      throw e;
    }
    if (!Number.isSafeInteger(result.server?.id)) throw new RunnerError(503, 'Create is awaiting reconciliation. Check status.');
    sql('UPDATE runner_leases SET id=? WHERE id=?').run(String(result.server.id), pending);
    audit(email, 'created server', result.server.id);
    return { server: summary(result.server), secondsLeftToday: usage(id) };
  });
  const destroy = async (s, actor, reason) => {
    await api.call('DELETE', `/servers/${s.id}`);
    // Deletion is asynchronous. Keep charging and blocking until GET confirms absence, even on an API timeout.
    const row = sql('SELECT * FROM runner_leases WHERE id=?').get(String(s.id));
    const remaining = await api.list('servers', { label_selector: RUNNER_LABEL });
    if (!remaining.some((r) => r.id === s.id) && row) close(row, seconds());
    audit(actor, 'deleted server', s.id, reason);
    log(`runner: deleted server ${s.id} (${reason})`);
  };
  const remove = async (email) => locked(async () => {
    const servers = await live();
    for (const s of servers.filter((s) => s.labels?.member === memberId(email))) await destroy(s, email, 'member requested');
    return { ok: true };
  });
  const reap = async () => locked(async () => {
    const servers = await live(), deleted = [], failed = [];
    for (const s of servers) {
      const lease = leaseOf(s), start = startedOf(s);
      // A new server is `off` for a moment between Hetzner's create_server and start_server actions: only one that has
      // been up for OFF_GRACE is taken as powered off (the idle watcher waits 30 minutes; the lease end has its own rule).
      const reason = !lease ? 'invalid lease' : lease <= seconds() ? 'lease ended'
        : s.status === 'off' && (!Number.isFinite(start) || seconds() - start >= OFF_GRACE) ? 'powered off'
        : !Number.isFinite(start) || seconds() - start >= HARD_MAX ? 'hard maximum age' : '';
      if (!reason) continue;
      try { await destroy(s, 'runner-reaper', reason); deleted.push(s.id); }
      catch { audit('runner-reaper', 'delete failed', s.id, reason); log(`runner: delete failed for server ${s.id}`); failed.push(s.id); }
    }
    return { deleted, failed };
  });
  const authenticate = (authorization) => {
    const match = /^Bearer (fd_runner_[A-Za-z0-9_-]{43})$/i.exec(authorization || '');
    if (!match) return null;
    const row = sql('SELECT email, github_alias FROM runner_tokens WHERE hash=?').get(sha(match[1]));
    // No bearer is ever resolved through an alias. Tokens minted by a linked browser session retain that binding,
    // and also require the canonical account's explicit runner grant, just as a Google-issued token does.
    return row && permitted(row.email) && (!row.github_alias || githubAliasValid(row.github_alias, row.email)) ? row.email : null;
  };
  const handle = async (req, res, sub, session, { readJson, reply, siteOrigin }) => {
    const actor = session.email, id = memberId(actor);
    // Audit every attempt, including invalid methods/bodies and failures, without recording any submitted data.
    const known = /^\/(?:status|server|key|tokens(?:\/[a-f0-9]{24})?)$/.test(sub);
    const action = known ? `${req.method} ${sub.startsWith('/tokens/') ? '/tokens/:id' : sub}` : 'unknown route';
    audit(actor, action);
    try {
      if (!known) throw new RunnerError(404, 'No such runner route.');
      if (!permitted(actor) && session.who.role !== 'admin') throw new RunnerError(403, 'Not available for your account.');
      if (session.bearer && sub.startsWith('/tokens')) throw new RunnerError(403, 'Manage tokens in HQ after browser sign-in.');
      if (req.method !== 'GET' && !session.bearer && (req.headers.origin !== siteOrigin || req.headers['x-csrf-token'] !== session.csrf)) throw new RunnerError(403, 'Request refused.');
      let value, statusCode = 200;
      if (sub === '/status' && req.method === 'GET') value = await status(actor);
      else if (sub === '/server' && req.method === 'POST') { value = await create(actor, await readJson(req, 4096)); statusCode = 201; }
      else if (sub === '/server' && req.method === 'DELETE') value = await remove(actor);
      else if (sub === '/key' && req.method === 'GET') value = { publicKey: sql('SELECT public_key FROM runner_keys WHERE member=?').get(id)?.public_key || '' };
      else if (sub === '/key' && req.method === 'PUT') {
        const b = await readJson(req, 16384);
        const key = validateKey(b.publicKey);
        sql('INSERT INTO runner_keys VALUES (?, ?) ON CONFLICT(member) DO UPDATE SET public_key=excluded.public_key').run(id, key);
        value = { ok: true };
      } else if (sub === '/tokens' && req.method === 'GET') value = { tokens: sql('SELECT id, created FROM runner_tokens WHERE member=? ORDER BY created').all(id) };
      else if (sub === '/tokens' && req.method === 'POST') {
        if (!permitted(actor)) throw new RunnerError(403, 'An API token requires an HQ_MEMBERS runner grant.');
        if (sql('SELECT COUNT(*) n FROM runner_tokens WHERE member=?').get(id).n >= 20) throw new RunnerError(429, 'Revoke an old token first (20 per member).');
        const token = `fd_runner_${crypto.randomBytes(32).toString('base64url')}`, tokenId = crypto.randomBytes(12).toString('hex');
        const alias = session.auth_provider === 'github' && session.auth_identity !== actor ? session.auth_identity : '';
        sql('INSERT INTO runner_tokens (id, member, email, hash, created, github_alias) VALUES (?, ?, ?, ?, ?, ?)')
          .run(tokenId, id, actor, sha(token), now(), alias);
        value = { id: tokenId, token }; statusCode = 201;
      } else if (/^\/tokens\/[a-f0-9]{24}$/.test(sub) && req.method === 'DELETE') {
        sql('DELETE FROM runner_tokens WHERE member=? AND id=?').run(id, sub.slice(8)); value = { ok: true };
      } else throw new RunnerError(405, 'That method is not allowed here.');
      return reply(res, statusCode, value);
    } catch (e) {
      const code = e instanceof RunnerError ? e.status : [400, 413, 415].includes(e.status) ? e.status : 503;
      audit(actor, `${action} failed`, '', String(code));
      return reply(res, code, { error: e instanceof RunnerError ? e.message : 'Runner request could not be completed.' });
    }
  };
  return { handle, authenticate, audit, status, create, remove, reap };
}
export function branchRef(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some((k) => !['branch', 'pr'].includes(k)) || (body.branch !== undefined && body.pr !== undefined)) throw new RunnerError(400, 'Choose a branch or a PR, not both.');
  if (body.pr !== undefined) {
    if (!Number.isSafeInteger(body.pr) || body.pr < 1 || body.pr > 9999999) throw new RunnerError(400, 'PR must be a positive number.');
    return `refs/pull/${body.pr}/head`;
  }
  const branch = body.branch ?? 'main';
  if (typeof branch !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/.test(branch) || branch.includes('..') || branch.includes('//') || branch.endsWith('/') || branch.endsWith('.') || branch.split('/').some((s) => s.startsWith('.') || s.endsWith('.lock'))) throw new RunnerError(400, 'Use a valid branch name.');
  return `refs/heads/${branch}`;
}
export function validateKey(text) {
  if (typeof text !== 'string' || text.length > 12000 || /[\r\n\0]/.test(text)) throw new RunnerError(400, 'Paste one SSH public key.');
  const match = /^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256) ([A-Za-z0-9+/]+={0,2})(?: [^\r\n]*)?$/.exec(text.trim());
  if (!match) throw new RunnerError(400, 'Use an Ed25519, RSA or P-256 SSH public key.');
  try {
    const b = Buffer.from(match[2], 'base64');
    if (b.toString('base64').replace(/=+$/, '') !== match[2].replace(/=+$/, '')) throw new Error();
    let at = 0;
    const part = () => { const size = b.readUInt32BE(at); at += 4; if (!size || at + size > b.length) throw new Error(); const p = b.subarray(at, at + size); at += size; return p; };
    if (part().toString() !== match[1]) throw new Error();
    if (match[1] === 'ssh-ed25519') { if (part().length !== 32) throw new Error(); }
    else if (match[1] === 'ssh-rsa') { part(); if (part().length < 256) throw new Error(); }
    else { if (part().toString() !== 'nistp256' || part().length !== 65) throw new Error(); }
    if (at !== b.length) throw new Error();
  } catch { throw new RunnerError(400, 'The SSH public key is malformed or too short (RSA needs at least 2048 bits).'); }
  return `${match[1]} ${match[2]}`; // discard comments, including possible personal identifiers
}
