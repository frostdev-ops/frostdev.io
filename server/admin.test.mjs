// Local HTTP Google fake and real gallery/SQLite/bundle reader. No credentials or external services.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, afterEach, test } from 'node:test';
import vm from 'node:vm';
import { gallery, fromEnv, modFacts } from './gallery.mjs';
import { adminFileType, galleryAdmin } from './gallery-admin.mjs';
import { FAILURES, requestDecisions } from './request-decisions.mjs';
import { checkCode, describe, glaze } from '../scripts/looks.mjs';

const ORIGIN = 'https://frostdev.io', ROOT = '/hq', CALLBACK = '/glaze/admin/callback';
const CLIENT = 'fake-client', SECRET = 'fake-secret', EMAIL = 'owner@example.edu';
const tmp = mkdtempSync(path.join(os.tmpdir(), 'gallery-admin-test-'));
const MB = glaze('modbundle.js');
const MEDIA = glaze('media.js');
const te = new TextEncoder();
const KEY = await MB.makeKey();
const curated = JSON.parse(readFileSync(`src/data/looks/${readdirSync('src/data/looks').find((f) => f.endsWith('.json'))}`, 'utf8'));
const described = describe((await checkCode(curated.code)).look);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3u8AAAAASUVORK5CYII=', 'base64');
const HOSTILE = '<img src=x onerror="alert(1)"></script><script>alert(2)</script>';
const codes = new Map(), exchanges = [];
let g, base, clock, dir, googleBase, seq = 0, flowSeq = 0;
const sha = (v) => crypto.createHash('sha256').update(v).digest('base64url');
const token = (claims, header = { alg: 'RS256', typ: 'JWT' }) => [header, claims].map((v) => Buffer.from(JSON.stringify(v)).toString('base64url')).concat('signature-from-trusted-token-endpoint').join('.');
const google = http.createServer((req, res) => {
  let body = '';
  req.on('data', (b) => { body += b; });
  req.on('end', () => {
    const args = Object.fromEntries(new URLSearchParams(body)); exchanges.push(args);
    const expected = codes.get(args.code); codes.delete(args.code);
    if (!expected || args.client_id !== CLIENT || args.client_secret !== SECRET || args.redirect_uri !== `${ORIGIN}${CALLBACK}`
      || args.grant_type !== 'authorization_code' || sha(args.code_verifier || '') !== expected.challenge) {
      res.writeHead(400, { 'content-type': 'application/json' }); return res.end('{}');
    }
    res.writeHead(expected.status || 200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id_token: expected.token || token({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234', exp: clock / 1000 + 3600,
      iat: clock / 1000, nonce: expected.nonce, email: EMAIL, email_verified: true, ...expected.claims }) }));
  });
});
let googleReady;
const startGoogle = () => (googleReady ||= new Promise((resolve, reject) => {
  google.once('error', reject);
  google.listen(0, '127.0.0.1', () => { googleBase = `http://127.0.0.1:${google.address().port}`; resolve(); });
}));
after(() => { google.closeAllConnections(); google.close(); rmSync(tmp, { recursive: true, force: true }); });
afterEach(async () => { await g?.close(); g = null; });
const options = (over = {}) => ({ db: path.join(dir, 'gallery.db'), now: () => clock, ipHeader: 'x-real-ip',
  googleClientId: CLIENT, googleClientSecret: SECRET, adminEmails: ` ${EMAIL.toUpperCase()},second@example.edu `,
  googleFetch: (url, init) => { assert.equal(url, 'https://oauth2.googleapis.com/token'); assert.equal(init.redirect, 'error'); return fetch(`${googleBase}/token`, init); }, ...over });
const open = async (over) => { g = gallery(options(over)); const a = await g.listen(0, '127.0.0.1'); base = `http://127.0.0.1:${a.port}`; };
const start = async (over) => { await startGoogle(); dir = mkdtempSync(path.join(tmp, 'g-')); clock = Date.parse('2026-10-17T12:00:00Z'); codes.clear(); exchanges.length = 0; await open(over); };
const at = (p, { cookie, method = 'GET', origin, csrf, body, headers = {} } = {}) => fetch(`${base}${p}`, {
  method, redirect: 'manual', headers: { ...(cookie && { cookie }), ...(origin !== undefined && { origin }), ...(csrf !== undefined && { 'x-csrf-token': csrf }),
    ...(body !== undefined && { 'content-type': 'application/json' }), ...headers }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
});
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const begin = async (claims = {}, opts = {}) => {
  const r = await request('/login', { method: 'POST', origin: ORIGIN, ...opts });
  assert.equal(r.status, 303);
  const url = new URL(r.headers.get('location'));
  assert.equal(url.origin, 'https://accounts.google.com');
  assert.equal(url.searchParams.get('scope'), 'openid email');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('redirect_uri'), `${ORIGIN}${CALLBACK}`);
  const code = `code-${++flowSeq}`;
  codes.set(code, { challenge: url.searchParams.get('code_challenge'), nonce: url.searchParams.get('nonce'), claims });
  return { code, state: url.searchParams.get('state'), cookie: cookies(r), response: r };
};
const request = (p, options) => at(`${ROOT}${p}`, options);
const finish = (f, over = {}) => at(`${CALLBACK}?state=${f.state}&code=${f.code}`, { cookie: f.cookie, ...over });
const login = async (claims = {}) => {
  const r = await finish(await begin(claims));
  assert.equal(r.status, 303, await r.text());
  assert.equal(r.headers.get('location'), ROOT);
  const cookie = cookies(r);
  const data = await (await request('/api/data', { cookie })).json();
  return { cookie, csrf: data.csrf, response: r };
};
const action = (route, who, reason = '') => request(`/api/${route}`, { method: 'POST', origin: ORIGIN, ...who, body: { reason } });
const seedLook = (status = 'pending', over = {}) => {
  const row = { id: `c-${(++seq).toString(16).padStart(10, '0')}`, name: `Look ${seq}`, credit: 'Student', created: new Date(clock).toISOString(),
    tags: '[]', code: curated.code, fingerprint: `test-${seq}`, described: JSON.stringify(described), status,
    decision: JSON.stringify({ person: 'Check the background.', first: { model: 'first', quality: 2.4 }, escalation: { model: 'second', decision: 'person', rationale: 'Read it carefully.' } }),
    reason: '', token: 'private-submitter-token', decided: clock, media: '', ...over };
  const keys = Object.keys(row);
  g.db.prepare(`INSERT INTO looks (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...Object.values(row));
  return row;
};
const seedMod = async (status = 'pending', { manifest = {}, files = { 'page.html': te.encode(HOSTILE), 'picture.png': PNG, 'note.txt': te.encode(HOSTILE) }, ...over } = {}) => {
  const packed = await MB.pack(files, { glaze: 1, name: `Mod ${++seq}`, version: '1.0.0', author: { name: 'Student' }, ...manifest }, KEY);
  const got = await MB.read(packed.bytes), facts = modFacts(got);
  writeFileSync(path.join(dir, 'mods', `${got.hash}.glazemod`), packed.bytes);
  const row = { id: got.id, hash: got.hash, version: got.version, name: facts.name, credit: facts.credit, key: got.key, summary: JSON.stringify(facts),
    permissions: JSON.stringify(facts.permissions), status, decision: JSON.stringify({ person: 'Check its picture.', review: { overview: HOSTILE, summary: 'Local only.', recommendation: 'Ask a person.', rationale: 'Check media.', decision: 'person', model: 'fake-model', commands: ['cat page.html', 'find . -type f'], rounds: 3 } }),
    reason: '', token: 'private-submitter-token', decided: clock, created: clock, ...over };
  const keys = Object.keys(row);
  g.db.prepare(`INSERT INTO mods (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...Object.values(row));
  return { ...row, packed };
};

test('dashboard is entirely off without any required environment value; public gallery still works', async () => {
  for (const key of ['googleClientId', 'googleClientSecret', 'adminEmails']) {
    await start({ [key]: '' });
    for (const route of ['', '/', '/login', '/callback', '/api/data', '/app.js', '/style.css', '/logout', '/files/looks/c-0000000001']) {
      const r = await request(route, route === '/logout' ? { method: 'POST' } : {});
      assert.equal(r.status, 404, `${key}: ${route}`); assert.equal(r.headers.get('cache-control'), 'no-store');
    }
    assert.equal((await fetch(`${base}/glaze/looks/api/looks`)).status, 200);
    await g.close(); g = null;
  }
  const config = fromEnv({ GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: SECRET, ADMIN_EMAILS: EMAIL });
  assert.equal(config.googleClientId, CLIENT); assert.equal(config.googleClientSecret, SECRET); assert.equal(config.adminEmails, EMAIL);
});

test('full login: PKCE, cookie binding, claims and exact case-insensitive allowlist; only hashes retained', async () => {
  await start();
  const f = await begin({ email: EMAIL.toUpperCase() });
  const flow = g.db.prepare('SELECT * FROM admin_flows').get();
  assert.equal(flow.state, sha(f.state)); assert.notEqual(flow.browser, f.cookie.split('=')[1]);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', `Path=${CALLBACK};`]) assert.ok(f.response.headers.get('set-cookie').includes(flag), flag);
  const r = await finish(f); assert.equal(r.status, 303);
  const c = cookies(r), session = g.db.prepare('SELECT * FROM admin_sessions').get();
  const raw = /__Secure-fd_hq=([^;]+)/.exec(c)[1];
  assert.equal(session.token, sha(raw)); assert.equal(session.email, EMAIL);
  assert.equal(session.expires, clock + 12 * 3600e3); assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_flows').get().n, 0);
  assert.equal(exchanges.length, 1); assert.equal(exchanges[0].code_verifier, flow.verifier);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/hq;', 'Max-Age=43200']) assert.ok(r.headers.getSetCookie().some((v) => v.startsWith('__Secure-fd_hq=') && v.includes(flag)), flag);
  for (const p of ['', '/', '/app.js', '/charts.js', '/gallery.js', '/viewer.js', '/style.css', '/frostdev-icon.webp', '/api/data', '/api/glaze']) {
    const page = await request(p, { cookie: c }); assert.equal(page.status, 200, p);
    assert.equal(page.headers.get('cache-control'), 'no-store'); assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(!page.headers.get('content-security-policy').includes('unsafe-inline'));
  }
  assert.equal((await request('/api/data', { cookie: `${c}; __Secure-fd_hq=${raw}` })).status, 401, 'ambiguous session cookies refused');
});

test('wrong or unverified email, issuer, audience, nonce, expiry and malformed tokens are refused identically', async () => {
  await start();
  const failures = [ { email: 'stranger@example.edu' }, { email: `${EMAIL}.evil` }, { email_verified: false }, { email_verified: 'true' },
    { nonce: 'wrong' }, { exp: clock / 1000 }, { exp: '9999999999' }, { iss: 'https://evil.example' }, { aud: 'other-client' },
    { aud: [CLIENT] }, { azp: 'other-client' }, { iat: clock / 1000 + 120 }, { sub: '' } ];
  let message;
  for (let i = 0; i < failures.length; i++) {
    const f = await begin(failures[i], { headers: { 'x-real-ip': `198.51.100.${i + 1}` } });
    const r = await finish(f);
    assert.equal(r.status, 403, JSON.stringify(failures[i]));
    const text = await r.text(); message ||= text; assert.equal(text, message); assert.ok(!cookies(r).includes('__Secure-fd_hq='));
  }
  const f = await begin({}, { headers: { 'x-real-ip': '203.0.113.3' } }); codes.get(f.code).token = 'not.a.token';
  assert.equal((await finish(f)).status, 403);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_sessions').get().n, 0);
});

test('bad state, wrong browser, expired flow, replayed state and replayed code never authenticate', async () => {
  await start();
  const f = await begin();
  assert.equal((await finish({ ...f, state: 'x'.repeat(43) })).status, 403);
  assert.equal((await finish(f, { cookie: `__Secure-fd_hq_flow=${'x'.repeat(43)}` })).status, 403);
  assert.equal(exchanges.length, 0);
  const pair = await Promise.all([finish(f), finish(f)]);
  assert.deepEqual(pair.map((r) => r.status).sort(), [303, 403]); assert.equal(exchanges.length, 1);
  const next = await begin();
  assert.equal((await finish({ ...next, code: f.code })).status, 403, 'Google refuses already exchanged code');
  assert.equal((await finish(next)).status, 403, 'failed exchange consumes state');
  const stale = await begin(); clock += 10 * 60e3;
  assert.equal((await finish(stale)).status, 403);
  const denied = await begin();
  assert.equal((await at(`${CALLBACK}?state=${denied.state}&error=access_denied`, { cookie: denied.cookie })).status, 403);
  assert.equal((await finish(denied)).status, 403);
});

test('the sign-in page lets browsers send their Origin and follow the redirect to Google, styled before any session', async () => {
  await start();
  const page = await request('/login');
  assert.equal(page.headers.get('referrer-policy'), 'same-origin', 'no-referrer makes browsers send Origin: null on POST');
  assert.match(page.headers.get('content-security-policy'), /form-action 'self' https:\/\/accounts\.google\.com https:\/\/github\.com;/);
  const html = await page.text();
  assert.match(html, /href="\/hq\/style\.css"/);
  assert.match(html, /<form method="post" action="\/hq\/login">/);
  assert.match(html, /<script src="\/hq\/login\.js" defer><\/script>/);
  assert.doesNotMatch(html, /<script(?! src=)|<style|\sstyle=|\sonclick=/i);
  const css = await request('/style.css');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /^text\/css/);
});

test('sign-in preserves a review link and rotates the prior HQ session without sending it to the callback', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('CREATE TABLE admin_flows (state TEXT PRIMARY KEY, browser TEXT NOT NULL, verifier TEXT NOT NULL, nonce TEXT NOT NULL, expires INTEGER NOT NULL)');
  const now = Date.parse('2026-10-17T12:00:00Z');
  let nonce;
  const admin = galleryAdmin({ db, siteOrigin: ORIGIN, now: () => now, clientKey: () => 'client', googleClientId: CLIENT,
    googleClientSecret: SECRET, adminEmails: EMAIL, googleFetch: async () => Response.json({ id_token: token({
      iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234', exp: now / 1000 + 600, iat: now / 1000, nonce, email: EMAIL, email_verified: true,
    }) }) });
  const call = async (route, method = 'GET', headers = {}) => {
    const response = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, writeHead(status, h) { this.status = status; Object.assign(this.headers, h); }, end(body) { this.body = body; } };
    await admin.handle({ method, headers }, response, new URL(route, ORIGIN));
    return response;
  };
  const old = 'o'.repeat(43);
  db.prepare('INSERT INTO admin_sessions (token, email, csrf, expires) VALUES (?, ?, ?, ?)').run(sha(old), EMAIL, 'csrf', now + 600e3);
  const hash = '#looks/c-0000000001';
  const script = await call('/hq/login.js');
  const event = { currentTarget: { action: '/hq/login' } };
  vm.runInNewContext(script.body, { URLSearchParams, location: { hash }, document: { querySelectorAll: () => [{ addEventListener: (_, fn) => fn(event) }] } });
  const start = await call(event.currentTarget.action, 'POST', { origin: ORIGIN, cookie: `__Secure-fd_hq=${old}` });
  assert.equal(start.status, 303);
  const params = new URL(start.headers.location).searchParams;
  nonce = params.get('nonce');
  const callback = await call(`${CALLBACK}?state=${params.get('state')}&code=new`, 'GET', { cookie: start.headers['set-cookie'].split(';')[0] });
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.location, `${ROOT}${hash}`);
  assert.match(callback.headers['set-cookie'][0], /Path=\/glaze\/admin\/callback; Max-Age=0/);
  assert.match(callback.headers['set-cookie'][1], /Path=\/hq; Max-Age=43200/);
  assert.equal((await call('/hq', 'GET', { cookie: `__Secure-fd_hq=${old}` })).headers.location, '/hq/login');
  assert.equal((await call('/hq', 'GET', { cookie: callback.headers['set-cookie'][1].split(';')[0] })).status, 200);
});

test('login starts require the site Origin and are limited per trusted client network, including IPv6 /64', async () => {
  await start();
  assert.equal((await request('/login', { method: 'POST' })).status, 403);
  assert.equal((await request('/login', { method: 'POST', origin: 'https://evil.example' })).status, 403);
  assert.equal((await request('/login')).status, 200);
  for (let i = 0; i < 10; i++) await begin({}, { headers: { 'x-real-ip': `2001:db8:1:2::${i + 1}` } });
  const limited = await request('/login', { method: 'POST', origin: ORIGIN, headers: { 'x-real-ip': '2001:db8:1:2::beef' } });
  assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '3600');
  await begin({}, { headers: { 'x-real-ip': '2001:db8:1:3::1' } });
  const buckets = g.db.prepare('SELECT * FROM admin_login_limits').all(); assert.equal(buckets.length, 2); assert.ok(!JSON.stringify(buckets).includes('2001:db8'));
  clock += 3600e3; await begin({}, { headers: { 'x-real-ip': '2001:db8:1:2::1' } });
});

test('statistics files and the gallery numbers are private, read only by name from STATS_DIR, and never public', async () => {
  const stats = mkdtempSync(path.join(tmp, 'stats-'));
  writeFileSync(path.join(stats, 'kiln.json'), JSON.stringify({ days: [{ day: '2026-11-17' }], rows: [], note: HOSTILE }));
  writeFileSync(path.join(stats, 'secret.json'), '{"no":1}');
  await start({ statsDir: stats, reviewsPerDay: 300, modReviewsPerDay: 40, mailUrl: 'smtp://mail.invalid' });
  for (const p of ['/api/stats/kiln', '/api/glaze']) assert.equal((await request(p)).status, 401, p);
  const who = await login();
  const kiln = await request('/api/stats/kiln', who);
  assert.equal(kiln.status, 200); assert.match(kiln.headers.get('content-type'), /^application\/json/);
  assert.equal(kiln.headers.get('cache-control'), 'no-store');
  assert.equal((await kiln.json()).note, HOSTILE, 'the file is passed on as it is, not encoded twice');
  for (const name of ['secret', 'site', '..%2Fsecret', '../secret', 'KILN']) assert.equal((await request(`/api/stats/${name}`, who)).status, 404, name);
  seedLook('pending'); seedLook('published'); seedLook('published', { created: new Date(clock - 40 * 86400e3).toISOString() });
  seedLook('published', { created: '2026-09-17' });
  g.db.prepare("INSERT INTO rejected VALUES ('Nope', 'x', ?, ?)").run(JSON.stringify({ first: { cost: 0.5 }, escalation: { cost: 0.25 } }), '2026-10-17');
  g.db.prepare("INSERT INTO rejected VALUES ('Old', 'x', ?, ?)").run(JSON.stringify({ first: { cost: 1 } }), '2026-09-17');
  const mod = await seedMod('published', { decision: JSON.stringify({ review: { cost: 1 } }) });
  g.db.prepare("INSERT INTO quota VALUES ('all', '', '2026-10-17', 7)").run();
  const n = await (await request('/api/glaze', who)).json();
  assert.deepEqual(n.looks, { pending: 1, published: 3 }); assert.deepEqual(n.mods, { published: 1 }); assert.equal(n.modsLive, 1);
  assert.equal(n.days['2026-09-17'], undefined);
  assert.equal(n.curated, readdirSync('src/data/looks').filter((f) => f.endsWith('.json')).length);
  assert.deepEqual(n.days['2026-10-17'], { looks: { pending: 1, published: 1, declined: 1 }, mods: { published: 1 } }, 'the 40-day-old Look is left out');
  assert.equal(n.spent30, 1.75); assert.equal(n.mail, false); assert.equal(n.limits, true);
  g.db.prepare("INSERT INTO meta (k, v) VALUES ('blocklist', ?)").run(Buffer.from(JSON.stringify({ list: { seq: 1, mods: [mod.id], bundles: [], authors: [] } })));
  assert.equal((await (await request('/api/glaze', who)).json()).modsLive, 0);
  assert.deepEqual(n.reviewsToday, { looks: 7, looksLimit: 300, mods: 0, modsLimit: 40 });
  assert.ok(!JSON.stringify(n).includes('private-submitter-token'));
  await g.close(); g = null;
  await start({ statsDir: '' }); const again = await login();
  assert.equal((await request('/api/stats/kiln', again)).status, 404, 'no folder, no statistics');
});

test('the old dashboard addresses send the browser to HQ; the OAuth callback stays where Google expects it', async () => {
  await start();
  for (const [from, to] of [['/glaze/admin', '/hq'], ['/glaze/admin/', '/hq'], ['/glaze/admin/app.js', '/hq'], ['/glaze/admin/kiln-stats/', '/hq#kiln'], ['/glaze/admin/kiln-stats', '/hq#kiln']]) {
    const r = await at(from);
    assert.equal(r.status, 302, from); assert.equal(r.headers.get('location'), to, from); assert.equal(r.headers.get('set-cookie'), null);
  }
  assert.equal((await at('/glaze/admin/api/looks/c-0000000001/approve', { method: 'POST', origin: ORIGIN })).status, 404, 'no decision through the old address');
  assert.equal((await at('/glaze/admin/login', { method: 'POST', origin: ORIGIN })).status, 404, 'sign-in starts only at /hq/login');
  // a session is HQ's alone: its cookie is never sent under /glaze/admin
  const who = await login();
  assert.equal((await at('/glaze/admin/api/data', who)).status, 302);
  assert.equal(who.response.headers.get('location'), '/hq');
});

test('every private route refuses without a session; sessions persist, expire and sign out with CSRF and Origin', async () => {
  await start();
  const look = seedLook(), mod = await seedMod();
  const routes = ['/app.js', '/charts.js', '/gallery.js', '/requests.js', '/api/requests', '/api/glaze', '/api/stats/kiln', '/api/live', '/api/data', '/api/audit?before=20', `/api/looks/${look.id}`, `/api/mods/${mod.id}/${mod.hash}`,
    `/files/looks/${look.id}`, `/files/mods/${mod.id}/${mod.hash}?path=page.html`, `/bundles/mods/${mod.id}/${mod.hash}`, '/unknown'];
  for (const p of routes) {
    assert.equal((await request(p)).status, 401, p);
    assert.equal((await request(p, { cookie: `__Secure-fd_hq=${'a'.repeat(43)}` })).status, 401, p);
  }
  for (const p of ['/logout', `/api/looks/${look.id}/approve`, `/api/mods/${mod.id}/${mod.hash}/remove`]) assert.equal((await request(p, { method: 'POST', origin: ORIGIN, body: { reason: '' } })).status, 401);
  assert.equal((await request('')).headers.get('location'), `${ROOT}/login`);
  const who = await login();
  await g.close(); await open(); assert.equal((await request('/api/data', who)).status, 200, 'stored session survives restart');
  for (const missing of [{ cookie: who.cookie }, { cookie: who.cookie, csrf: who.csrf, origin: 'https://evil.example' }, { cookie: who.cookie, origin: ORIGIN, csrf: 'wrong' }, { cookie: who.cookie, origin: ORIGIN }]) {
    assert.equal((await request('/logout', { method: 'POST', ...missing })).status, 403);
    assert.equal((await action(`looks/${look.id}/approve`, missing)).status, 403);
  }
  assert.equal((await request(`/api/looks/${look.id}/approve`, { method: 'POST', cookie: who.cookie, csrf: who.csrf, body: { reason: '' } })).status, 403);
  const r = await request('/logout', { method: 'POST', origin: ORIGIN, ...who }); assert.equal(r.status, 200); assert.match(cookies(r), /__Secure-fd_hq=/);
  assert.equal((await request('/api/data', who)).status, 401);
  const fresh = await login(); clock += 12 * 3600e3;
  assert.equal((await request('/api/data', fresh)).status, 401);
  g.sweep(); assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_sessions').get().n, 0);
});

test('Looks and every mod version include declined records, queue reasons, reviewer details, permissions and no submitter tokens', async () => {
  await start({ limits: false }); const who = await login();
  const a = seedLook('pending', { name: HOSTILE, credit: HOSTILE }), b = seedLook('declined');
  const mod = await seedMod('pending', { manifest: { name: 'Permissions', permissions: [{ id: 'todo', why: HOSTILE }, { id: 'network:api.weather.gov', why: 'Weather' }] }, files: { 'hooks.js': te.encode('glaze.todo();') } });
  await seedMod('declined', { manifest: { name: 'Permissions', version: '2.0.0', permissions: [{ id: 'todo', why: 'Due dates' }] }, files: { 'hooks.js': te.encode('glaze.todo();') } });
  const data = await (await request('/api/data', who)).json();
  assert.equal(data.looks.length, 2); assert.equal(data.mods.length, 2); assert.equal(data.limits, false);
  assert.equal(data.looks[0].person, 'Check the background.'); assert.ok(data.looks.some((r) => r.id === b.id));
  assert.ok(!JSON.stringify(data).includes('private-submitter-token'));
  const l = await (await request(`/api/looks/${a.id}`, who)).json(); assert.equal(l.name, HOSTILE); assert.equal(l.code, curated.code); assert.equal(l.decision.first.quality, 2.4);
  const m = await (await request(`/api/mods/${mod.id}/${mod.hash}`, who)).json();
  assert.equal(m.versions.length, 2); assert.deepEqual(m.decision.review.commands, ['cat page.html', 'find . -type f']); assert.equal(m.decision.review.rounds, 3);
  assert.equal(m.permissions[0].why, HOSTILE); assert.match(m.permissions[0].means, /To Do/); assert.ok(m.summary.hosts.includes('api.weather.gov'));
  for (const route of ['', '/app.js', '/charts.js', '/gallery.js', '/viewer.js', '/style.css']) { const text = await (await request(route, who)).text(); assert.ok(!text.includes(HOSTILE)); assert.ok(!text.includes('private-submitter-token')); }
});

test('all six moderation actions share CLI state transitions and atomically record actor, item, time and reason', async () => {
  await start(); const who = await login();
  for (const kind of ['looks', 'mods']) for (const verb of ['approve', 'decline', 'remove']) {
    const web = kind === 'looks' ? seedLook() : await seedMod();
    const cli = kind === 'looks' ? seedLook() : await seedMod();
    const suffix = `${kind}/${web.id}${web.hash ? `/${web.hash}` : ''}/${verb}`;
    const reason = `Reason for ${verb}`;
    const r = await action(suffix, who, reason); assert.equal(r.status, 200, await r.text());
    const to = { approve: 'published', decline: 'declined', remove: 'removed' }[verb];
    assert.equal(kind === 'looks' ? g.decide(cli.id, to, reason) : await g.decideMod(cli.id, cli.hash, to, reason), true);
    const table = kind, key = kind === 'looks' ? 'id' : 'hash', value = web.hash || web.id;
    const row = g.db.prepare(`SELECT status, reason, decided FROM ${table} WHERE ${key} = ?`).get(value);
    assert.deepEqual({ ...row }, { status: to, reason, decided: clock });
    const record = g.db.prepare('SELECT * FROM admin_audit WHERE email = ? ORDER BY seq DESC LIMIT 1').get(EMAIL);
    assert.equal(record.action, to); assert.equal(record.kind, kind); assert.equal(record.id, web.id); assert.equal(record.hash, web.hash || ''); assert.equal(record.at, clock); assert.equal(record.reason, reason);
    assert.equal((await action(suffix, who, reason)).status, 409, 'stale action refused');
  }
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_audit').get().n, 12, 'six browser and six CLI decisions');
  const row = seedLook();
  assert.equal((await action(`looks/${row.id}/decline`, who, '  ')).status, 400);
  assert.equal((await request(`/api/looks/${row.id}/approve`, { ...who, method: 'GET' })).status, 404);
  g.db.exec("CREATE TRIGGER reject_admin_audit BEFORE INSERT ON admin_audit BEGIN SELECT RAISE(ABORT, 'audit unavailable'); END;");
  assert.equal((await action(`looks/${row.id}/approve`, who)).status, 500);
  assert.equal(g.db.prepare('SELECT status FROM looks WHERE id = ?').get(row.id).status, 'pending', 'no decision without audit');
});

test('CSRF, Origin, JSON type and request body limits protect decisions; blocked and altered bundles cannot be approved', async () => {
  await start(); const who = await login(); const row = seedLook();
  for (const auth of [{ cookie: who.cookie, origin: ORIGIN }, { ...who, origin: 'null' }, { ...who, origin: 'https://evil.example' }, { ...who, origin: ORIGIN, csrf: 'bad' }]) {
    assert.equal((await request(`/api/looks/${row.id}/approve`, { ...auth, method: 'POST', body: { reason: '' } })).status, 403);
  }
  assert.equal((await action(`looks/${row.id}/approve`, who, 'x'.repeat(5000))).status, 413);
  assert.equal((await request(`/api/looks/${row.id}/approve`, { ...who, origin: ORIGIN, method: 'POST', body: '{}', headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await request(`/api/looks/${row.id}/approve`, { ...who, origin: ORIGIN, method: 'POST', body: 'null' })).status, 400);
  const mod = await seedMod();
  g.db.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('blocklist', ?)").run(Buffer.from(JSON.stringify({ list: { seq: 1, mods: [mod.id], bundles: [], authors: [] } })));
  assert.equal((await action(`mods/${mod.id}/${mod.hash}/approve`, who)).status, 409);
  g.db.prepare("DELETE FROM meta WHERE k='blocklist'").run();
  writeFileSync(path.join(dir, 'mods', `${mod.hash}.glazemod`), '<html>changed</html>');
  assert.equal((await action(`mods/${mod.id}/${mod.hash}/approve`, who)).status, 409);
  assert.equal((await request(`/bundles/mods/${mod.id}/${mod.hash}`, who)).status, 404);
  const detail = await (await request(`/api/mods/${mod.id}/${mod.hash}`, who)).json(); assert.ok(detail.fileError); assert.equal(detail.decision.review.model, 'fake-model');
});

test('admin bundle/file routes serve inert text, sniff media, force binary downloads, and refuse disguises and traversal', async () => {
  await start(); const who = await login();
  const badPNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from('<svg onload="alert(1)"></svg>')]);
  const mod = await seedMod('pending', { files: { 'page.html': te.encode(HOSTILE), 'note.txt': te.encode(HOSTILE), 'picture.png': PNG, 'bad.png': badPNG, 'font.woff2': Buffer.from('wOF2\x00binary') } });
  const route = `/files/mods/${mod.id}/${mod.hash}`;
  const text = await request(`${route}?path=page.html`, who);
  assert.equal(text.status, 200); assert.equal(text.headers.get('content-type'), 'text/plain; charset=utf-8'); assert.equal(await text.text(), HOSTILE);
  assert.equal(text.headers.get('cache-control'), 'no-store'); assert.equal(text.headers.get('x-content-type-options'), 'nosniff'); assert.match(text.headers.get('content-security-policy'), /sandbox/);
  const pic = await request(`${route}?path=picture.png`, who); assert.equal(pic.headers.get('content-type'), 'image/png'); assert.deepEqual(Buffer.from(await pic.arrayBuffer()), PNG);
  assert.equal((await request(`${route}?path=bad.png`, who)).status, 415);
  const binary = await request(`${route}?path=font.woff2`, who); assert.equal(binary.headers.get('content-type'), 'application/octet-stream'); assert.match(binary.headers.get('content-disposition'), /attachment/);
  assert.equal((await request(`${route}?path=__proto__`, who)).status, 404);
  for (const p of ['../gallery.db', '/etc/passwd', '../../mods', 'missing.txt']) assert.equal((await request(`${route}?path=${encodeURIComponent(p)}`, who)).status, 404);
  const download = await request(`/bundles/mods/${mod.id}/${mod.hash}`, who); assert.equal(download.headers.get('content-type'), 'application/zip'); assert.match(download.headers.get('content-disposition'), /attachment; filename="[a-z2-7]{16}-[\w-]{43}\.glazemod"/);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), Buffer.from(mod.packed.bytes));
  for (const p of ['<svg onload="alert(1)"/>', '<html><script>alert(1)</script></html>']) assert.equal(adminFileType(Buffer.from(p)), 'text/plain; charset=utf-8');
  const modified = Buffer.from(mod.packed.bytes); modified[0] ^= 1; writeFileSync(path.join(dir, 'mods', `${mod.hash}.glazemod`), modified);
  assert.equal((await request(`${route}?path=picture.png`, who)).status, 404);
});

test('pending Look media and mod background animation are private; Lottie is plain text and decline cleans Look media', async () => {
  await start(); const who = await login();
  const lottie = Buffer.from(JSON.stringify({ v: '5.7.0', fr: 30, ip: 0, op: 60, w: 200, h: 120, layers: [] }));
  const checked = MEDIA.check(new Uint8Array(lottie), 'bg'); assert.ok(checked);
  const hash = await MEDIA.sha(checked.bytes);
  writeFileSync(path.join(dir, 'media', hash), checked.bytes);
  const row = seedLook('pending', { media: hash, described: JSON.stringify({ ...described, media: { type: 'lottie', hash } }) });
  const r = await request(`/files/looks/${row.id}`, who); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8'); assert.deepEqual(JSON.parse(await r.text()), JSON.parse(Buffer.from(checked.bytes)));
  assert.equal((await fetch(`${base}/glaze/looks/api/media/${hash}`)).status, 404);
  const mod = await seedMod('pending', { manifest: { parts: { bg: { media: { type: 'lottie', src: './motion.json' } } } }, files: { 'motion.json': checked.bytes } });
  const detail = await (await request(`/api/mods/${mod.id}/${mod.hash}`, who)).json(); assert.equal(detail.summary.media.path, 'motion.json');
  assert.equal((await request(`/files/mods/${mod.id}/${mod.hash}?path=motion.json`, who)).headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal((await action(`looks/${row.id}/decline`, who, 'Please change the background.')).status, 200);
  assert.equal((await request(`/files/looks/${row.id}`, who)).status, 404);
});

test('private video review supports bounded byte ranges without bypassing authentication or file checks', async () => {
  await start(); const who = await login();
  const box = (type, body = Buffer.alloc(0)) => {
    const header = Buffer.alloc(8); header.writeUInt32BE(body.length + 8); header.write(type, 4);
    return Buffer.concat([header, body]);
  };
  // A drawing track with an empty sample table: Glaze 3.3.5 removes a track without a handler, and a movie left with none
  // isn't a video any more.
  const full = (type, body) => box(type, Buffer.concat([Buffer.alloc(4), body]));
  const hdlr = full('hdlr', Buffer.concat([Buffer.alloc(4), Buffer.from('vide'), Buffer.alloc(13)]));
  const trak = box('trak', box('mdia', Buffer.concat([hdlr, box('minf', box('stbl', full('stsd', Buffer.alloc(4))))])));
  const video = Buffer.concat([box('ftyp', Buffer.from('isom\x00\x00\x00\x00isom')), box('moov', trak), box('mdat', Buffer.from(HOSTILE))]);
  const checked = MEDIA.check(new Uint8Array(video), 'bg'); assert.equal(checked?.mime, 'video/mp4');
  const hash = await MEDIA.sha(checked.bytes);
  writeFileSync(path.join(dir, 'media', hash), checked.bytes);
  const look = seedLook('pending', { media: hash });
  const mod = await seedMod('pending', { manifest: { parts: { bg: { media: { type: 'video', src: './movie.mp4' } } } },
    files: { 'movie.mp4': video, 'fake.png': Buffer.concat([PNG.subarray(0, 8), Buffer.from(HOSTILE)]) } });
  const routes = [`/files/looks/${look.id}`, `/files/mods/${mod.id}/${mod.hash}?path=movie.mp4`];
  for (const route of routes) {
    const full = await request(route, who);
    assert.equal(full.status, 200); assert.equal(full.headers.get('content-length'), String(video.length));
    assert.deepEqual(Buffer.from(await full.arrayBuffer()), video);
    for (const [range, start, end] of [['bytes=0-0', 0, 0], ['bytes=20-', 20, video.length - 1], ['bytes=-16', video.length - 16, video.length - 1], ['bytes=8-999999', 8, video.length - 1]]) {
      const r = await request(route, { ...who, headers: { range } });
      assert.equal(r.status, 206, range);
      assert.equal(r.headers.get('content-range'), `bytes ${start}-${end}/${video.length}`);
      assert.equal(r.headers.get('content-length'), String(end - start + 1));
      assert.equal(r.headers.get('accept-ranges'), 'bytes');
      assert.equal(r.headers.get('content-type'), 'video/mp4');
      assert.equal(r.headers.get('cache-control'), 'no-store');
      assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(r.headers.get('content-disposition'), 'inline');
      assert.match(r.headers.get('content-security-policy'), /sandbox/);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()), video.subarray(start, end + 1));
    }
    for (const range of [`bytes=${video.length}-`, 'bytes=9-2', 'bytes=-0', `bytes=${'9'.repeat(400)}-`]) {
      const r = await request(route, { ...who, headers: { range } });
      assert.equal(r.status, 416, range); assert.equal(r.headers.get('content-range'), `bytes */${video.length}`);
    }
    for (const headers of [{ range: 'bytes=0-1,4-5' }, { range: 'bytes=oops' }, { range: 'bytes=0-1', 'if-range': '"unknown"' }]) {
      const r = await request(route, { ...who, headers });
      assert.equal(r.status, 200); assert.deepEqual(Buffer.from(await r.arrayBuffer()), video);
    }
    assert.equal((await request(route, { headers: { range: 'bytes=0-1' } })).status, 401);
  }
  assert.equal((await request(`/files/mods/${mod.id}/${mod.hash}?path=fake.png`, { ...who, headers: { range: 'bytes=0-1' } })).status, 415);
  writeFileSync(path.join(dir, 'mods', `${mod.hash}.glazemod`), HOSTILE);
  assert.equal((await request(routes[1], { ...who, headers: { range: 'bytes=0-1' } })).status, 404);
  clock += 12 * 3600e3;
  assert.equal((await request(routes[0], { ...who, headers: { range: 'bytes=0-1' } })).status, 401);
});

test('audit pages can reach older records and have no public route; nginx and Docker stage the complete private surface', async () => {
  await start(); const who = await login();
  for (let i = 0; i < 205; i++) g.db.prepare('INSERT INTO admin_audit (email, action, kind, id, hash, at, reason) VALUES (?, ?, ?, ?, ?, ?, ?)').run(EMAIL, 'removed', 'looks', 'c-0000000001', '', clock, HOSTILE);
  const recent = (await (await request('/api/data', who)).json()).audit;
  assert.equal(recent.length, 200); assert.equal(recent[0].seq, 205);
  const older = await (await request(`/api/audit?before=${recent.at(-1).seq}`, who)).json(); assert.equal(older.length, 5); assert.equal(older.at(-1).seq, 1);
  assert.equal((await request('/api/audit?before=oops', who)).status, 400);
  const conf = readFileSync('ops/public-site.nginx.conf', 'utf8');
  for (const match of [/location = \/hq \{([^}]+)\}/, /location \^~ \/hq\/ \{([^}]+)\}/, /location = \/glaze\/admin \{([^}]+)\}/, /location \^~ \/glaze\/admin\/ \{([^}]+)\}/]) {
    const body = conf.match(match)?.[1]; assert.ok(body);
    for (const text of ['access_log off;', 'client_max_body_size 4k;', 'proxy_pass http://127.0.0.1:8788;', 'proxy_set_header X-Real-IP $remote_addr;', 'proxy_cache off;', 'Cache-Control "no-store"']) assert.ok(body.includes(text), text);
    assert.ok(!body.includes('Cookie ""'));
  }
  const docker = readFileSync('server/Dockerfile', 'utf8'), deploy = readFileSync('ops/deploy-gallery.sh', 'utf8');
  assert.match(docker, /COPY gallery-admin\.mjs/); assert.match(docker, /COPY admin admin\//); assert.match(docker, /COPY [^\n]*\brequests\.mjs/);
  assert.match(deploy, /cp [^\n]*server\/requests\.mjs/);
  assert.match(deploy, /cp server\/gallery-admin\.mjs/); assert.match(deploy, /cp -R server\/admin/);
  assert.match(deploy, /-v \/var\/lib\/frostdev-stats\/out:\/stats:ro/); assert.match(deploy, /STATS_DIR=\/stats/);
  assert.doesNotMatch(conf, /auth_request|kiln-stats|_kiln_stats_session/, 'the old statistics page and its gate are gone');
  assert.match(conf, /location = \/kiln\/stats \{\s*return 302 \/hq#kiln;/);
});

test('browser UI keeps hostile names and reviews in text sinks, separates mods and Looks, and declines with a reason and CSRF', async () => {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.dataset = {}; this.attrs = {}; this.style = {}; this.value = ''; this._text = ''; this.classList = { toggle() {}, add() {}, remove() {} }; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => n.textContent).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this._text = ''; this.children = nodes; }
    get lastChild() { return this.children.at(-1); }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this }); }
    focus() {} scrollIntoView() {}
  }
  const ids = ['workspace', 'activity', 'gallery-title', 'count-mods', 'count-looks', 'message', 'filters', 'search', 'list', 'detail', 'limits', 'audit', 'older'];
  const nodes = Object.fromEntries(ids.map((id) => [id, new Node()]));
  const id = 'a'.repeat(16), hash = 'b'.repeat(43);
  const mod = { kind: 'mods', id, hash, name: HOSTILE, credit: HOSTILE, version: '1.0.0', status: 'pending', created: 1, person: HOSTILE };
  const look = { kind: 'looks', id: 'c-0000000001', name: 'Look', credit: 'Kai', status: 'published', created: 2 };
  const posts = [];
  const fakeFetch = async (url, init = {}) => {
    if (url.endsWith('/api/data')) return Response.json({ email: EMAIL, csrf: 'session-csrf', looks: [look], mods: [mod], audit: [], limits: true, blocklist: null });
    if (url.endsWith(`/api/mods/${id}/${hash}`)) return Response.json({ ...mod, key: 'k', decision: { person: HOSTILE, review: { decision: 'accept', reason: HOSTILE, rationale: HOSTILE } }, summary: { warnings: [HOSTILE] }, permissions: [{ id: 'todo', why: HOSTILE }], files: [], versions: [] });
    if (url.endsWith(`/api/mods/${id}/${hash}/decline`)) { posts.push({ url, init }); mod.status = 'declined'; return Response.json({ ok: true }); }
    throw new Error(`Unexpected UI fetch ${url}`);
  };
  const location = { hash: `#glaze/mods/pending/${id}/${hash}`, assign() {} };
  const context = vm.createContext({ document: { hidden: false, getElementById: (k) => nodes[k], createElement: (tag) => new Node(tag), createTextNode: (text) => { const n = new Node('#text'); n.textContent = text; return n; } },
    location, window: { addEventListener() {} }, fetch: fakeFetch, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, console, GalleryViewer: {} });
  vm.runInContext(readFileSync('server/admin/gallery.js', 'utf8'), context);
  const seen = [];
  await context.HQGallery.start({ toast() {}, onData: (d) => seen.push(d.email) });
  assert.deepEqual(seen, [EMAIL], 'the shell is told who is signed in');
  context.HQGallery.show({ section: 'mods', filter: 'pending', id, hash });
  const wait = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 2)); assert.ok(f()); };
  await wait(() => nodes.detail.textContent.includes('Reviewer'));
  assert.ok(nodes.list.textContent.includes(HOSTILE)); assert.ok(nodes.detail.textContent.includes(HOSTILE));
  assert.ok(!nodes.list.textContent.includes('Look'), 'mods and Looks are listed separately');
  assert.equal(nodes['count-mods'].textContent, '1');
  const find = (node, tag, text) => node.tagName === tag && (!text || node.textContent === text) ? node : node.children.map((n) => find(n, tag, text)).find(Boolean);
  await find(nodes.detail, 'button', 'Decline…').fire('click');
  assert.equal(posts.length, 0, 'decline asks first');
  await find(nodes.detail, 'button', 'Decline').fire('click');
  assert.equal(posts.length, 0, 'decline needs a reason');
  find(nodes.detail, 'textarea').value = HOSTILE;
  await find(nodes.detail, 'button', 'Decline').fire('click');
  await wait(() => posts.length === 1);
  assert.equal(posts[0].init.headers['x-csrf-token'], 'session-csrf'); assert.equal(posts[0].init.method, 'POST'); assert.deepEqual(JSON.parse(posts[0].init.body), { reason: HOSTILE });
});

test('HQ handles a malformed bookmark, opens old Look links, and reports failed sign-out', async () => {
  const nodes = new Map(), events = {}, routes = [], assigned = [];
  const node = () => ({ events: {}, classList: { remove() {} }, addEventListener(type, fn) { this.events[type] = fn; },
    replaceChildren() {}, setAttribute() {}, removeAttribute() {} });
  const getNode = (id) => { if (!nodes.has(id)) nodes.set(id, node()); return nodes.get(id); };
  const location = { hash: '#%xx', assign: (path) => assigned.push(path) };
  let logout = 403;
  const context = vm.createContext({
    document: { getElementById: getNode, querySelector: getNode, body: node() }, location,
    history: { replaceState: (_, __, hash) => { location.hash = hash; } },
    window: { addEventListener: (type, fn) => { events[type] = fn; } },
    HQCharts: { el: node, fmt: String },
    HQGallery: { start: async (ctx) => ctx.onData({ csrf: 'csrf', email: EMAIL, looks: [], mods: [] }), show: (r) => routes.push(r) },
    fetch: async (url, init) => {
      if (url === '/hq/api/me') return Response.json({ email: EMAIL, csrf: 'csrf', role: 'admin', sections: ['kiln-stats', 'requests', 'crucible', 'admin'] });
      if (url !== '/hq/logout') return Response.json({ error: 'Not collected' }, { status: 404 });
      assert.equal(init.headers['x-csrf-token'], 'csrf');
      return Response.json(logout === 200 ? { ok: true } : { error: 'Request refused.' }, { status: logout });
    }, setInterval() {}, setTimeout() {}, clearTimeout() {},
  });
  vm.runInContext(readFileSync('server/admin/app.js', 'utf8'), context);
  for (let i = 0; i < 10; i++) await new Promise((resolve) => setImmediate(resolve)); // who is signed in comes first (GET /hq/api/me)
  await events.hashchange();
  assert.match(context.document.title, /^Overview/);
  location.hash = '#looks/c-1234567890';
  await events.hashchange();
  assert.equal(routes.at(-1).id, 'c-1234567890');
  assert.equal(location.hash, '#glaze/looks/all/c-1234567890');
  await getNode('logout').events.click();
  assert.equal(getNode('message').textContent, 'Request refused.');
  assert.equal(getNode('logout').disabled, false);
  assert.deepEqual(assigned, []);
  logout = 200;
  await getNode('logout').events.click();
  assert.deepEqual(assigned, ['/hq/login']);
});

test('refreshing an explorer keeps its filters and display mode and disconnects the old chart observer', () => {
  const node = (tag) => ({ tag, children: [], events: {}, attrs: {}, style: {}, clientWidth: 800,
    append(...children) { this.children.push(...children); }, replaceChildren(...children) { this.children = children; },
    addEventListener(type, listener) { this.events[type] = listener; }, setAttribute(key, value) { this.attrs[key] = value; } });
  let disconnected = 0;
  const context = vm.createContext({ document: { createElement: node, createElementNS: (_, tag) => node(tag) },
    ResizeObserver: class { observe() {} disconnect() { disconnected++; } } });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  const find = (elm, predicate) => predicate(elm) ? elm : elm.children?.map((child) => find(child, predicate)).find(Boolean);
  const host = node('main'), config = {
    data: { days: Array.from({ length: 8 }, (_, i) => ({ day: `2026-10-0${i + 1}`, final: true })), generated: '2026-10-09T00:00:00Z',
      countries: ['US'], clients: ['browser'], rows: [[7, 0, 0, 0, 0, 0, 2]] },
    kinds: [{ id: 'people', name: 'People', clients: ['browser'] }], defaultKinds: ['people'],
    selects: [{ id: 'group', label: 'Files', options: [['', 'All'], ['sdk', 'SDK']], test: () => true }],
    item: { title: 'Files', head: 'File', of: () => ({ key: 0, name: 'SDK' }) }, tables: [],
  };
  const before = context.HQCharts.Explorer(host, config);
  find(host, (elm) => elm.textContent === '7 days').events.click();
  const select = find(host, (elm) => elm.tag === 'select');
  select.value = 'sdk'; select.events.change();
  find(host, (elm) => elm.textContent === 'Show as table').events.click();
  before.destroy();
  const after = context.HQCharts.Explorer(host, config, before.state);
  assert.equal(disconnected, 1);
  assert.equal(find(host, (elm) => elm.textContent === '7 days').attrs['aria-pressed'], 'true');
  assert.equal(find(host, (elm) => elm.tag === 'select').value, 'sdk');
  assert.ok(find(host, (elm) => elm.textContent === 'Show as chart'));
  after.destroy();
});

test('byte sniffing permits only the explicit media formats; renamed active documents remain text', () => {
  const webp = Buffer.alloc(20); webp.write('RIFF'); webp.writeUInt32LE(12, 4); webp.write('WEBP', 8);
  const avif = Buffer.alloc(24); avif.writeUInt32BE(24); avif.write('ftypavif', 4);
  const mp4 = Buffer.from(avif); mp4.write('isom', 8);
  const webm = Buffer.concat([Buffer.from('1a45dfa3', 'hex'), Buffer.from('....webm............')]);
  for (const [bytes, type] of [[PNG, 'image/png'], [Buffer.from('ffd8ffe0', 'hex'), 'image/jpeg'], [Buffer.from('GIF89a123456789'), 'image/gif'], [webp, 'image/webp'], [avif, 'image/avif'], [mp4, 'video/mp4'], [webm, 'video/webm']]) assert.equal(adminFileType(bytes), type);
  for (const bytes of [Buffer.from('<html/>'), Buffer.from('<svg/>'), Buffer.from('{"v":"5.7"}'), Buffer.from('RIFF<script>WEBP'), Buffer.from('not a PNG'), Buffer.alloc(0)]) assert.equal(adminFileType(bytes), 'text/plain; charset=utf-8');
});

test('revoking an allowlisted email invalidates its persisted session; Google errors consume the flow without a session', async () => {
  await start(); const who = await login();
  await g.close(); await open({ adminEmails: 'different@example.edu' });
  assert.equal((await request('/api/data', who)).status, 401);
  await g.close(); await open();
  for (const status of [400, 500]) {
    const f = await begin(); codes.get(f.code).status = status;
    assert.equal((await finish(f)).status, 403); assert.equal((await finish(f)).status, 403);
  }
  const f = await begin(); codes.get(f.code).token = token({ nonce: 'wrong' }, { alg: 'none' });
  assert.equal((await finish(f)).status, 403);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_flows').get().n, 0);
});

test('dashboard requeue requires Origin and CSRF, audits the admin email, refuses removed mods and drains again', async () => {
  await start(); const who = await login();
  const mod = await seedMod('published');
  const route = `mods/${mod.id}/${mod.hash}/requeue`;
  for (const headers of [{ ...who, csrf: '' }, { ...who, origin: 'https://evil.example' }, { ...who, origin: 'null' }]) {
    assert.equal((await action(route, headers)).status, 403);
  }
  assert.equal((await action(route, who, 'Use the current reviewer.')).status, 200);
  assert.equal((await fetch(`${base}/glaze/mods/api/mods/${mod.id}/${mod.hash}.glazemod`)).status, 404);
  await g.drain();
  const row = g.db.prepare('SELECT * FROM mods WHERE hash = ?').get(mod.hash);
  assert.equal(row.status, 'pending'); assert.equal(row.tries, 1); assert.equal(row.epoch, 1);
  assert.ok(JSON.parse(row.decision).review.failed, 'the drain retried with the current (unconfigured) reviewer');
  const entry = g.db.prepare("SELECT * FROM admin_audit WHERE action = 'queued'").get();
  assert.equal(entry.email, EMAIL); assert.equal(entry.hash, mod.hash); assert.equal(entry.reason, 'Use the current reviewer.');
  const removed = await seedMod('removed');
  assert.equal((await action(`mods/${removed.id}/${removed.hash}/requeue`, who)).status, 409);
  const look = seedLook(); assert.equal((await action(`looks/${look.id}/requeue`, who)).status, 400);
  for (const status of ['pending', 'declined', 'queued']) {
    const item = await seedMod(status); assert.equal((await action(`mods/${item.id}/${item.hash}/requeue`, who)).status, 200); await g.drain();
  }
});

test('highlighter renders hostile HTML, closing script tags and bidi as inert text in every supported language', () => {
  class Text { constructor(text) { this.textContent = text; this.nodeType = 3; } }
  class Element {
    constructor(tag) { assert.equal(tag, 'span'); this.tagName = tag; this.children = []; this.nodeType = 1; }
    set textContent(text) { this.children = [new Text(text)]; }
    get textContent() { return this.children.map(n => n.textContent).join(''); }
    set innerHTML(_) { throw new Error('markup sink'); }
    append(...nodes) { this.children.push(...nodes); }
  }
  const context = vm.createContext({ document: { createElement: tag => new Element(tag), createTextNode: t => new Text(t) } });
  vm.runInContext(readFileSync('server/admin/viewer.js', 'utf8'), context);
  const viewer = context.GalleryViewer;
  const source = '</script><img src=x onerror="alert(1)">\u202Econst safe = "no";\u2066\u0000';
  for (const lang of ['js', 'json', 'html', 'css', 'md', 'glsl', 'text']) {
    const parent = new Element('span'); viewer.highlight(parent, source, lang);
    assert.equal(parent.textContent, viewer.visible(source));
    assert.match(parent.textContent, /⟦U\+202E⟧/); assert.match(parent.textContent, /⟦U\+2066⟧/); assert.match(parent.textContent, /⟦U\+0000⟧/);
    for (const child of parent.children) {
      if (child.nodeType === 1) { assert.equal(child.tagName, 'span'); assert.ok(child.children.every(n => n.nodeType === 3)); }
      else assert.equal(child.nodeType, 3);
    }
  }
  for (const file of ['app.js', 'charts.js', 'crucible.js', 'gallery.js', 'viewer.js']) assert.doesNotMatch(readFileSync(`server/admin/${file}`, 'utf8'), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(|\.srcdoc/);
});

// ---- Crucible: HQ forwards an allowlist of Crucible's local admin routes (a fake Crucible here) -------------------------
const CRUCIBLE_SECRET = 'crucible-admin-secret';
const crucibleSeen = [];
let crucibleAnswer = () => [200, { ok: true }];
const fakeCrucible = http.createServer((req, res) => {
  let body = '';
  req.on('data', (b) => { body += b; });
  req.on('end', () => {
    crucibleSeen.push({ method: req.method, url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null });
    const [status, answer] = crucibleAnswer(req);
    res.writeHead(status, { 'content-type': 'application/json' }); res.end(typeof answer === 'string' ? answer : JSON.stringify(answer));
  });
});
let crucibleBase;
let crucibleReady;
after(() => { fakeCrucible.closeAllConnections(); fakeCrucible.close(); });
const startCrucible = async (over = {}) => {
  await (crucibleReady ||= new Promise((resolve, reject) => {
    fakeCrucible.once('error', reject);
    fakeCrucible.listen(0, '127.0.0.1', () => { crucibleBase = `http://127.0.0.1:${fakeCrucible.address().port}/admin`; resolve(); });
  }));
  crucibleSeen.length = 0; crucibleAnswer = () => [200, { ok: true }];
  await start({ crucibleAdminUrl: crucibleBase, crucibleAdminSecret: CRUCIBLE_SECRET, ...over });
  return login();
};
const cr = (p, who, { method = 'GET', body, ...rest } = {}) => request(`/api/crucible${p}`, { method, ...who, ...(method !== 'GET' && { origin: ORIGIN }), ...(body !== undefined && { body }), ...rest });
const STATS = { packs: { public: 3, link: 9, hidden: 1 }, versions: 14, files: 40, storageBytes: 123456789, installsToday: 5, installsByDay: [{ day: '2026-11-20', n: 5 }], openReports: 2, uploadsPending: 0 };

test('crucible: needs HQ sign-in, sends only the admin secret (no cookie, no visitor IP) and passes the answer on', async () => {
  const who = await startCrucible();
  crucibleAnswer = () => [200, STATS];
  assert.equal((await request('/api/crucible/stats')).status, 401);
  assert.equal((await request('/api/crucible/stats', { method: 'POST', origin: ORIGIN, body: {} })).status, 401);
  assert.equal((await request('/api/crucible/packs?visibility=link')).status, 401, 'private packs are listed to a session only');
  assert.equal(crucibleSeen.length, 0, 'nothing reaches Crucible without a session');
  const r = await cr('/stats', who, { headers: { 'x-real-ip': '203.0.113.9', 'x-forwarded-for': '203.0.113.9', 'x-crucible-admin': 'visitor-guess' } });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), STATS);
  assert.equal(crucibleSeen.length, 1);
  const [seen] = crucibleSeen;
  assert.equal(seen.method, 'GET'); assert.equal(seen.url, '/admin/stats');
  assert.equal(seen.headers['x-crucible-admin'], CRUCIBLE_SECRET);
  for (const h of ['x-real-ip', 'x-forwarded-for', 'cookie', 'x-csrf-token', 'origin', 'forwarded']) assert.equal(seen.headers[h], undefined, h);
  // the query is rebuilt from known parameters only
  assert.equal((await cr('/packs?visibility=public', who)).status, 200);
  assert.equal((await cr('/packs?visibility=link', who)).status, 200);
  assert.equal((await cr('/packs?hidden=1', who)).status, 200);
  assert.equal((await cr('/reports?state=closed', who)).status, 200);
  assert.deepEqual(crucibleSeen.slice(1).map((s) => s.url), ['/admin/packs?visibility=public', '/admin/packs?visibility=link', '/admin/packs?hidden=1', '/admin/reports?state=closed']);
});

test('crucible: only allowlisted routes and methods, ids checked, mutations need Origin and CSRF', async () => {
  const who = await startCrucible();
  const pack = 'pk_abc123', version = `pv_${'a'.repeat(26)}`, report = `rpt_${'b'.repeat(26)}`, sha256 = 'c'.repeat(64), user = '123456789012345678';
  const refused = [
    ['/internal/forget', 'POST', 404], ['/../internal/forget', 'GET', 404], ['/health', 'GET', 404], ['/packs/pk_abc123', 'GET', 404],
    ['/users/123456789012345678', 'GET', 405], ['/stats', 'POST', 405], ['/stats', 'PUT', 405], ['/blocklist', 'PATCH', 405], ['/reports', 'DELETE', 405],
    ['/packs/a!b/hide', 'POST', 404], ['/packs/ab/hide', 'POST', 404], ['/versions/pv_SHOUT/takedown', 'POST', 404], ['/reports/rpt_1/close', 'POST', 404],
    ['/comments/a-b/remove', 'POST', 404], ['/blocklist/ABC', 'DELETE', 404], [`/blocklist/${'C'.repeat(64)}`, 'DELETE', 404], ['/bans/12345', 'DELETE', 404],
    ['/users/abc', 'DELETE', 404], ['/packs%2F..%2Fstats', 'GET', 404],
    ['/packs?visibility=evil', 'GET', 400], ['/packs?other=1', 'GET', 400], ['/packs?hidden=1&hidden=1', 'GET', 400], ['/stats?x=1', 'GET', 400], ['/reports?state=open%0a', 'GET', 400],
  ];
  for (const [p, method, status] of refused) assert.equal((await cr(p, who, { method, ...(method === 'POST' && { body: {} }) })).status, status, `${method} ${p}`);
  const bodies = [
    [`/packs/${pack}/takedown`, {}], [`/packs/${pack}/takedown`, { reason: ' \u0000 ' }], [`/versions/${version}/takedown`, { reason: 'x', blockAll: 'yes' }],
    ['/blocklist', { sha256: 'C'.repeat(64), reason: 'r' }], ['/blocklist', { sha256, reason: '' }], ['/bans', { userId: '42', reason: 'spam' }], ['/bans', { userId: user, reason: 7 }],
    [`/reports/${report}/close`, { outcome: 5 }],
  ];
  for (const [p, body] of bodies) assert.equal((await cr(p, who, { method: 'POST', body })).status, 400, `${p} ${JSON.stringify(body)}`);
  // CSRF and Origin, as the gallery's own actions
  for (const headers of [{ ...who, csrf: '' }, { ...who, csrf: 'wrong' }]) {
    assert.equal((await request(`/api/crucible/packs/${pack}/hide`, { method: 'POST', origin: ORIGIN, ...headers, body: {} })).status, 403);
    assert.equal((await request(`/api/crucible/bans/${user}`, { method: 'DELETE', origin: ORIGIN, ...headers })).status, 403);
  }
  for (const origin of ['https://evil.example', 'null']) assert.equal((await request(`/api/crucible/users/${user}`, { method: 'DELETE', origin, ...who })).status, 403);
  assert.equal((await request(`/api/crucible/users/${user}`, { method: 'DELETE', ...who })).status, 403, 'no Origin');
  assert.equal(crucibleSeen.length, 0, 'nothing refused reached Crucible');
  // every allowed mutation goes through, with a body rebuilt from known fields
  const allowed = [
    ['POST', `/reports/${report}/close`, { outcome: 'dealt with', extra: 1 }, { outcome: 'dealt with' }],
    ['POST', `/packs/${pack}/takedown`, { reason: ' Stolen work\u202e ', blockAll: true, owner: 'x' }, { reason: 'Stolen work', blockAll: true }],
    ['POST', `/versions/${version}/takedown`, { reason: 'Malware' }, { reason: 'Malware', blockAll: false }],
    ['POST', `/packs/${pack}/hide`, {}, null], ['POST', `/packs/${pack}/restore`, {}, null],
    ['POST', '/comments/cm_1/remove', {}, null], ['POST', '/comments/cm_1/restore', {}, null],
    ['POST', '/blocklist', { sha256, reason: 'bad file' }, { sha256, reason: 'bad file' }], ['DELETE', `/blocklist/${sha256}`, undefined, null],
    ['POST', '/bans', { userId: user, reason: 'spam' }, { userId: user, reason: 'spam' }], ['DELETE', `/bans/${user}`, undefined, null], ['DELETE', `/users/${user}`, undefined, null],
  ];
  for (const [method, p, body] of allowed) assert.equal((await cr(p, who, { method, body })).status, 200, `${method} ${p}`);
  assert.deepEqual(crucibleSeen.map((s) => [s.method, s.url, s.body]), allowed.map(([m, p, , sent]) => [m, `/admin${p}`, sent]));
  assert.ok(crucibleSeen.every((s) => s.headers['x-crucible-admin'] === CRUCIBLE_SECRET && !s.headers['x-real-ip'] && !s.headers.cookie));
  const audit = g.db.prepare("SELECT * FROM admin_audit WHERE kind = 'crucible' ORDER BY seq").all();
  assert.equal(audit.length, allowed.length);
  assert.ok(audit.every((a) => a.email === EMAIL));
  assert.deepEqual([audit[1].action, audit[1].id, audit[1].reason], ['crucible: took down pack', pack, 'Stolen work']);
  assert.deepEqual([audit[11].action, audit[11].id], ['crucible: deleted the data of account', user]);
});

test('crucible: clear messages when it is not set up, down, refusing the secret or failing', async () => {
  let who = await startCrucible({ crucibleAdminSecret: '' });
  let r = await cr('/stats', who);
  assert.equal(r.status, 503);
  const body = await r.json();
  assert.equal(body.setup, false); assert.match(body.error, /CRUCIBLE_ADMIN_SECRET/);
  assert.equal(crucibleSeen.length, 0);
  await g.close();
  // a port nothing listens on
  const closed = http.createServer(); await new Promise((resolve) => closed.listen(0, '127.0.0.1', resolve));
  const port = closed.address().port; await new Promise((resolve) => closed.close(resolve));
  who = await startCrucible({ crucibleAdminUrl: `http://127.0.0.1:${port}/admin` });
  r = await cr('/stats', who);
  assert.equal(r.status, 503); assert.match((await r.json()).error, /isn’t answering/);
  await g.close();
  who = await startCrucible();
  const mapped = [
    [[403, { error: 'refused', message: 'Wrong secret.' }], 502, /must match \/etc\/crucible\.env/],
    [[401, { error: 'x' }], 502, /admin secret/],
    [[404, { error: 'not-found', message: 'There is no such pack.' }], 404, /^There is no such pack\.$/],
    [[409, { error: 'conflict', message: 'Already gone.' }], 409, /^Already gone\.$/],
    [[500, { error: 'internal', message: 'Something broke.' }], 502, /Crucible failed \(500\): Something broke\./],
    [[200, 'not json'], 502, /without JSON/],
  ];
  for (const [answer, status, message] of mapped) {
    crucibleAnswer = () => answer;
    const res = await cr('/packs/pk_abc123/hide', who, { method: 'POST', body: {} });
    assert.equal(res.status, status, JSON.stringify(answer));
    assert.match((await res.json()).error, message);
  }
  assert.equal(g.db.prepare("SELECT COUNT(*) n FROM admin_audit WHERE kind = 'crucible'").get().n, 0, 'failed actions are not audited');
  // the page's script is served to a session only
  assert.equal((await request('/crucible.js', who)).status, 200);
  assert.equal((await request('/crucible.js')).status, 401);
});

test('crucible: lists bans and passes report subjects on; an older Crucible without GET /bans answers 404', async () => {
  const who = await startCrucible();
  const BANS = { bans: [{ id: '123456789012345678', name: 'Spammer', reason: 'spam', seen: '2026-11-20T10:00:00.000Z' }] };
  const REPORTS = { reports: [
    { id: 'rpt_' + 'a'.repeat(26), target: { type: 'comment', id: 'cm_1' }, pack: 'pk_abc123', by: { id: '223456789012345678', name: 'R', avatarUrl: null }, reason: 'offensive', text: '',
      subject: { text: HOSTILE, by: { id: '323456789012345678', name: 'W', avatarUrl: null }, deleted: false, hidden: true } },
    { id: 'rpt_' + 'b'.repeat(26), target: { type: 'version', id: 'pv_' + 'c'.repeat(26) }, pack: 'pk_abc123', by: null, reason: 'broken', text: '',
      subject: { title: 'Pack', slug: 'pack', visibility: 'public', hidden: false, version: '1.2', number: 3 } },
    { id: 'rpt_' + 'd'.repeat(26), target: { type: 'pack', id: 'pk_gone' }, pack: null, by: null, reason: 'other', text: '', subject: null },
  ] };
  crucibleAnswer = (req) => (req.url === '/admin/bans' ? [200, BANS] : [200, REPORTS]);
  let r = await cr('/bans', who);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), BANS);
  r = await cr('/reports', who);
  assert.deepEqual(await r.json(), REPORTS, 'subjects pass through unchanged');
  assert.deepEqual(crucibleSeen.map((s) => [s.method, s.url]), [['GET', '/admin/bans'], ['GET', '/admin/reports']]);
  assert.equal((await cr('/bans?all=1', who)).status, 400);
  assert.equal((await cr('/bans', who, { method: 'PUT' })).status, 405);
  crucibleAnswer = () => [404, { error: 'not-found', message: 'There is no such endpoint.' }];
  r = await cr('/bans', who);
  assert.equal(r.status, 404, 'the page shows its by-id fallback on a 404');
  assert.match((await r.json()).error, /no such endpoint/);
});

test('crucible: a Blueprint report (kept on its packs row) links its page through subject.url, nothing else', () => {
  const context = vm.createContext({ HQCharts: {}, console, URL }); // the page's globals it uses here
  vm.runInContext(readFileSync('server/admin/crucible.js', 'utf8'), context);
  const { blueprintHref } = context.HQCrucible;
  const url = 'https://frostdev.io/kiln/crucible/blueprints/KS-7H2K-9M3P';
  assert.equal(blueprintHref({ kind: 'blueprint', slug: null, code: 'KS-7H2K-9M3P', url, title: 'Hut', visibility: 'link', hidden: false }), url);
  assert.equal(blueprintHref({ kind: 'blueprint', url: 'http://127.0.0.1:4321/kiln/crucible/blueprints/KS-7H2K-9M3P' }), 'http://127.0.0.1:4321/kiln/crucible/blueprints/KS-7H2K-9M3P');
  for (const bad of ['javascript:alert(1)//kiln/crucible/blueprints/x', 'https://frostdev.io/kiln/crucible/pack', 'data:text/html,x', 7, undefined])
    assert.equal(blueprintHref({ kind: 'blueprint', url: bad }), '', String(bad));
  assert.equal(blueprintHref({ title: 'Pack', slug: 'pack', url }), '', 'a pack links by its slug, as before');
  assert.equal(blueprintHref(null), '');
  // the queue uses it for a reported Blueprint and for a comment on one (subject.on)
  const source = readFileSync('server/admin/crucible.js', 'utf8');
  assert.match(source, /blueprintHref\(s\)/); assert.match(source, /blueprintHref\(s\?\.on\)/);
});

test('crucible UI: private (link-only) packs get a tile and a list with Hide, Restore and Take down; signed-out shares show no owner; reports find them', async () => {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.disabled = false; this.isConnected = true;
      this.classList = { add: (c) => { this.className = `${this.className} ${c}`.trim(); } }; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    get firstChild() { return this.children[0] ?? null; }
    get id() { return this.attrs.id; }
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this }); }
    closest() { return null; } querySelector() { return null; }
    focus() {} showModal() { this.open = true; } close() { this.open = false; this.fire('close'); } remove() { body.children = body.children.filter((n) => n !== this); }
  }
  const body = new Node('body');
  // an owner key's hash is never in Crucible's admin answer; were it there, the page must still not show it
  const KEY_HASH = 'f'.repeat(64);
  const ada = { id: '123456789012345678', name: 'Ada', avatarUrl: null };
  // Crucible's shapes: pack ids pck_ + 26 base32 (a signed-out share too: its anon_ owner is never sent), codes XXXX-XXXX
  const owned = { id: `pck_${'a'.repeat(26)}`, slug: 'owned', code: 'H7QK-3MZP', title: HOSTILE, owner: ada, visibility: 'link', upvotes: 0, comments: 0, installs: 7, mods: 12,
    versions: 3, size: 1234567, created: '2026-11-20T10:00:00.000Z', updated: '2026-12-01T10:00:00.000Z', autoHidden: false, removedReason: null };
  const signedOut = { id: `pck_${'b'.repeat(26)}`, slug: 'quick', code: 'C4DD-8KXW', title: 'Quick share', owner: { id: '', name: 'Anonymous', avatarUrl: null }, visibility: 'link',
    upvotes: 0, comments: 0, installs: 1, mods: 4, created: '2026-11-21T10:00:00.000Z', updated: '2026-11-22T10:00:00.000Z', autoHidden: true, removedReason: null, ownerCapHash: KEY_HASH };
  const pub = { ...owned, id: `pck_${'p'.repeat(26)}`, slug: 'public-pack', code: 'EEEE-FFFF', title: 'Public pack', visibility: 'public', versions: undefined, size: undefined };
  const by = { id: '223456789012345678', name: 'R', avatarUrl: null };
  // no subject (a Crucible older than 43bdc4a): the queue names the pack from the lists it loaded
  const REPORTS = { reports: [
    { id: `rpt_${'a'.repeat(26)}`, target: { type: 'version', id: `pv_${'c'.repeat(26)}` }, pack: owned.id, by, reason: 'broken', text: '', created: '2026-12-02T10:00:00.000Z' },
    { id: `rpt_${'b'.repeat(26)}`, target: { type: 'pack', id: signedOut.id }, pack: signedOut.id, by, reason: 'other', text: '', created: '2026-12-02T10:00:00.000Z' },
  ] };
  const answers = { '/stats': { ...STATS, packs: { public: 1, link: 54, hidden: 1 } }, '/reports': REPORTS, '/packs?visibility=public': { packs: [pub] },
    '/packs?visibility=link': { packs: [owned, signedOut] }, '/packs?visibility=removed': { packs: [] }, '/packs?hidden=1': { packs: [signedOut] }, '/blocklist': { blocked: [] }, '/bans': { bans: [] } };
  const gets = [], posts = [], failing = new Set();
  const context = vm.createContext({
    document: { body, createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag) }, location: { hash: '#crucible', assign() {} }, URL, console,
    fetch: async (url, init = {}) => {
      const p = url.replace(/^\/hq\/api\/crucible/, '');
      if (!init.method || init.method === 'GET') {
        assert.ok(answers[p], `Unexpected UI fetch ${url}`); gets.push(p);
        return failing.has(p) ? Response.json({ error: 'Crucible failed (500).' }, { status: 502 }) : Response.json(answers[p]);
      }
      posts.push({ p, init });
      return Response.json({ ok: true });
    },
  });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/crucible.js', 'utf8'), context);
  const host = new Node('section'), toasts = [];
  const head = (...parts) => { const n = new Node('div'); n.append(...parts.filter((p) => typeof p === 'string' || p instanceof Object)); return n; };
  await context.HQCrucible.view(host, { csrf: () => 'session-csrf', toast: (t) => toasts.push(t), head, onStats() {} });
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  const find = (node, tag, text) => all(node).find((n) => n.tagName === tag && (!text || n.textContent === text));
  const sectionOf = (id) => all(host).find((n) => n.tagName === 'section' && n.attrs['aria-labelledby'] === `crucible-${id}-title`);
  const rowOf = (node, text) => all(node).find((n) => n.tagName === 'li' && n.textContent.includes(text));
  assert.ok(gets.includes('/packs?visibility=link'), 'the view loads the link-only packs');

  // the tile, next to the public one
  const tiles = all(host).filter((n) => n.className === 'card tile');
  assert.deepEqual(tiles.slice(0, 2).map((t) => [t.children[0].textContent, t.children[1].textContent]), [['Public packs', '1'], ['Private packs', '54']]);

  // the list: title as text, owner name and id or "no account (owner key)", facts, a link to the share page, the actions
  const priv = sectionOf('private');
  assert.equal(find(priv, 'h2').textContent, 'Private packs');
  assert.ok(priv.textContent.includes('2 listed of 54, 1 shared without an account.'));
  const mine = rowOf(priv, HOSTILE), anon = rowOf(priv, 'Quick share');
  assert.ok(mine.textContent.includes('by Ada (123456789012345678) · link-only'));
  assert.match(mine.textContent, /12 mods · 3 versions · 1\.2 MB latest version · 7 installs · created .+ · updated /);
  assert.ok(anon.textContent.includes('no account (owner key) · link-only'));
  assert.match(anon.textContent, /4 mods · 1 installs · created /);
  assert.doesNotMatch(anon.textContent, /version|Anonymous/, 'no version count or size unless Crucible sends them; no stand-in owner name');
  assert.deepEqual(all(priv).filter((n) => n.tagName === 'a').map((a) => a.attrs.href), ['/kiln/crucible/p/H7QK-3MZP', '/kiln/crucible/p/C4DD-8KXW']);
  assert.ok(find(mine, 'button', 'Hide') && find(mine, 'button', 'Take down…'));
  assert.equal(find(anon, 'span', 'Hidden')?.className, 'badge pending');
  assert.ok(find(anon, 'button', 'Restore') && find(anon, 'button', 'Take down…'));
  assert.ok(!all(host).some((n) => n._text.includes(KEY_HASH) || Object.values(n.attrs).some((v) => v.includes(KEY_HASH))), 'no owner-key hash anywhere');

  // reports about a private pack find it: its title and owner, not its id
  const queue = sectionOf('reports');
  assert.ok(rowOf(queue, `of “${HOSTILE}”`)?.textContent.includes('· by Ada'), 'a version report names its private pack and owner');
  const anonReport = rowOf(queue, 'Quick share');
  assert.ok(anonReport.textContent.includes('no account (owner key)'));
  assert.ok(find(anonReport, 'button', 'Restore pack'));

  // the filter narrows by title, owner, id or code
  const filter = all(priv).find((n) => n.tagName === 'input' && n.attrs['aria-label'] === 'Filter the private packs');
  // the filter and the list sit in one spaced stack (paragraphs have no margin in HQ's style)
  assert.ok(all(priv).some((n) => n.className === 'stack-v' && n.children[0] === filter && n.children[1]?.textContent.includes('listed of 54')));
  filter.value = 'owner key'; await filter.fire('input');
  assert.ok(priv.textContent.includes('1 match') && !priv.textContent.includes(HOSTILE) && priv.textContent.includes('Quick share'));
  filter.value = 'h7qk'; await filter.fire('input');
  assert.ok(priv.textContent.includes(HOSTILE) && !priv.textContent.includes('Quick share'));
  filter.value = ''; await filter.fire('input');

  // Hide asks first, says what it does to a link, and posts with the session's CSRF token; Restore posts at once
  const tick = () => new Promise((r) => setTimeout(r, 5));
  const linkLoads = () => gets.filter((g) => g === '/packs?visibility=link').length;
  // Cancel posts nothing
  find(rowOf(priv, HOSTILE), 'button', 'Hide').fire('click');
  await tick();
  await find(body.children.at(-1), 'button', 'Cancel').fire('click');
  await tick();
  assert.equal(posts.length, 0, 'a cancelled Hide sends nothing');
  let loads = linkLoads();
  find(rowOf(priv, HOSTILE), 'button', 'Hide').fire('click');
  await tick();
  const dialog = body.children.at(-1);
  assert.equal(dialog.tagName, 'dialog');
  assert.ok(dialog.textContent.includes('stops opening from its link or code until you restore it'));
  await find(dialog, 'form').fire('submit');
  await tick();
  assert.equal(linkLoads(), loads + 1, 'the private list is loaded again after an action');
  await find(rowOf(sectionOf('private'), 'Quick share'), 'button', 'Restore').fire('click');
  await tick();
  // Take down asks for a reason first, then posts it to the pack's own takedown route
  loads = linkLoads();
  find(rowOf(sectionOf('private'), 'Quick share'), 'button', 'Take down…').fire('click');
  await tick();
  const down = body.children.at(-1);
  assert.ok(down.textContent.includes('Take down this pack?') && down.textContent.includes('“Quick share” is removed for good'));
  await find(down, 'form').fire('submit');
  assert.equal(find(down, 'p', 'Give a reason first.')?.className, 'problem', 'no takedown without a reason');
  find(down, 'textarea').value = 'Malware in an archive';
  all(down).find((n) => n.tagName === 'input' && n.attrs.type === 'checkbox').checked = false;
  await find(down, 'form').fire('submit');
  await tick();
  assert.equal(linkLoads(), loads + 1);
  assert.deepEqual(posts.map(({ p, init }) => [init.method, p, init.headers['x-csrf-token'], init.body]),
    [['POST', `/packs/${owned.id}/hide`, 'session-csrf', '{}'], ['POST', `/packs/${signedOut.id}/restore`, 'session-csrf', '{}'],
      ['POST', `/packs/${signedOut.id}/takedown`, 'session-csrf', JSON.stringify({ reason: 'Malware in an archive', blockAll: false })]]);
  assert.deepEqual(toasts, ['Pack hidden from Crucible.', 'Pack restored.', 'Pack taken down.']);

  // Crucible failing to list them: a warning in the section, the rest of the view still drawn; then an empty list
  const refresh = find(host, 'button', 'Refresh');
  failing.add('/packs?visibility=link');
  await refresh.fire('click');
  assert.ok(sectionOf('private').textContent.includes('Private packs: Crucible failed (500).'));
  assert.ok(!sectionOf('private').textContent.includes('Quick share') && sectionOf('packs').textContent.includes('Public pack'));
  failing.delete('/packs?visibility=link');
  answers['/packs?visibility=link'] = { packs: [] };
  answers['/stats'] = { ...STATS, packs: { public: 1, link: 0, hidden: 0 } };
  await refresh.fire('click');
  assert.equal(find(sectionOf('private'), 'p', 'No private packs.')?.className, 'empty');
  assert.equal(all(host).filter((n) => n.className === 'card tile')[1].children[1].textContent, '0');
});

// ---- frostdev.io/security's review requests in HQ (server/security-requests.mjs, server/admin/security.js) -------------
const securityRequest = (body, ip = '203.0.113.40') => fetch(`${base}/security/api/request`, { method: 'POST',
  headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify(body) });

test('security requests: listed to a session only, links as data; status, report and note need Origin and CSRF and are audited', async () => {
  await start();
  const link = 'https://www.nexusmods.com/enshrouded/mods/459?tab=files';
  const sent = await securityRequest({ name: HOSTILE, link, version: '1.0.2', why: HOSTILE, contactKind: 'email', contact: 'player@example.org', website: '' });
  assert.equal(sent.status, 201);
  const { ref } = await sent.json();
  assert.equal((await request('/api/security')).status, 401);
  assert.equal((await request('/security.js')).status, 401);
  const who = await login();
  const list = await (await request('/api/security', who)).json();
  assert.deepEqual(list.counts, { new: 1, accepted: 0, declined: 0, done: 0 });
  assert.deepEqual(list.limits, { perNetwork: 3, perDay: 50, open: 500 });
  assert.equal(list.requests.length, 1);
  assert.equal(list.filter, 'waiting');
  assert.equal(list.next, null);
  assert.deepEqual(list.requests[0], { id: ref, created: clock, updated: clock, decided: clock, name: HOSTILE, link, version: '1.0.2', why: HOSTILE,
    contactKind: 'email', contact: 'player@example.org', status: 'new', report: '', note: '' });
  // a filter and a cursor from the query, checked; anything else is refused
  assert.equal((await (await request('/api/security?filter=done', who)).json()).requests.length, 0);
  assert.equal((await (await request('/api/security?filter=all', who)).json()).requests.length, 1);
  for (const q of ['filter=spam', 'filter=__proto__', 'before=nope', `before=${clock}.sr_x`]) assert.equal((await request(`/api/security?${q}`, who)).status, 400, q);
  assert.equal((await (await request('/api/data', who)).json()).securityNew, 1);

  const change = (id, body, over = {}) => request(`/api/security/${id}`, { method: 'POST', origin: ORIGIN, ...who, body, ...over });
  assert.equal((await change(ref, { status: 'accepted' }, { csrf: undefined })).status, 403);
  assert.equal((await change(ref, { status: 'accepted' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await change(ref, { status: 'maybe' })).status, 400);
  for (const report of ['https://evil.example/report', '/security/reports/../hq', '/kiln', 'javascript:alert(1)', 5]) {
    assert.equal((await change(ref, { report })).status, 400, String(report));
  }
  assert.equal((await change(ref, { note: 'x'.repeat(501) })).status, 400);
  assert.equal((await change('sr_aaaaaaaaaaaa', { status: 'accepted' })).status, 404);
  assert.equal((await change('not-an-id', { status: 'accepted' })).status, 404);
  assert.equal(g.db.prepare("SELECT COUNT(*) n FROM admin_audit WHERE kind = 'security'").get().n, 0, 'refusals are not audited');

  clock += 60e3;
  let r = await change(ref, { status: 'accepted' });
  assert.equal(r.status, 200);
  let out = await r.json();
  assert.equal(out.request.status, 'accepted'); assert.equal(out.request.updated, clock);
  assert.deepEqual(out.counts, { new: 0, accepted: 1, declined: 0, done: 0 });
  r = await change(ref, { status: 'done', report: '/security/reports/cykelfar-waypoints-1-0-2', note: 'Published.' });
  out = await r.json();
  assert.equal(out.request.report, '/security/reports/cykelfar-waypoints-1-0-2');
  assert.equal(out.request.note, 'Published.');
  r = await change(ref, { note: 'Checked twice.' });
  assert.equal((await r.json()).request.status, 'done');
  assert.equal((await (await request('/api/security', who)).json()).requests.length, 0, 'a done request leaves Waiting');
  assert.deepEqual((await (await request('/api/security?filter=done', who)).json()).requests.map((x) => x.id), [ref]);
  const audit = g.db.prepare("SELECT action, kind, id, reason FROM admin_audit WHERE kind = 'security' ORDER BY seq").all().map((a) => ({ ...a }));
  assert.deepEqual(audit, [
    { action: 'security: marked request accepted', kind: 'security', id: ref, reason: '' },
    { action: 'security: marked request done', kind: 'security', id: ref, reason: 'Published.' },
    { action: 'security: updated request', kind: 'security', id: ref, reason: 'Checked twice.' },
  ]);
  const everything = JSON.stringify(g.db.prepare('SELECT * FROM admin_audit').all());
  assert.ok(!everything.includes('player@example.org') && !everything.includes('nexusmods'), 'the audit log keeps no link or contact');

  // deletion, for a person's request to delete it
  assert.equal((await request(`/api/security/${ref}/delete`, { method: 'POST', origin: ORIGIN, cookie: who.cookie, body: {} })).status, 403);
  const deleted = await request(`/api/security/${ref}/delete`, { method: 'POST', origin: ORIGIN, ...who, body: {} });
  assert.equal(deleted.status, 200);
  assert.deepEqual((await deleted.json()).counts, { new: 0, accepted: 0, declined: 0, done: 0 });
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM security_requests').get().n, 0);
  assert.equal((await request(`/api/security/${ref}/delete`, { method: 'POST', origin: ORIGIN, ...who, body: {} })).status, 404);
  assert.equal(g.db.prepare("SELECT action FROM admin_audit WHERE kind = 'security' ORDER BY seq DESC").get().action, 'security: deleted request');
  assert.equal((await request('/api/security', { ...who, method: 'DELETE' })).status, 405);
});

test('security requests: the page script and shell; #security survives sign-in; the link is never made a live link', async () => {
  await start();
  const who = await login();
  const script = await request('/security.js', who);
  assert.equal(script.status, 200);
  assert.match(script.headers.get('content-type'), /^text\/javascript/);
  const source = await script.text();
  // shown as text in a <code>, opened only by window.open after the dialog, never put in an href
  assert.match(source, /el\('code', \{ class: 'sr-link', text: r\.link \}\)/);
  assert.ok(!/href:\s*r\.link|href:\s*u\.href|\.href\s*=/.test(source), 'no anchor for the requested link');
  assert.match(source, /window\.open\(u\.href, '_blank', 'noopener,noreferrer'\)/);
  const html = await (await request('', who)).text();
  for (const needle of ['/hq/security.js', 'id="nav-security"', 'id="count-security"', 'id="view-security"']) assert.ok(html.includes(needle), needle);
  const r = await at(`${ROOT}/login?returnTo=${encodeURIComponent('#security')}`, { method: 'POST', origin: ORIGIN });
  assert.equal(r.status, 303);
  assert.equal(g.db.prepare('SELECT return_hash FROM admin_flows ORDER BY rowid DESC').get().return_hash, '#security');
});

test('security requests UI: hostile text stays text, the link is never an href, opening it asks first, focus follows actions', async () => {
  let focused = null;
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.disabled = false; this.isConnected = true; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    // a real DOM writes null as the text "null"
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this }); }
    querySelector() { return null; }
    focus() { focused = this; } showModal() { this.open = true; } close() { this.open = false; this.fire('close'); } remove() { body.children = body.children.filter((n) => n !== this); }
  }
  const body = new Node('body');
  const link = 'https://mods.example/download?file=1&next=javascript:alert(1)';
  const request = { id: 'sr_aaaaaaaaaaaa', created: 3, updated: 3, decided: 3, name: HOSTILE, link, version: HOSTILE, why: HOSTILE, contactKind: 'email', contact: HOSTILE, status: 'new', report: '', note: HOSTILE };
  const second = { ...request, id: 'sr_bbbbbbbbbbbb', created: 2, name: 'Second', version: '', why: '', contactKind: '', contact: '', note: '' };
  const third = { ...second, id: 'sr_cccccccccccc', created: 1, name: 'Third, older' };
  const byId = { [request.id]: request, [second.id]: second, [third.id]: third };
  const posts = [], opened = [], lists = [];
  const counts0 = { new: 3, accepted: 0, declined: 0, done: 0 }, limits = { perNetwork: 3, perDay: 50, open: 500 };
  const context = vm.createContext({
    document: { body, createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag) },
    location: { hash: '#security', assign() {} }, navigator: { clipboard: { writeText: async () => {} } },
    window: { open: (...args) => opened.push(args) }, URL,
    fetch: async (url, init = {}) => {
      const page = /^\/hq\/api\/security\?filter=(\w+)(?:&before=(.+))?$/.exec(url);
      if (page) {
        lists.push(url);
        // a page of two, then the older one
        return Response.json(page[2] ? { requests: [third], next: null, counts: counts0, limits } : { requests: [request, second], next: `2.${second.id}`, counts: counts0, limits });
      }
      const post = /^\/hq\/api\/security\/(sr_[a-z]{12})$/.exec(url);
      if (post) { posts.push({ init, body: JSON.parse(init.body) }); return Response.json({ request: { ...byId[post[1]], ...JSON.parse(init.body) }, counts: { new: 2, accepted: 1, declined: 0, done: 0 } }); }
      throw new Error(`Unexpected UI fetch ${url}`);
    },
    console,
  });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/security.js', 'utf8'), context);
  const host = new Node('section'), toasts = [], counts = [];
  const head = (...parts) => { const n = new Node('div'); n.append(...parts.filter((p) => typeof p === 'string' || p instanceof Object)); return n; };
  await context.HQSecurity.view(host, { csrf: () => 'session-csrf', toast: (t) => toasts.push(t), head, onCount: (n) => counts.push(n) });
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  const find = (node, tag, text) => all(node).find((n) => n.tagName === tag && (!text || n.textContent === text));
  assert.deepEqual(counts, [3]);
  assert.deepEqual(lists, ['/hq/api/security?filter=waiting']);
  assert.ok(host.textContent.includes(HOSTILE));
  assert.equal(find(host, 'code', link)?.className, 'sr-link', 'the link is shown in a <code> as text');
  assert.ok(!all(host).some((n) => Object.values(n.attrs).some((v) => v.includes('mods.example'))), 'no attribute carries the requested link');
  assert.ok(!all(host).some((n) => n.tagName === 'a' && !String(n.attrs.href).startsWith('/security')), 'the only links are to frostdev.io/security');
  assert.ok(host.textContent.includes('Site: mods.example'));

  // Open… asks first; Cancel opens nothing, the dialog's button opens a new tab without opener or referrer
  const tick = () => new Promise((r) => setImmediate(r));
  // a click that opens a dialog settles only when the dialog closes
  find(host, 'button', 'Open…').fire('click');
  await tick();
  let dialog = body.children.at(-1);
  assert.equal(dialog.tagName, 'dialog'); assert.ok(dialog.open);
  assert.ok(dialog.textContent.includes('nobody has checked it'));
  await find(dialog, 'button', 'Cancel').fire('click');
  await tick();
  assert.deepEqual(opened, []);
  assert.ok(!body.children.includes(dialog), 'the dialog is gone');
  find(host, 'button', 'Open…').fire('click');
  await tick();
  dialog = body.children.at(-1);
  await find(dialog, 'form').fire('submit');
  await tick();
  assert.deepEqual(opened.map((a) => [...a]), [[link, '_blank', 'noopener,noreferrer']]);

  // Accept posts with the session's CSRF token, and focus stays on that request (an accepted one is still waiting)
  const itemOf = (node) => all(host).find((n) => n.tagName === 'li' && all(n).includes(node));
  await find(host, 'button', 'Accept').fire('click');
  assert.equal(posts.length, 1);
  assert.equal(posts[0].init.headers['x-csrf-token'], 'session-csrf');
  assert.deepEqual(posts[0].body, { status: 'accepted' });
  assert.equal(focused?.tagName, 'button');
  assert.equal(focused.textContent, 'Done…');
  assert.ok(itemOf(focused).textContent.includes(HOSTILE), 'focus stays on the accepted request');
  // Decline… asks first and sends the private note; the request leaves Waiting and focus moves to the next one
  find(host, 'button', 'Decline…').fire('click');
  await tick();
  assert.equal(posts.length, 1, 'decline asks first');
  dialog = body.children.at(-1);
  find(dialog, 'textarea').value = 'Not a mod.';
  await find(dialog, 'form').fire('submit');
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(posts[1].body, { status: 'declined', note: 'Not a mod.' });
  assert.ok(!host.textContent.includes(HOSTILE), 'the declined request left the Waiting list');
  assert.ok(itemOf(focused)?.textContent.includes('Second'), 'focus moved to the next request, not the page');
  assert.equal(focused.textContent, 'Accept');
  // Show older loads the next page with the cursor and focuses the first request it added
  await find(host, 'button', 'Show older').fire('click');
  assert.equal(lists.at(-1), `/hq/api/security?filter=waiting&before=${encodeURIComponent(`2.${second.id}`)}`);
  assert.ok(itemOf(focused)?.textContent.includes('Third, older'));
  assert.equal(find(host, 'button', 'Show older'), undefined, 'nothing older left');
  // a filter asks the server for its own list and keeps focus on the filter
  await all(host).find((n) => n.tagName === 'button' && n.textContent.startsWith('All')).fire('click');
  assert.equal(lists.at(-1), '/hq/api/security?filter=all');
  assert.equal(focused.getAttribute('aria-pressed'), 'true');
  assert.ok(focused.textContent.startsWith('All'));
  assert.deepEqual(counts, [3, 2, 2, 3, 3]);
});

// ---- Glaze's diagnostic reports in HQ (server/glaze-reports.mjs, server/admin/reports.js) -----------------------------
const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';
let reportIp = 0;
const glazeReport = (over = {}) => ({ schema: 1, summary: `${HOSTILE}\nsecond line`, contact: 'student@example.edu', created: new Date(clock).toISOString(),
  glaze: { version: '4.0.13', browser: 'Chrome 143', engine: 'chromium', os: 'Windows 11', channel: 'chrome-store' },
  sections: { settings: { theme: HOSTILE }, page: { lms: 'canvas' }, logs: [{ t: 1796299200000, l: 'error', c: 'background', m: HOSTILE }] }, ...over });
const sendReport = async (body = glazeReport()) => {
  const r = await fetch(`${base}/glaze/reports/api/submit`, { method: 'POST', body: JSON.stringify(body),
    headers: { origin: EXT, 'content-type': 'application/json', 'x-real-ip': `198.51.100.${++reportIp % 250}` } });
  assert.equal(r.status, 201);
  return (await r.json()).ref;
};

test('glaze reports: a session only; filters and pages newest first; the detail, the download; counts in the rail', async () => {
  await start();
  const refs = [];
  for (let i = 0; i < 53; i++) { refs.push(await sendReport(glazeReport({ summary: `Report ${i}\nmore` }))); clock += 1000; }
  for (const p of ['/api/glaze-reports', `/api/glaze-reports/${refs[0]}`, `/api/glaze-reports/${refs[0]}/download`, '/reports.js']) assert.equal((await request(p)).status, 401, p);
  const who = await login();
  const first = await (await request('/api/glaze-reports', who)).json();
  assert.equal(first.filter, 'open');
  assert.equal(first.reports.length, 50);
  assert.deepEqual(first.reports.slice(0, 2).map((r) => r.id), [refs[52], refs[51]], 'newest first');
  assert.equal(first.reports[0].summary, 'Report 52', 'the list carries the first line only');
  assert.equal(first.reports[0].contact, undefined);
  assert.deepEqual(Object.keys(first.reports[0]).sort(), ['browser', 'channel', 'created', 'decided', 'id', 'lms', 'note', 'os', 'size', 'status', 'summary', 'updated', 'version']);
  assert.deepEqual(first.counts, { new: 53, investigating: 0, fixed: 0, closed: 0 });
  const second = await (await request(`/api/glaze-reports?filter=open&before=${encodeURIComponent(first.next)}`, who)).json();
  assert.deepEqual(second.reports.map((r) => r.id), [refs[2], refs[1], refs[0]]);
  assert.equal(second.next, null);
  for (const q of ['filter=spam', 'filter=__proto__', 'before=nope', `before=${clock}.gr_x`]) assert.equal((await request(`/api/glaze-reports?${q}`, who)).status, 400, q);
  for (const f of ['investigating', 'fixed', 'closed']) assert.equal((await (await request(`/api/glaze-reports?filter=${f}`, who)).json()).reports.length, 0, f);
  assert.equal((await (await request('/api/glaze-reports?filter=new', who)).json()).reports.length, 50);
  const data = await (await request('/api/data', who)).json();
  assert.equal(data.glazeReportsNew, 53);
  // one report, whole
  const one = await (await request(`/api/glaze-reports/${refs[0]}`, who)).json();
  assert.equal(one.report.id, refs[0]);
  assert.equal(one.report.summary, 'Report 0\nmore');
  assert.equal(one.report.contact, 'student@example.edu');
  assert.deepEqual(one.body, glazeReport({ summary: 'Report 0\nmore', created: one.body.created }));
  assert.equal((await request('/api/glaze-reports/gr_aaaaaaaaaaaa', who)).status, 404);
  assert.equal((await request('/api/glaze-reports/gr_AAAA', who)).status, 404);
  // the download: the stored JSON as an attachment that can't run anything
  const file = await request(`/api/glaze-reports/${refs[0]}/download`, who);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(file.headers.get('content-disposition'), `attachment; filename="glaze-report-${refs[0]}.json"`);
  assert.equal(file.headers.get('content-security-policy'), "default-src 'none'; sandbox");
  assert.equal(file.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(file.headers.get('cache-control'), 'no-store');
  assert.deepEqual(JSON.parse(await file.text()), one.body);
  // the page: its script, the rail entry with its count, the view; a report link survives sign-in
  const script = await request('/reports.js', who);
  assert.equal(script.status, 200);
  assert.match(script.headers.get('content-type'), /^text\/javascript/);
  assert.doesNotMatch(await script.text(), /innerHTML|insertAdjacentHTML|outerHTML|document\.write|window\.open|eval\(/);
  const html = await (await request('', who)).text();
  for (const needle of ['/hq/reports.js', 'id="nav-reports"', 'href="#glaze/reports"', 'id="count-reports"', 'id="view-reports"']) assert.ok(html.includes(needle), needle);
  assert.match((await request('', who)).headers.get('content-security-policy'), /script-src 'self'; style-src 'self'/);
  for (const hash of [`#glaze/reports/all/${refs[0]}`, '#glaze/reports', '#glaze/reports/fixed']) {
    const r = await at(`${ROOT}/login?returnTo=${encodeURIComponent(hash)}`, { method: 'POST', origin: ORIGIN });
    assert.equal(r.status, 303);
    assert.equal(g.db.prepare('SELECT return_hash FROM admin_flows ORDER BY rowid DESC').get().return_hash, hash);
  }
  await at(`${ROOT}/login?returnTo=${encodeURIComponent('#glaze/reports/all/javascript:x')}`, { method: 'POST', origin: ORIGIN });
  assert.equal(g.db.prepare('SELECT return_hash FROM admin_flows ORDER BY rowid DESC').get().return_hash, '');
});

test('glaze reports: status, note and delete need Origin and CSRF; each change is audited with its ref', async () => {
  await start();
  const ref = await sendReport(), other = await sendReport();
  const who = await login();
  const change = (body, over = {}) => request(`/api/glaze-reports/${ref}`, { method: 'POST', origin: ORIGIN, ...who, body, ...over });
  for (const refused of [{ csrf: undefined }, { csrf: 'wrong' }, { origin: 'https://evil.example' }, { origin: EXT }, { origin: undefined }]) {
    assert.equal((await change({ status: 'fixed' }, refused)).status, 403, JSON.stringify(refused));
    assert.equal((await request(`/api/glaze-reports/${ref}/delete`, { method: 'POST', origin: ORIGIN, ...who, body: {}, ...refused })).status, 403);
  }
  assert.equal((await request(`/api/glaze-reports/${ref}`, { method: 'POST', origin: ORIGIN, body: { status: 'fixed' } })).status, 401);
  for (const body of [{ status: 'done' }, { status: '__proto__' }, { note: 5 }, { note: 'x'.repeat(501) }]) assert.equal((await change(body)).status, 400, JSON.stringify(body));
  assert.equal((await request('/api/glaze-reports/gr_aaaaaaaaaaaa', { method: 'POST', origin: ORIGIN, ...who, body: { status: 'fixed' } })).status, 404);
  assert.equal(g.db.prepare("SELECT COUNT(*) n FROM admin_audit WHERE kind = 'glaze-report'").get().n, 0, 'refusals are not audited');
  let r = await change({ status: 'investigating' });
  assert.equal(r.status, 200);
  let out = await r.json();
  assert.equal(out.report.status, 'investigating');
  assert.deepEqual(out.counts, { new: 1, investigating: 1, fixed: 0, closed: 0 });
  clock += 1000;
  out = await (await change({ status: 'fixed', note: 'Fixed in 4.0.14.' })).json();
  assert.deepEqual([out.report.status, out.report.note, out.report.decided], ['fixed', 'Fixed in 4.0.14.', clock]);
  clock += 1000;
  out = await (await change({ note: 'Fixed in 4.0.14, shipped.' })).json();
  assert.equal(out.report.decided, clock - 1000, 'a note leaves the retention clock alone');
  assert.equal((await (await request('/api/glaze-reports', who)).json()).reports.length, 1, 'a fixed report leaves Open');
  out = await (await change({ status: 'investigating' })).json();
  assert.equal(out.report.status, 'investigating', 'reopened');
  const audit = g.db.prepare("SELECT action, kind, id, hash, reason, email FROM admin_audit WHERE kind = 'glaze-report' ORDER BY seq").all().map((a) => ({ ...a }));
  assert.deepEqual(audit.map((a) => [a.action, a.id, a.reason]), [
    ['glaze-report: marked investigating', ref, ''],
    ['glaze-report: marked fixed', ref, ''],
    ['glaze-report: updated note', ref, ''],
    ['glaze-report: marked investigating', ref, ''],
  ]);
  assert.ok(audit.every((a) => a.email === EMAIL && a.hash === '' && a.kind === 'glaze-report'));
  assert.ok(!JSON.stringify(audit).includes('student@example.edu') && !JSON.stringify(audit).includes('img'), 'no report content in the audit');
  const deleted = await request(`/api/glaze-reports/${ref}/delete`, { method: 'POST', origin: ORIGIN, ...who, body: {} });
  assert.equal(deleted.status, 200);
  assert.deepEqual((await deleted.json()).counts, { new: 1, investigating: 0, fixed: 0, closed: 0 });
  assert.deepEqual(g.db.prepare('SELECT id FROM glaze_reports').all().map((x) => x.id), [other]);
  assert.equal((await request(`/api/glaze-reports/${ref}/delete`, { method: 'POST', origin: ORIGIN, ...who, body: {} })).status, 404);
  assert.deepEqual({ ...g.db.prepare("SELECT action, id, reason FROM admin_audit WHERE kind = 'glaze-report' ORDER BY seq DESC").get() }, { action: 'glaze-report: deleted', id: ref, reason: '' });
  assert.equal((await request('/api/glaze-reports', { ...who, method: 'DELETE' })).status, 405);
});

test('glaze reports UI: report content stays text, logs filter, actions ask where they can’t be undone, focus follows actions', async () => {
  let focused = null;
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.disabled = false; this.isConnected = true; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type, extra = {}) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this, button: 0, ...extra }); }
    focus() { focused = this; } showModal() { this.open = true; } close() { this.open = false; this.fire('close'); } remove() { body.children = body.children.filter((n) => n !== this); }
  }
  const body = new Node('body');
  const at0 = Date.parse('2026-12-03T12:00:00Z');
  const meta = (id, created, over = {}) => ({ id, created, updated: created, decided: created, status: 'new', version: HOSTILE, browser: HOSTILE, os: HOSTILE, channel: 'other', lms: 'ultra', size: 2048, note: '', summary: HOSTILE, ...over });
  const A = 'gr_aaaaaaaaaaaa', B = 'gr_bbbbbbbbbbbb';
  const store = { [A]: meta(A, at0 + 2), [B]: meta(B, at0 + 1) };
  const bodies = {
    [A]: { schema: 1, summary: HOSTILE, glaze: { browser: HOSTILE, engine: 'chromium', language: 'en-US' },
      sections: { logs: [{ t: at0, l: 'error', c: 'page:ultra', m: 'Grades failed', s: HOSTILE, n: 4 }, { t: at0 + 1, l: 'warn', c: 'background', m: HOSTILE }, 'not an entry'],
        settings: { [HOSTILE]: HOSTILE, sidebar: { width: 320 } }, page: { lms: 'ultra', outline: [['div', HOSTILE, '', '', []]] }, [HOSTILE]: { x: HOSTILE } } },
    [B]: { schema: 1, summary: 'Second', glaze: {}, sections: {} },
  };
  const posts = [], lists = [];
  const counts = () => Object.fromEntries(['new', 'investigating', 'fixed', 'closed'].map((s) => [s, Object.values(store).filter((r) => r.status === s).length]));
  let pending = Promise.resolve();
  let host, ctx;
  const location = { _h: '#glaze/reports/open', get hash() { return this._h; }, assign() {},
    // the shell: a new address draws the view again
    set hash(v) { this._h = v; const [, , filter, ref = ''] = v.slice(1).split('/'); pending = context.HQReports.view(host, ctx, { filter, ref }); } };
  const shows = { open: ['new', 'investigating'], all: ['new', 'investigating', 'fixed', 'closed'] };
  const context = vm.createContext({
    document: { body, createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag) }, location, URL, console,
    fetch: async (url, init = {}) => {
      const list = /^\/hq\/api\/glaze-reports\?filter=(\w+)$/.exec(url);
      if (list) {
        lists.push(url);
        return Response.json({ reports: Object.values(store).filter((r) => shows[list[1]].includes(r.status)).sort((a, b) => b.created - a.created), next: null, counts: counts(), limits: { perNetwork: 5, perDay: 200, stored: 2000 } });
      }
      const one = /^\/hq\/api\/glaze-reports\/(gr_[a-z]{12})(\/delete)?$/.exec(url);
      if (one && init.method === 'POST') {
        posts.push({ url, init, body: JSON.parse(init.body) });
        if (one[2]) { delete store[one[1]]; return Response.json({ ok: true, counts: counts() }); }
        Object.assign(store[one[1]], JSON.parse(init.body));
        return Response.json({ report: { ...store[one[1]], contact: HOSTILE }, counts: counts() });
      }
      if (one) return Response.json({ report: { ...store[one[1]], contact: HOSTILE }, body: bodies[one[1]] });
      throw new Error(`Unexpected UI fetch ${url}`);
    },
  });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/reports.js', 'utf8'), context);
  host = new Node('section');
  const toasts = [], seen = [];
  const head = (...parts) => { const n = new Node('div'); n.append(...parts.filter((p) => typeof p === 'string' || p instanceof Object)); return n; };
  ctx = { csrf: () => 'session-csrf', toast: (t) => toasts.push(t), head, onCount: (n) => seen.push(n) };
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  const find = (node, tag, text) => all(node).find((n) => n.tagName === tag && (!text || n.textContent === text));
  const tick = () => new Promise((r) => setImmediate(r));

  await context.HQReports.view(host, ctx, { filter: 'open', ref: '' });
  assert.deepEqual(seen, [2]);
  assert.ok(host.textContent.includes('Choose a report.'));
  // a row opens the report through the address and focuses its heading
  const row = all(host).find((n) => n.tagName === 'a' && n.attrs.href === `#glaze/reports/open/${A}`);
  await row.fire('click');
  await pending;
  assert.equal(location.hash, `#glaze/reports/open/${A}`);
  assert.equal(focused?.tagName, 'h2');
  assert.equal(focused.textContent, A);
  // everything from the report is text: no markup sink, no attribute carries it, the only links are HQ's own
  const text = host.textContent;
  for (const needle of [HOSTILE, 'Grades failed', 'en-US', 'chromium', '320', 'sidebar.width']) assert.ok(text.includes(needle), needle);
  assert.ok(!all(host).some((n) => Object.values(n.attrs).some((v) => /img|script|onerror/.test(v))), 'no attribute carries report content');
  assert.deepEqual(all(host).filter((n) => n.tagName === 'a').map((n) => n.attrs.href).filter((h) => !h.startsWith('#glaze/reports/open/')), [`/hq/api/glaze-reports/${A}/download`]);
  assert.equal(find(host, 'a', 'Download').attrs.download, `glaze-report-${A}.json`);
  assert.deepEqual(all(host).filter((n) => n.tagName === 'summary').map((n) => n.textContent), ['Stack', 'page', HOSTILE], 'other sections as collapsible JSON, logs and settings as tables');
  // the log: level and context filters and a search, entries that aren't entries left out
  const logRows = () => all(find(host, 'tbody')).filter((n) => n.tagName === 'tr');
  assert.equal(logRows().length, 2);
  assert.ok(host.textContent.includes('×4'));
  const [level, context_] = all(host).filter((n) => n.tagName === 'select');
  level.value = 'warn'; await level.fire('change');
  assert.equal(logRows().length, 1);
  level.value = ''; await level.fire('change');
  context_.value = 'page:ultra'; await context_.fire('change');
  assert.deepEqual(logRows().map((r) => r.children[3].children[0].textContent), ['Grades failed']);
  context_.value = ''; await context_.fire('change');
  const search = all(host).find((n) => n.tagName === 'input' && n.attrs.type === 'search');
  search.value = 'GRADES'; await search.fire('input');
  assert.equal(logRows().length, 1);
  assert.ok(find(host, 'span', '1 of 2'));

  // Investigating keeps the report open in Open and focus on its actions
  await find(host, 'button', 'Investigating').fire('click');
  assert.deepEqual(posts.map((p) => [p.url, p.body, p.init.headers['x-csrf-token']]), [[`/hq/api/glaze-reports/${A}`, { status: 'investigating' }, 'session-csrf']]);
  assert.equal(focused.textContent, 'Fixed', 'focus stays on the report');
  // Note… asks for the note
  find(host, 'button', 'Note…').fire('click');
  await tick();
  let dialog = body.children.at(-1);
  assert.equal(dialog.tagName, 'dialog');
  find(dialog, 'textarea').value = 'Looking at it.';
  await find(dialog, 'form').fire('submit');
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(posts.at(-1).body, { note: 'Looking at it.' });
  // Fixed takes it out of Open: the next report opens and focus moves to its first action
  await find(host, 'button', 'Fixed').fire('click');
  await pending;
  assert.equal(location.hash, `#glaze/reports/open/${B}`);
  assert.equal(focused.textContent, 'Investigating');
  assert.ok(find(host, 'h2', B));
  // Delete… asks first; Cancel deletes nothing
  find(host, 'button', 'Delete…').fire('click');
  await tick();
  dialog = body.children.at(-1);
  assert.ok(dialog.textContent.includes('cannot be undone'));
  await find(dialog, 'button', 'Cancel').fire('click');
  await tick();
  assert.ok(!posts.some((p) => p.url.endsWith('/delete')));
  find(host, 'button', 'Delete…').fire('click');
  await tick();
  await find(body.children.at(-1), 'form').fire('submit');
  await new Promise((r) => setTimeout(r, 5));
  await pending;
  assert.equal(posts.at(-1).url, `/hq/api/glaze-reports/${B}/delete`);
  assert.equal(location.hash, '#glaze/reports/open', 'nothing left open');
  assert.equal(focused.getAttribute('aria-pressed'), 'true', 'focus on the filter');
  assert.ok(host.textContent.includes('Nothing is open.'));
  // a filter goes through the address and keeps focus on itself
  await all(host).find((n) => n.tagName === 'button' && n.textContent.startsWith('All')).fire('click');
  await pending;
  assert.equal(lists.at(-1), '/hq/api/glaze-reports?filter=all');
  assert.ok(focused.textContent.startsWith('All'));
  assert.deepEqual(toasts, ['Marked investigating.', 'Note saved.', 'Marked fixed.', 'Report deleted.']);
});

function reportsScreen(fetch) {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.isConnected = true; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { this.events[type] = fn; } focus() {}
  }
  const context = vm.createContext({ document: { createElement: tag => new Node(tag) }, location: { hash: '' }, URL, console, fetch });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/reports.js', 'utf8'), context);
  const host = new Node('section');
  const ctx = { csrf: () => '', toast() {}, head: () => new Node('div') };
  return { host, view: (ref, filter = 'open') => context.HQReports.view(host, ctx, { filter, ref }) };
}

test('glaze reports UI: a section nested too deeply to pretty-print still draws, with the rest of the report', async () => {
  const ref = 'gr_aaaaaaaaaaaa';
  const report = { id: ref, created: 1, updated: 1, decided: 1, status: 'new', version: '4.0.13', browser: 'Chrome 143', os: 'Windows 11', channel: 'other', lms: '', size: 1, note: '', summary: 'Deep', contact: '' };
  const deep = JSON.parse(`${'['.repeat(400000)}${']'.repeat(400000)}`);
  const { host, view } = reportsScreen(async url => url.includes('?') ? Response.json({ reports: [report], next: null, counts: { new: 1 }, limits: {} })
    : { ok: true, status: 200, json: async () => ({ report, body: { schema: 1, sections: { deep, features: { grades: 'error' } } } }) });
  await view(ref);
  assert.ok(host.textContent.includes('"grades": "error"'), 'the other sections draw');
  assert.ok(host.textContent.includes('deep'));
});

test('refreshing a selected report discards a copy deleted by the student', async () => {
  const report = { id: 'gr_aaaaaaaaaaaa', status: 'new', summary: 'Private student summary' };
  let deleted = false;
  const { host, view } = reportsScreen(async url => url.includes('?')
    ? Response.json({ reports: deleted ? [] : [report], counts: { new: deleted ? 0 : 1 } })
    : deleted ? Response.json({ error: 'No such report.' }, { status: 404 }) : Response.json({ report, body: {} }));
  await view(report.id);
  assert.ok(host.textContent.includes(report.summary));
  deleted = true;
  await view(report.id);
  assert.ok(!host.textContent.includes(report.summary));
  assert.match(host.textContent, /No such report/);
});

test('late report responses cannot replace the current selection or its list', async () => {
  const a = { id: 'gr_aaaaaaaaaaaa', status: 'new', summary: 'First report' };
  const b = { id: 'gr_bbbbbbbbbbbb', status: 'fixed', summary: 'Second report' };
  const waiting = Promise.withResolvers(), started = Promise.withResolvers();
  const { host, view } = reportsScreen(async url => {
    if (url.endsWith(a.id)) { started.resolve(); return waiting.promise; }
    if (url.endsWith(b.id)) return Response.json({ report: b, body: {} });
    return Response.json({ reports: url.endsWith('open') ? [a] : [b], counts: { new: 1, fixed: 1 } });
  });
  const first = view(a.id);
  await started.promise;
  await view(b.id, 'fixed');
  waiting.resolve(Response.json({ report: a, body: {} }));
  await first;
  assert.ok(host.textContent.includes(b.summary));
  assert.ok(!host.textContent.includes(a.summary), 'selection and actions must still belong to the second report');
});

test('late pagination cannot append old rows to a different report filter', async () => {
  const a = { id: 'gr_aaaaaaaaaaaa', status: 'new', summary: 'Earlier open row' };
  const waiting = Promise.withResolvers();
  const { host, view } = reportsScreen(async url => {
    if (url.includes('before=')) return waiting.promise;
    return Response.json({ reports: [], next: url.endsWith('open') ? 'cursor' : null, counts: { new: 1 } });
  });
  await view('');
  const find = n => typeof n === 'object' && (n.tagName === 'button' && n.textContent === 'Show older' ? n : n.children.map(find).find(Boolean));
  const paging = find(host).events.click();
  await view('', 'closed');
  waiting.resolve(Response.json({ reports: [a], next: null, counts: { new: 1 } }));
  await paging;
  assert.ok(!host.textContent.includes(a.summary));
});

test('wide report sections have a bounded preview and retain a full download', async () => {
  const report = { id: 'gr_aaaaaaaaaaaa', status: 'new', summary: 'Large diagnostic' };
  const entries = Array.from({ length: 650 }, (_, i) => ['item-' + i, i]);
  const sections = { logs: entries.map(([key]) => ({ c: key, m: 'message' })), settings: Object.fromEntries(entries), ...Object.fromEntries(entries) };
  const { host, view } = reportsScreen(async url => Response.json(url.includes('?') ? { reports: [report], counts: { new: 1 } } : { report, body: { sections } }));
  await view(report.id);
  const count = (node, tag) => typeof node === 'object' ? Number(node.tagName === tag) + node.children.reduce((n, c) => n + count(c, tag), 0) : 0;
  for (const tag of ['tr', 'option', 'details']) assert.ok(count(host, tag) < 600, 'bounded ' + tag);
  assert.match(host.textContent, /Download/);
  assert.match(host.textContent, /650/);
});

test('the overview updates when the gallery poll changes only the report count', async () => {
  const values = [], nodes = new Map();
  const node = () => ({ childNodes: [], classList: { add() {}, remove() {} }, append() {}, prepend() {}, replaceChildren() {},
    addEventListener() {}, setAttribute() {}, removeAttribute() {} });
  const element = id => { if (!nodes.has(id)) nodes.set(id, node()); return nodes.get(id); };
  let onData;
  const data = { csrf: 'csrf', email: EMAIL, looks: [], mods: [], glazeReportsNew: 0 };
  const context = vm.createContext({
    document: { body: node(), getElementById: element, querySelector: element }, window: { addEventListener() {} }, location: { hash: '#overview' },
    HQCharts: { el: node, fmt: String, compact: String, tile(label, value) { if (label === 'New reports') values.push(value); return node(); } },
    HQGallery: { data: () => data, start: async ctx => { onData = ctx.onData; onData(data); }, show() {} },
    fetch: async (url) => (String(url).endsWith('/api/me') ? Response.json({ email: EMAIL, csrf: 'csrf', role: 'admin', sections: ['kiln-stats', 'requests', 'crucible', 'admin'] })
      : Response.json({}, { status: 404 })), setInterval() {},
  });
  vm.runInContext(readFileSync('server/admin/app.js', 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(values, ['0']);
  data.glazeReportsNew = 3;
  onData(data);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(element('count-reports').textContent, '3');
  assert.equal(values.at(-1), '3');
});

// ---- Kiln's request list in HQ (server/requests.mjs, server/admin/requests.js, ops/requests-sync.sh) ------------------
test('requests: the list is private, read from STATS_DIR/requests, and never a statistics file or a public path', async () => {
  const stats = mkdtempSync(path.join(tmp, 'stats-'));
  await start({ statsDir: stats });
  for (const p of ['/api/requests', '/requests.js']) {
    assert.equal((await request(p)).status, 401, p);
    assert.equal((await request(p, { cookie: `__Secure-fd_hq=${'a'.repeat(43)}` })).status, 401, p);
  }
  const who = await login();
  const none = await request('/api/requests', who);
  assert.equal(none.status, 404); assert.match((await none.json()).error, /hasn’t been synced/);
  mkdirSync(path.join(stats, 'requests'));
  writeFileSync(path.join(stats, 'requests', 'REQUESTS.md'), `## Waiting for the owner\n- 12-02 Pebble (#general 1000000000000000001): **${HOSTILE}** asks for kiln#7.\n`);
  writeFileSync(path.join(stats, 'requests', 'meta.json'), JSON.stringify({ sourceModified: 1796300000 }));
  const r = await request('/api/requests', who);
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^application\/json/); assert.equal(r.headers.get('cache-control'), 'no-store');
  const list = await r.json();
  assert.equal(list.entries.length, 1); assert.equal(list.counts.waiting, 1);
  assert.equal(list.entries[0].title, HOSTILE, 'player text is data, passed on as written');
  assert.deepEqual(list.entries[0].issues, [7]);
  assert.equal(list.modified, new Date(1796300000e3).toISOString());
  for (const p of ['/api/stats/requests', '/api/stats/REQUESTS', '/api/requests/../stats/kiln', '/requests/REQUESTS.md', '/api/requests.md']) assert.equal((await request(p, who)).status, 404, p);
  assert.equal((await request('/api/requests', { ...who, method: 'POST', origin: ORIGIN, body: {} })).status, 404, 'read-only');
  const html = await (await request('', who)).text();
  for (const needle of ['/hq/requests.js', 'id="nav-requests"', 'id="count-requests"', 'id="view-requests"']) assert.ok(html.includes(needle), needle);
  await at(`${ROOT}/login?returnTo=${encodeURIComponent('#requests')}`, { method: 'POST', origin: ORIGIN });
  assert.equal(g.db.prepare('SELECT return_hash FROM admin_flows ORDER BY rowid DESC').get().return_hash, '#requests');
  // the sync writes only under the statistics folder HQ mounts read-only, atomically, and the units call it
  const sync = readFileSync('ops/requests-sync.sh', 'utf8');
  assert.match(sync, /dest=\/var\/lib\/frostdev-stats\/out\/requests\n/);
  assert.match(sync, /mktemp -d \$dest\/\.upload\.XXXXXX/);
  assert.match(sync, /BatchMode=yes/);
  assert.match(readFileSync('ops/frostdev-requests-sync.path', 'utf8'), /PathChanged=\/mnt\/Dongus\/kiln-wave\/REQUESTS\.md/);
  assert.match(readFileSync('ops/frostdev-requests-sync.timer', 'utf8'), /OnUnitActiveSec=10min/);
  assert.doesNotMatch(readFileSync('ops/public-site.nginx.conf', 'utf8'), /frostdev-stats|REQUESTS/);
});

test('requests UI: player text stays text, only https and issue links become links, filters default to waiting, search narrows', async () => {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.dataset = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.open = false; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this }); }
    focus() {}
  }
  const entry = (over) => ({ id: 'x', line: 1, section: 'Waiting for the owner', kind: 'bullet', title: HOSTILE, who: HOSTILE, where: { kind: 'discord', label: HOSTILE },
    date: '2026-12-02', at: 1, status: 'waiting', statusLabel: 'Waiting for the owner', tags: [HOSTILE], issues: [12], text: '', ...over });
  const text = `**${HOSTILE}** [click](javascript:alert(1)) [docs](https://frostdev.io/kiln) \`<b>code</b>\` kiln#12 and GH #13 ${HOSTILE}`;
  const list = { synced: new Date().toISOString(), modified: new Date().toISOString(), intro: HOSTILE,
    counts: { waiting: 1, picked: 1, done: 0, declined: 0, other: 0 },
    entries: [entry({ id: 'a', text }), entry({ id: 'b', title: 'Picked one', status: 'picked', statusLabel: 'Owner OK / picked up', lane: 'map-178', version: '32.11', issues: [], tags: [], text: 'plain' })] };
  const context = vm.createContext({
    document: { createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag), createTextNode: (t) => { const n = new Node('#text'); n.textContent = t; return n; } },
    location: { hash: '#requests', assign() {} },
    fetch: async (url) => { assert.equal(url, '/hq/api/requests'); return Response.json(list); },
    console, setTimeout, clearTimeout,
  });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/requests.js', 'utf8'), context);
  const host = new Node('section'), counts = [];
  const head = (...parts) => { const n = new Node('div'); n.append(...parts.filter((p) => typeof p === 'string' || p instanceof Object)); return n; };
  await context.HQRequests.view(host, { toast() {}, head, onCount: (n) => counts.push(n) });
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  assert.deepEqual(counts, [1]);
  assert.ok(host.textContent.includes(HOSTILE));
  assert.ok(!host.textContent.includes('Picked one'), 'Waiting for the owner is the default tab');
  const links = all(host).filter((n) => n.tagName === 'a').map((n) => n.attrs.href);
  assert.deepEqual(links.sort(), ['https://frostdev.io/kiln', 'https://github.com/frostdev-ops/kiln/issues/12', 'https://github.com/frostdev-ops/kiln/issues/12', 'https://github.com/frostdev-ops/kiln/issues/13']);
  assert.equal(all(host).filter((n) => n.tagName === 'a' && n.textContent === HOSTILE).length, 0, 'a where label that is not a GitHub issue is not a link');
  for (const a of all(host).filter((n) => n.tagName === 'a')) assert.equal(a.attrs.rel, 'noopener noreferrer');
  assert.ok(host.textContent.includes('[click](javascript:alert(1))'), 'a non-https link stays text');
  assert.equal(all(host).find((n) => n.tagName === 'code')?.textContent, '<b>code</b>');
  assert.ok(all(host).some((n) => n.tagName === 'strong' && n.textContent === HOSTILE));
  const details = all(host).find((n) => n.tagName === 'details');
  assert.equal(details.open, false, 'the full text starts collapsed');
  const tab = (label) => all(host).find((n) => n.tagName === 'button' && n.textContent.startsWith(label));
  await tab('Owner OK').fire('click');
  assert.ok(host.textContent.includes('Picked one')); assert.ok(host.textContent.includes('lane map-178 · 32.11'));
  assert.equal(tab('Owner OK').attrs['aria-pressed'], 'true');
  await tab('All').fire('click');
  const search = all(host).find((n) => n.tagName === 'input');
  search.value = 'map-178';
  await search.fire('input');
  assert.ok(host.textContent.includes('Picked one')); assert.ok(!host.textContent.includes('[click]'));
  assert.ok(host.textContent.includes('1 match'));

  // The shell starts a background rail count alongside the Requests view. A late failure must not replace its list.
  const pending = [];
  context.fetch = () => new Promise((resolve) => pending.push(resolve));
  const background = context.HQRequests.count({ onCount() {} });
  const view = context.HQRequests.view(host, { toast() {}, head, onCount() {} });
  pending[1](Response.json(list));
  await view;
  pending[0](Response.json({ error: 'Temporary failure' }, { status: 503 }));
  assert.equal(await background, null);
  const liveSearch = all(host).find((n) => n.tagName === 'input');
  liveSearch.value = 'map-178';
  await liveSearch.fire('input');
  assert.ok(host.textContent.includes('Picked one'));

  // A later rail-only count must not replace the view's rendering context or request data either.
  const countOnly = context.HQRequests.count({ onCount() {} });
  pending[2](Response.json({ ...list, entries: [] }));
  assert.equal(await countOnly, 1);
  const refresh = all(host).find((n) => n.tagName === 'button' && n.textContent === 'Refresh');
  const refreshed = refresh.fire('click');
  pending[3](Response.json(list));
  await refreshed;
  assert.ok(host.textContent.includes('Picked one'));

  const olderView = context.HQRequests.view(host, { toast() {}, head });
  const newerView = context.HQRequests.view(host, { toast() {}, head });
  pending[5](Response.json(list));
  await newerView;
  pending[4](Response.json({ error: 'Older failure' }, { status: 503 }));
  await olderView;
  assert.ok(host.textContent.includes('Picked one'), 'an obsolete view response cannot replace the latest view');
});

// ---- deciding requests in HQ (server/request-decisions.mjs, POST /hq/api/requests/decision) ---------------------------
test('requests: a decision needs a session, Origin and CSRF, is checked, and shows on its card until the PC writes it', async () => {
  const stats = mkdtempSync(path.join(tmp, 'stats-'));
  const file = path.join(stats, 'requests', 'REQUESTS.md');
  mkdirSync(path.dirname(file));
  let version = 1796300000;
  const list = (md) => { writeFileSync(file, md); utimesSync(file, ++version, version); };
  const LIST = `## Waiting for the owner\n- 12-02 Pebble (#general 1000000000000000001): **${HOSTILE}** asks.\n- **[OWNER OK 12-02 · lane x-y]** **Picked one**: going.\n`
    + '- **[LATER, MAYBE]** **Put off**: maybe.\n- **[CLOSED]** **Closed one**: no.\n(Owner 11-29: a note.)\n';
  list(LIST);
  await start({ statsDir: stats });
  const who = await login();
  const get = async () => (await request('/api/requests', who)).json();
  const first = await get();
  const card = (needle, l = first) => l.entries.find((e) => e.text.includes(needle));
  const [waiting, picked, later, closed, note] = ['Pebble', 'Picked one', 'Put off', 'Closed one', 'a note'].map((n) => card(n));
  assert.deepEqual([waiting, picked, later, closed, note].map((e) => e.decidable), [true, false, true, false, false]);
  assert.deepEqual(first.unplaced, []);
  const post = (body, over = {}) => request('/api/requests/decision', { method: 'POST', origin: ORIGIN, ...who, body, ...over });
  const go = { id: waiting.id, decision: 'approve' };

  // the same gate as every HQ change
  assert.equal((await request('/api/requests/decision', { method: 'POST', origin: ORIGIN, body: go })).status, 401);
  assert.equal((await post(go, { csrf: 'x'.repeat(43) })).status, 403);
  assert.equal((await post(go, { csrf: undefined })).status, 403);
  assert.equal((await post(go, { origin: 'https://frostdev.io.evil.example' })).status, 403);
  assert.equal((await post(go, { origin: undefined })).status, 403);
  assert.equal((await request('/api/requests/decision', who)).status, 404, 'GET is not a decision');
  // checked: the body, the id, the decision
  assert.equal((await post('id=1', { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await post('{"id":')).status, 400);
  assert.equal((await post({ ...go, pad: 'x'.repeat(5000) })).status, 413);
  for (const body of [{}, [], { id: waiting.id }, { decision: 'approve' }, { ...go, decision: 'remove' }, { ...go, decision: 'APPROVE' }, { ...go, id: 7 },
    { ...go, id: `${waiting.id}x` }, { ...go, id: '../../etc/passwd' }, { ...go, note: 'hi' }, { ...go, decision: ['approve'] }]) {
    assert.equal((await post(body)).status, 400, JSON.stringify(body));
  }
  assert.equal((await post({ id: 'AAAAAAAAAA', decision: 'approve' })).status, 404);
  assert.equal((await post({ id: 'AAAAAAAAAA', decision: 'undo' })).status, 404);
  assert.equal((await post({ id: picked.id, decision: 'decline' })).status, 409);
  assert.equal((await post({ id: closed.id, decision: 'approve' })).status, 409);
  assert.equal((await post({ id: note.id, decision: 'approve' })).status, 409);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM request_decisions').get().n, 0, 'nothing refused was kept');

  // approve: answered with the card's decision, shown on its card, written to Activity
  const r = await post(go);
  assert.equal(r.status, 200); assert.equal(r.headers.get('cache-control'), 'no-store');
  const made = await r.json();
  assert.equal(made.id, waiting.id);
  assert.deepEqual({ ...made.decision, seq: 0 }, { seq: 0, decision: 'approve', at: clock, by: EMAIL, state: 'waiting' });
  let now = await get();
  assert.deepEqual(card('Pebble', now).decision, made.decision);
  assert.equal(card('Pebble', now).status, 'waiting', 'the file still says waiting: the card keeps its status');
  assert.equal(card('Picked one', now).decision, undefined);
  assert.deepEqual(now.counts, first.counts);
  assert.deepEqual(g.db.prepare("SELECT email, action, id, reason FROM admin_audit WHERE kind = 'requests'").all().map((a) => ({ ...a })),
    [{ email: EMAIL, action: 'requests: approved request', id: waiting.id, reason: HOSTILE }]);
  // change it, then undo it
  assert.equal((await (await post({ id: waiting.id, decision: 'later' })).json()).decision.decision, 'later');
  assert.equal((await post({ id: later.id, decision: 'approve' })).status, 200, 'a put-off request can be decided');
  assert.deepEqual(await (await post({ id: waiting.id, decision: 'undo' })).json(), { id: waiting.id, decision: null });
  assert.equal(card('Pebble', await get()).decision, undefined);
  assert.equal((await post({ id: waiting.id, decision: 'undo' })).status, 404, 'nothing to undo');
  // a custom note: 1 to 500 characters once cleaned, shown on its card, written to Activity, undone like the rest
  for (const extra of [{}, { note: '' }, { note: ' \r\n\t\u0007 ' }, { note: 'x'.repeat(501) }, { note: 7 }]) {
    assert.equal((await post({ id: waiting.id, decision: 'custom', ...extra })).status, 400, JSON.stringify(extra));
  }
  const noted = await (await post({ id: waiting.id, decision: 'custom', note: ' ask X first\r\n\u0007merge with #163\u202e ' })).json();
  assert.deepEqual([noted.decision.decision, noted.decision.note], ['custom', 'ask X first merge with #163']);
  assert.equal(card('Pebble', await get()).decision.note, 'ask X first merge with #163');
  assert.equal(g.db.prepare("SELECT reason FROM admin_audit WHERE action = 'requests: noted request'").get().reason, `${waiting.title.slice(0, 120)} :: ask X first merge with #163`);
  assert.equal((await post({ id: waiting.id, decision: 'custom', note: 'é'.repeat(500) })).status, 200, '500 characters, two bytes each, fit');
  assert.deepEqual(await (await post({ id: waiting.id, decision: 'undo' })).json(), { id: waiting.id, decision: null });

  // the PC takes the decisions: no undo, no change; then it acknowledges one and can't place the other
  assert.equal((await post(go)).status, 200);
  const pc = requestDecisions({ db: g.db, now: () => clock });
  const taken = pc.claim();
  assert.deepEqual(taken.map((d) => d.card).sort(), [waiting.id, later.id].sort());
  now = await get();
  assert.equal(card('Pebble', now).decision.state, 'writing');
  assert.equal((await post({ id: waiting.id, decision: 'undo' })).status, 409);
  assert.equal((await post({ id: waiting.id, decision: 'decline' })).status, 409);
  pc.ack([taken.find((d) => d.card === waiting.id).seq]);
  pc.fail(taken.find((d) => d.card === later.id).seq, 'not-found');
  now = await get();
  assert.equal(card('Pebble', now).decision, undefined, 'written: the file is the record now');
  assert.deepEqual({ state: card('Put off', now).decision.state, failure: card('Put off', now).decision.failure }, { state: 'failed', failure: FAILURES['not-found'] });
  // the synced list no longer has that card: its decision is listed apart, with its title
  list(LIST.replace('- **[LATER, MAYBE]** **Put off**: maybe.\n', ''));
  now = await get();
  assert.equal(card('Put off', now), undefined);
  assert.deepEqual(now.unplaced.map((u) => [u.card, u.title, u.state]), [[later.id, 'Put off', 'failed']]);
  // a waiting decision whose card went away can still be undone
  list(`${LIST}- **[OWNER CALL]** **Brand new**: asks.\n`);
  const fresh = card('Brand new', await get());
  assert.equal(card('Put off', await get()).decision.state, 'failed', 'back in the list: back on its card');
  assert.equal((await post({ id: fresh.id, decision: 'decline' })).status, 200);
  list(LIST);
  assert.deepEqual((await get()).unplaced.map((u) => [u.title, u.state]), [['Brand new', 'waiting']]);
  assert.equal((await post({ id: fresh.id, decision: 'undo' })).status, 200);
  assert.equal((await post({ id: fresh.id, decision: 'approve' })).status, 404, 'a decision needs its card');

  // rate limit: per account, per 10 minutes
  let status = 200, n = 0;
  while (status === 200 && n < 500) { status = (await post({ id: waiting.id, decision: n % 2 ? 'undo' : 'later' })).status; n++; }
  assert.equal(status, 429); assert.ok(n > 90 && n < 130, String(n));
  const limited = await post({ id: waiting.id, decision: 'undo' });
  assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '600');
  clock += 10 * 60e3 + 1;
  assert.notEqual((await post({ id: waiting.id, decision: 'undo' })).status, 429, 'the window moves on');

  // shipped in the image, and the CLI the PC runs in it
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY [^\n]*\brequest-decisions\.mjs/);
  assert.match(readFileSync('ops/deploy-gallery.sh', 'utf8'), /cp [^\n]*server\/request-decisions\.mjs/);
});

test('requests UI: Approve, Decline and Later act in one click, offer Undo until the PC takes it, and keep focus', async () => {
  let focused = null;
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.dataset = {}; this.style = {}; this.value = ''; this._text = ''; this.className = ''; this.open = false; this.hidden = false; this.isConnected = true; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async fire(type) { for (const fn of this.events[type] || []) await fn({ preventDefault() {}, target: this }); }
    focus() { focused = this; }
  }
  const entry = (over) => ({ id: 'AAAAAAAAAA', line: 1, section: 'Waiting for the owner', kind: 'bullet', title: `First ${HOSTILE}`, who: '', where: { kind: '', label: '' },
    date: null, at: null, status: 'waiting', statusLabel: 'Waiting for the owner', later: false, decidable: true, tags: [], issues: [], text: 'text', ...over });
  let list = { synced: new Date().toISOString(), modified: new Date().toISOString(), intro: '', counts: { waiting: 2, picked: 1, done: 0, declined: 1, other: 0 }, unplaced: [],
    entries: [entry({}), entry({ id: 'BBBBBBBBBB', title: 'Second' }),
      entry({ id: 'CCCCCCCCCC', title: 'Picked', status: 'picked', statusLabel: 'Owner OK / picked up', decidable: false }),
      entry({ id: 'DDDDDDDDDD', title: 'Put off', status: 'declined', statusLabel: 'Declined / not now', later: true })] };
  const posts = [], gets = [], timers = [], toasts = [], counts = [];
  let hold = null;
  const context = vm.createContext({
    document: { createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag), createTextNode: (t) => { const n = new Node('#text'); n.textContent = t; return n; },
      get activeElement() { return focused; }, hidden: false },
    location: { hash: '#requests', assign() {} },
    fetch: async (url, init = {}) => {
      if (url === '/hq/api/requests') { gets.push(url); return Response.json(structuredClone(list)); }
      assert.equal(url, '/hq/api/requests/decision');
      const body = JSON.parse(init.body);
      posts.push({ method: init.method, headers: init.headers, body });
      if (hold) await hold.promise;
      if (body.id === 'BBBBBBBBBB') return Response.json({ error: 'The decision on this request is being written to the list right now.' }, { status: 409 });
      return Response.json({ id: body.id, decision: body.decision === 'undo' ? null : { seq: posts.length, decision: body.decision, at: 1, by: EMAIL, state: 'waiting', ...(body.note && { note: body.note }) } });
    },
    console, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout: () => {},
  });
  vm.runInContext(readFileSync('server/admin/charts.js', 'utf8'), context);
  vm.runInContext(readFileSync('server/admin/requests.js', 'utf8'), context);
  const host = new Node('section');
  const head = (...parts) => { const n = new Node('div'); n.append(...parts.filter((p) => typeof p === 'string' || p instanceof Object)); return n; };
  await context.HQRequests.view(host, { csrf: () => 'session-csrf', toast: (t, error) => toasts.push([t, !!error]), head, onCount: (n) => counts.push(n) });
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  const cardOf = (id) => all(host).find((n) => n.tagName === 'li' && all(n).some((c) => c.tagName === 'h3' && c.attrs.id === `rq-t-${id}`));
  const buttonsOf = (id) => all(cardOf(id)).filter((n) => n.tagName === 'button').map((b) => b.textContent);
  const press = (id, label) => all(cardOf(id)).find((n) => n.tagName === 'button' && n.textContent === label).fire('click');

  assert.deepEqual(buttonsOf('AAAAAAAAAA'), ['Approve', 'Decline', 'Later', 'Custom…']);
  const group = all(cardOf('AAAAAAAAAA')).find((n) => n.attrs.role === 'group');
  assert.equal(group.attrs['aria-describedby'], 'rq-t-AAAAAAAAAA', 'the buttons are described by the card title');
  assert.ok(!all(host).some((n) => n.tagName === 'input' && n.attrs.type !== 'search') && !all(host).some((n) => n.tagName === 'textarea'), 'no text to type');
  await all(host).find((n) => n.tagName === 'button' && n.textContent.startsWith('All')).fire('click');
  assert.deepEqual(buttonsOf('CCCCCCCCCC'), [], 'a picked request has no buttons');
  assert.deepEqual(buttonsOf('DDDDDDDDDD'), ['Approve', 'Decline', 'Custom…'], 'a put-off one is not put off again');
  assert.ok(cardOf('DDDDDDDDDD').textContent.includes('Later / not now'));
  assert.deepEqual(counts, [2]);
  assert.equal(timers.length, 0, 'nothing pending: no polling');

  // one click: the card says so at once, focus lands on Undo, the server gets { id, decision } with the CSRF token
  hold = Promise.withResolvers();
  const clicked = press('AAAAAAAAAA', 'Approve');
  await Promise.resolve();
  assert.ok(cardOf('AAAAAAAAAA').textContent.includes('Approved, saving…'));
  assert.equal(focused.textContent, 'Undo approval'); assert.equal(focused.attrs['aria-disabled'], 'true', 'focusable, not clickable, while saving');
  await press('AAAAAAAAAA', 'Undo approval'); // ignored while saving
  hold.resolve(); hold = null;
  await clicked;
  assert.deepEqual(posts.map((p) => p.body), [{ id: 'AAAAAAAAAA', decision: 'approve' }]);
  assert.equal(posts[0].method, 'POST'); assert.equal(posts[0].headers['x-csrf-token'], 'session-csrf'); assert.equal(posts[0].headers['content-type'], 'application/json');
  assert.ok(cardOf('AAAAAAAAAA').textContent.includes('Approved, being added to the list.'));
  assert.ok(cardOf('AAAAAAAAAA').className.includes('decided approve'));
  assert.deepEqual(buttonsOf('AAAAAAAAAA'), ['Undo approval']);
  assert.equal(focused.textContent, 'Undo approval'); assert.equal(focused.attrs['aria-disabled'], undefined);
  assert.deepEqual(toasts.at(-1), [`Approved: First ${HOSTILE}. Being added to the list.`, false]);
  assert.equal(counts.at(-1), 1, 'the rail counts what is still undecided');
  assert.equal(timers.at(-1).ms, 20e3, 'looks again while a decision is on its way');

  // Undo: the buttons come back and focus is on Approve
  await press('AAAAAAAAAA', 'Undo approval');
  assert.deepEqual(posts.at(-1).body, { id: 'AAAAAAAAAA', decision: 'undo' });
  assert.deepEqual(buttonsOf('AAAAAAAAAA'), ['Approve', 'Decline', 'Later', 'Custom…']);
  assert.equal(focused.textContent, 'Approve'); assert.equal(focused.attrs['data-rq-id'], 'AAAAAAAAAA');
  assert.equal(counts.at(-1), 2);
  // Later, then the poll: the PC has taken it (no Undo), focus stays put
  await press('AAAAAAAAAA', 'Later');
  assert.ok(cardOf('AAAAAAAAAA').textContent.includes('Put off for later, being added to the list.'));
  list = structuredClone(list);
  list.entries[0].decision = { seq: 9, decision: 'later', at: 1, by: EMAIL, state: 'writing' };
  const before = gets.length;
  await timers.at(-1).fn();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(gets.length, before + 1);
  assert.ok(cardOf('AAAAAAAAAA').textContent.includes('Put off for later, being written into the list now.'));
  assert.deepEqual(buttonsOf('AAAAAAAAAA'), [], 'too late to undo');

  // refused (409): said so, and the list is loaded again
  const gotBefore = gets.length;
  await press('BBBBBBBBBB', 'Decline');
  assert.deepEqual(toasts.at(-1), ['The decision on this request is being written to the list right now.', true]);
  assert.equal(gets.length, gotBefore + 1);
  assert.deepEqual(buttonsOf('BBBBBBBBBB'), ['Approve', 'Decline', 'Later', 'Custom…']);

  // a decision the PC couldn't write: why, and the buttons again; one whose card is gone: listed apart, with Undo
  list = structuredClone(list);
  list.entries[1].decision = { seq: 10, decision: 'approve', at: 1, by: EMAIL, state: 'failed', failure: FAILURES['not-found'] };
  list.unplaced = [{ card: 'EEEEEEEEEE', title: `Gone ${HOSTILE}`, seq: 11, decision: 'decline', at: 1, by: EMAIL, state: 'waiting' }];
  await all(host).find((n) => n.tagName === 'button' && n.textContent === 'Refresh').fire('click');
  assert.ok(cardOf('BBBBBBBBBB').textContent.includes(FAILURES['not-found']));
  assert.deepEqual(buttonsOf('BBBBBBBBBB'), ['Approve', 'Decline', 'Later', 'Custom…']);
  const box = all(host).find((n) => n.className === 'warn rq-unplaced-box');
  assert.equal(box.hidden, false);
  assert.ok(box.textContent.includes(`Gone ${HOSTILE}`)); assert.ok(box.textContent.includes('Declined, being added to the list.'));
  await all(box).find((n) => n.tagName === 'button' && n.textContent === 'Undo decline').fire('click');
  assert.deepEqual(posts.at(-1).body, { id: 'EEEEEEEEEE', decision: 'undo' });
  assert.equal(box.hidden, true);

  // Custom…: a text box (kept while the list is drawn again), Send posts the note, the card shows it as text with Undo
  await press('BBBBBBBBBB', 'Custom…');
  let area = all(cardOf('BBBBBBBBBB')).find((n) => n.tagName === 'textarea');
  assert.equal(focused, area); assert.equal(area.attrs.maxlength, '500');
  area.value = 'a draft'; await area.fire('input');
  await all(host).find((n) => n.tagName === 'button' && n.textContent === 'Refresh').fire('click');
  assert.equal(all(cardOf('BBBBBBBBBB')).find((n) => n.tagName === 'textarea').value, 'a draft');
  await press('BBBBBBBBBB', 'Cancel');
  assert.ok(!all(host).some((n) => n.tagName === 'textarea')); assert.equal(focused.textContent, 'Custom…');
  await press('DDDDDDDDDD', 'Custom…');
  area = all(cardOf('DDDDDDDDDD')).find((n) => n.tagName === 'textarea');
  area.value = `  ask X first ${HOSTILE} `; await area.fire('input');
  const sentBefore = counts.at(-1);
  await press('DDDDDDDDDD', 'Send');
  assert.deepEqual(posts.at(-1).body, { id: 'DDDDDDDDDD', decision: 'custom', note: `ask X first ${HOSTILE}` });
  assert.ok(cardOf('DDDDDDDDDD').textContent.includes(`Note sent: ask X first ${HOSTILE}`));
  assert.deepEqual(buttonsOf('DDDDDDDDDD'), ['Undo note']); assert.equal(focused.textContent, 'Undo note');
  assert.ok(!all(host).some((n) => n.tagName === 'textarea'), 'the box closed');
  assert.equal(counts.at(-1), sentBefore, 'a note decides nothing: the rail count stays');
  assert.ok(!all(host).some((n) => n.tagName === 'a' && /javascript:/.test(n.attrs.href || '')));
});

/** Opens HQ's #active in a page of fake nodes, with `files` as /hq/api/stats/<name>: the view's node, and what it holds. */
async function activePage(files) {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this._text = ''; this.className = ''; this.hidden = false; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    append(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this.children.push(...nodes); }
    replaceChildren(...nodes) { assert.ok(!nodes.some((n) => n == null), 'no null child'); this._text = ''; this.children = nodes; }
    prepend(...nodes) { this.children.unshift(...nodes); }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    get classList() { return { remove() {}, toggle: () => false }; }
  }
  const nodes = new Map();
  const byId = (id) => { if (!nodes.has(id)) nodes.set(id, new Node('div')); return nodes.get(id); };
  const location = { hash: '#active', assign() {} };
  const context = vm.createContext({
    document: { getElementById: byId, querySelector: byId, body: new Node('body'), hidden: false, createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag) },
    location, history: { replaceState() {} }, window: { addEventListener() {} }, performance: { now: () => 0 }, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    fetch: async (url) => {
      if (url === '/hq/api/me') return Response.json({ email: EMAIL, csrf: 'csrf', role: 'admin', sections: ['kiln-stats', 'requests', 'crucible', 'admin'] });
      const m = /^\/hq\/api\/stats\/(\w+)$/.exec(url); return m && files[m[1]] ? Response.json(files[m[1]]) : Response.json({ error: 'not here' }, { status: 404 });
    },
    setInterval() {}, setTimeout() {}, clearTimeout() {}, ResizeObserver: class { observe() {} disconnect() {} }, console,
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: true }), // as the page's window, with reduced motion
  });
  for (const file of ['charts.js', 'versus.js', 'app.js']) vm.runInContext(readFileSync(`server/admin/${file}`, 'utf8'), context);
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
  const all = (node, out = []) => { if (typeof node !== 'string') { out.push(node); for (const c of node.children) all(c, out); } return out; };
  return { view: byId('view-active'), all };
}

test('Active users view: bars, lines, the estimate, an inflated day, the pairing with ShroudForge and the folded tables draw from active.json and kiln.json', async () => {
  const day = (name, o) => ({ day: name, final: true, launcher: 0, channels: {}, systems: {}, countries: {}, starts: 0, startChannels: {}, startCountries: {}, ours: 0, other: 0, ...o });
  const real = (name, checks, starts) => day(name, { launcher: checks, channels: { dev: checks - 20, beta: 20 }, starts, startChannels: { dev: starts - 10, beta: 10 }, startCountries: { US: starts - 100, DE: 100 }, estStarts: Math.round(checks * 2.2) });
  const active = {
    generated: '2026-12-07T15:30:00Z',
    days: [day('2026-11-30', { launcher: 17000, channels: { dev: 17000 }, inflated: true }), real('2026-12-01', 1500, 1800), real('2026-12-02', 1000, 2200), real('2026-12-03', 1100, 2500), { ...real('2026-12-04', 600, 1100), final: false }],
    normal: { startsPerCheck: 2.2, checksPerStart: 0.455, basis: ['2026-12-02', '2026-12-03'] },
    inflated: { days: ['2026-11-30'], note: 'Stored before our own programs were told apart.' },
    other: { days: [{ day: '2026-12-02', checks: 900 }, { day: '2026-12-03', checks: 800 }, { day: '2026-12-04', checks: 300 }], eras: [], average: null },
  };
  const kiln = { days: [{ day: '2026-12-02', final: true }, { day: '2026-12-03', final: true }], clients: ['launcher'], files: [{ kind: 'launcher', file: 'windows/a-setup.exe' }, { kind: 'launcher', file: 'linux/a.AppImage' }],
    rows: [[0, 0, 0, 0, 0, 0, 300, 300], [1, 0, 0, 0, 0, 0, 280, 280], [1, 1, 0, 0, 0, 0, 20, 20]] };
  const files = { active, kiln, public: { history: [] } };
  const { view, all } = await activePage(files);
  const text = view.textContent;
  for (const needle of ['Active users', 'Game starts a day', 'Update checks a day', 'Launcher checks a day', 'Game starts a day, estimated from checks', 'Kiln game starts against ShroudForge update checks',
    'Launcher checks per day', 'Game starts per day', 'Game starts by channel', 'Systems', 'Countries', 'Game starts per launcher check', 'Secondary view', 'Kiln’s game starts miss launchers older than 0.2.0-dev.32.3',
    'ShroudForge’s GitHub counter also counts manual or bot downloads', 'skip ShroudForge’s own check', '1 day is inflated (Nov 30)', 'Estimate, not a count']) assert.ok(text.includes(needle), needle);
  assert.ok(!/\bnull\b|undefined|NaN/.test(text.replace(/Show as table/g, '')), 'no stray null, undefined or NaN in the text');
  const svgs = all(view).filter((n) => n.tagName === 'svg');
  assert.ok(svgs.length >= 6, `the charts are drawn (${svgs.length} svgs)`);
  assert.ok(all(view).filter((n) => n.tagName === 'details').length >= 6, 'every chart has its table folded under it');
  // the inflated day's bar is hatched and does not set the scale: the axis stops at the real counts (1,500), not 17,000
  const checks = all(view).find((n) => n.tagName === 'svg' && /Kiln launcher checks per day/.test(n.attrs['aria-label'] || ''));
  const ticks = all(checks).filter((n) => n.tagName === 'text').map((n) => n.textContent);
  assert.ok(!ticks.includes('17K') && !ticks.includes('17,000'), ticks.join(' '));
  assert.ok(all(checks).some((n) => n.tagName === 'rect' && /^url\(#sc\d+-h0\)$/.test(n.attrs.fill || '')), 'the inflated day is hatched');
  // today is drawn pale and dashed
  assert.ok(all(checks).some((n) => n.tagName === 'rect' && n.attrs['fill-opacity'] === '.4' && n.attrs['stroke-dasharray'] === '3 2'));
  // the lead chart: both series and the ratio on a right axis, in the legend and the table
  const lead = all(view).find((n) => n.tagName === 'svg' && /Kiln game starts and ShroudForge update checks/.test(n.attrs['aria-label'] || ''));
  assert.ok(lead, 'the lead chart');
  for (const name of ['Kiln game starts', 'ShroudForge update checks', 'Kiln, 7-day peak', 'ShroudForge, 7-day peak', 'Kiln ÷ ShroudForge, 7-day peaks (right axis)']) assert.ok(text.includes(name), name);
  assert.ok(all(lead).some((n) => n.tagName === 'text' && /×$/.test(n.textContent)), 'the right axis is in times');
  // the systems card: windows 300 + 280, linux 20
  assert.match(text, /97 % Windows, 3 % Linux/);
  assert.match(text, /Steam Deck/);
});

test('Active users view: with no days, no game starts or no ShroudForge numbers it says so instead of drawing nothing or failing', async () => {
  const day = (name, o) => ({ day: name, final: true, launcher: 0, channels: {}, systems: {}, countries: {}, starts: 0, startChannels: {}, startCountries: {}, ours: 0, other: 0, ...o });
  for (const [name, active, needle] of [
    ['no day at all', { days: [], other: null }, 'No launcher checks counted yet.'],
    ['checks only, an older active.json without the new fields', { days: [{ day: '2026-12-02', final: true, launcher: 700, channels: { dev: 700 }, systems: {}, countries: {}, starts: 0, startChannels: {}, other: 0 }], other: null }, 'Appears once launchers of 0.2.0-dev.32.3 or later start the game.'],
    ['game starts, ShroudForge not collected', { days: [day('2026-12-02', { launcher: 700, channels: { dev: 700 }, starts: 900, startChannels: { dev: 900 }, startCountries: { US: 900 } })], other: { days: [], eras: [], average: null } }, 'Nothing to compare yet'],
  ]) {
    const { view } = await activePage({ active, kiln: { __error: 'not here' }, public: { history: [] } });
    const text = view.textContent;
    assert.ok(text.includes('Active users'), name);
    assert.ok(text.includes(needle), `${name}: ${needle}`);
    assert.ok(!/Couldn’t draw|\bundefined\b|NaN/.test(text), `${name}: ${text.slice(0, 300)}`);
  }
  // a last day with no checks is not an inflated one: the checks tile keeps its number and says nothing of inflation
  const quiet = { days: [day('2026-12-01', { launcher: 700, channels: { dev: 700 } }), day('2026-12-02', { launcher: 650, channels: { dev: 650 } }), day('2026-12-03')], other: null };
  const { view } = await activePage({ active: quiet, kiln: { __error: 'not here' }, public: { history: [] } });
  assert.ok(!view.textContent.includes('Later days are inflated'), view.textContent.slice(0, 400));
});
