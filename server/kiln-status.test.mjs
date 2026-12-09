// Kiln static status feed (server/kiln-status.mjs) and HQ Kiln Notices panel (server/admin/notices.js):
// validation, atomic writes preserving latest/packs, auth/CSRF/audit, UI behavior, and deployment/nginx invariants.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, test } from 'node:test';
import vm from 'node:vm';
import { gallery, fromEnv } from './gallery.mjs';
import { defaultFeed, kilnStatusService, validateAnnouncement, validatePollSeconds } from './kiln-status.mjs';

const ORIGIN = 'https://frostdev.io';
const ROOT = '/hq';
const CALLBACK = '/glaze/admin/callback';
const CLIENT = 'fake-client';
const SECRET = 'fake-secret';
const OWNER = 'owner@example.org';
const MEMBER = 'kiln@example.org';
const HOSTILE = '<img src=x onerror="alert(1)"></script><script>alert(2)</script>';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'kiln-status-test-'));
const sha = (v) => crypto.createHash('sha256').update(v).digest('base64url');
const jwt = (claims) => [{ alg: 'RS256', typ: 'JWT' }, claims]
  .map((v) => Buffer.from(JSON.stringify(v)).toString('base64url'))
  .concat('sig').join('.');
const codes = new Map();
let g, base, clock, dir, statusDir, googleBase, flowSeq = 0;

const google = http.createServer((req, res) => {
  let body = '';
  req.on('data', (b) => { body += b; });
  req.on('end', () => {
    const args = Object.fromEntries(new URLSearchParams(body));
    const expected = codes.get(args.code);
    codes.delete(args.code);
    if (!expected || sha(args.code_verifier || '') !== expected.challenge) {
      res.writeHead(400, { 'content-type': 'application/json' });
      return res.end('{}');
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      id_token: jwt({
        iss: 'https://accounts.google.com',
        aud: CLIENT,
        sub: '1234',
        exp: clock / 1000 + 3600,
        iat: clock / 1000,
        nonce: expected.nonce,
        email_verified: true,
        ...expected.claims,
      }),
    }));
  });
});

let googleReady;
const startGoogle = () => (googleReady ||= new Promise((resolve, reject) => {
  google.once('error', reject);
  google.listen(0, '127.0.0.1', () => { googleBase = `http://127.0.0.1:${google.address().port}`; resolve(); });
}));

after(() => {
  google.closeAllConnections();
  google.close();
  rmSync(tmp, { recursive: true, force: true });
});
afterEach(async () => { await g?.close(); g = null; });

const start = async (over = {}) => {
  await startGoogle();
  dir = mkdtempSync(path.join(tmp, 'g-'));
  statusDir = mkdtempSync(path.join(tmp, 'status-'));
  clock = Date.parse('2026-12-09T16:45:00Z');
  codes.clear();
  g = gallery({
    db: path.join(dir, 'gallery.db'),
    now: () => clock,
    ipHeader: 'x-real-ip',
    googleClientId: CLIENT,
    googleClientSecret: SECRET,
    adminEmails: OWNER,
    hqMembers: `${MEMBER}=kiln-stats,requests,crucible,runner`,
    kilnStatusDir: statusDir,
    googleFetch: (_url, init) => fetch(`${googleBase}/token`, init),
    ...over,
  });
  const a = await g.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${a.port}`;
};

const at = (p, { cookie, method = 'GET', origin, csrf, body, headers = {} } = {}) => fetch(`${base}${p}`, {
  method,
  redirect: 'manual',
  headers: {
    ...(cookie && { cookie }),
    ...(origin !== undefined && { origin }),
    ...(csrf !== undefined && { 'x-csrf-token': csrf }),
    ...(body !== undefined && { 'content-type': 'application/json' }),
    ...headers,
  },
  ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
});
const request = (p, opts) => at(`${ROOT}${p}`, opts);
const cookies = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

const login = async (email, returnTo = '') => {
  const pathSuffix = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
  const r = await request(`/login${pathSuffix}`, {
    method: 'POST',
    origin: ORIGIN,
    headers: { 'x-real-ip': `203.0.113.${(flowSeq % 250) + 1}` },
  });
  assert.equal(r.status, 303);
  const loc = new URL(r.headers.get('location'));
  const code = `code-${++flowSeq}`;
  codes.set(code, { challenge: loc.searchParams.get('code_challenge'), nonce: loc.searchParams.get('nonce'), claims: { email } });
  const cb = await at(`${CALLBACK}?state=${loc.searchParams.get('state')}&code=${code}`, { cookie: cookies(r) });
  assert.equal(cb.status, 303);
  const cookie = cookies(cb);
  const me = await (await request('/api/me', { cookie })).json();
  return { cookie, csrf: me.csrf, email: me.email, location: cb.headers.get('location') };
};

test('validateAnnouncement and validatePollSeconds enforce schema, https:// URLs, boundaries, pairing, and strict integer poll bounds', () => {
  const valid = validateAnnouncement({
    id: 'release.32_32-hotfix',
    severity: 'warning',
    title: '  Patch 0.2.0-dev.32.32 out now  ',
    body: 'Line one\n\nLine two',
    actionLabel: 'Notes',
    actionUrl: 'https://frostdev.io/kiln/roadmap',
    channels: ['beta', 'dev'],
    distributions: ['nexus'],
    minVersion: '0.2.0-dev.32.9',
    maxVersion: '0.2.0-dev.32.10',
    dismissible: false,
    notify: true,
    startsAt: '2026-12-09T11:00:00-05:00',
    expiresAt: '2026-12-10T16:00:00.000Z',
  });
  assert.ok(valid.value, valid.error);
  assert.deepEqual(valid.value, {
    id: 'release.32_32-hotfix',
    severity: 'warning',
    title: 'Patch 0.2.0-dev.32.32 out now',
    body: 'Line one\n\nLine two',
    actionLabel: 'Notes',
    actionUrl: 'https://frostdev.io/kiln/roadmap',
    channels: ['dev', 'beta'],
    distributions: ['nexus'],
    minVersion: '0.2.0-dev.32.9',
    maxVersion: '0.2.0-dev.32.10',
    dismissible: false,
    notify: true,
    startsAt: '2026-12-09T16:00:00Z',
    expiresAt: '2026-12-10T16:00:00Z',
  });

  // Minimal announcement uses defaults and exact boundary lengths pass
  const minimal = validateAnnouncement({
    id: 'a1',
    severity: 'info',
    title: 't'.repeat(120),
    body: 'b'.repeat(320),
    actionLabel: 'c'.repeat(40),
    actionUrl: 'https://frostdev.io/kiln',
  });
  assert.ok(minimal.value, minimal.error);
  assert.deepEqual(minimal.value.channels, ['stable', 'dev', 'beta']);
  assert.deepEqual(minimal.value.distributions, ['direct', 'nexus']);
  assert.equal(minimal.value.dismissible, true);
  assert.equal(minimal.value.notify, false);
  assert.equal(minimal.value.actionUrl, 'https://frostdev.io/kiln');
  assert.equal(minimal.value.minVersion, null);
  assert.equal(minimal.value.maxVersion, null);

  // @ in path/query is allowed, while @ in authority is rejected
  assert.ok(validateAnnouncement({
    id: 'at-path',
    severity: 'info',
    title: 'Profile',
    actionLabel: 'Open',
    actionUrl: 'https://frostdev.io/@kiln?note=@test',
  }).value);

  // Action label / URL must be paired
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', actionLabel: 'Read' }).error);
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', actionUrl: 'https://frostdev.io/kiln' }).error);

  // Invalid IDs, severities, lengths, URLs, channels, versions, booleans, dates, unknown keys
  for (const id of ['a', 'A1', '-bad', '.bad', 'a'.repeat(65), 'bad/id', 'bad id']) {
    assert.ok(validateAnnouncement({ id, severity: 'info', title: 'Hi' }).error, id);
  }
  for (const severity of ['error', 'notice', '', 1]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity, title: 'Hi' }).error, String(severity));
  }
  for (const title of ['', '   ', '\u200b', 't'.repeat(121), 42]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title }).error);
  }
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', body: 'b'.repeat(321) }).error);
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', actionLabel: 'c'.repeat(41), actionUrl: 'https://frostdev.io/kiln' }).error);

  for (const url of [
    'http://frostdev.io/kiln',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'data:text/html,<script>',
    'https://user:pass@frostdev.io/kiln',
    'https://@frostdev.io/kiln',
    'https://localhost/feed.json',
    'https://intranet/kiln',
    'https://[::1]/kiln',
    'https://frostdev.io/kiln\n',
    'https://frostdev.io/kiln\x00',
    'https://frostdev.io/\u200bkiln',
    'not a url',
    'https://frostdev.io/has space',
    `https://frostdev.io/${'a'.repeat(500)}`,
  ]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', actionLabel: 'Open', actionUrl: url }).error, url);
  }

  for (const channels of [[], ['nightly'], 'dev', null]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', channels }).error);
  }
  for (const distributions of [[], ['steam'], 'direct', null]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', distributions }).error);
  }
  for (const minVersion of ['latest', '<script>', '0.2 bad', '0.2', '0.2.0-', '0.2.0-dev..1', '0.2.0\x00']) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', minVersion }).error, minVersion);
  }
  assert.ok(validateAnnouncement({
    id: 'ok-1', severity: 'info', title: 'Hi',
    minVersion: '0.2.0-dev.32.40', maxVersion: '0.2.0-dev.32.9',
  }).error, 'maxVersion must be >= minVersion (semver aware)');
  assert.ok(validateAnnouncement({
    id: 'ok-1', severity: 'info', title: 'Hi',
    minVersion: '0.2.0-dev.32.9', maxVersion: '0.2.0-dev.32.40',
  }).value, '0.2.0-dev.32.9 < 0.2.0-dev.32.40');
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', dismissible: 'true' }).error);
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', notify: 1 }).error);
  for (const startsAt of ['2026-12-09', '2026-02-30T12:00:00Z', '2026-12-09T12:00:00Z\n', 'not-a-date', 123]) {
    assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', startsAt }).error, String(startsAt));
  }
  assert.ok(validateAnnouncement({
    id: 'ok-1', severity: 'info', title: 'Hi',
    startsAt: '2026-12-10T16:00:00Z', expiresAt: '2026-12-10T16:00:00Z',
  }).error, 'expiresAt must be strictly after startsAt');
  assert.ok(validateAnnouncement({ id: 'ok-1', severity: 'info', title: 'Hi', extra: true }).error);

  // Strict integer pollSeconds bounds 60..=3600 with min <= max
  assert.deepEqual(validatePollSeconds({ min: 60, max: 3600 }).value, { min: 60, max: 3600 });
  assert.deepEqual(validatePollSeconds({ min: 180, max: 180 }).value, { min: 180, max: 180 });
  for (const bad of [
    { min: 10, max: 300 },
    { min: 60, max: 3601 },
    { min: 90.4, max: 180 },
    { min: 90, max: 180.6 },
    { min: 300, max: 120 },
    { min: '60', max: 180 },
    { min: true, max: 180 },
    { min: 60, max: 180, extra: 1 },
  ]) {
    assert.ok(validatePollSeconds(bad).error, JSON.stringify(bad));
  }
});

test('kilnStatusService initializes empty feed atomically, sets 0644, preserves latest/packs/unknown fields, and enforces caps', () => {
  const dirLocal = mkdtempSync(path.join(tmp, 'svc-'));
  let nowMs = Date.parse('2026-12-09T17:00:00Z');
  const svc = kilnStatusService({ dir: dirLocal, now: () => nowMs });

  const initial = svc.readState();
  assert.equal(initial.configured, true);
  assert.equal(initial.exists, false);
  assert.deepEqual(initial.feed, defaultFeed(() => nowMs));
  assert.deepEqual(readdirSync(dirLocal), [], 'readState does not create feed.json');

  // First write initializes feed.json cleanly
  const created = svc.upsertAnnouncement({ id: 'hello-kiln', severity: 'info', title: 'Welcome' });
  assert.equal(created.ok, true);
  assert.equal(created.created, true);
  assert.deepEqual(readdirSync(dirLocal), ['feed.json'], 'no leftover temp files');
  assert.equal(statSync(svc.feedPath).mode & 0o777, 0o644, 'feed.json is world-readable for nginx');

  // Simulate publish.sh and tools/packs/publish.sh writing latest, packs, and unknown future fields
  const existing = JSON.parse(readFileSync(svc.feedPath, 'utf8'));
  existing.futureTopField = { note: 'preserve-me', list: [1, 2] };
  existing.latest = {
    stable: null,
    dev: { version: '0.2.0-dev.32.32', publishedAt: '2026-12-09T12:00:00Z', summary: 'Fix', notesUrl: 'https://frostdev.io/kiln', customField: 'keep' },
    beta: { version: '0.2.0-dev.32.32', publishedAt: '2026-12-09T12:00:00Z', summary: 'Fix', notesUrl: 'https://frostdev.io/kiln' },
  };
  existing.packs = { updatedAt: '2026-12-09T12:43:04Z', indexSha256: 'deadbeef', latestBuild: '490123', customPackField: true };
  existing.announcements.push({
    id: 'other-announcement',
    severity: 'info',
    title: 'Untouched',
    extraAnnField: 'keep-on-untouched',
  });
  writeFileSync(svc.feedPath, JSON.stringify(existing, null, 2));

  nowMs += 60e3;
  const updated = svc.upsertAnnouncement({ id: 'hello-kiln', severity: 'critical', title: 'Updated headline' });
  assert.equal(updated.ok, true);
  assert.equal(updated.created, false);

  const poll = svc.updatePoll({ min: 120, max: 300 });
  assert.deepEqual(poll.pollSeconds, { min: 120, max: 300 });

  const del = svc.deleteAnnouncement({ id: 'hello-kiln' });
  assert.equal(del.ok, true);

  const onDisk = JSON.parse(readFileSync(svc.feedPath, 'utf8'));
  assert.equal(onDisk.format, 1);
  assert.equal(onDisk.updatedAt, '2026-12-09T17:01:00Z');
  assert.deepEqual(onDisk.pollSeconds, { min: 120, max: 300 });
  assert.deepEqual(onDisk.futureTopField, existing.futureTopField);
  assert.deepEqual(onDisk.latest, existing.latest);
  assert.deepEqual(onDisk.packs, existing.packs);
  assert.equal(onDisk.announcements.length, 1);
  assert.equal(onDisk.announcements[0].extraAnnField, 'keep-on-untouched');
  assert.deepEqual(readdirSync(dirLocal), ['feed.json']);

  // Announcement count cap (50) and 256 KiB byte ceiling
  for (let i = 1; i < 50; i++) {
    assert.equal(svc.upsertAnnouncement({ id: `item-${String(i).padStart(2, '0')}`, severity: 'info', title: `Item ${i}` }).ok, true);
  }
  assert.equal(svc.upsertAnnouncement({ id: 'item-overflow', severity: 'info', title: 'Too many' }).status, 409);

  // Oversized unknown top-level field triggers 256 KiB byte cap on upsert while delete still succeeds
  const bigDoc = JSON.parse(readFileSync(svc.feedPath, 'utf8'));
  bigDoc.announcements = bigDoc.announcements.filter((a) => a.id === 'other-announcement');
  bigDoc.hugePadding = 'x'.repeat(255 * 1024);
  writeFileSync(svc.feedPath, JSON.stringify(bigDoc, null, 2));
  assert.equal(svc.upsertAnnouncement({ id: 'big-check', severity: 'info', title: 'y'.repeat(120), body: 'z'.repeat(320) }).status, 409);
  assert.equal(svc.deleteAnnouncement({ id: 'other-announcement' }).ok, true);

  // Corrupt JSON or wrong-typed sections on disk fail closed and are never clobbered
  writeFileSync(svc.feedPath, '{not json');
  assert.equal(svc.readState().status, 500);
  assert.equal(svc.upsertAnnouncement({ id: 'second', severity: 'info', title: 'No overwrite' }).status, 500);
  assert.equal(readFileSync(svc.feedPath, 'utf8'), '{not json');

  writeFileSync(svc.feedPath, JSON.stringify({ format: 1, announcements: 'corrupt' }));
  assert.equal(svc.readState().status, 500);
  assert.equal(svc.updatePoll({ min: 60, max: 180 }).status, 500);
});

test('HTTP endpoints: auth, member refusal, CSRF/Origin checks, CRUD preserving latest/packs, and audit logging', async () => {
  await start({ kilnStatusDir: '' });
  const unauthAdmin = await login(OWNER, '#notices');
  assert.equal(unauthAdmin.location, '/hq#notices', '#notices survives login returnTo');

  // Unconfigured KILN_STATUS_DIR: GET returns configured:false, POST returns 503
  const noDir = await request('/api/kiln-status', unauthAdmin);
  assert.equal(noDir.status, 200);
  const noDirBody = await noDir.json();
  assert.equal(noDirBody.configured, false);
  assert.equal(noDirBody.exists, false);
  assert.equal((await request('/api/kiln-status/announcement', {
    method: 'POST', origin: ORIGIN, ...unauthAdmin, body: { id: 'x1', severity: 'info', title: 'Hi' },
  })).status, 503);
  await g.close();
  g = null;

  assert.equal(fromEnv({ KILN_STATUS_DIR: '/kiln-status' }).kilnStatusDir, '/kiln-status');

  // Configured KILN_STATUS_DIR with existing latest + packs
  await start();
  const seed = {
    format: 1,
    updatedAt: '2026-12-09T12:43:04Z',
    pollSeconds: { min: 60, max: 180 },
    latest: {
      stable: null,
      dev: { version: '0.2.0-dev.32.32', publishedAt: '2026-12-09T12:00:00Z', summary: 'Fixes', notesUrl: 'https://frostdev.io/kiln' },
      beta: { version: '0.2.0-dev.32.32', publishedAt: '2026-12-09T12:00:00Z', summary: 'Fixes', notesUrl: 'https://frostdev.io/kiln' },
    },
    packs: { updatedAt: '2026-12-09T12:43:04Z', indexSha256: 'abc123', latestBuild: '987654' },
    announcements: [],
  };
  const feedFile = path.join(statusDir, 'feed.json');
  writeFileSync(feedFile, JSON.stringify(seed, null, 2));

  // Unauthenticated -> 401
  for (const [method, p] of [
    ['GET', '/api/kiln-status'],
    ['POST', '/api/kiln-status/announcement'],
    ['POST', '/api/kiln-status/announcement/delete'],
    ['POST', '/api/kiln-status/poll'],
    ['GET', '/notices.js'],
  ]) {
    assert.equal((await request(p, { method, origin: ORIGIN })).status, 401, `${method} ${p}`);
  }

  // Member -> 403 and stripped HTML
  const member = await login(MEMBER);
  for (const [method, p] of [
    ['GET', '/api/kiln-status'],
    ['POST', '/api/kiln-status/announcement'],
    ['POST', '/api/kiln-status/announcement/delete'],
    ['POST', '/api/kiln-status/poll'],
    ['GET', '/notices.js'],
  ]) {
    assert.equal((await request(p, { method, origin: ORIGIN, ...member, body: method === 'POST' ? {} : undefined })).status, 403, `member ${method} ${p}`);
  }
  const memberHtml = await (await request('', member)).text();
  assert.ok(!memberHtml.includes('nav-notices') && !memberHtml.includes('view-notices') && !memberHtml.includes('notices.js'));

  const owner = await login(OWNER);
  const ownerHtml = await (await request('', owner)).text();
  for (const needle of ['/hq/notices.js', 'id="nav-notices"', 'id="count-notices"', 'id="view-notices"']) {
    assert.ok(ownerHtml.includes(needle), needle);
  }
  const scriptRes = await request('/notices.js', owner);
  assert.equal(scriptRes.status, 200);
  assert.match(scriptRes.headers.get('content-type'), /^text\/javascript/);

  // CSRF and Origin checks on all POST routes
  for (const p of ['/api/kiln-status/announcement', '/api/kiln-status/announcement/delete', '/api/kiln-status/poll']) {
    for (const bad of [
      { cookie: owner.cookie },
      { cookie: owner.cookie, origin: ORIGIN },
      { cookie: owner.cookie, origin: ORIGIN, csrf: 'wrong' },
      { cookie: owner.cookie, csrf: owner.csrf, origin: 'https://evil.example' },
    ]) {
      assert.equal((await request(p, { method: 'POST', ...bad, body: {} })).status, 403, `${p} bad csrf/origin`);
    }
  }
  assert.equal((await request('/api/kiln-status', { method: 'DELETE', ...owner })).status, 405);

  // Validation errors -> 400, no audit, file untouched
  for (const badBody of [
    { id: 'bad-url', severity: 'info', title: 'Bad', actionLabel: 'Open', actionUrl: 'javascript:alert(1)' },
    { id: 'unpaired-url', severity: 'info', title: 'Bad', actionUrl: 'https://frostdev.io/kiln' },
    { id: 'unpaired-label', severity: 'info', title: 'Bad', actionLabel: 'Read' },
  ]) {
    assert.equal((await request('/api/kiln-status/announcement', {
      method: 'POST', origin: ORIGIN, ...owner, body: badBody,
    })).status, 400, badBody.id);
  }
  assert.equal((await request('/api/kiln-status/poll', {
    method: 'POST', origin: ORIGIN, ...owner, body: { min: 15, max: 9999 },
  })).status, 400);
  assert.equal(g.db.prepare("SELECT COUNT(*) n FROM admin_audit WHERE kind = 'kiln-status'").get().n, 0);

  // Create announcement
  clock += 60e3;
  const createdRes = await request('/api/kiln-status/announcement', {
    method: 'POST',
    origin: ORIGIN,
    ...owner,
    body: {
      id: 'hotfix-notice',
      severity: 'critical',
      title: 'Hotfix incoming',
      body: 'Restart launcher for 0.2.0-dev.32.33.',
      actionLabel: 'Roadmap',
      actionUrl: 'https://frostdev.io/kiln/roadmap',
      channels: ['dev', 'beta'],
      distributions: ['direct', 'nexus'],
      dismissible: true,
      notify: true,
    },
  });
  assert.equal(createdRes.status, 200);
  const createdJson = await createdRes.json();
  assert.equal(createdJson.created, true);
  assert.equal(createdJson.feed.announcements.length, 1);
  assert.deepEqual(createdJson.feed.latest, seed.latest);
  assert.deepEqual(createdJson.feed.packs, seed.packs);

  // Update same announcement in place
  clock += 60e3;
  const updatedRes = await request('/api/kiln-status/announcement', {
    method: 'POST',
    origin: ORIGIN,
    ...owner,
    body: {
      id: 'hotfix-notice',
      severity: 'info',
      title: 'Hotfix shipped',
      channels: ['dev'],
      distributions: ['direct'],
    },
  });
  assert.equal(updatedRes.status, 200);
  const updatedJson = await updatedRes.json();
  assert.equal(updatedJson.created, false);
  assert.equal(updatedJson.feed.announcements.length, 1);
  assert.equal(updatedJson.feed.announcements[0].title, 'Hotfix shipped');

  // Update poll cadence with strict integer bounds
  const pollRes = await request('/api/kiln-status/poll', {
    method: 'POST',
    origin: ORIGIN,
    ...owner,
    body: { min: 60, max: 3600 },
  });
  assert.equal(pollRes.status, 200);
  assert.deepEqual((await pollRes.json()).pollSeconds, { min: 60, max: 3600 });

  // Delete missing -> 404; delete existing -> 200
  assert.equal((await request('/api/kiln-status/announcement/delete', {
    method: 'POST', origin: ORIGIN, ...owner, body: { id: 'missing-id' },
  })).status, 404);
  const delRes = await request('/api/kiln-status/announcement/delete', {
    method: 'POST', origin: ORIGIN, ...owner, body: { id: 'hotfix-notice' },
  });
  assert.equal(delRes.status, 200);
  const finalDisk = JSON.parse(readFileSync(feedFile, 'utf8'));
  assert.deepEqual(finalDisk.latest, seed.latest);
  assert.deepEqual(finalDisk.packs, seed.packs);
  assert.deepEqual(finalDisk.pollSeconds, { min: 60, max: 3600 });
  assert.deepEqual(finalDisk.announcements, []);

  // Audit entries recorded
  const audits = g.db.prepare("SELECT email, action, kind, id, reason FROM admin_audit WHERE kind = 'kiln-status' ORDER BY seq").all()
    .map((r) => ({ ...r }));
  assert.deepEqual(audits, [
    { email: OWNER, action: 'kiln-status: created announcement', kind: 'kiln-status', id: 'hotfix-notice', reason: 'critical: Hotfix incoming' },
    { email: OWNER, action: 'kiln-status: updated announcement', kind: 'kiln-status', id: 'hotfix-notice', reason: 'info: Hotfix shipped' },
    { email: OWNER, action: 'kiln-status: updated poll interval', kind: 'kiln-status', id: 'pollSeconds', reason: '60-3600s' },
    { email: OWNER, action: 'kiln-status: deleted announcement', kind: 'kiln-status', id: 'hotfix-notice', reason: 'Hotfix shipped' },
  ]);
});

test('notices UI honors strict CSP, avoids unsafe sinks and em dashes, and drives CRUD + live preview in VM', async () => {
  const js = readFileSync(new URL('./admin/notices.js', import.meta.url), 'utf8');
  assert.ok(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage)\b/.test(js), 'no HTML or storage sinks');
  assert.ok(!/\b(?:window\.)?confirm\s*\(/.test(js), 'use HQ modal dialog instead of window.confirm');
  assert.ok(!/\.style\b|style\s*:/.test(js), 'no inline styles under style-src self');
  assert.ok(!js.includes('\u2014'), 'no em dashes in notices.js');

  class Node {
    constructor(tag = 'div') {
      this.tag = tag;
      this.children = [];
      this.attrs = {};
      this.events = {};
      this.text = '';
      this.className = '';
      this.value = '';
      this.checked = false;
      this.disabled = false;
      this.hidden = false;
      this.open = false;
      this.parent = null;
    }
    set innerHTML(_) { throw new Error('innerHTML is forbidden'); }
    setAttribute(k, v) {
      if (k === 'style') throw new Error('style attribute violates CSP');
      this.attrs[k] = String(v);
      if (k === 'value') this.value = String(v);
      if (k === 'open') this.open = true;
    }
    removeAttribute(k) { delete this.attrs[k]; }
    getAttribute(k) { return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null; }
    set textContent(v) { this.text = String(v); this.children = []; }
    get textContent() { return this.text + this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
    append(...kids) {
      for (const c of kids) {
        assert.ok(c !== null && c !== undefined && c !== false, 'no null child passed to DOM append/replaceChildren');
        if (typeof c === 'string') this.children.push(c);
        else { this.children.push(c); c.parent = this; }
      }
    }
    replaceChildren(...kids) { this.children = []; this.text = ''; this.append(...kids); }
    addEventListener(type, fn) { (this.events[type] ||= []).push(fn); }
    async dispatch(type, ev = { preventDefault() {} }) {
      for (const fn of [...(this.events[type] || [])]) await fn(ev);
    }
    showModal() { this.open = true; }
    close() { if (!this.open) return; this.open = false; for (const fn of [...(this.events.close || [])]) fn(); }
    focus() {}
    remove() { if (this.parent) { this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; } }
  }

  const all = (n) => [n, ...n.children.filter((c) => typeof c !== 'string').flatMap(all)];
  const host = new Node('main');
  const body = new Node('body');
  const fakeNow = Date.parse('2026-12-09T17:00:00Z');
  const feedState = {
    format: 1,
    updatedAt: '2026-12-09T16:45:00Z',
    pollSeconds: { min: 60, max: 180 },
    latest: {
      stable: null,
      dev: { version: '0.2.0-dev.32.32', publishedAt: '2026-12-09T12:00:00Z', summary: HOSTILE, notesUrl: 'https://frostdev.io/kiln' },
      beta: null,
    },
    packs: { updatedAt: '2026-12-09T12:43:04Z', indexSha256: 'abc123', latestBuild: HOSTILE },
    announcements: [],
  };
  const calls = [];
  const counts = [];
  const toasts = [];

  const ctx = vm.createContext({
    URL,
    Date: class extends Date {
      static now() { return fakeNow; }
      constructor(...a) { super(...(a.length ? a : [fakeNow])); }
    },
    document: {
      body,
      createElement: (tag) => new Node(tag),
      createElementNS: (_ns, tag) => new Node(tag),
    },
    location: { assign: () => assert.fail('unexpected signout') },
    fetch: async (url, init = {}) => {
      calls.push({ url, method: init.method || 'GET', headers: init.headers, body: init.body });
      if (url === '/hq/api/kiln-status') return Response.json({ configured: true, exists: true, feed: structuredClone(feedState) });
      if (url === '/hq/api/kiln-status/poll') {
        const b = JSON.parse(init.body);
        feedState.pollSeconds = { min: Math.max(60, Math.round(b.min)), max: Math.min(3600, Math.round(b.max)) };
        return Response.json({ ok: true, pollSeconds: feedState.pollSeconds, feed: structuredClone(feedState) });
      }
      if (url === '/hq/api/kiln-status/announcement') {
        const ann = JSON.parse(init.body);
        const idx = feedState.announcements.findIndex((a) => a.id === ann.id);
        const created = idx < 0;
        if (created) feedState.announcements.unshift(ann);
        else feedState.announcements[idx] = ann;
        return Response.json({ ok: true, created, announcement: ann, feed: structuredClone(feedState) });
      }
      if (url === '/hq/api/kiln-status/announcement/delete') {
        const { id } = JSON.parse(init.body);
        feedState.announcements = feedState.announcements.filter((a) => a.id !== id);
        return Response.json({ ok: true, id, feed: structuredClone(feedState) });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  vm.runInContext(readFileSync(new URL('./admin/charts.js', import.meta.url), 'utf8'), ctx);
  vm.runInContext(js, ctx);

  await ctx.HQNotices.view(host, {
    csrf: () => 'page-csrf',
    toast: (msg, err) => toasts.push({ msg, err: Boolean(err) }),
    head: (_e, title, _s, extra) => ctx.HQCharts.el('div', {}, ctx.HQCharts.el('h1', { text: title }), extra),
    onCount: (n) => counts.push(n),
  });

  assert.ok(host.textContent.includes('0.2.0-dev.32.32'));
  assert.ok(host.textContent.includes(HOSTILE), 'hostile text rendered safely as textContent');
  assert.ok(all(host).some((n) => n.tag === 'a' && n.attrs.href === 'https://frostdev.io/kiln'), 'latest release notesUrl renders safe link');
  assert.equal(counts.at(-1), 0);

  // Fill headline -> auto-slug + live preview update
  const findBtn = (label, root = host) => all(root).find((n) => n.tag === 'button' && n.textContent === label);
  const titleInput = all(host).find((n) => n.tag === 'input' && n.attrs.placeholder?.includes('Short headline'));
  const idInput = all(host).find((n) => n.tag === 'input' && n.attrs.placeholder?.includes('enshrouded'));
  const bodyInput = all(host).find((n) => n.tag === 'textarea');
  const actionLabelInput = all(host).find((n) => n.tag === 'input' && n.attrs.placeholder?.includes('Read guide'));
  const actionUrlInput = all(host).find((n) => n.tag === 'input' && n.attrs.type === 'url');
  const minVerInput = all(host).find((n) => n.tag === 'input' && n.attrs.placeholder?.includes('0.2.0-dev.32.0'));
  const maxVerInput = all(host).find((n) => n.tag === 'input' && n.attrs.placeholder?.includes('upper bound'));
  const startsInput = all(host).find((n) => n.tag === 'input' && n.attrs['aria-label']?.includes('Starts at'));
  const expiresInput = all(host).find((n) => n.tag === 'input' && n.attrs['aria-label']?.includes('Expires at'));

  titleInput.value = 'Server maintenance tonight!';
  await titleInput.dispatch('input');
  assert.equal(idInput.value, 'server-maintenance-tonight');
  bodyInput.value = 'Updates pause for 15 minutes.';
  await bodyInput.dispatch('input');
  await findBtn('Warning').dispatch('click');

  const preview = all(host).find((n) => n.className.includes('kn-preview '));
  assert.ok(preview.className.includes('warning'));
  assert.match(preview.textContent, /Server maintenance tonight!/);

  // Unpaired actionUrl is flagged invalid in preview and blocked client-side before fetch
  const forms = all(host).filter((n) => n.tag === 'form');
  const noticeForm = forms[1];
  actionUrlInput.value = 'https://localhost/bad';
  await actionUrlInput.dispatch('input');
  assert.ok(all(preview).some((n) => n.className.includes('kn-preview-cta') && n.className.includes('invalid')));
  await noticeForm.dispatch('submit', { preventDefault() {} });
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/announcement').length, 0);

  actionUrlInput.value = 'https://frostdev.io/kiln';
  await actionUrlInput.dispatch('input');
  await noticeForm.dispatch('submit', { preventDefault() {} });
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/announcement').length, 0, 'actionUrl requires actionLabel');

  actionLabelInput.value = 'Read guide';
  await actionLabelInput.dispatch('input');
  minVerInput.value = '0.2.0-dev.32.40';
  await minVerInput.dispatch('input');
  maxVerInput.value = '0.2.0-dev.32.9';
  await maxVerInput.dispatch('input');
  await noticeForm.dispatch('submit', { preventDefault() {} });
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/announcement').length, 0, 'inverted min/max rejected');

  minVerInput.value = '0.2.0-dev.32.0';
  await minVerInput.dispatch('input');
  maxVerInput.value = '';
  await maxVerInput.dispatch('input');

  // Invalid calendar date in datetime input is rejected cleanly
  startsInput.value = '2026-02-30T12:00';
  await startsInput.dispatch('input');
  await noticeForm.dispatch('submit', { preventDefault() {} });
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/announcement').length, 0);

  startsInput.value = '';
  await startsInput.dispatch('input');
  expiresInput.value = '';
  await expiresInput.dispatch('input');

  // Submit valid announcement form
  await noticeForm.dispatch('submit', { preventDefault() {} });
  const postAnn = calls.find((c) => c.url === '/hq/api/kiln-status/announcement');
  assert.equal(postAnn.headers['x-csrf-token'], 'page-csrf');
  assert.equal(JSON.parse(postAnn.body).id, 'server-maintenance-tonight');
  assert.equal(counts.at(-1), 1);

  // Edit loads fields and Cancel edit resets cleanly
  await findBtn('Edit').dispatch('click');
  assert.equal(idInput.disabled, true);
  assert.equal(idInput.value, 'server-maintenance-tonight');
  assert.equal(findBtn('Cancel edit').hidden, false);
  await findBtn('Cancel edit').dispatch('click');
  assert.equal(idInput.disabled, false);
  assert.equal(idInput.value, '');
  assert.equal(findBtn('Cancel edit').hidden, true);

  // Edit preserves non-zero seconds on startsAt and defaults empty channels=[] to all channels
  feedState.announcements.push({
    id: 'scheduled-sec',
    severity: 'info',
    title: 'Scheduled notice',
    channels: [],
    distributions: [],
    startsAt: '2026-12-09T18:00:30Z',
    expiresAt: null,
  });
  await findBtn('Refresh').dispatch('click');
  const editBtns = all(host).filter((n) => n.tag === 'button' && n.textContent === 'Edit');
  await editBtns[1].dispatch('click');
  assert.match(startsInput.value, /:30$/, 'seconds preserved in datetime-local input');
  assert.equal(all(host).filter((n) => n.tag === 'input' && n.attrs.type === 'checkbox').slice(0, 3).every((b) => b.checked), true);
  await findBtn('Cancel edit').dispatch('click');
  // Expire scheduled-sec (with channels: [] and future startsAt) clears startsAt cleanly
  const expireBtns = all(host).filter((n) => n.tag === 'button' && n.textContent === 'Expire now');
  await expireBtns[1].dispatch('click');
  const expiredScheduled = feedState.announcements.find((a) => a.id === 'scheduled-sec');
  assert.equal(expiredScheduled.startsAt, null);
  assert.ok(expiredScheduled.expiresAt);
  // Remove scheduled-sec from feedState via refresh/delete test below
  feedState.announcements = feedState.announcements.filter((a) => a.id !== 'scheduled-sec');
  await findBtn('Refresh').dispatch('click');

  // Save poll interval (strict validation rejects out of range before fetch)
  const pollInputs = all(forms[0]).filter((n) => n.tag === 'input');
  pollInputs[0].value = '10';
  await forms[0].dispatch('submit', { preventDefault() {} });
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/poll').length, 0);
  await findBtn('2-5 min').dispatch('click');
  await forms[0].dispatch('submit', { preventDefault() {} });
  const postPoll = calls.find((c) => c.url === '/hq/api/kiln-status/poll');
  assert.deepEqual(JSON.parse(postPoll.body), { min: 120, max: 300 });

  // Expire now sets expiresAt and drops active count to 0
  await findBtn('Expire now').dispatch('click');
  assert.equal(counts.at(-1), 0);

  // Delete opens modal dialog and sends delete on confirm
  const delPending = findBtn('Delete').dispatch('click');
  const dlg = all(body).find((n) => n.tag === 'dialog');
  assert.ok(dlg && dlg.open);
  await all(dlg).find((n) => n.tag === 'form').dispatch('submit', { preventDefault() {} });
  await delPending;
  assert.equal(calls.filter((c) => c.url === '/hq/api/kiln-status/announcement/delete').length, 1);
  assert.match(host.textContent, /No announcements published yet/);
});

test('Dockerfile, deploy-gallery.sh, nginx config, and privacy page include status feed invariants without em dashes', () => {
  const dockerfile = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8');
  assert.match(dockerfile, /COPY kiln-status\.mjs \.\//);

  const deploy = readFileSync(new URL('../ops/deploy-gallery.sh', import.meta.url), 'utf8');
  assert.match(deploy, /cp server\/kiln-status\.mjs "\$stage\/"/);
  assert.match(deploy, /install -d -o 1000 -g 1000 -m 755 \/opt\/frostdev-downloads\/kiln\/status/);
  assert.match(deploy, /-v \/opt\/frostdev-downloads\/kiln\/status:\/kiln-status -e KILN_STATUS_DIR=\/kiln-status/);

  const nginx = readFileSync(new URL('../ops/public-site.nginx.conf', import.meta.url), 'utf8');
  const statusMatch = /location \^~ \/kiln\/status\/ \{((?:[^{}]|\{[^{}]*\})*)\}/.exec(nginx);
  assert.ok(statusMatch, 'nginx defines location ^~ /kiln/status/');
  const block = statusMatch[1];
  for (const needle of [
    'alias /opt/frostdev-downloads/kiln/status/;',
    'access_log off;',
    'limit_except GET {',
    'default_type application/json;',
    'Cache-Control "public, max-age=15, stale-while-revalidate=60" always;',
    'X-Content-Type-Options "nosniff" always;',
  ]) {
    assert.ok(block.includes(needle), `nginx status block includes ${needle}`);
  }
  assert.ok(!/limit_except\s+GET\s+HEAD\b/.test(nginx), 'nginx config must not pass HEAD to limit_except (GET includes HEAD)');
  assert.ok(!nginx.includes('\u2014'), 'nginx config has no em dashes');

  const privacy = readFileSync(new URL('../src/pages/kiln/privacy.astro', import.meta.url), 'utf8');
  for (const needle of [
    '/kiln/status/feed.json',
    'kiln-launcher/&lt;version&gt;',
    'If-None-Match',
    'ETag',
    '304 Not Modified',
    '1 to 3 minutes',
    'access_log off',
    'Nexus Mods',
  ]) {
    assert.ok(privacy.includes(needle), `kiln/privacy.astro documents ${needle}`);
  }
  assert.ok(!privacy.includes('\u2014'), 'kiln/privacy.astro has no em dashes');
});
