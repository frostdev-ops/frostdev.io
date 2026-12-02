// frostdev.io/security's review requests (server/security-requests.mjs) through a real gallery server on a temporary
// database: validation, the honeypot, the daily limits, what is stored and for how long, and that the requested link is
// never fetched. No external services.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, test } from 'node:test';
import { gallery } from './gallery.mjs';
import {
  checkSecurityRequest, SECURITY_BODY_MAX, SECURITY_FIELDS, SECURITY_KEEP, SECURITY_OPEN_MAX, SECURITY_PATH, SECURITY_PER_DAY,
  SECURITY_PER_NETWORK,
} from './security-requests.mjs';

const ORIGIN = 'https://frostdev.io';
const tmp = mkdtempSync(path.join(os.tmpdir(), 'security-requests-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let g, base, clock, dbn = 0, ipSeq = 0;
const start = async () => {
  clock = Date.parse('2026-12-02T12:00:00Z');
  g = gallery({ db: path.join(tmp, `s${++dbn}.db`), ipHeader: 'x-real-ip', now: () => clock });
  base = `http://127.0.0.1:${(await g.listen(0, '127.0.0.1')).port}`;
};
afterEach(async () => { await g?.close(); g = null; });
const good = (over = {}) => ({ name: 'Coordinates & Auto Markers', link: 'https://www.nexusmods.com/enshrouded/mods/459', version: '1.0.2',
  why: 'Chrome blocked the download.', contactKind: 'discord', contact: 'someone_42', ...over });
const post = async (body, { ip = `203.0.113.${++ipSeq % 250}`, origin = ORIGIN, type = 'application/json', method = 'POST' } = {}) => {
  const r = await fetch(`${base}${SECURITY_PATH}`, { method, headers: { ...(origin && { origin }), 'content-type': type, 'x-real-ip': ip },
    ...(method === 'GET' ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
  return { status: r.status, headers: r.headers, body: await r.json() };
};
const rows = () => g.db.prepare('SELECT * FROM security_requests ORDER BY created, id').all();
const quota = () => g.db.prepare("SELECT * FROM quota WHERE kind LIKE 'security%'").all();

test('the checks: required fields, http(s) links only, lengths, contact choices, nothing unasked kept', () => {
  assert.deepEqual(checkSecurityRequest(good()).value, { name: 'Coordinates & Auto Markers', link: 'https://www.nexusmods.com/enshrouded/mods/459',
    version: '1.0.2', why: 'Chrome blocked the download.', contactKind: 'discord', contact: 'someone_42' });
  // only name and link are required; extra fields are dropped
  assert.deepEqual(checkSecurityRequest({ name: ' A mod ', link: 'http://example.com/a%20b', ip: '1.2.3.4', email: 'x@y.z' }).value,
    { name: 'A mod', link: 'http://example.com/a%20b', version: '', why: '', contactKind: '', contact: '' });
  assert.deepEqual(Object.keys(checkSecurityRequest({}).problems).sort(), ['link', 'name']);
  assert.deepEqual(Object.keys(checkSecurityRequest({ name: '  ', link: '\u200b' }).problems).sort(), ['link', 'name']);
  for (const link of ['javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd', 'ftp://example.com/x.zip', 'example.com/mod.zip',
    '//example.com/x', 'https://', 'https://user:pw@example.com/x', 'https://exa mple.com/', 'vbscript:x']) {
    assert.ok(checkSecurityRequest(good({ link })).problems?.link, link);
  }
  // an international domain name is kept as punycode, which shows a look-alike for what it is
  assert.equal(checkSecurityRequest(good({ link: 'https://nexusm\u043eds.com/x' })).value.link, 'https://xn--nexusmds-sbh.com/x');
  for (const [field, max] of Object.entries(SECURITY_FIELDS)) {
    if (field === 'link' || field === 'contact') continue;
    assert.ok(checkSecurityRequest(good({ [field]: '😀'.repeat(max) })).value, `${field} at its limit`);
    assert.match(checkSecurityRequest(good({ [field]: '😀'.repeat(max + 1) })).problems[field], /At most/, `${field} over its limit`);
  }
  assert.match(checkSecurityRequest(good({ link: `https://example.com/${'a'.repeat(SECURITY_FIELDS.link)}` })).problems.link, /At most/);
  for (const v of [5, ['x'], { a: 1 }, true]) assert.ok(checkSecurityRequest(good({ name: v })).problems.name, JSON.stringify(v));
  // control and format characters go; line breaks stay only in "why"
  const tidy = checkSecurityRequest(good({ name: 'Bad\u0000\u202eName\nTwo', why: 'one\r\n\r\n\r\n\r\ntwo\u0007\tthree  ' })).value;
  assert.equal(tidy.name, 'Bad Name Two');
  assert.equal(tidy.why, 'one\n\ntwo three');
  // contact: the person chooses Discord or email, or none
  assert.equal(checkSecurityRequest(good({ contactKind: 'email', contact: 'me@example.org' })).value.contact, 'me@example.org');
  assert.equal(checkSecurityRequest(good({ contact: '@Some.One' })).value.contact, 'Some.One');
  assert.equal(checkSecurityRequest(good({ contact: 'Old Name#1234' })).value.contact, 'Old Name#1234');
  assert.deepEqual(checkSecurityRequest(good({ contactKind: '', contact: '' })).value.contactKind, '');
  for (const over of [{ contactKind: 'email', contact: 'not-an-email' }, { contactKind: 'email', contact: '' }, { contactKind: 'discord', contact: 'a' },
    { contactKind: 'discord', contact: 'has space' }, { contactKind: '', contact: 'me@example.org' }, { contactKind: 'phone', contact: '555' },
    { contactKind: 'email', contact: `${'a'.repeat(120)}@example.org` }]) {
    assert.ok(checkSecurityRequest(good(over)).problems?.contact, JSON.stringify(over));
  }
});

test('an accepted request is stored with only the form’s fields; nothing about the visitor; no cookie', async () => {
  await start();
  const r = await post(good(), { ip: '203.0.113.77' });
  assert.equal(r.status, 201);
  assert.match(r.body.ref, /^sr_[a-z2-7]{12}$/);
  assert.equal(r.headers.get('set-cookie'), null);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  const [row] = rows();
  assert.deepEqual({ ...row }, { id: r.body.ref, created: clock, name: 'Coordinates & Auto Markers', link: 'https://www.nexusmods.com/enshrouded/mods/459',
    version: '1.0.2', why: 'Chrome blocked the download.', contact_kind: 'discord', contact: 'someone_42', status: 'new', report: '', note: '', updated: clock });
  // the daily count is a keyed hash, never the address
  const counts = quota();
  assert.equal(counts.length, 2);
  for (const c of counts) assert.ok(!JSON.stringify(c).includes('203.0.113'), JSON.stringify(c));
  assert.ok(!JSON.stringify(g.db.prepare('SELECT * FROM quota').all()).includes('203.0.113.77'));
});

test('refused: other origins, other methods, other types, malformed and oversized bodies, invalid fields', async () => {
  await start();
  assert.equal((await post(good(), { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post(good(), { origin: '' })).status, 403);
  assert.equal((await post(good(), { origin: 'null' })).status, 403);
  const get = await post(null, { method: 'GET' });
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
  assert.equal((await post(new URLSearchParams(good()).toString(), { type: 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await post('{not json')).status, 400);
  assert.equal((await post('[1,2]')).status, 400);
  assert.equal((await post({ ...good(), why: 'x'.repeat(SECURITY_BODY_MAX) })).status, 413);
  const bad = await post(good({ link: 'javascript:alert(1)', contactKind: 'email', contact: 'nope' }));
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys(bad.body.problems).sort(), ['contact', 'link']);
  assert.equal(rows().length, 0);
  assert.equal(quota().length, 0, 'refusals use up nothing');
});

test('the largest request a browser can send fits the body limit (and nginx’s client_max_body_size)', async () => {
  await start();
  const four = '😀';
  const body = good({ name: four.repeat(SECURITY_FIELDS.name), version: four.repeat(SECURITY_FIELDS.version), why: four.repeat(SECURITY_FIELDS.why),
    link: `https://example.com/${'a'.repeat(SECURITY_FIELDS.link - 20)}`, contactKind: 'email', contact: `${'a'.repeat(60)}@example.org` });
  const bytes = Buffer.byteLength(JSON.stringify({ ...body, website: '' }));
  assert.ok(bytes < 8 * 1024, `${bytes} bytes`);
  assert.ok(SECURITY_BODY_MAX >= 2 * bytes);
  assert.equal((await post({ ...body, website: '' })).status, 201);
});

test('the honeypot: answered like an accepted request, nothing stored or counted', async () => {
  await start();
  const ip = '198.51.100.9';
  for (let i = 0; i < SECURITY_PER_NETWORK + 2; i++) {
    const r = await post({ ...good(), website: 'https://spam.example' }, { ip });
    assert.equal(r.status, 201);
    assert.match(r.body.ref, /^sr_[a-z2-7]{12}$/);
  }
  assert.equal(rows().length, 0);
  assert.equal(quota().length, 0);
  // the honeypot left empty (as the page sends it) is no trap, and the same network still has its whole allowance
  for (let i = 0; i < SECURITY_PER_NETWORK; i++) assert.equal((await post({ ...good(), website: '' }, { ip })).status, 201);
  assert.equal(rows().length, SECURITY_PER_NETWORK);
});

test('rate limits: per network per UTC day, an IPv6 /64 as one network, all networks together, and the waiting list', async () => {
  await start();
  for (let i = 0; i < SECURITY_PER_NETWORK; i++) assert.equal((await post(good(), { ip: '192.0.2.10' })).status, 201);
  const over = await post(good(), { ip: '192.0.2.10' });
  assert.equal(over.status, 429);
  assert.match(over.body.error, /a day/);
  assert.equal(Number(over.headers.get('retry-after')), 12 * 3600);
  // another network is not held back
  assert.equal((await post(good(), { ip: '192.0.2.11' })).status, 201);
  // one IPv6 /64 is one network
  for (let i = 0; i < SECURITY_PER_NETWORK; i++) assert.equal((await post(good(), { ip: `2001:db8:1:2::${i + 1}` })).status, 201);
  assert.equal((await post(good(), { ip: '2001:db8:1:2:ffff::9' })).status, 429);
  assert.equal(rows().length, 2 * SECURITY_PER_NETWORK + 1);
  // a new UTC day starts the allowance again, and yesterday's counts are gone after the sweep
  clock += 12 * 3600e3;
  g.sweep();
  assert.deepEqual(quota(), []);
  assert.equal((await post(good(), { ip: '192.0.2.10' })).status, 201);
  // every network together
  let n = rows().length, ip = 0;
  const today = rows().filter((r) => r.created >= clock).length;
  for (let i = today; i < SECURITY_PER_DAY; i++) assert.equal((await post(good(), { ip: `198.18.0.${++ip}` })).status, 201);
  n += SECURITY_PER_DAY - today;
  const all = await post(good(), { ip: '198.18.1.1' });
  assert.equal(all.status, 429);
  assert.match(all.body.error, /a lot of requests/);
  assert.equal(rows().length, n);
  // the waiting list: new and accepted requests at once
  clock += 864e5;
  g.sweep();
  const insert = g.db.prepare("INSERT INTO security_requests (id, created, name, link, status, updated) VALUES (?, ?, 'x', 'https://example.com/', 'accepted', ?)");
  for (let i = rows().length; i < SECURITY_OPEN_MAX; i++) insert.run(`sr_test${i}`, clock, clock);
  const full = await post(good(), { ip: '192.0.2.200' });
  assert.equal(full.status, 503);
  assert.equal(quota().length, 0, 'a full list uses up nothing');
});

test('kept for as long as it is needed: declined requests go after 30 days, done ones lose their contact details', async () => {
  await start();
  for (const status of ['new', 'accepted', 'declined', 'done']) assert.equal((await post(good({ name: status }))).status, 201);
  for (const r of rows()) g.db.prepare('UPDATE security_requests SET status = ? WHERE id = ?').run(r.name, r.id);
  clock += SECURITY_KEEP - 1;
  g.sweep();
  assert.equal(rows().length, 4);
  clock += 1;
  g.sweep();
  const left = Object.fromEntries(rows().map((r) => [r.name, r]));
  assert.deepEqual(Object.keys(left).sort(), ['accepted', 'done', 'new']);
  assert.equal(left.done.contact, '');
  assert.equal(left.done.contact_kind, '');
  assert.equal(left.new.contact, 'someone_42');
  assert.equal(left.accepted.contact, 'someone_42');
});

test('the requested link is never fetched by the server', async () => {
  let hits = 0;
  const target = http.createServer((req, res) => { hits++; res.end('mod'); });
  await new Promise((resolve) => target.listen(0, '127.0.0.1', resolve));
  try {
    await start();
    const link = `http://127.0.0.1:${target.address().port}/mod.zip`;
    assert.equal((await post(good({ link }))).status, 201);
    g.sweep();
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(hits, 0);
    assert.equal(rows()[0].link, link);
  } finally { target.close(); }
});

test('nginx passes the endpoint POST only, without cookies or a log; Docker and the deploy stage the module', () => {
  const conf = readFileSync('ops/public-site.nginx.conf', 'utf8');
  const body = conf.match(/location = \/security\/api\/request \{([\s\S]+?)\n\}/)?.[1];
  assert.ok(body);
  for (const text of ['access_log off;', 'limit_except POST {', `client_max_body_size ${SECURITY_BODY_MAX / 1024}k;`, 'proxy_pass http://127.0.0.1:8788;',
    'proxy_set_header X-Real-IP $remote_addr;', 'proxy_set_header X-Forwarded-For "";', 'proxy_set_header Cookie "";', 'Cache-Control "no-store"']) assert.ok(body.includes(text), text);
  // the pages are static: /security with the product pages, the reports under their own location
  assert.match(conf, /location ~ \^\/\([^)]*\|security\)\/\?\$ \{/);
  assert.match(conf, /location \^~ \/security\/reports\/ \{\s*root \/opt\/frostdev-public\/current;/);
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY gallery-admin\.mjs security-requests\.mjs \.\//);
  assert.match(readFileSync('ops/deploy-gallery.sh', 'utf8'), /cp server\/gallery-admin\.mjs server\/security-requests\.mjs "\$stage\/"/);
});
