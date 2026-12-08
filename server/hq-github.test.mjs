// Fake OAuth providers and real HQ routes/SQLite. No external requests, real accounts or credentials.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, afterEach, test } from 'node:test';
import vm from 'node:vm';
import { gallery, fromEnv } from './gallery.mjs';
import { ANY, ROUTES, hqAccess, parseMembers } from './hq-access.mjs';
import { memberId } from './hq-runner.mjs';

const ORIGIN = 'https://frostdev.io', CALLBACK = '/hq/auth/github/callback', GOOGLE_CALLBACK = '/glaze/admin/callback';
const ID = 123456789, ACTOR = `github:${ID}`, OTHER = 'github:987654321', EMAIL = 'member@example.org', OWNER = 'owner@example.org';
const CLIENT = 'fake-github-client', SECRET = 'fake-github-secret', TOKEN = 'gho_' + 'x'.repeat(36);
const tmp = mkdtempSync(path.join(os.tmpdir(), 'hq-github-test-'));
const sha = (s) => crypto.createHash('sha256').update(s).digest('base64url');
const jwt = (claims) => [{ alg: 'RS256' }, claims].map((v) => Buffer.from(JSON.stringify(v)).toString('base64url')).concat('signature').join('.');
let g, base, dir, clock, seq = 0, members, profile, tokenReply, tokenStatus, userStatus, providerFailure;
let githubCalls, googleCalls, crucibleCalls, cloudCalls;
const codes = new Map();
const githubFetch = async (url, init) => {
  githubCalls.push({ url, init });
  assert.equal(init.redirect, 'error');
  assert.ok(init.signal);
  if (providerFailure) throw new Error(`${TOKEN} code=private-code ${SECRET}`);
  if (url === 'https://github.com/login/oauth/access_token') {
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.accept, 'application/json');
    const args = new URLSearchParams(init.body), code = codes.get(args.get('code'));
    codes.delete(args.get('code'));
    assert.ok(code && code.provider === 'github');
    assert.equal(args.get('client_id'), CLIENT); assert.equal(args.get('client_secret'), SECRET);
    assert.equal(args.get('redirect_uri'), `${ORIGIN}${CALLBACK}`);
    assert.equal(sha(args.get('code_verifier')), code.challenge);
    return tokenReply instanceof Response ? tokenReply : Response.json(tokenReply, { status: tokenStatus });
  }
  assert.equal(url, 'https://api.github.com/user');
  assert.equal(init.method, 'GET');
  assert.equal(init.headers.authorization, `Bearer ${TOKEN}`);
  assert.ok(init.headers['user-agent']);
  return profile instanceof Response ? profile : Response.json(profile, { status: userStatus });
};
const googleFetch = async (url, init) => {
  googleCalls.push(url);
  assert.equal(url, 'https://oauth2.googleapis.com/token');
  const args = new URLSearchParams(init.body), code = codes.get(args.get('code'));
  codes.delete(args.get('code'));
  assert.ok(code && code.provider === 'google');
  assert.equal(sha(args.get('code_verifier')), code.challenge);
  assert.equal(args.get('redirect_uri'), `${ORIGIN}${GOOGLE_CALLBACK}`);
  return Response.json({ id_token: jwt({ iss: 'https://accounts.google.com', aud: 'fake-google-client', sub: '1234',
    exp: clock / 1000 + 600, iat: clock / 1000, nonce: code.nonce, email_verified: true, email: code.email }) });
};
const crucibleFetch = async (url, init) => { crucibleCalls.push({ url, init }); return Response.json({ ok: true }); };
const runnerFetch = async (url, init) => {
  cloudCalls.push(url);
  assert.equal(new URL(url).pathname, '/v1/servers');
  assert.equal(init.method, 'GET');
  return Response.json({ servers: [], meta: { pagination: { next_page: null } } });
};
after(() => rmSync(tmp, { recursive: true, force: true }));
afterEach(async () => { await g?.close(); g = null; });
const start = async (over = {}) => {
  dir = mkdtempSync(path.join(tmp, 'g-')); clock = Date.parse('2026-12-07T12:00:00Z');
  codes.clear(); githubCalls = []; googleCalls = []; crucibleCalls = []; cloudCalls = [];
  members = `${ACTOR}=kiln-stats,requests,crucible,runner;${OTHER}=runner;${EMAIL}=requests,runner`;
  profile = { id: ID, login: 'placeholder-login', email: OWNER, name: 'Ignored profile name' };
  tokenReply = { access_token: TOKEN, token_type: 'bearer', scope: '' }; tokenStatus = userStatus = 200; providerFailure = false;
  const stats = path.join(dir, 'stats'); mkdirSync(path.join(stats, 'requests'), { recursive: true });
  writeFileSync(path.join(stats, 'kiln.json'), '{"kiln":true}');
  writeFileSync(path.join(stats, 'public.json'), JSON.stringify({ sources: { 'github:kiln': { downloads: 3 }, 'github:glaze': { private: true } } }));
  writeFileSync(path.join(stats, 'requests', 'REQUESTS.md'), '## Waiting for the owner\n- 12-02 Placeholder (#general 1000000000000000001): **Add a thing** to Kiln, kiln#7.\n');
  writeFileSync(path.join(stats, 'requests', 'meta.json'), JSON.stringify({ sourceModified: 1796300000 }));
  g = gallery({ db: path.join(dir, 'gallery.db'), now: () => clock, ipHeader: 'x-real-ip', statsDir: stats,
    googleClientId: 'fake-google-client', googleClientSecret: 'fake-google-secret', adminEmails: OWNER, googleFetch,
    githubClientId: CLIENT, githubClientSecret: SECRET, githubFetch, hqMembers: () => members,
    crucibleAdminSecret: 'fake-crucible-secret', crucibleFetch,
    runnerConfig: { token: 'fake-cloud-token', dailyHours: '8', memberHours: JSON.stringify({ [memberId(ACTOR)]: 2 }), cap: '30', hourly: '1' }, runnerFetch,
    ...over });
  base = `http://127.0.0.1:${(await g.listen(0, '127.0.0.1')).port}`;
};
const at = (p, { cookie, method = 'GET', origin, csrf, body, headers = {} } = {}) => fetch(`${base}${p}`, { method, redirect: 'manual',
  headers: { ...(cookie && { cookie }), ...(origin !== undefined && { origin }), ...(csrf && { 'x-csrf-token': csrf }),
    ...(body !== undefined && { 'content-type': 'application/json' }), ...headers }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const begin = async (provider = 'github', suffix = '', opts = {}) => {
  const r = await at(`/hq/${provider === 'github' ? 'auth/github/login' : 'login'}${suffix}`, { method: 'POST', origin: ORIGIN,
    headers: { 'x-real-ip': `203.0.113.${++seq % 250 + 1}` }, ...opts });
  assert.equal(r.status, 303, await r.text());
  const url = new URL(r.headers.get('location')), code = `private-code-${seq}`;
  codes.set(code, { provider, challenge: url.searchParams.get('code_challenge'), nonce: url.searchParams.get('nonce'), email: EMAIL });
  return { provider, url, code, state: url.searchParams.get('state'), cookie: cookies(r), response: r };
};
const finish = (f, callback = f.provider === 'github' ? CALLBACK : GOOGLE_CALLBACK, query = `state=${f.state}&code=${f.code}`, opts = {}) => at(`${callback}?${query}`, { cookie: f.cookie, ...opts });
const login = async (provider = 'github') => {
  const r = await finish(await begin(provider)); assert.equal(r.status, 303, await r.text());
  const cookie = cookies(r), me = await (await at('/hq/api/me', { cookie })).json();
  return { cookie, csrf: me.csrf, me, response: r };
};
const mutate = (p, who, body, method = 'POST') => at(`/hq${p}`, { ...who, origin: ORIGIN, body, method });

test('GitHub identity configuration is canonical, separate from Google and never an admin', () => {
  const warnings = [];
  const m = parseMembers(` GITHUB:${ID} = KILN-STATS,requests ;${ACTOR}=runner;${EMAIL}=requests;github:0123=runner;github:0=runner;github:-1=runner;github:1e3=runner;github:9007199254740992=runner;github:handle=runner;github:user@example.org=runner`, (s) => warnings.push(s));
  assert.deepEqual([...m.keys()], [ACTOR, EMAIL]);
  assert.deepEqual([...m.get(ACTOR)], ['kiln-stats', 'requests', 'runner']); assert.equal(warnings.length, 7);
  const access = hqAccess({ admins: `${OWNER},${ACTOR}`, members: `${ACTOR}=requests`, warn: () => {} });
  assert.equal(access.lookup(ACTOR).role, 'member'); assert.equal(access.lookup(OWNER).role, 'admin');
  assert.equal(hqAccess({ admins: ACTOR }).hasAdmins(), false);
  assert.equal(hqAccess({ admins: OWNER, members: `${EMAIL}=requests` }).lookup(ACTOR), null);
  const env = fromEnv({ GITHUB_CLIENT_ID: CLIENT, GITHUB_CLIENT_SECRET: SECRET });
  assert.equal(env.githubClientId, CLIENT); assert.equal(env.githubClientSecret, SECRET);
  assert.equal(fromEnv({}).githubClientId, ''); assert.equal(fromEnv({}).githubClientSecret, '');
});

test('GitHub is offered only with both credentials; existing Google/admin enable gates remain', async () => {
  for (const over of [{ githubClientId: '' }, { githubClientSecret: '' }, {}]) {
    await start(over);
    const html = await (await at('/hq/login')).text();
    assert.ok(html.includes('Sign in with Google'));
    const enabled = !Object.keys(over).length;
    assert.equal(html.includes('Sign in with GitHub'), enabled);
    if (!enabled) {
      for (const p of ['/hq/auth/github/login', CALLBACK]) assert.equal((await at(p, { method: p.endsWith('login') ? 'POST' : 'GET', origin: ORIGIN })).status, 404);
      assert.equal(githubCalls.length, 0);
    }
    await g.close(); g = null;
  }
  for (const over of [{ googleClientId: '' }, { googleClientSecret: '' }, { adminEmails: '' }, { adminEmails: ACTOR }]) {
    await start(over); assert.equal((await at('/hq/login')).status, 404); await g.close(); g = null;
  }
});

test('ordinary GitHub login: exact callback, empty scope, browser binding, PKCE, typed session and no OAuth material retained', async () => {
  await start();
  const f = await begin('github', '?returnTo=%23requests');
  assert.equal(f.url.origin + f.url.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(f.url.searchParams.get('client_id'), CLIENT);
  assert.equal(f.url.searchParams.get('redirect_uri'), `${ORIGIN}${CALLBACK}`);
  assert.ok(f.url.searchParams.has('scope')); assert.equal(f.url.searchParams.get('scope'), '');
  assert.equal(f.url.searchParams.get('code_challenge_method'), 'S256');
  assert.match(f.response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(f.response.headers.get('set-cookie').includes(`Path=${CALLBACK};`));
  const flow = g.db.prepare('SELECT * FROM admin_flows').get();
  assert.equal(flow.provider, 'github'); assert.equal(flow.state, sha(f.state)); assert.equal(flow.browser, sha(f.cookie.split('=')[1]));
  const r = await finish(f); assert.equal(r.status, 303); assert.equal(r.headers.get('location'), '/hq#requests');
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  const cookie = cookies(r), me = await (await at('/hq/api/me', { cookie })).json();
  assert.equal(me.email, ACTOR); assert.equal(me.role, 'member');
  assert.deepEqual(me.sections.sort(), ['crucible', 'kiln-stats', 'requests', 'runner']);
  assert.equal(g.db.prepare('SELECT email FROM admin_sessions').get().email, ACTOR);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_flows').get().n, 0);
  assert.deepEqual(githubCalls.map((c) => c.url), ['https://github.com/login/oauth/access_token', 'https://api.github.com/user']);
  for (const table of ['admin_sessions', 'admin_flows', 'admin_audit']) {
    const text = JSON.stringify(g.db.prepare(`SELECT * FROM ${table}`).all());
    for (const secret of [TOKEN, f.code, SECRET, profile.login, profile.name, OWNER]) assert.ok(!text.includes(secret), `${table}: ${secret}`);
  }
  assert.ok(!JSON.stringify([...r.headers]).includes(f.code)); assert.equal(await r.text(), '');
});

test('callbacks are provider-bound; wrong state/browser, missing or duplicate cookies and concurrent replay fail closed', async () => {
  await start();
  const gh = await begin(), google = await begin('google');
  // Even with the other callback's cookie name, the stored provider must match.
  const ghAsGoogle = { ...gh, cookie: gh.cookie.replace('__Secure-fd_hq_github_flow', '__Secure-fd_hq_flow') };
  const googleAsGH = { ...google, cookie: google.cookie.replace('__Secure-fd_hq_flow', '__Secure-fd_hq_github_flow') };
  assert.equal((await finish(ghAsGoogle, GOOGLE_CALLBACK)).status, 403);
  assert.equal((await finish(googleAsGH, CALLBACK)).status, 403);
  assert.equal((await finish({ ...gh, state: 'x'.repeat(43) })).status, 403);
  assert.equal((await finish(gh, CALLBACK, undefined, { cookie: gh.cookie.replace(/=.*/, '=' + 'x'.repeat(43)) })).status, 403);
  assert.equal((await finish(gh, CALLBACK, undefined, { cookie: '' })).status, 403);
  assert.equal((await finish(gh, CALLBACK, undefined, { cookie: `${gh.cookie}; ${gh.cookie}` })).status, 403);
  assert.equal(githubCalls.length + googleCalls.length, 0);
  const replay = await Promise.all([finish(gh), finish(gh)]);
  assert.deepEqual(replay.map((r) => r.status).sort(), [303, 403]);
  assert.equal(githubCalls.length, 2); assert.equal((await finish(gh)).status, 403);
  assert.equal((await finish(google)).status, 303);
});

test('strict GitHub callbacks consume denied/malformed flows, reject expired flows and never accept tokens from the browser', async () => {
  await start();
  const queries = [
    (f) => `state=${f.state}&error=access_denied`, (f) => `state=${f.state}&code=${f.code}&code=other`,
    (f) => `state=${f.state}&state=${f.state}&code=${f.code}`, (f) => `state=${f.state}&code=`,
    (f) => `state=${f.state}&code=${f.code}&access_token=${TOKEN}`, (f) => `state=${f.state}&code=${f.code}&error=denied`,
    (f) => `state=${f.state}&code=%00bad`, (f) => `state=${f.state}&code=${'x'.repeat(4097)}`,
  ];
  for (const query of queries) {
    const f = await begin(), r = await finish(f, CALLBACK, query(f));
    assert.equal(r.status, 403); assert.equal((await finish(f)).status, 403, 'a refused callback consumes its flow');
    assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(await r.text(), '{"error":"Sign-in refused."}');
  }
  const stale = await begin(); clock += 600e3; assert.equal((await finish(stale)).status, 403);
  const wrongMethod = await begin(); assert.equal((await finish(wrongMethod, CALLBACK, undefined, { method: 'POST' })).status, 403);
  assert.equal(githubCalls.length, 0);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_sessions').get().n, 0);
});

test('GitHub refuses malformed/error tokens and malformed/non-numeric/unsafe account ids without username/email fallback', async () => {
  await start();
  const badTokens = [null, [], {}, { error: 'bad_verification_code' }, { access_token: TOKEN, token_type: 'basic', scope: '' },
    { access_token: 42, token_type: 'bearer', scope: '' }, { access_token: '', token_type: 'bearer', scope: '' },
    { access_token: 'a\r\nb', token_type: 'bearer', scope: '' }, { access_token: 'x'.repeat(16385), token_type: 'bearer', scope: '' },
    { access_token: TOKEN, token_type: 'bearer', scope: 'repo' }, { access_token: TOKEN, token_type: 'bearer', scope: 'user:email' },
    { access_token: TOKEN, token_type: 'bearer' }, { access_token: TOKEN, token_type: 'bearer', scope: '', error: 'denied' }];
  for (const bad of badTokens) {
    tokenReply = bad; const before = githubCalls.length, f = await begin();
    const r = await finish(f); assert.equal(r.status, 403, JSON.stringify(bad));
    assert.equal(githubCalls.length, before + 1, 'bad tokens never reach /user'); assert.equal((await finish(f)).status, 403);
  }
  tokenReply = { access_token: TOKEN, token_type: 'bearer', scope: '' };
  for (const bad of [null, [], {}, { id: String(ID) }, { id: 0 }, { id: -1 }, { id: 1.5 }, { id: 9007199254740992 }, { id: null }, { login: ACTOR, email: OWNER }]) {
    profile = bad; const r = await finish(await begin()); assert.equal(r.status, 403, JSON.stringify(bad));
  }
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_sessions').get().n, 0);
});

test('invalid provider JSON is refused without leaking or leaving a reusable flow', async () => {
  await start(); tokenReply = new Response('not-json');
  let f = await begin(); assert.equal((await finish(f)).status, 403); assert.equal((await finish(f)).status, 403);
  tokenReply = { access_token: TOKEN, token_type: 'bearer', scope: '' }; profile = new Response('not-json');
  f = await begin(); assert.equal((await finish(f)).status, 403); assert.equal((await finish(f)).status, 403);
  assert.equal(g.db.prepare('SELECT COUNT(*) n FROM admin_sessions').get().n, 0);
});

test('provider refusals and exceptions never leak codes, tokens or secrets and cannot be retried', async () => {
  await start();
  for (const kind of ['token-status', 'user-status', 'exception']) {
    tokenStatus = kind === 'token-status' ? 400 : 200; userStatus = kind === 'user-status' ? 401 : 200; providerFailure = kind === 'exception';
    const f = await begin(), r = await finish(f);
    assert.equal(r.status, 403); assert.equal(await r.text(), '{"error":"Sign-in refused."}');
    assert.equal((await finish(f)).status, 403);
  }
});

test('both providers discard OAuth exception details without logging or persistence', async (t) => {
  const logs = [];
  for (const method of ['error', 'warn', 'log']) t.mock.method(console, method, (...args) => logs.push(args));
  for (const [provider, target] of [['github', 'https://github.com/login/oauth/access_token'],
    ['github', 'https://api.github.com/user'], ['google', 'https://oauth2.googleapis.com/token']]) {
    let sensitive;
    const fake = provider === 'github' ? githubFetch : googleFetch;
    await start({ [provider === 'github' ? 'githubFetch' : 'googleFetch']: async (url, init) => {
      if (url === target) throw new Error(sensitive);
      return fake(url, init);
    } });
    const f = await begin(provider); sensitive = `${TOKEN} code=${f.code} ${SECRET}`;
    const r = await finish(f);
    assert.equal(r.status, 403); assert.equal(await r.text(), '{"error":"Sign-in refused."}');
    assert.equal((await finish(f)).status, 403);
    for (const table of ['admin_sessions', 'admin_flows', 'admin_audit']) {
      const rows = JSON.stringify(g.db.prepare(`SELECT * FROM ${table}`).all());
      for (const secret of [TOKEN, f.code, SECRET]) {
        assert.ok(!rows.includes(secret), `${table} retained OAuth material`);
        assert.ok(!JSON.stringify([...r.headers]).includes(secret), 'response headers retained OAuth material');
      }
    }
    await g.close(); g = null;
  }
  assert.deepEqual(logs, [], 'OAuth exceptions must not reach application logs');
});

test('no implicit linking: an unlisted id, matching Google admin email or GitHub login grants nothing; Google is unchanged', async () => {
  await start();
  members = `${EMAIL}=requests;${OWNER}=requests`;
  assert.equal((await finish(await begin())).status, 403, 'profile email does not grant membership or admin');
  members += `;${ACTOR}=requests`;
  profile = { ...profile, id: ID + 1, login: ACTOR };
  assert.equal((await finish(await begin())).status, 403, 'login is never an identity');
  profile.id = ID;
  const gh = await login(); assert.equal(gh.me.role, 'member');
  assert.equal((await at('/hq/api/data', gh)).status, 403);
  const google = await login('google'); assert.equal(google.me.email, EMAIL); assert.equal(google.me.role, 'member');
  const f = await begin('google'); codes.get(f.code).email = OWNER;
  const r = await finish(f); assert.equal(r.status, 303);
  assert.equal((await (await at('/hq/api/me', { cookie: cookies(r) })).json()).role, 'admin');
  const spoof = await begin('google'); codes.get(spoof.code).email = ACTOR;
  assert.equal((await finish(spoof)).status, 403, 'Google cannot authenticate the GitHub namespace');
});

test('typed sessions obey every section gate, fixed return destinations, CSRF, audit actors and current grant revocation', async () => {
  await start(); const who = await login();
  assert.equal((await at('/hq/api/stats/kiln', who)).status, 200);
  const pub = await (await at('/hq/api/stats/public', who)).json(); assert.deepEqual(Object.keys(pub.sources), ['github:kiln']);
  const id = (await (await at('/hq/api/requests', who)).json()).entries[0].id;
  assert.equal((await mutate('/api/requests/decision', { ...who, csrf: 'bad' }, { id, decision: 'approve' })).status, 403);
  assert.equal((await mutate('/api/requests/decision', who, { id, decision: 'approve' })).status, 200);
  assert.equal((await mutate('/api/crucible/packs/test-pack/hide', who, {})).status, 200);
  const audit = g.db.prepare('SELECT email FROM admin_audit').all(); assert.ok(audit.length >= 2); assert.ok(audit.every((r) => r.email === ACTOR));
  assert.equal((await (await at('/hq/api/requests', who)).json()).entries[0].decision.by, ACTOR);
  assert.equal((await at('/hq/api/crucible/users/123456789012345678', who)).status, 403);
  assert.equal(crucibleCalls.length, 1);
  const html = await (await at('/hq', who)).text(); assert.ok(!html.includes('gallery.js')); assert.ok(html.includes('runner.js'));
  members = `${ACTOR}=requests`;
  for (const entry of ROUTES) {
    if (entry.section === ANY || entry.section === 'requests') continue;
    for (const p of entry.sample) for (const method of ['GET', 'POST', 'PUT', 'DELETE']) assert.equal((await at(`/hq${p}`, { ...who, method })).status, 403, `${method} ${p}`);
  }
  assert.deepEqual((await (await at('/hq/api/me', who)).json()).sections, ['requests']);
  for (const target of ['https://evil.example', '//evil.example', '#requests/../../admin', '#requests?code=private']) {
    const r = await finish(await begin('github', `?returnTo=${encodeURIComponent(target)}`)); assert.equal(r.headers.get('location'), '/hq');
  }
  members = ''; assert.equal((await at('/hq/api/me', who)).status, 401); assert.equal((await mutate('/logout', who, {})).status, 401);
});

test('GitHub runner keys, budgets, tokens and audit stay isolated; tokens are runner-only and revocation is immediate', async () => {
  await start(); const who = await login(), google = await login('google');
  const part = (b) => { const p = Buffer.alloc(4); p.writeUInt32BE(b.length); return Buffer.concat([p, b]); };
  const key = 'ssh-ed25519 ' + Buffer.concat([part(Buffer.from('ssh-ed25519')), part(Buffer.alloc(32, 1))]).toString('base64');
  assert.notEqual(memberId(ACTOR), memberId(EMAIL)); assert.notEqual(memberId(ACTOR), memberId(String(ID)));
  assert.equal((await mutate('/api/runner/key', who, { publicKey: key }, 'PUT')).status, 200);
  assert.equal((await (await at('/hq/api/runner/key', google)).json()).publicKey, '');
  assert.equal(g.db.prepare('SELECT member FROM runner_keys').get().member, memberId(ACTOR));
  g.db.prepare('INSERT INTO runner_days VALUES (?, ?, ?, ?)').run(memberId(ACTOR), '2026-12-07', 1800, 1);
  const status = await (await at('/hq/api/runner/status', who)).json();
  assert.equal(status.member, memberId(ACTOR)); assert.equal(status.secondsLeftToday, 5400);
  assert.equal((await (await at('/hq/api/runner/status', google)).json()).secondsLeftToday, 8 * 3600);
  const issued = await mutate('/api/runner/tokens', who, {}); assert.equal(issued.status, 201); const token = await issued.json();
  const row = g.db.prepare('SELECT * FROM runner_tokens').get(); assert.equal(row.member, memberId(ACTOR)); assert.equal(row.email, ACTOR);
  assert.notEqual(row.hash, token.token);
  const bearer = { headers: { authorization: `Bearer ${token.token}` } };
  assert.equal((await at('/hq/api/runner/key', bearer)).status, 200);
  for (const p of ['/hq/api/me', '/hq/api/requests', '/glaze/looks/api/looks']) assert.equal((await at(p, bearer)).status, 403, p);
  assert.equal((await at('/hq/api/runner/tokens', bearer)).status, 403);
  assert.deepEqual((await (await at('/hq/api/runner/tokens', google)).json()).tokens, []);
  assert.equal((await mutate(`/api/runner/tokens/${token.id}`, google, undefined, 'DELETE')).status, 200);
  assert.equal((await at('/hq/api/runner/key', bearer)).status, 200, 'another identity cannot revoke it');
  members = `${ACTOR}=requests;${EMAIL}=runner`;
  assert.equal((await at('/hq/api/runner/key', who)).status, 403); assert.equal((await at('/hq/api/runner/key', bearer)).status, 401);
  members = `${ACTOR}=requests,runner;${EMAIL}=runner`;
  assert.equal((await at('/hq/api/runner/key', bearer)).status, 200);
  assert.equal((await mutate(`/api/runner/tokens/${token.id}`, who, undefined, 'DELETE')).status, 200);
  assert.equal((await at('/hq/api/runner/key', bearer)).status, 401);
  const second = await (await mutate('/api/runner/tokens', who, {})).json();
  members = ''; assert.equal((await at('/hq/api/me', who)).status, 401);
  assert.equal((await at('/hq/api/runner/key', { headers: { authorization: `Bearer ${second.token}` } })).status, 401);
  assert.ok(g.db.prepare("SELECT email FROM admin_audit WHERE kind='runner'").all().some((r) => r.email === ACTOR));
});

test('GitHub replaces the prior session without sharing it with the callback; logout still works', async () => {
  await start(); const old = await login('google');
  const f = await begin('github', '?returnTo=%23runner', { cookie: old.cookie });
  const r = await finish(f); assert.equal(r.status, 303); assert.equal(r.headers.get('location'), '/hq#runner');
  assert.equal((await at('/hq/api/me', old)).status, 401);
  const who = { cookie: cookies(r) }; who.csrf = (await (await at('/hq/api/me', who)).json()).csrf;
  assert.equal((await mutate('/logout', who, {})).status, 200); assert.equal((await at('/hq/api/me', who)).status, 401);
});

test('legacy Google sessions and pending flows survive the provider-column migration; typed session revocation survives restart', async () => {
  await start(); const google = await login('google'), gh = await login(), pending = await begin('google');
  const file = path.join(dir, 'gallery.db'); await g.close(); g = null;
  const db = new DatabaseSync(file); db.exec('ALTER TABLE admin_flows DROP COLUMN provider'); db.close();
  g = gallery({ db: file, now: () => clock, googleClientId: 'fake-google-client', googleClientSecret: 'fake-google-secret',
    adminEmails: OWNER, googleFetch, githubClientId: CLIENT, githubClientSecret: SECRET, githubFetch, hqMembers: EMAIL + '=requests' });
  base = `http://127.0.0.1:${(await g.listen(0, '127.0.0.1')).port}`;
  assert.equal(g.db.prepare('SELECT provider FROM admin_flows').get().provider, 'google');
  assert.equal((await at('/hq/api/me', google)).status, 200);
  assert.equal((await at('/hq/api/me', gh)).status, 401);
  assert.equal((await finish(pending)).status, 303);
  assert.equal(githubCalls.length, 2, 'only the original GitHub login called GitHub');
});

test('login script preserves either fixed form action and fragment; provider starts share Origin and network limits', async () => {
  await start();
  const html = await (await at('/hq/login')).text();
  assert.ok(html.includes(`action="/hq/auth/github/login"`));
  const page = await at('/hq/login'); assert.ok(page.headers.get('content-security-policy').includes('https://github.com'));
  const script = await (await at('/hq/login.js')).text(), forms = ['/hq/login', '/hq/auth/github/login'].map((action) => ({ action }));
  vm.runInNewContext(script, { URLSearchParams, location: { hash: '#requests' }, document: {
    querySelectorAll: () => forms.map((form) => ({ addEventListener: (_, fn) => fn({ currentTarget: form }) })),
  } });
  assert.deepEqual(forms.map((f) => f.action), ['/hq/login?returnTo=%23requests', '/hq/auth/github/login?returnTo=%23requests']);
  for (const origin of [undefined, 'null', 'https://evil.example']) assert.equal((await at('/hq/auth/github/login', { method: 'POST', origin })).status, 403);
  for (let i = 0; i < 10; i++) assert.equal((await at(i % 2 ? '/hq/login' : '/hq/auth/github/login', { method: 'POST', origin: ORIGIN })).status, 303);
  assert.equal((await at('/hq/auth/github/login', { method: 'POST', origin: ORIGIN })).status, 429);
});

const proxyLocation = (selector) => {
  const nginx = readFileSync('ops/public-site.nginx.conf', 'utf8'), marker = `location ${selector} {`;
  assert.equal(nginx.split(marker).length, 2, `exactly one ${selector} location`);
  return nginx.split(marker)[1].split('\n}')[0].split('\n').map((s) => s.trim()).filter(Boolean);
};
const proxySettings = [
  'access_log off;', 'client_max_body_size 4k;', 'proxy_pass http://127.0.0.1:8788;', 'proxy_http_version 1.1;',
  'proxy_set_header Host $host;', 'proxy_set_header X-Real-IP $remote_addr;', 'proxy_set_header X-Forwarded-For "";',
  'proxy_read_timeout 30s;', 'proxy_cache off;', 'add_header Cache-Control "no-store" always;',
  'add_header X-Frame-Options "DENY" always;', 'add_header X-Content-Type-Options "nosniff" always;',
];

test('exact OAuth callback proxies suppress access and error logs without changing routing or headers', () => {
  for (const callback of [CALLBACK, GOOGLE_CALLBACK]) {
    assert.deepEqual(proxyLocation(`= ${callback}`), [proxySettings[0], 'error_log /dev/null;', ...proxySettings.slice(1)], callback);
  }
});

test('ordinary HQ and legacy proxies keep operational error diagnostics and existing routing', () => {
  for (const selector of ['= /hq', '^~ /hq/', '= /glaze/admin', '^~ /glaze/admin/']) {
    assert.deepEqual(proxyLocation(selector), proxySettings, selector);
  }
});

test('deploy inputs already supply optional GitHub settings and the OAuth module', () => {
  assert.match(readFileSync('ops/deploy-gallery.sh', 'utf8'), /--env-file \/etc\/glaze-gallery\.env/);
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY gallery-admin\.mjs/);
});
