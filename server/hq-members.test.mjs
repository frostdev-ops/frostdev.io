// HQ's member role (server/hq-access.mjs, docs/hq.md, Members): an account in HQ_MEMBERS sees and does only what the
// sections listed for it allow, and everything else is refused by the server. A local Google fake and the real gallery
// server, as in admin.test.mjs. Only placeholder emails appear here.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, test } from 'node:test';
import vm from 'node:vm';
import { gallery, fromEnv } from './gallery.mjs';
import { CRUCIBLE_ROUTES } from './gallery-admin.mjs';
import { ADMIN, ANY, ROUTES, SECTIONS, allows, hqAccess, memberStats, parseMembers, sectionFor, shellFor } from './hq-access.mjs';

const ORIGIN = 'https://frostdev.io', ROOT = '/hq', CALLBACK = '/glaze/admin/callback';
const CLIENT = 'fake-client', SECRET = 'fake-secret', CRUCIBLE_SECRET = 'crucible-admin-secret';
const OWNER = 'owner@example.org';
// the accounts: what each is given (HQ_MEMBERS' text is below, in the shapes people actually type)
const GIVEN = {
  all: ['kiln-stats', 'requests', 'crucible'], stats: ['kiln-stats'], req: ['requests'], cru: ['crucible'], mixed: ['kiln-stats', 'requests'], typo: ['requests'],
};
const EMAIL = { all: 'kiln@example.org', stats: 'stats@example.org', req: 'req@example.org', cru: 'cru@example.org', mixed: 'mixed@example.org', typo: 'typo@example.org' };
const MEMBERS = `${EMAIL.all}=kiln-stats,requests,crucible; ${EMAIL.stats}=kiln-stats;${EMAIL.req}=requests;${EMAIL.cru}=crucible;`
  + ` Mixed@Example.ORG = Requests , KILN-STATS ;${EMAIL.typo}=kiln-stat,requests;`
  + 'nothing@example.org=nonsense;both@example.org=requests;;broken entry;nobody@example.org=';
const ADMINS = ` ${OWNER.toUpperCase()}, both@example.org `;

const tmp = mkdtempSync(path.join(os.tmpdir(), 'hq-members-test-'));
const sha = (v) => crypto.createHash('sha256').update(v).digest('base64url');
const token = (claims) => [{ alg: 'RS256', typ: 'JWT' }, claims].map((v) => Buffer.from(JSON.stringify(v)).toString('base64url')).concat('signature-from-trusted-token-endpoint').join('.');
const codes = new Map();
let g, base, clock, dir, googleBase, stats, flowSeq = 0, warnings = [];

const google = http.createServer((req, res) => {
  let body = '';
  req.on('data', (b) => { body += b; });
  req.on('end', () => {
    const args = Object.fromEntries(new URLSearchParams(body));
    const expected = codes.get(args.code); codes.delete(args.code);
    if (!expected || sha(args.code_verifier || '') !== expected.challenge) { res.writeHead(400, { 'content-type': 'application/json' }); return res.end('{}'); }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id_token: token({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '1234', exp: clock / 1000 + 3600, iat: clock / 1000,
      nonce: expected.nonce, email_verified: true, ...expected.claims }) }));
  });
});
const crucibleSeen = [];
const STATS = { packs: { public: 3, link: 9, hidden: 1 }, versions: 14, installsToday: 5, installsByDay: [], openReports: 2 };
const fakeCrucible = http.createServer((req, res) => {
  let body = '';
  req.on('data', (b) => { body += b; });
  req.on('end', () => {
    crucibleSeen.push({ method: req.method, url: req.url });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(req.url === '/admin/stats' ? STATS : { ok: true }));
  });
});
let crucibleBase;
const listen = (server) => new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server.address().port)); });
const ready = Promise.all([listen(google), listen(fakeCrucible)]).then(([a, b]) => { googleBase = `http://127.0.0.1:${a}`; crucibleBase = `http://127.0.0.1:${b}/admin`; });
after(() => { for (const s of [google, fakeCrucible]) { s.closeAllConnections(); s.close(); } rmSync(tmp, { recursive: true, force: true }); });
afterEach(async () => { await g?.close(); g = null; });

// what the statistics folder holds: Kiln's files, and files that are Glaze's or the site's, each with a marker to look for
const FILES = {
  'kiln.json': { days: ['2026-11-17'], clients: ['browser'], rows: [[0, 0, 0, 0, 0, 0, 5, 5]], marker: 'KILN-DOWNLOADS-MARKER' },
  'active.json': { days: [], marker: 'KILN-ACTIVE-MARKER' },
  'site.json': { pages: ['/'], marker: 'SITE-PAGEVIEWS-MARKER' },
  'public.json': {
    generated: '2026-11-17T10:00:00Z',
    sources: {
      'nexus:kiln': { product: 'kiln', latest: { downloads: 1200, endorsements: 40, version: '0.2.0' } },
      'github:kiln': { product: 'kiln', latest: { stars: 7, openIssues: 3, downloads: 99 } },
      'github:glaze': { product: 'glaze', latest: { downloads: 555, stars: 12, marker: 'GLAZE-GITHUB-MARKER' } },
      'cws:glaze': { product: 'glaze', latest: { users: 777 } },
      'amo:glaze': { product: 'glaze', latest: { users: 11 } },
    },
    history: [
      { day: '2026-11-16', 'nexus:kiln': { downloads: 1100 }, 'github:glaze': { downloads: 500 }, 'cws:glaze': { users: 700 } },
      { day: '2026-11-17', 'nexus:kiln': { downloads: 1200 }, 'github:kiln': { stars: 7 }, 'github:glaze': { downloads: 555 }, 'cws:glaze': { users: 777 } },
    ],
    errors: { 'cws:glaze': 'GLAZE-ERROR-MARKER', 'nexus:kiln': 'Nexus: slow today' },
  },
  'status.json': {
    at: '2026-11-17T10:00:00Z',
    parts: { kiln: { ok: true, note: '30 days in 3 queries' }, updates: { ok: true, note: '30 days in 3 queries' }, site: { ok: true, note: 'SITE-STATUS-MARKER' },
      public: { ok: false, error: 'every source failed: cws:glaze GLAZE-STATUS-MARKER' } },
  },
};
const NON_KILN = ['glaze', 'cws:', 'amo:', 'site-', 'page views'];

const options = (over = {}) => ({ db: path.join(dir, 'gallery.db'), now: () => clock, ipHeader: 'x-real-ip', googleClientId: CLIENT, googleClientSecret: SECRET,
  adminEmails: ADMINS, hqMembers: MEMBERS, hqWarn: (m) => warnings.push(m), statsDir: stats, crucibleAdminUrl: crucibleBase, crucibleAdminSecret: CRUCIBLE_SECRET,
  googleFetch: (url, init) => fetch(`${googleBase}/token`, init), ...over });
const start = async (over) => {
  await ready;
  dir = mkdtempSync(path.join(tmp, 'g-')); clock = Date.parse('2026-10-17T12:00:00Z'); codes.clear(); warnings = []; crucibleSeen.length = 0;
  stats = mkdtempSync(path.join(tmp, 'stats-'));
  for (const [name, data] of Object.entries(FILES)) writeFileSync(path.join(stats, name), JSON.stringify(data));
  mkdirSync(path.join(stats, 'requests'));
  writeFileSync(path.join(stats, 'requests', 'REQUESTS.md'), '## Waiting for the owner\n- 12-02 Pebble (#general 1000000000000000001): **Add a thing** to Kiln, kiln#7.\n');
  writeFileSync(path.join(stats, 'requests', 'meta.json'), JSON.stringify({ sourceModified: 1796300000 }));
  g = gallery(options(over));
  const a = await g.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${a.port}`;
};
const at = (p, { cookie, method = 'GET', origin, csrf, body, headers = {} } = {}) => fetch(`${base}${p}`, {
  method, redirect: 'manual', headers: { ...(cookie && { cookie }), ...(origin !== undefined && { origin }), ...(csrf !== undefined && { 'x-csrf-token': csrf }),
    ...(body !== undefined && { 'content-type': 'application/json' }), ...headers }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
});
const request = (p, options) => at(`${ROOT}${p}`, options);
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const begin = async (email) => {
  // each sign-in from its own address: HQ limits sign-in starts per network
  const r = await request('/login', { method: 'POST', origin: ORIGIN, headers: { 'x-real-ip': `203.0.113.${(flowSeq % 250) + 1}` } });
  const url = new URL(r.headers.get('location'));
  const code = `code-${++flowSeq}`;
  codes.set(code, { challenge: url.searchParams.get('code_challenge'), nonce: url.searchParams.get('nonce'), claims: { email } });
  return { code, state: url.searchParams.get('state'), cookie: cookies(r) };
};
const finish = (f) => at(`${CALLBACK}?state=${f.state}&code=${f.code}`, { cookie: f.cookie });
/** Signs in with Google's fake as `email`: { cookie, csrf, email, me } (GET /api/me), or { refused: true } when HQ turns the account away. */
const login = async (email) => {
  const r = await finish(await begin(email));
  if (r.status === 403) return { refused: true };
  assert.equal(r.status, 303, await r.text());
  const cookie = cookies(r);
  const me = await (await request('/api/me', { cookie })).json();
  return { cookie, csrf: me.csrf, email: me.email, me };
};
const post = (p, who, body = {}) => request(p, { method: 'POST', origin: ORIGIN, cookie: who.cookie, csrf: who.csrf, body });
const people = async () => Object.fromEntries(await Promise.all(Object.entries(EMAIL).map(async ([name, email]) => [name, await login(email)])));
const NOT_AVAILABLE = 'Not available for your account.';

// ---- the configuration ---------------------------------------------------------------------------------------------
test('HQ_MEMBERS: email=section,section;email=section, trimmed and case-insensitive; an unknown section is a warning and never a grant', () => {
  const warned = [];
  const members = parseMembers(` A@Example.ORG = Kiln-Stats , REQUESTS ;b@example.org=crucible;\n c@example.org = requests ;; ;`, (m) => warned.push(m));
  assert.deepEqual([...members.keys()], ['a@example.org', 'b@example.org', 'c@example.org']);
  assert.deepEqual([...members.get('a@example.org')], ['kiln-stats', 'requests']);
  assert.deepEqual([...members.get('c@example.org')], ['requests']);
  assert.deepEqual(warned, []);

  const bad = [];
  const parsed = parseMembers('a@example.org=kiln-stats,glaze,admin;b@example.org=glaze;c@example.org;=requests;d@example.org=;e@example.org=requests;e@example.org=crucible', (m) => bad.push(m));
  assert.deepEqual([...parsed.get('a@example.org')], ['kiln-stats'], 'the unknown names grant nothing, admin included');
  assert.ok(!parsed.has('b@example.org'), 'a member with no valid section is no member');
  assert.ok(!parsed.has('c@example.org') && !parsed.has('d@example.org'));
  assert.deepEqual([...parsed.get('e@example.org')], ['requests', 'crucible'], 'an email listed twice gets both lists');
  assert.ok(bad.some((m) => m.includes('"glaze"') && m.includes('a@example.org')));
  assert.ok(bad.some((m) => m.includes('"admin"') && /ADMIN_EMAILS/.test(m)), 'admin is not something HQ_MEMBERS can give');
  assert.ok(bad.some((m) => m.includes('b@example.org') && /no valid section/.test(m)));
  assert.ok(bad.some((m) => m.includes('"c@example.org"') && /isn't email=section/.test(m)));
  assert.ok(bad.some((m) => m.includes('"=requests"')));
  assert.ok(bad.some((m) => m.includes('d@example.org')));
  // the sections are exactly the four Kiln ones
  assert.deepEqual(Object.keys(SECTIONS), ['kiln-stats', 'runner', 'requests', 'crucible']);
});

test('roles: an email in both lists is an admin; lookups trim and ignore case; the config is read on every call', () => {
  const warned = [];
  let admins = ' Boss@Example.org ,second@example.org', members = 'boss@example.org=requests;member@example.org=crucible';
  const access = hqAccess({ admins: () => admins, members: () => members, warn: (m) => warned.push(m) });
  assert.ok(warned.some((m) => m.includes('boss@example.org') && /also in ADMIN_EMAILS/.test(m)), 'said at startup');
  assert.equal(access.lookup('BOSS@example.org ').role, 'admin');
  assert.equal(access.lookup('  SECOND@example.org').role, 'admin');
  const member = access.lookup(' Member@Example.org');
  assert.equal(member.role, 'member'); assert.deepEqual([...member.sections], ['crucible']);
  assert.equal(access.lookup('stranger@example.org'), null); assert.equal(access.lookup(''), null); assert.equal(access.lookup(undefined), null);
  members = ''; admins = 'second@example.org';
  assert.equal(access.lookup('member@example.org'), null, 'taken out of the list: no role at the next lookup');
  assert.equal(access.lookup('boss@example.org'), null);
  assert.equal(access.hasAdmins(), true);
  admins = ''; assert.equal(access.hasAdmins(), false);
  // allows(): an admin may use everything; a member their sections and the shared ones, never `admin`
  const m = { role: 'member', sections: new Set(['requests']) }, a = { role: 'admin', sections: new Set() };
  assert.ok(allows(m, 'requests') && allows(m, ANY));
  assert.ok(!allows(m, 'crucible') && !allows(m, ADMIN) && !allows(m, 'no-such-section') && !allows(null, ANY));
  assert.ok(allows(a, ADMIN) && allows(a, 'crucible'));
  assert.ok(!allows({ role: 'member', sections: new Set(['admin']) }, ADMIN), 'even a member record that somehow lists admin gets nothing from it');
  assert.deepEqual(fromEnv({ HQ_MEMBERS: 'a@example.org=requests' }).hqMembers, 'a@example.org=requests');
  assert.equal(fromEnv({}).hqMembers, '');
});

test('startup warnings are about the configured text only: a typo grants nothing, and is said once', async () => {
  await start();
  assert.ok(warnings.some((m) => m.includes(EMAIL.typo) && m.includes('"kiln-stat"')), warnings.join('\n'));
  assert.ok(warnings.some((m) => m.includes('nothing@example.org') && /no valid section/.test(m)));
  assert.ok(warnings.some((m) => m.includes('"broken entry"')));
  assert.ok(warnings.some((m) => m.includes('both@example.org') && /also in ADMIN_EMAILS/.test(m)));
  const before = warnings.length;
  const who = await login(EMAIL.typo);
  await request('/api/requests', who); await request('/api/stats/kiln', who);
  assert.equal(warnings.length, before, 'requests do not repeat the warnings');
  assert.equal((await request('/api/requests', who)).status, 200, 'the valid section still works');
  assert.equal((await request('/api/stats/kiln', who)).status, 403, 'the misspelled one gave nothing');
});

// ---- signing in and the role -----------------------------------------------------------------------------------------
test('sign-in: members and admins get a session, anyone else (or a member with nothing valid) is turned away; /api/me says what the account is', async () => {
  await start();
  const found = await people();
  for (const [name, who] of Object.entries(found)) {
    assert.equal(who.me.role, 'member', name); assert.equal(who.me.email, EMAIL[name]);
    assert.deepEqual([...who.me.sections].sort(), [...GIVEN[name]].sort(), name);
    assert.ok(!who.me.sections.includes('admin'), name);
  }
  const owner = await login(OWNER);
  assert.equal(owner.me.role, 'admin'); assert.deepEqual([...owner.me.sections].sort(), ['admin', 'crucible', 'kiln-stats', 'requests', 'runner']);
  assert.equal(owner.me.email, OWNER, 'stored lowercased');
  assert.equal((await login('both@example.org')).me.role, 'admin', 'in both lists: an admin');
  assert.ok((await login('nothing@example.org')).refused, 'only unknown sections');
  assert.ok((await login('nobody@example.org')).refused, 'an empty list');
  assert.ok((await login('stranger@example.org')).refused);
  assert.equal((await request('/api/me')).status, 401);
  // the session row holds the account and provider provenance, never the role
  assert.deepEqual(Object.keys(g.db.prepare('SELECT * FROM admin_sessions').get()).sort(), ['auth_identity', 'auth_provider', 'csrf', 'email', 'expires', 'token']);
});

test('the role is looked up on every request: removing, narrowing or promoting an email works without signing in again', async () => {
  const config = { admins: ADMINS, members: `${EMAIL.all}=kiln-stats,requests,crucible;${EMAIL.req}=requests;${EMAIL.cru}=crucible` };
  await start({ adminEmails: () => config.admins, hqMembers: () => config.members });
  const all = await login(EMAIL.all), req = await login(EMAIL.req), cru = await login(EMAIL.cru);
  for (const [p, who] of [['/api/requests', all], ['/api/stats/kiln', all], ['/api/crucible/stats', all], ['/api/requests', req], ['/api/crucible/stats', cru]]) assert.equal((await request(p, who)).status, 200, p);
  // narrowed: the section goes at the next request, the session stays
  config.members = `${EMAIL.all}=kiln-stats,requests;${EMAIL.req}=requests;${EMAIL.cru}=crucible`;
  assert.equal((await request('/api/crucible/stats', all)).status, 403); assert.equal((await request('/api/requests', all)).status, 200);
  assert.deepEqual((await (await request('/api/me', all)).json()).sections.sort(), ['kiln-stats', 'requests']);
  // removed: no role, so the session is no session
  config.members = `${EMAIL.all}=kiln-stats,requests;${EMAIL.cru}=crucible`;
  for (const p of ['/api/requests', '/api/me', '/api/stats/kiln', '/']) assert.equal((await request(p, req)).status, p === '/' ? 303 : 401, p);
  assert.equal((await post('/logout', req)).status, 401);
  assert.equal((await request('/api/crucible/stats', cru)).status, 200, 'the others are untouched');
  // promoted: the same cookie is an admin now; demoted: it is not
  config.admins = `${OWNER},${EMAIL.cru}`;
  assert.equal((await request('/api/data', cru)).status, 200); assert.equal((await (await request('/api/me', cru)).json()).role, 'admin');
  config.admins = OWNER;
  assert.equal((await request('/api/data', cru)).status, 403); assert.equal((await request('/api/crucible/stats', cru)).status, 200);
  // and a restart with the email gone ends the persisted session too
  await g.close(); g = gallery(options({ hqMembers: `${EMAIL.all}=requests` }));
  base = `http://127.0.0.1:${(await g.listen(0, '127.0.0.1')).port}`;
  assert.equal((await request('/api/me', cru)).status, 401);
  assert.equal((await request('/api/me', all)).status, 200);
});

// ---- the route table ---------------------------------------------------------------------------------------------
test('every route in the table: a member without its section gets 403 on GET and on POST; with it (or for shared routes) not; an admin never', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  let checked = 0;
  for (const entry of ROUTES) {
    assert.ok(entry.sample.length && entry.what, `${entry.path}: a sample and a description`);
    for (const sample of entry.sample) {
      assert.equal(sectionFor(sample.split('?')[0]), entry.section, `${sample} is matched by its own entry first`);
      for (const [name, w] of Object.entries(who)) {
        const has = entry.section === ANY || GIVEN[name].includes(entry.section);
        const get = await request(sample, w);
        if (has) { assert.notEqual(get.status, 403, `${name} ${sample}`); continue; }
        assert.equal(get.status, 403, `${name} GET ${sample}`); assert.equal((await get.json()).error, NOT_AVAILABLE);
        for (const method of ['POST', 'DELETE', 'PUT']) {
          const r = await request(sample, { method, origin: ORIGIN, cookie: w.cookie, csrf: w.csrf, body: {} });
          assert.equal(r.status, 403, `${name} ${method} ${sample}`);
        }
        checked++;
      }
      assert.notEqual((await request(sample, owner)).status, 403, `admin ${sample}`);
    }
  }
  assert.ok(checked > 100, `${checked} refusals checked`);
  // nobody signed in gets 401 (the page itself goes to the sign-in page), as before
  for (const entry of ROUTES) for (const sample of entry.sample) assert.ok([401, 303].includes((await request(sample)).status), sample);
});

test('a route nobody mapped is admin-only: members get 403, an admin the ordinary 404', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  const unmapped = ['/api/brand-new', '/api/export', '/api', '/api/', '/admin', '/index.html', '/secret.js', '/api/me/', '/api/requests/', '/api/requests/decision/', '/api/requests.md',
    '/api/stats', '/api/stats/', '/api/stats/kiln/', '/api/stats/KILN', '/api/stats/%6Biln', '/api/crucible%2Fstats', '/api/%63rucible/stats', '/files', '/bundles/', '/logout/',
    '//api/stats/kiln', '/api/data/', '/api/live/', '/app.js/', '/gallery.js.map', '/API/DATA'];
  for (const p of unmapped) {
    assert.equal(sectionFor(p), ADMIN, `${p} maps to nothing`);
    for (const [name, w] of Object.entries(who)) assert.equal((await request(p, w)).status, 403, `${name} ${p}`);
    assert.ok([404, 405, 400].includes((await request(p, owner)).status), `admin ${p}`);
  }
  // a mapped path that is not a route (an encoded Crucible path) is the handler's 404 and goes nowhere
  const all = who.all;
  assert.equal((await request('/api/crucible/%75sers/123456789012345678', all)).status, 404);
  assert.equal(crucibleSeen.length, 0, 'nothing reached Crucible');
});

test('the table covers every route gallery-admin.mjs serves: a new route that is not in it fails here before it ships', () => {
  const source = readFileSync('server/gallery-admin.mjs', 'utf8');
  const listed = (prefix) => ROUTES.some((r) => r.sample.some((s) => s === prefix || s.startsWith(`${prefix}/`) || s.startsWith(`${prefix}?`)));
  const apis = new Set([...source.matchAll(/(?:\\\/|\/)api(?:\\\/|\/)([a-z][a-z-]*)/g)].map((m) => `/api/${m[1]}`));
  assert.ok(apis.size >= 10, [...apis].join(' '));
  for (const route of apis) assert.ok(listed(route), `${route} is served but has no entry in ROUTES (until it has, it is admin-only)`);
  const scripts = new Set([...source.matchAll(/'\/([a-z]+\.js)'/g)].map((m) => `/${m[1]}`));
  for (const script of scripts) assert.ok(script === '/login.js' || listed(script), `${script} is served but has no entry in ROUTES`);
  for (const [prefix] of [['/files'], ['/bundles']]) assert.ok(listed(prefix), prefix);
  // the sign-in pages and public assets (before any session) are the only routes outside the table, and carry no data
  const outside = ['/login', '/login.js', '/style.css', '/frostdev-icon.webp'];
  for (const p of outside) assert.equal(ROUTES.some((r) => r.path.test(p)), false, p);
  // every script index.html loads is mapped
  const html = readFileSync('server/admin/index.html', 'utf8');
  for (const [, name] of html.matchAll(/src="\/hq\/([a-z]+\.js)"/g)) assert.ok(listed(`/${name}`), name);
});

test('Crucible: every allowlisted route is mapped, and only deleting a person\'s data is the admins\'', async () => {
  const samples = [
    ['GET', '/reports?state=open', 'crucible'], ['POST', `/reports/rpt_${'a'.repeat(26)}/close`, 'crucible'], ['GET', '/packs?visibility=public', 'crucible'],
    ['POST', '/packs/my-pack/takedown', 'crucible'], ['POST', `/versions/pv_${'a'.repeat(26)}/takedown`, 'crucible'], ['POST', '/packs/my-pack/hide', 'crucible'],
    ['POST', '/packs/my-pack/restore', 'crucible'], ['POST', '/comments/cm_abc/remove', 'crucible'], ['POST', '/comments/cm_abc/restore', 'crucible'],
    ['GET', '/blocklist', 'crucible'], ['POST', '/blocklist', 'crucible'], ['DELETE', `/blocklist/${'a'.repeat(64)}`, 'crucible'], ['GET', '/bans', 'crucible'],
    ['POST', '/bans', 'crucible'], ['DELETE', '/bans/123456789012345678', 'crucible'], ['DELETE', '/users/123456789012345678', ADMIN], ['GET', '/stats', 'crucible'],
  ];
  for (const route of CRUCIBLE_ROUTES) assert.ok(samples.some(([method, p]) => route.method === method && route.path.test(p.split('?')[0])), `no sample for Crucible ${route.method} ${route.path}`);
  for (const [, p, section] of samples) assert.equal(sectionFor(`/api/crucible${p.split('?')[0]}`), section, p);
  await start();
  const who = await people(), owner = await login(OWNER);
  const bodies = { '/reports/': { outcome: 'closed' }, '/packs/my-pack/takedown': { reason: 'x' }, '/versions/': { reason: 'x' }, '/blocklist': { sha256: 'a'.repeat(64), reason: 'x' }, '/bans': { userId: '123456789012345678' } };
  const bodyFor = (p) => Object.entries(bodies).find(([k]) => p.startsWith(k))?.[1] ?? {};
  for (const [method, p, section] of samples) {
    const call = (w) => request(`/api/crucible${p}`, { method, origin: ORIGIN, cookie: w.cookie, csrf: w.csrf, ...(method !== 'GET' && { body: bodyFor(p) }) });
    for (const name of ['all', 'cru', 'stats', 'req']) {
      crucibleSeen.length = 0;
      const r = await call(who[name]);
      if (section === 'crucible' && GIVEN[name].includes('crucible')) { assert.equal(r.status, 200, `${name} ${method} ${p}`); assert.equal(crucibleSeen.length, 1); }
      else { assert.equal(r.status, 403, `${name} ${method} ${p}`); assert.equal(crucibleSeen.length, 0, `${name} ${method} ${p} never reached Crucible`); }
    }
    crucibleSeen.length = 0;
    assert.equal((await call(owner)).status, 200, `admin ${method} ${p}`); assert.equal(crucibleSeen.length, 1);
  }
});

// ---- what a member can reach ---------------------------------------------------------------------------------------
test('a member reaches each route of their sections, and the answers are the ones the page needs', async () => {
  await start();
  const who = await people();
  // kiln-stats: Kiln's numbers, Active users (with the Kiln against ShroudForge charts) and the scripts that draw them
  const stats = who.stats;
  for (const name of ['kiln', 'active', 'public', 'status']) {
    const r = await request(`/api/stats/${name}`, stats);
    assert.equal(r.status, 200, name); assert.match(r.headers.get('content-type'), /^application\/json/); assert.equal(r.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await (await request('/api/stats/kiln', stats)).text()), JSON.stringify(FILES['kiln.json']), 'Kiln\'s files are passed on as they are');
  assert.equal((await (await request('/api/stats/active', stats)).text()), JSON.stringify(FILES['active.json']));
  for (const script of ['/versus.js', '/app.js', '/charts.js']) assert.equal((await request(script, stats)).status, 200, script);
  for (const [name, section, route] of [['stats', 'kiln-stats', '/api/stats/kiln'], ['req', 'requests', '/api/requests'], ['cru', 'crucible', '/api/crucible/stats']]) {
    assert.equal((await request(route, who[name])).status, 200, `${name} ${route}`);
    for (const other of Object.keys(who)) if (!GIVEN[other].includes(section)) assert.equal((await request(route, who[other])).status, 403, `${other} ${route}`);
  }
  // requests
  const list = await (await request('/api/requests', who.req)).json();
  assert.equal(list.entries.length, 1); assert.equal(list.counts.waiting, 1);
  assert.equal((await request('/requests.js', who.req)).status, 200);
  // crucible
  assert.deepEqual(await (await request('/api/crucible/stats', who.cru)).json(), STATS);
  assert.equal((await request('/crucible.js', who.cru)).status, 200);
  // the page: one for everyone, cut down to what the account has
  for (const [name, w] of Object.entries(who)) {
    const page = await request('', w);
    assert.equal(page.status, 200, name); assert.match(page.headers.get('content-type'), /^text\/html/); assert.ok(!page.headers.get('content-security-policy').includes('unsafe-inline'));
  }
});

test('a member gets no non-Kiln data from anything the Overview or the views draw from, and an admin\'s files are untouched', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  const used = ['/api/stats/kiln', '/api/stats/active', '/api/stats/public', '/api/stats/status', '/api/crucible/stats', '/api/requests'];
  const text = {};
  for (const p of used) {
    const r = await request(p, who.all);
    assert.equal(r.status, 200, p); text[p] = await r.text();
    for (const word of NON_KILN) assert.ok(!text[p].toLowerCase().includes(word), `${p} holds "${word}"`);
  }
  // the Kiln part is there
  const pub = JSON.parse(text['/api/stats/public']);
  assert.deepEqual(Object.keys(pub.sources), ['nexus:kiln', 'github:kiln']);
  assert.equal(pub.sources['nexus:kiln'].latest.downloads, 1200); assert.equal(pub.sources['github:kiln'].latest.stars, 7);
  assert.deepEqual(pub.history, [{ day: '2026-11-16', 'nexus:kiln': { downloads: 1100 } }, { day: '2026-11-17', 'nexus:kiln': { downloads: 1200 }, 'github:kiln': { stars: 7 } }]);
  assert.deepEqual(pub.errors, { 'nexus:kiln': 'Nexus: slow today' }); assert.equal(pub.generated, FILES['public.json'].generated);
  assert.deepEqual(JSON.parse(text['/api/stats/status']), { at: FILES['status.json'].at, parts: { kiln: FILES['status.json'].parts.kiln, updates: FILES['status.json'].parts.updates } });
  assert.ok(text['/api/stats/kiln'].includes('KILN-DOWNLOADS-MARKER') && text['/api/stats/active'].includes('KILN-ACTIVE-MARKER'));
  // the rest of what the admin's Overview asks for is refused outright
  for (const p of ['/api/stats/site', '/api/glaze', '/api/data', '/api/live', '/api/security', '/api/glaze-reports', '/api/audit?before=9']) assert.equal((await request(p, who.all)).status, 403, p);
  // an admin gets the files as they are on disk
  for (const name of ['kiln', 'active', 'site', 'public', 'status']) {
    const r = await request(`/api/stats/${name}`, owner);
    assert.equal(r.status, 200, name); assert.equal(await r.text(), readFileSync(path.join(stats, `${name}.json`), 'utf8'), name);
  }
  // a damaged public.json gives a member nothing rather than the raw text
  writeFileSync(path.join(stats, 'public.json'), '{"sources": {"cws:glaze": {"users": 1}} oops');
  assert.equal((await request('/api/stats/public', who.all)).status, 404);
  assert.equal((await request('/api/stats/public', owner)).status, 200);
  assert.equal(memberStats('site', '{}'), null); assert.equal(memberStats('public', '[]'), null); assert.equal(memberStats('nothing', '{}'), null);
});

test('request decisions: another account\'s email is left off for a member, an admin sees it as before', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  const id = (await (await request('/api/requests', owner)).json()).entries[0].id;
  assert.equal((await post('/api/requests/decision', owner, { id, decision: 'later' })).status, 200);
  const seenByAdmin = (await (await request('/api/requests', owner)).json()).entries[0].decision;
  assert.equal(seenByAdmin.by, OWNER);
  const seenByMember = (await (await request('/api/requests', who.req)).json()).entries[0].decision;
  assert.equal(seenByMember.decision, 'later'); assert.equal(seenByMember.by, '');
  assert.ok(!(await (await request('/api/requests', who.req)).text()).includes(OWNER));
  assert.equal((await post('/api/requests/decision', who.req, { id, decision: 'approve' })).status, 200);
  assert.equal((await (await request('/api/requests', who.req)).json()).entries[0].decision.by, EMAIL.req, 'their own decision shows who');
  assert.equal((await (await request('/api/requests', owner)).json()).entries[0].decision.by, EMAIL.req);
});

// ---- audit ---------------------------------------------------------------------------------------------------------
test('what a member writes goes to the audit log with their email; they cannot read the log', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  const id = (await (await request('/api/requests', who.req)).json()).entries[0].id;
  assert.equal((await post('/api/requests/decision', who.req, { id, decision: 'approve' })).status, 200);
  assert.equal((await post('/api/requests/decision', who.req, { id, decision: 'undo' })).status, 200);
  assert.equal((await post('/api/requests/decision', who.all, { id, decision: 'custom', note: 'ask first' })).status, 200);
  assert.equal((await post(`/api/crucible/reports/rpt_${'a'.repeat(26)}/close`, who.cru, { outcome: 'handled' })).status, 200);
  assert.equal((await post('/api/crucible/packs/my-pack/hide', who.all)).status, 200);
  assert.equal((await post('/api/crucible/bans', who.cru, { userId: '123456789012345678', reason: 'spam' })).status, 200);
  const rows = g.db.prepare('SELECT email, action, kind, id FROM admin_audit ORDER BY seq').all();
  assert.deepEqual(rows.map((r) => [r.email, r.action, r.kind]), [
    [EMAIL.req, 'requests: approved request', 'requests'], [EMAIL.req, 'requests: undid decision on request', 'requests'], [EMAIL.all, 'requests: noted request', 'requests'],
    [EMAIL.cru, 'crucible: closed report', 'crucible'], [EMAIL.all, 'crucible: hid pack', 'crucible'], [EMAIL.cru, 'crucible: banned account', 'crucible'],
  ]);
  // the admin reads it, with the members in it
  const audit = (await (await request('/api/data', owner)).json()).audit;
  assert.deepEqual(audit.map((r) => r.email).sort(), rows.map((r) => r.email).sort());
  // a member can't: not the page's copy, not older pages, and nothing carries it
  for (const w of Object.values(who)) {
    assert.equal((await request('/api/data', w)).status, 403); assert.equal((await request('/api/audit?before=99', w)).status, 403);
  }
  for (const p of ['/api/requests', '/api/stats/status', '/api/me']) assert.ok(!(await (await request(p, who.all)).text()).includes('crucible: hid pack'), p);
});

// ---- the page ------------------------------------------------------------------------------------------------------
const NAV_IDS = { kiln: 'kiln-stats', active: 'kiln-stats', crucible: 'crucible', requests: 'requests' };
const ADMIN_ONLY = ['nav-glaze', 'nav-mods', 'nav-looks', 'nav-reports', 'nav-activity', 'nav-site', 'nav-security', 'nav-notices', 'view-glaze', 'view-site', 'view-security', 'view-reports', 'view-notices', 'view-gallery', 'id="activity"',
  'gallery.js', 'viewer.js', 'security.js', 'reports.js', 'notices.js', 'Glaze', 'Looks', 'Rimeward', 'Security', 'Page views', 'Activity', '<a class="out" href="/">', '<!--hq', '<!--/hq'];

test('the page: a member\'s HTML names and loads only their sections; an admin\'s has everything and no markers', async () => {
  await start();
  const who = await people(), owner = await login(OWNER);
  const html = async (w) => (await request('', w)).text();
  const full = await html(owner);
  assert.ok(!full.includes('<!--hq') && !full.includes('<!--/hq'));
  for (const id of ['nav-overview', 'nav-kiln', 'nav-active', 'nav-crucible', 'nav-requests', 'nav-notices', 'nav-glaze', 'nav-mods', 'nav-looks', 'nav-reports', 'nav-activity', 'nav-site', 'nav-security', 'view-notices', 'view-gallery', 'view-denied', 'id="activity"']) assert.ok(full.includes(id), id);
  for (const script of ['viewer', 'charts', 'versus', 'gallery', 'crucible', 'security', 'reports', 'requests', 'notices', 'app']) assert.ok(full.includes(`/hq/${script}.js`), script);
  assert.equal(full, shellFor(readFileSync('server/admin/index.html', 'utf8'), { role: 'admin', sections: new Set() }));
  for (const [name, w] of Object.entries(who)) {
    const page = await html(w);
    for (const needle of ADMIN_ONLY) assert.ok(!page.includes(needle), `${name} page names "${needle}"`);
    for (const [nav, section] of Object.entries(NAV_IDS)) {
      const has = GIVEN[name].includes(section);
      assert.equal(page.includes(`id="nav-${nav}"`), has, `${name} nav-${nav}`); assert.equal(page.includes(`id="view-${nav}"`), has, `${name} view-${nav}`);
    }
    assert.equal(page.includes('/hq/versus.js'), GIVEN[name].includes('kiln-stats'), name);
    assert.equal(page.includes('/hq/crucible.js'), GIVEN[name].includes('crucible'), name);
    assert.equal(page.includes('/hq/requests.js'), GIVEN[name].includes('requests'), name);
    for (const keep of ['nav-overview', 'view-overview', 'view-denied', '/hq/app.js', '/hq/charts.js', 'id="logout"', 'Kiln on Nexus']) assert.ok(page.includes(keep), `${name} keeps ${keep}`);
    // every script the page loads is one the account can fetch
    for (const [, script] of page.matchAll(/src="(\/hq\/[a-z]+\.js)"/g)) assert.equal((await at(script, w)).status, 200, `${name} ${script}`);
  }
  // an element the markers leave unmarked stays for everyone; a marker with an unknown section is dropped for a member and kept for an admin
  const sample = '<a>one</a>\n<b>two</b><!--hq:kiln-stats-->\n<!--hq:typo-->\n<i>x</i>\n<!--/hq-->\n<u>three</u>\n';
  const member = { role: 'member', sections: new Set(['requests']) };
  assert.equal(shellFor(sample, member), '<a>one</a>\n<u>three</u>\n');
  assert.equal(shellFor(sample, { role: 'member', sections: new Set(['kiln-stats']) }), '<a>one</a>\n<b>two</b>\n<u>three</u>\n');
  assert.equal(shellFor(sample, { role: 'admin', sections: new Set() }), '<a>one</a>\n<b>two</b>\n<i>x</i>\n<u>three</u>\n');
});

// the page's own scripts, run against the real server as a member: what it draws, what it asks for
const frame = async (who, hash, { settle = 40 } = {}) => {
  class Node {
    constructor(tag = 'div') { this.tagName = tag; this.children = []; this.events = {}; this.attrs = {}; this.style = {}; this._text = ''; this.className = ''; this.hidden = false; this.disabled = false; }
    set textContent(text) { this._text = String(text); this.children = []; }
    get textContent() { return this._text + this.children.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
    set innerHTML(_) { throw new Error('untrusted markup sink'); }
    get childNodes() { return this.children; }
    append(...nodes) { this.children.push(...nodes); } prepend(...nodes) { this.children.unshift(...nodes); }
    replaceChildren(...nodes) { this._text = ''; this.children = nodes; }
    setAttribute(k, v) { this.attrs[k] = String(v); } removeAttribute(k) { delete this.attrs[k]; } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    get classList() { return { remove() {}, toggle: () => false, add() {} }; }
    focus() {}
  }
  const page = await (await request('', who)).text();
  const present = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const nodes = new Map();
  const byId = (id) => { if (!present.has(id)) return null; if (!nodes.has(id)) nodes.set(id, new Node('div')); return nodes.get(id); };
  const asked = [], events = {}, location = { hash, assign: (to) => asked.push({ assigned: to }) };
  const context = vm.createContext({
    document: { getElementById: byId, querySelector: () => new Node(), body: new Node('body'), hidden: false, createElement: (tag) => new Node(tag), createElementNS: (_, tag) => new Node(tag) },
    location, history: { replaceState: (_, __, h) => { location.hash = h; } }, window: { addEventListener: (type, fn) => { events[type] = fn; } }, console,
    performance: { now: () => 0 }, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, URLSearchParams, setInterval() {}, clearInterval() {}, setTimeout() {}, clearTimeout() {},
    ResizeObserver: class { observe() {} disconnect() {} }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: true }),
    fetch: async (url, init = {}) => {
      const r = await fetch(`${base}${url}`, { ...init, headers: { ...init.headers, cookie: who.cookie } });
      asked.push({ url, method: init.method || 'GET', status: r.status });
      return r;
    },
  });
  const scripts = [...page.matchAll(/src="\/hq\/([a-z]+\.js)"/g)].map((m) => m[1]);
  for (const script of scripts) vm.runInContext(await (await request(`/${script}`, who)).text(), context, { filename: script });
  const wait = async (n = settle) => { for (let i = 0; i < n; i++) await new Promise((resolve) => setTimeout(resolve, 5)); };
  await wait();
  return { text: (id) => byId(id)?.textContent, node: byId, present, asked, scripts, wait, go: async (to) => { location.hash = to; await events.hashchange(); await wait(6); } };
};

test('the page, run as a member: a Kiln-only Overview, only the requests their sections make, and "not available" for any other address', async () => {
  await start();
  const who = await people();
  const page = await frame(who.all, '#overview');
  const overview = page.text('view-overview');
  for (const label of ['Downloads, 30 days', 'Crucible reports', 'Requests waiting', 'Nexus downloads', 'Health', 'Kiln downloads collected']) assert.ok(overview.includes(label), `Overview has "${label}"`);
  for (const gone of ['Needs you', 'Chrome Web Store', 'Release downloads', 'Page views', 'Security requests', 'New reports', 'Glaze', 'Rimeward', 'Guides', 'Firefox']) assert.ok(!overview.includes(gone), `Overview has no "${gone}"`);
  assert.ok(overview.includes('Kiln at a glance'));
  assert.ok(!page.present.has('view-glaze') && !page.present.has('nav-security'), 'the nodes are not even there');
  assert.equal(page.text('count-requests'), '1', 'the rail counts the waiting request');
  const fetched = page.asked.filter((a) => a.url).map((a) => `${a.method} ${a.url}`).sort();
  assert.deepEqual(fetched.filter((u, i) => fetched.indexOf(u) === i), ['GET /hq/api/crucible/stats', 'GET /hq/api/me', 'GET /hq/api/requests', 'GET /hq/api/stats/kiln', 'GET /hq/api/stats/public', 'GET /hq/api/stats/status']);
  assert.ok(page.asked.every((a) => !a.url || a.status === 200), 'nothing the page asks for is refused');
  assert.ok(page.scripts.includes('crucible.js') && page.scripts.includes('requests.js') && page.scripts.includes('versus.js') && !page.scripts.includes('gallery.js'));
  assert.equal(page.node('view-denied').hidden, true);

  // addresses to sections they don't have: a plain message, and nothing asked for
  const before = page.asked.length;
  for (const hash of ['#glaze', '#glaze/mods/pending', `#glaze/mods/pending/${'a'.repeat(16)}/${'b'.repeat(43)}`, '#glaze/looks', '#glaze/reports/new', '#security', '#activity', '#site']) {
    await page.go(hash);
    assert.equal(page.node('view-denied').hidden, false, hash);
    assert.match(page.text('view-denied'), /This page is not available for your account\./, hash);
    assert.equal(page.node('view-overview').hidden, true, hash);
  }
  assert.equal(page.asked.length, before, 'no request was made for any of them');
  await page.go('#overview');
  assert.equal(page.node('view-denied').hidden, true); assert.equal(page.node('view-overview').hidden, false);

  // an account with one section: that section's tile only, and the other Kiln addresses are refused too
  const only = await frame(who.req, '#overview');
  const text = only.text('view-overview');
  assert.ok(text.includes('Requests waiting') && !text.includes('Downloads, 30 days') && !text.includes('Crucible reports') && !text.includes('Health') && !text.includes('Nexus downloads'), text);
  assert.deepEqual(only.asked.filter((a) => a.url).map((a) => a.url).filter((u, i, all) => all.indexOf(u) === i).sort(), ['/hq/api/me', '/hq/api/requests']);
  for (const hash of ['#kiln', '#active', '#crucible', '#kiln/crucible']) { await only.go(hash); assert.match(only.text('view-denied'), /not available for your account/, hash); }
  await only.go('#requests'); assert.equal(only.node('view-denied').hidden, true);
  assert.ok(only.asked.every((a) => !a.url || a.status === 200));
});

test('the page, run as an admin: every tile and view is there, with the gallery', async () => {
  await start();
  const owner = await login(OWNER);
  const page = await frame(owner, '#overview');
  const overview = page.text('view-overview');
  for (const label of ['Needs you', 'Downloads, 30 days', 'Crucible reports', 'Requests waiting', 'Chrome Web Store', 'Release downloads', 'Page views, 30 days', 'Security requests', 'New reports', 'Rimeward', 'Glaze']) assert.ok(overview.includes(label), label);
  assert.ok(page.present.has('view-gallery') && page.present.has('nav-security'));
  assert.ok(page.asked.every((a) => !a.url || a.status === 200), JSON.stringify(page.asked.filter((a) => a.status && a.status !== 200)));
});

test('Docker and the deploy stage the access module, and the env file line is documented', () => {
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY hq-access\.mjs \.\//);
  assert.match(readFileSync('ops/deploy-gallery.sh', 'utf8'), /cp server\/hq-access\.mjs "\$stage\/"/);
  const docs = readFileSync('docs/hq.md', 'utf8');
  for (const needle of ['HQ_MEMBERS', 'email=section,section;email=section', ...Object.keys(SECTIONS), '/etc/glaze-gallery.env']) assert.ok(docs.includes(needle), `docs/hq.md: ${needle}`);
  assert.ok(!/@(?!example\.(?:org|com|edu))[a-z0-9-]+\.[a-z]+/i.test(readFileSync('docs/hq.md', 'utf8').split('## Members')[1]?.split('\n## ')[0] ?? ''), 'the Members section uses placeholder emails only');
});
