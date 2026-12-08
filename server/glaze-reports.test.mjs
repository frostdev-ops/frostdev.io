// Glaze's diagnostic reports (server/glaze-reports.mjs) through a real gallery server on a temporary database: who may
// post, the body's type and size, the report's checks, the daily limits and the full store, deletion by token, how long
// reports are kept, the maintainer's CLI and the owner's mail. A local SMTP fake; no external services.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, test } from 'node:test';
import { gallery, SUBMIT_MAX } from './gallery.mjs';
import {
  checkReport, glazeReports, reportMail, REPORT_BODY_MAX, REPORT_DONE_KEEP, REPORT_KEEP, REPORTS_BYTES_MAX, REPORTS_DELETE, REPORTS_PER_DAY,
  REPORTS_PER_NETWORK, REPORTS_STORED_MAX, REPORTS_SUBMIT,
} from './glaze-reports.mjs';

const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';
const tmp = mkdtempSync(path.join(os.tmpdir(), 'glaze-reports-test-'));
let g, base, clock, dbn = 0, ipSeq = 0, dbFile;

// A plain SMTP server that keeps what it got.
const mails = [];
const smtp = net.createServer((sock) => {
  let buf = '', data = null;
  sock.write('220 mock ESMTP\r\n');
  sock.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\r\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 2);
      if (data !== null) {
        if (line === '.') { mails.push(data.join('\r\n')); data = null; sock.write('250 queued\r\n'); } else data.push(line);
      } else if (/^EHLO/.test(line)) sock.write('250-mock\r\n250-8BITMIME\r\n250 AUTH PLAIN\r\n');
      else if (/^AUTH PLAIN/.test(line)) sock.write('235 ok\r\n');
      else if (/^(MAIL|RCPT)/.test(line)) sock.write('250 ok\r\n');
      else if (line === 'DATA') { data = []; sock.write('354 go\r\n'); } else if (line === 'QUIT') sock.end('221 bye\r\n');
    }
  });
});
after(() => { smtp.close(); rmSync(tmp, { recursive: true, force: true }); });

const start = async (opts = {}) => {
  clock = Date.parse('2026-12-03T12:00:00Z');
  dbFile = path.join(tmp, `r${++dbn}.db`);
  g = gallery({ db: dbFile, ipHeader: 'x-real-ip', now: () => clock, ...opts });
  const address = await new Promise((resolve, reject) => {
    g.server.once('error', reject);
    g.listen(0, '127.0.0.1').then(resolve, reject);
  });
  base = `http://127.0.0.1:${address.port}`;
  mails.length = 0;
};
afterEach(async () => { await g?.close(); g = null; });
const SUMMARY = 'The grades page stays blank after I open a course.\nIt started this week.';
const CONTACT = 'student@example.edu';
const LOG = 'TypeError: cannot read grades of undefined';
const report = (over = {}) => ({
  schema: 1, summary: SUMMARY, contact: CONTACT, created: '2026-12-03T11:59:00.000Z',
  glaze: { version: '4.0.13', browser: 'Chrome 143', engine: 'chromium', os: 'macOS 27.2', channel: 'chrome-store', language: 'en-US', timezone: 'America/New_York' },
  sections: {
    settings: { theme: 'dark', sidebar: { width: 320 } }, features: { grades: 'mounted' },
    page: { lms: 'ultra', origin: 'https://school.example', route: '/ultra/courses/:id/outline', outline: [['div', '', 'app', '', []]] },
    logs: [{ t: Date.parse('2026-12-03T11:58:00Z'), l: 'error', c: 'page:ultra', m: LOG, n: 3 }],
    future: { kept: true },
  },
  ...over,
});
const send = async (p, body, { ip = `203.0.113.${++ipSeq % 250}`, origin = EXT, type = 'application/json', method = 'POST' } = {}) => {
  const r = await fetch(`${base}${p}`, { method, headers: { ...(origin && { origin }), 'content-type': type, 'x-real-ip': ip },
    ...(method === 'GET' ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
  return { status: r.status, headers: r.headers, body: await r.json() };
};
const submit = (body = report(), opts) => send(REPORTS_SUBMIT, body, opts);
// A submit that declares `length` bytes and sends none of them: the status the server answers with.
const declared = (length) => new Promise((resolve, reject) => {
  const req = http.request(`${base}${REPORTS_SUBMIT}`, { method: 'POST', headers: { origin: EXT, 'content-type': 'application/json', 'content-length': length, 'x-real-ip': `203.0.113.${++ipSeq % 250}` } });
  req.on('response', (r) => { r.resume(); req.destroy(); resolve(r.statusCode); });
  req.on('error', (e) => reject(e));
  req.flushHeaders();
});
const del = (body, opts) => send(REPORTS_DELETE, body, opts);
const rows = () => g.db.prepare('SELECT * FROM glaze_reports ORDER BY created, id').all();
const quota = () => g.db.prepare("SELECT * FROM quota WHERE kind LIKE 'glaze-report%'").all();
const hq = () => glazeReports({ db: g.db, now: () => clock, clientKey: () => '' });
/** A report whose JSON is exactly `bytes` long. */
const sized = (bytes) => {
  const body = report({ sections: { pad: '' } });
  body.sections.pad = 'x'.repeat(bytes - Buffer.byteLength(JSON.stringify(body)));
  assert.equal(Buffer.byteLength(JSON.stringify(body)), bytes);
  return body;
};

test('the checks: problems keyed by field; unknown sections kept; the columns HQ lists', () => {
  assert.deepEqual(checkReport(report()).value, { summary: SUMMARY, contact: CONTACT, version: '4.0.13', browser: 'Chrome 143', os: 'macOS 27.2', channel: 'chrome-store', lms: 'ultra' });
  // only schema, summary, created and glaze.version are required
  assert.deepEqual(checkReport({ schema: 1, summary: 'x', created: '2026-12-03T00:00:00Z', glaze: { version: '4.0.13' } }).value,
    { summary: 'x', contact: '', version: '4.0.13', browser: '', os: '', channel: '', lms: '' });
  const problems = (over) => Object.keys(checkReport(report(over)).problems || {}).sort();
  assert.deepEqual(problems({ schema: 2 }), ['schema']);
  assert.deepEqual(problems({ schema: '1' }), ['schema']);
  for (const summary of [undefined, '', '  \n ', 5, '😀'.repeat(4001)]) assert.deepEqual(problems({ summary }), ['summary'], JSON.stringify(summary)?.slice(0, 20));
  assert.ok(checkReport(report({ summary: '😀'.repeat(4000) })).value, 'a summary at its limit');
  for (const contact of ['not an email', 5, `${'a'.repeat(120)}@example.org`]) assert.deepEqual(problems({ contact }), ['contact'], String(contact));
  for (const contact of ['', null, undefined]) assert.equal(checkReport(report({ contact })).value.contact, '');
  for (const created of [undefined, 'yesterday', 5]) assert.deepEqual(problems({ created }), ['created']);
  for (const glaze of [undefined, 'Chrome', []]) assert.deepEqual(problems({ glaze }), ['glaze']);
  assert.deepEqual(problems({ glaze: { browser: 'Chrome' } }), ['glaze.version']);
  assert.deepEqual(problems({ glaze: { version: '4.0.13; DROP' } }), ['glaze.version']);
  assert.deepEqual(problems({ glaze: { version: '4.0.13', browser: 'x'.repeat(81) } }), ['glaze.browser']);
  assert.deepEqual(problems({ glaze: { version: '4.0.13', engine: 'trident', channel: 'warez' } }), ['glaze.channel', 'glaze.engine']);
  assert.deepEqual(problems({ sections: [] }), ['sections']);
  assert.deepEqual(problems({ sections: { logs: 'error' } }), ['sections.logs']);
  assert.deepEqual(problems({ sections: { logs: ['error'] } }), ['sections.logs']);
  assert.deepEqual(problems({ sections: { page: 'ultra' } }), ['sections.page']);
  // control and format characters go from the columns; the summary keeps its line breaks
  const tidy = checkReport(report({ summary: 'one\r\n\r\n\r\ntwo\u0007‮', glaze: { version: '4.0.13', browser: 'Chrome\n143​' } })).value;
  assert.equal(tidy.summary, 'one\n\ntwo');
  assert.equal(tidy.browser, 'Chrome 143');
  assert.equal(checkReport(report({ sections: { page: { lms: '<b>ultra</b>' } } })).value.lms, '', 'an LMS name is a short word or nothing');
});

test('a report is stored as sent with its columns and a hash of its token; no cookie, no CORS, no log', async () => {
  await start();
  const said = [];
  const saved = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  for (const k of Object.keys(saved)) console[k] = (...a) => said.push(a.join(' '));
  let r;
  try { r = await submit(); } finally { Object.assign(console, saved); }
  assert.equal(r.status, 201);
  assert.match(r.body.ref, /^gr_[a-z2-7]{12}$/);
  assert.match(r.body.token, /^[\w-]{43}$/);
  assert.deepEqual(Object.keys(r.body).sort(), ['ok', 'ref', 'token']);
  assert.equal(r.headers.get('set-cookie'), null);
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.deepEqual(said, [], 'nothing is printed');
  const [row] = rows();
  assert.equal(row.id, r.body.ref);
  assert.equal(row.created, clock);
  assert.deepEqual({ status: row.status, updated: row.updated, decided: row.decided, version: row.version, browser: row.browser, os: row.os, channel: row.channel, lms: row.lms, summary: row.summary, contact: row.contact, note: row.note },
    { status: 'new', updated: clock, decided: clock, version: '4.0.13', browser: 'Chrome 143', os: 'macOS 27.2', channel: 'chrome-store', lms: 'ultra', summary: SUMMARY, contact: CONTACT, note: '' });
  assert.deepEqual(JSON.parse(row.body), report(), 'every section, the unknown one too');
  assert.equal(row.size, Buffer.byteLength(row.body));
  assert.ok(!Buffer.from(row.token).toString('utf8').includes(r.body.token) && !Buffer.from(row.token).toString('base64url').includes(r.body.token), 'only a hash of the token');
  assert.equal(JSON.stringify(rows()).includes('203.0.113'), false, 'no address kept');
  assert.equal(quota().every((q) => !q.key.includes('203.0.113')), true, 'the network is kept as a keyed hash');
  // the other extension origins
  for (const origin of ['moz-extension://0d4a3c5e-1234-4abc-9def-0123456789ab', 'safari-web-extension://0D4A3C5E-1234-4ABC-9DEF-0123456789AB']) assert.equal((await submit(report(), { origin })).status, 201, origin);
  // no Origin at all: an extension request a browser sends without one (web pages always send it on a POST)
  assert.equal((await submit(report(), { origin: '' })).status, 201, 'no Origin');
  // Safari can send Origin: null for a host-granted report request.
  assert.equal((await submit(report(), { origin: 'null' })).status, 201, 'Origin: null');
  assert.equal((await del({ ref: 'gr_aaaaaaaaaaaa', token: 'x'.repeat(43) }, { origin: 'null' })).status, 404, 'Delete with Origin: null');
});

test('refused: other origins, methods and types, malformed JSON, schema problems; nothing stored or counted', async () => {
  await start();
  for (const origin of ['https://frostdev.io', 'https://evil.example', 'chrome-extension://', 'chrome-extension://abc/x', 'http://chrome-extension.example']) {
    assert.equal((await submit(report(), { origin })).status, 403, origin);
    assert.equal((await del({ ref: 'gr_aaaaaaaaaaaa', token: 'x'.repeat(43) }, { origin })).status, 403, origin);
  }
  const get = await submit(null, { method: 'GET' });
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
  assert.equal((await submit(JSON.stringify(report()), { type: 'text/plain' })).status, 415);
  assert.equal((await submit('{not json')).status, 400);
  assert.equal((await submit('[1,2]')).status, 400);
  const bad = await submit(report({ schema: 2, summary: '', glaze: { version: '' } }));
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys(bad.body.problems).sort(), ['glaze.version', 'schema', 'summary']);
  assert.equal(rows().length, 0);
  assert.equal(quota().length, 0, 'refusals use up nothing');
});

test('size: a report of exactly 1 MiB is taken, one byte more is 413; it goes through the gallery’s upload budget', async () => {
  await start();
  assert.equal(REPORT_BODY_MAX, 1048576);
  assert.equal((await submit(sized(REPORT_BODY_MAX))).status, 201);
  // The refusal comes from the declared length, before any of the body: sending one would race the server's close (EPIPE).
  assert.equal(await declared(REPORT_BODY_MAX + 1), 413);
  assert.equal(rows().length, 1);
  // two Look uploads that have not finished hold the gallery's whole in-flight budget: a report waits its turn
  const holds = [0, 1].map(() => {
    const req = http.request(`${base}/glaze/looks/api/submit`, { method: 'POST', headers: { origin: 'https://frostdev.io', 'content-type': 'application/json', 'content-length': SUBMIT_MAX } });
    req.on('error', () => {});
    req.write('{');
    return req;
  });
  try {
    for (let i = 0; i < 100; i++) {
      const r = await submit();
      if (r.status === 503) { assert.match(r.body.error, /busy/); break; }
      assert.equal(r.status, 201);
      assert.ok(i < 4, 'the budget refuses the report');
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  } finally { for (const req of holds) req.destroy(); }
});

test('limits: 5 a day per network (an IPv6 /64 as one), 200 a day in all, 2000 or 1 GiB stored → 503', async () => {
  await start();
  for (let i = 0; i < REPORTS_PER_NETWORK; i++) assert.equal((await submit(report(), { ip: `2001:db8:1:2::${i + 1}` })).status, 201);
  const over = await submit(report(), { ip: '2001:db8:1:2:ffff::9' });
  assert.equal(over.status, 429);
  assert.match(over.body.error, /5 reports a day/);
  assert.equal(over.headers.get('retry-after'), String(12 * 3600));
  assert.equal((await submit(report(), { ip: '2001:db8:1:3::1' })).status, 201, 'another /64');
  // everyone together
  g.db.prepare("UPDATE quota SET n = ? WHERE kind = 'glaze-report-all'").run(REPORTS_PER_DAY);
  assert.equal((await submit(report(), { ip: '198.51.100.1' })).status, 429);
  // the next UTC day starts again; the sweep deletes the past day's counts
  clock += 12 * 3600e3;
  g.sweep();
  assert.equal(quota().length, 0);
  assert.equal((await submit(report(), { ip: '2001:db8:1:2::1' })).status, 201);
  // full: 2000 reports, or 1 GiB of them
  const n = rows().length;
  const insert = g.db.prepare("INSERT INTO glaze_reports (id, created, updated, decided, summary, size, token, body) VALUES (?, ?, ?, ?, 'x', 2, x'00', '{}')");
  g.db.exec('BEGIN');
  for (let i = n; i < REPORTS_STORED_MAX; i++) insert.run(`test-${i}`, clock - 1, clock, clock);
  g.db.exec('COMMIT');
  assert.equal(rows().length, REPORTS_STORED_MAX);
  const full = await submit();
  assert.equal(full.status, 503);
  assert.match(full.body.error, /full/);
  g.db.exec("DELETE FROM glaze_reports WHERE summary = 'x'");
  g.db.prepare("UPDATE glaze_reports SET size = ? WHERE id = (SELECT id FROM glaze_reports LIMIT 1)").run(REPORTS_BYTES_MAX - 100);
  assert.equal((await submit()).status, 503, 'a report that would pass 1 GiB');
  const counted = quota().find((q) => q.kind === 'glaze-report-all').n;
  assert.equal((await submit()).status, 503);
  assert.equal(quota().find((q) => q.kind === 'glaze-report-all').n, counted, 'a refusal uses up nothing');
});

test('delete: the right token deletes; a wrong token, an unknown or malformed ref get one answer', async () => {
  await start();
  const a = (await submit()).body, b = (await submit()).body;
  const wrong = await del({ ref: a.ref, token: b.token });
  const unknown = await del({ ref: 'gr_aaaaaaaaaaaa', token: a.token });
  const malformed = await del({ ref: 'gr_AAAA', token: 'short' });
  const missing = await del({});
  for (const r of [wrong, unknown, malformed, missing]) assert.deepEqual({ status: r.status, body: r.body }, { status: 404, body: { error: 'No such report, or it was deleted.' } });
  assert.equal(rows().length, 2);
  assert.equal((await del({ ref: a.ref, token: a.token }, { type: 'text/plain' })).status, 415);
  assert.equal((await del({ ref: a.ref, token: a.token, pad: 'x'.repeat(1024) })).status, 413);
  const ok = await del({ ref: a.ref, token: a.token });
  assert.deepEqual({ status: ok.status, body: ok.body }, { status: 200, body: { ok: true } });
  assert.deepEqual(rows().map((r) => r.id), [b.ref]);
  const again = await del({ ref: a.ref, token: a.token });
  assert.deepEqual({ status: again.status, body: again.body }, { status: 404, body: wrong.body });
});

test('retention: fixed and closed reports go 30 days after that status, every report 180 days after it was sent', async () => {
  await start();
  const sent = async () => (await submit()).body.ref;
  const fixed = await sent(), closed = await sent(), open = await sent(), noted = await sent();
  const h = hq();
  h.update(fixed, { status: 'fixed' });
  h.update(closed, { status: 'closed' });
  h.update(open, { status: 'investigating' });
  h.update(noted, { status: 'fixed' });
  clock += REPORT_DONE_KEEP - 1;
  // a later note doesn't put the deletion off
  assert.equal(h.update(noted, { note: 'Shipped in 4.0.14.' }).value.decided, clock - REPORT_DONE_KEEP + 1);
  g.sweep();
  assert.equal(rows().length, 4);
  clock += 1;
  g.sweep();
  assert.deepEqual(rows().map((r) => r.id), [open]);
  // reopening restarts nothing for the 180 days, which count from when it was sent
  clock = Date.parse('2026-12-03T12:00:00Z') + REPORT_KEEP - 1;
  g.sweep();
  assert.deepEqual(rows().map((r) => r.id), [open]);
  clock += 1;
  g.sweep();
  assert.equal(rows().length, 0);
});

test('the CLI prints a report as stored and one line per report, by filter', async () => {
  await start();
  // The separate CLI process checks expiry against the real clock.
  const sentAt = Date.now();
  clock = sentAt;
  const a = (await submit()).body.ref;
  clock += 1000;
  const b = (await submit(report({ summary: 'Second\nmore', glaze: { version: '4.0.12', browser: 'Firefox 140' } }))).body.ref;
  hq().update(a, { status: 'fixed' });
  const cli = (...args) => spawnSync(process.execPath, ['server/gallery.mjs', ...args], { env: { ...process.env, DB: dbFile }, encoding: 'utf8' });
  const one = cli('--glaze-report', a);
  assert.equal(one.status, 0, one.stderr);
  assert.deepEqual(JSON.parse(one.stdout), report());
  const open = cli('--glaze-reports');
  assert.equal(open.status, 0, open.stderr);
  assert.equal(open.stdout, `${b}\t${new Date(clock).toISOString()}\tnew\t4.0.12\t"Firefox 140"\t"Second"\n`);
  const all = cli('--glaze-reports', 'all').stdout.trim().split('\n');
  assert.deepEqual(all.map((l) => l.split('\t').slice(0, 3)), [[b, new Date(clock).toISOString(), 'new'], [a, new Date(sentAt).toISOString(), 'fixed']]);
  assert.equal(all[1].split('\t')[5], JSON.stringify('The grades page stays blank after I open a course.'));
  assert.equal(cli('--glaze-reports', 'fixed').stdout.trim().split('\t')[0], a);
  const none = cli('--glaze-report', 'gr_aaaaaaaaaaaa');
  assert.equal(none.status, 1);
  assert.match(none.stderr, /no such report/);
  assert.equal(cli('--glaze-reports', 'spam').status, 2);
  assert.equal(cli('--glaze-report', 'not-a-ref').status, 2);
});

test('mail: the owner gets the ref, version, browser, system and the HQ link, never the summary, contact or content', async () => {
  await new Promise((resolve, reject) => {
    smtp.once('error', reject);
    smtp.listen(0, '127.0.0.1', resolve);
  });
  await start({ mailUrl: `smtp://bot:pw@127.0.0.1:${smtp.address().port}`, mailFrom: 'gallery@frostdev.io' });
  const { ref } = (await submit()).body;
  await g.mailPending();
  assert.equal(mails.length, 1);
  const [mail] = mails;
  assert.match(mail, new RegExp(`^Subject: Glaze report ${ref}$`, 'm'));
  assert.match(mail, /^To: admin@frostdev\.io$/m);
  const body = mail.split('\r\n\r\n').slice(1).join('\r\n\r\n');
  assert.equal(body, `Version: 4.0.13\r\nBrowser: Chrome 143\r\nSystem: macOS 27.2\r\n\r\nhttps://frostdev.io/hq#glaze/reports/all/${ref}\r\n`);
  for (const secret of [SUMMARY.split('\n')[0], CONTACT, LOG, 'school.example']) assert.ok(!mail.includes(secret), secret);
  assert.equal(rows()[0].unmailed, 0, 'sent once');
  await g.mailPending();
  assert.equal(mails.length, 1);
  await g.close();
  // without mail set up nothing waits to be mailed (turning it on later doesn't send a backlog)
  await start();
  await submit();
  assert.equal(rows()[0].unmailed, 0);
});

test('nginx passes both endpoints POST only, sized to the limit, without cookies or a log; Docker and the deploy stage the module', () => {
  const conf = readFileSync('ops/public-site.nginx.conf', 'utf8');
  for (const [p, size] of [[REPORTS_SUBMIT, `${REPORT_BODY_MAX / 1024}k`], [REPORTS_DELETE, '1k']]) {
    const body = conf.match(new RegExp(`location = ${p.replace(/\//g, '\\/')} \\{([\\s\\S]+?)\\n\\}`))?.[1];
    assert.ok(body, p);
    assert.match(body, /limit_except POST\s*\{\s*deny all;\s*\}/);
    for (const text of ['access_log off;', `client_max_body_size ${size};`, 'proxy_pass http://127.0.0.1:8788;',
      'error_log /dev/null;', 'proxy_set_header X-Real-IP $remote_addr;', 'proxy_set_header X-Forwarded-For "";', 'proxy_set_header Cookie "";', 'Cache-Control "no-store"',
      'X-Content-Type-Options "nosniff"', 'X-Frame-Options "DENY"']) assert.ok(body.includes(text), `${p}: ${text}`);
    assert.doesNotMatch(body, /Access-Control/i, 'no CORS headers');
  }
  assert.match(readFileSync('server/Dockerfile', 'utf8'), /COPY glaze-reports\.mjs \.\//);
  assert.match(readFileSync('ops/deploy-gallery.sh', 'utf8'), /cp server\/glaze-reports\.mjs "\$stage\/"/);
});

test('the CLI prints a report nested too deeply to indent as it was stored', async () => {
  await start();
  clock = Date.now();
  const deep = `${'['.repeat(400000)}${']'.repeat(400000)}`;
  const text = JSON.stringify(report({ sections: { deep: 0 } })).replace('"deep":0', `"deep":${deep}`);
  const r = await submit(text);
  assert.equal(r.status, 201);
  const one = spawnSync(process.execPath, ['server/gallery.mjs', '--glaze-report', r.body.ref], { env: { ...process.env, DB: dbFile }, encoding: 'utf8', maxBuffer: 8 << 20 });
  assert.equal(one.status, 0, one.stderr.slice(0, 300));
  assert.equal(one.stdout.trim(), text);
});

async function startWithoutListener(options = {}) {
  dbFile = path.join(tmp, `r${++dbn}.db`);
  g = gallery({ db: dbFile, googleClientId: 'client', googleClientSecret: 'secret', adminEmails: 'owner@example.org', ...options });
  await g.ready;
  const token = crypto.randomBytes(32).toString('base64url');
  g.db.prepare('INSERT INTO admin_sessions (token, email, csrf, expires) VALUES (?, ?, ?, ?)').run(
    crypto.createHash('sha256').update(token).digest('base64url'), 'owner@example.org', 'test-csrf', Date.now() + 60_000);
  return { cookie: `__Secure-fd_hq=${token}`, origin: 'https://frostdev.io', 'x-csrf-token': 'test-csrf' };
}

// Exercise the gallery request handler and SQLite without an OS listener.
function localRequest(url, body, headers = {}, method = body === undefined ? 'GET' : 'POST') {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(body)]);
  Object.assign(req, { method, url, socket: { remoteAddress: '127.0.0.1' },
    headers: { origin: EXT, ...(body !== undefined && { 'content-type': 'application/json' }), ...headers } });
  return new Promise((resolve) => {
    const responseHeaders = new Headers();
    g.server.emit('request', req, {
      setHeader: (key, value) => responseHeaders.set(key, value),
      writeHead(status, extra) {
        this.status = status;
        for (const [k, v] of Object.entries(extra)) responseHeaders.set(k, v);
      },
      end(body) { resolve(new Response(body, { status: this.status, headers: responseHeaders })); },
    });
  });
}

test('a first-party JSON request with a redacted Origin cannot submit or delete a report', async () => {
  await startWithoutListener();
  const body = JSON.stringify(report());
  const seed = await localRequest(REPORTS_SUBMIT, body);
  assert.equal(seed.status, 201);
  const { ref, token } = await seed.json();
  const before = quota();
  for (const metadata of [
    { 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'same-origin' },
    { 'sec-fetch-mode': 'same-origin' },
    { 'sec-fetch-site': 'same-origin' },
  ]) {
    const page = { origin: 'null', ...metadata };
    const posted = await localRequest(REPORTS_SUBMIT, body, page);
    const deleted = await localRequest(REPORTS_DELETE, JSON.stringify({ ref, token }), page);
    assert.deepEqual([posted.status, deleted.status], [403, 403], JSON.stringify(metadata));
  }
  assert.deepEqual(rows().map(row => row.id), [ref]);
  assert.deepEqual(quota(), before);
});

test('null-origin preflights and simple POSTs cannot change reports; the Safari JSON round trip succeeds', async () => {
  await startWithoutListener();
  // A browser with host permission may label an extension request same-origin.
  const safari = { origin: 'null', 'sec-fetch-mode': 'no-cors', 'sec-fetch-site': 'same-origin' };
  const body = JSON.stringify(report());
  const posted = await localRequest(REPORTS_SUBMIT, body, safari);
  assert.equal(posted.status, 201);
  const { ref, token } = await posted.json();
  const deletion = JSON.stringify({ ref, token });
  const before = quota();
  for (const [route, payload] of [[REPORTS_SUBMIT, body], [REPORTS_DELETE, deletion]]) {
    const preflight = await localRequest(route, undefined, {
      origin: 'null', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type',
    }, 'OPTIONS');
    assert.equal(preflight.status, 405, route);
    assert.equal(preflight.headers.get('allow'), 'POST');
    assert.deepEqual([...preflight.headers.keys()].filter(k => k.startsWith('access-control-')), []);
    for (const type of [undefined, 'text/plain;charset=UTF-8', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=test']) {
      const refused = await localRequest(route, payload, { origin: 'null', 'content-type': type });
      assert.equal(refused.status, 415, `${route} ${type}`);
    }
  }
  assert.deepEqual(rows().map(row => row.id), [ref]);
  assert.deepEqual(quota(), before);
  assert.equal((await localRequest(REPORTS_DELETE, deletion, safari)).status, 200);
  assert.equal(rows().length, 0);
});

test('the null Origin exception is confined to the public report routes', async () => {
  const owner = await startWithoutListener();
  for (const route of ['/security/api/request', '/glaze/looks/api/submit', '/glaze/mods/api/submit']) {
    assert.equal((await localRequest(route, '{}', { origin: 'null' })).status, 403, route);
  }
  const { ref } = await (await localRequest(REPORTS_SUBMIT, JSON.stringify(report()))).json();
  const route = `/hq/api/glaze-reports/${ref}/delete`;
  assert.equal((await localRequest(route, '{}', { ...owner, origin: 'null' })).status, 403);
  assert.ok(g.reports.get(ref));
});

test('the original JSON survives submission, HQ detail, download and CLI without numeric rounding', async () => {
  const owner = await startWithoutListener();
  const source = JSON.stringify(report()).replace('"schema":1', '"schema":1, "eventId":9007199254740993');
  const posted = await localRequest(REPORTS_SUBMIT, source);
  assert.equal(posted.status, 201);
  const { ref, token } = await posted.json();
  const cors = r => [...r.headers.keys()].filter(k => k.startsWith('access-control-'));
  assert.deepEqual(cors(posted), []);
  const [stored] = rows();
  assert.deepEqual(Buffer.from(stored.token), crypto.createHash('sha256').update(token).digest());
  assert.ok(!JSON.stringify(stored).includes(token));
  assert.equal(g.reports.text(ref), source);
  assert.equal(g.reports.get(ref).size, Buffer.byteLength(source));
  const path = `/hq/api/glaze-reports/${ref}`;
  assert.equal(await (await localRequest(path + '/download', undefined, owner)).text(), source);
  assert.ok((await (await localRequest(path, undefined, owner)).text()).includes(source));
  const cli = spawnSync(process.execPath, ['server/gallery.mjs', '--glaze-report', ref], { env: { ...process.env, DB: dbFile }, encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(cli.stdout, source + '\n');
  const broken = Buffer.from(source);
  broken[broken.indexOf('Chrome')] = 0xff;
  assert.equal((await localRequest(REPORTS_SUBMIT, broken)).status, 400);
  const deletion = JSON.stringify({ ref, token });
  for (const [route, body] of [[REPORTS_DELETE, deletion], [REPORTS_SUBMIT, source]]) {
    const refused = await localRequest(route, body, { origin: 'https://school.example' });
    assert.equal(refused.status, 403);
    assert.deepEqual(cors(refused), []);
  }
  assert.equal((await localRequest(path)).status, 401);
  assert.equal(rows().length, 1);
  const deleted = await localRequest(REPORTS_DELETE, deletion);
  assert.equal(deleted.status, 200);
  assert.deepEqual(cors(deleted), []);
  assert.equal((await localRequest(path, undefined, owner)).status, 404);
});

test('private notes disappear with a report and never become permanent Activity text', async () => {
  const owner = await startWithoutListener();
  const { ref } = await (await localRequest(REPORTS_SUBMIT, JSON.stringify(report()))).json();
  const route = `/hq/api/glaze-reports/${ref}`;
  const note = 'Follow up with ' + CONTACT;
  assert.equal((await localRequest(route, JSON.stringify({ note }), owner)).status, 200);
  assert.equal((await localRequest(route + '/delete', '{}', owner)).status, 200);
  const audit = () => g.db.prepare("SELECT reason FROM admin_audit WHERE kind = 'glaze-report'").all().map(r => r.reason);
  assert.deepEqual(audit(), ['', '']);
  g.db.prepare("UPDATE admin_audit SET reason = ? WHERE kind = 'glaze-report'").run(note);
  await g.close();
  g = gallery({ db: dbFile });
  await g.ready;
  assert.deepEqual(audit(), ['', ''], 'older installations also discard report note copies');
});

test('a failed Activity write rolls back the report action', async () => {
  const owner = await startWithoutListener();
  const { ref } = await (await localRequest(REPORTS_SUBMIT, JSON.stringify(report()))).json();
  const route = `/hq/api/glaze-reports/${ref}`;
  g.db.exec("CREATE TEMP TRIGGER refuse_audit BEFORE INSERT ON admin_audit BEGIN SELECT RAISE(ABORT, 'audit unavailable'); END");
  assert.equal((await localRequest(route, '{"status":"fixed"}', owner)).status, 500);
  assert.equal(g.reports.get(ref)?.status, 'new');
  assert.equal((await localRequest(route + '/delete', '{}', owner)).status, 500);
  assert.ok(g.reports.get(ref));
});

test('unknown report API paths stay private and never fall through to the site upstream', () => {
  const conf = readFileSync('ops/public-site.nginx.conf', 'utf8');
  const fallback = conf.match(/location \^~ \/glaze\/reports\/api\/ \{([^}]+)\}/)?.[1];
  assert.ok(fallback, 'private namespace fallback');
  for (const directive of ['return 404;', 'access_log off;', 'error_log /dev/null;', 'add_header Cache-Control "no-store" always;']) {
    assert.ok(fallback.includes(directive), directive);
  }
  assert.doesNotMatch(fallback, /proxy_pass|Access-Control/i);
});

test('mail skips a queued report deleted while the preceding message is in flight', async (t) => {
  await startWithoutListener();
  for (let i = 0; i < 2; i++) await localRequest(REPORTS_SUBMIT, JSON.stringify(report()));
  const [first, second] = rows();
  g.db.exec('UPDATE glaze_reports SET unmailed = 1');
  await g.close();
  const started = Promise.withResolvers(), proceed = Promise.withResolvers(), messages = [];
  t.mock.method(net, 'connect', () => {
    const sock = new EventEmitter();
    Object.assign(sock, { setTimeout() {}, destroy() {}, end() {}, write(line) {
      if (line.startsWith('From:')) messages.push(line);
      queueMicrotask(() => sock.emit('data', Buffer.from(line === 'DATA\r\n' ? '354 ready\r\n' : '250 accepted\r\n')));
    } });
    started.resolve();
    proceed.promise.then(() => sock.emit('data', Buffer.from('220 ready\r\n')));
    return sock;
  });
  g = gallery({ db: dbFile, mailUrl: 'smtp://127.0.0.1', mailFrom: 'owner@example.org' });
  await g.ready;
  const sending = g.mailPending();
  await started.promise;
  g.reports.remove(second.id);
  proceed.resolve();
  await sending;
  assert.deepEqual(messages.map(m => m.match(/Subject: Glaze report (\w+)/)[1]), [first.id]);
});

test('retention deadlines apply to reads, notifications and reopening between sweeps', async () => {
  const owner = await startWithoutListener();
  const ids = [];
  for (const status of ['new', 'fixed', 'closed']) {
    const { ref } = await (await localRequest(REPORTS_SUBMIT, JSON.stringify(report()))).json();
    ids.push(ref);
    g.reports.update(ref, { status });
    g.db.prepare('UPDATE glaze_reports SET created = ?, decided = ?, unmailed = 1 WHERE id = ?').run(
      Date.now() - (status === 'new' ? REPORT_KEEP : REPORT_DONE_KEEP), Date.now() - REPORT_DONE_KEEP, ref);
  }
  for (const id of ids) {
    assert.equal((await localRequest(`/hq/api/glaze-reports/${id}/download`, undefined, owner)).status, 404);
    assert.equal(g.reports.get(id), null);
    assert.equal(g.reports.update(id, { status: 'investigating' }), null);
    assert.ok(!g.reports.notification(id));
  }
  assert.deepEqual(g.reports.list({ filter: 'all' }).reports, []);
  assert.deepEqual(g.reports.counts(), { new: 0, fixed: 0, investigating: 0, closed: 0 });
  assert.deepEqual(g.reports.unmailed(), []);
  g.sweep();
  assert.equal(rows().length, 0);
});

test('creation dates use ISO calendar dates and reject rollover', () => {
  for (const created of ['1', '12/03/2026', '2026-02-30T12:00:00Z', '2025-02-29']) {
    assert.ok(checkReport(report({ created })).problems?.created, created);
  }
  for (const created of ['2024-02-29', '2026-12-03T11:59:00.000Z', '2026-12-03T13:59:00+02:00']) {
    assert.ok(checkReport(report({ created })).value, created);
  }
});

test('unexpected failures on public and HQ report writes do not print database diagnostics', async t => {
  const owner = await startWithoutListener();
  const { ref } = await (await localRequest(REPORTS_SUBMIT, JSON.stringify(report()))).json();
  const logger = t.mock.method(console, 'error', () => {});
  for (const operation of ['INSERT', 'UPDATE', 'DELETE']) {
    g.db.exec(`CREATE TEMP TRIGGER refuse_${operation} BEFORE ${operation} ON glaze_reports BEGIN SELECT RAISE(ABORT, 'private diagnostic'); END`);
  }
  for (const [route, body, headers] of [[REPORTS_SUBMIT, report(), {}], [`/hq/api/glaze-reports/${ref}`, { note: 'x' }, owner]]) {
    const r = await localRequest(route, JSON.stringify(body), headers);
    assert.equal(r.status, 500);
    assert.doesNotMatch(await r.text(), /private diagnostic/);
  }
  assert.equal(logger.mock.callCount(), 0);
});

test('the privacy notice accounts for personal details a student types into the summary', () => {
  const summary = 'My course is Example 101.';
  assert.equal(checkReport(report({ summary })).value.summary, summary);
  const page = readFileSync('src/pages/glaze/privacy.astro', 'utf8').split('<section id="diagnostic-reports">')[1].split('</section>')[0];
  assert.doesNotMatch(page, /a report never holds/i);
  assert.match(page, /what you (?:write|type)/i);
  assert.match(page, /(?:remove|leave out)[^<.]*personal/i);
});

test('the report quota uses one UTC day for its network key, counter and retry time', async () => {
  const midnight = Date.parse('2026-12-04T00:00:00Z');
  let instant = midnight - 1, crossing = false;
  await startWithoutListener({ now: () => {
    const time = instant;
    if (crossing) instant = midnight;
    return time;
  } });
  const post = () => localRequest(REPORTS_SUBMIT, JSON.stringify(report()));
  for (let i = 0; i < REPORTS_PER_NETWORK; i++) assert.equal((await post()).status, 201);
  crossing = true;
  const last = await post();
  assert.equal(last.status, 429);
  assert.equal(last.headers.get('retry-after'), '1');
  assert.equal((await post()).status, 201);
  const keys = quota().filter(r => r.kind === 'glaze-report');
  assert.equal(keys.length, 2);
  assert.notEqual(keys[0].key, keys[1].key);
});

test('notification metadata cannot carry private free text or report-supplied links into email', () => {
  const mail = glaze => {
    const { value } = checkReport(report({ glaze }));
    return reportMail({ id: 'gr_aaaaaaaaaaaa', ...value }, { siteOrigin: 'https://frostdev.io' }).text;
  };
  const privateFields = { version: 'student.example', browser: CONTACT, os: 'https://school.example/course' };
  const text = mail(privateFields);
  for (const field of Object.values(privateFields)) assert.ok(!text.includes(field));
  assert.ok(text.includes('https://frostdev.io/hq#glaze/reports/all/gr_aaaaaaaaaaaa'));
  assert.match(mail({ version: '4.0.13', browser: 'Chrome 143', os: 'macOS 27.2' }), /Version: 4.0.13\nBrowser: Chrome 143\nSystem: macOS 27.2/);
});
