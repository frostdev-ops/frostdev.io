// Glaze's diagnostic reports: what a student sends from Glaze's Settings after reviewing it (Glaze's version, browser and
// system, redacted settings, feature status, Glaze's own error log, and the page's structure only when they tick it).
// Kept in the gallery's database and handled in HQ (docs/hq.md, Glaze reports); agents read one with the gallery's CLI.
// Reports are untrusted JSON, displayed as text. The public endpoints take JSON POSTs without granting CORS. The delete token
// goes back to the sender. The database holds its hash. Network counts use a separate key for each UTC day and are
// removed by hourly cleanup.
// No report is logged.
import crypto from 'node:crypto';

export const REPORTS_SUBMIT = '/glaze/reports/api/submit';
export const REPORTS_DELETE = '/glaze/reports/api/delete';
// Glaze trims its logs, then the page outline, to fit. nginx's client_max_body_size for REPORTS_SUBMIT
// says the same (ops/public-site.nginx.conf), and the body counts toward the gallery's in-flight upload budget.
export const REPORT_BODY_MAX = 1024 * 1024;
export const REPORT_DELETE_MAX = 1024;
export const REPORTS_PER_NETWORK = 5;
export const REPORTS_PER_DAY = 200;
// Above either, a new report is refused with a 503 until the sweep or the owner makes room.
export const REPORTS_STORED_MAX = 2000;
export const REPORTS_BYTES_MAX = 1024 ** 3;
export const REPORT_STATUSES = ['new', 'investigating', 'fixed', 'closed'];
// A fixed or closed report goes REPORT_DONE_KEEP after that status was set; every report REPORT_KEEP after it was sent.
export const REPORT_DONE_KEEP = 30 * 864e5;
export const REPORT_KEEP = 180 * 864e5;
export const REPORT_NOTE_MAX = 500;
export const REPORT_ID = /^gr_[a-z2-7]{12}$/;
export const REPORT_FILTERS = { open: ['new', 'investigating'], new: ['new'], investigating: ['investigating'], fixed: ['fixed'], closed: ['closed'], all: REPORT_STATUSES };
export const REPORT_PAGE = 50;
export const REPORT_CURSOR = /^(\d{1,15})\.(gr_[a-z2-7]{12})$/;
// Explicit extension origins from Chrome and Edge, Firefox, and Safari.
export const EXTENSION_ORIGIN = /^(?:chrome-extension|moz-extension|safari-web-extension):\/\/[A-Za-z0-9-]{1,64}$/;
export const REPORT_ENGINES = ['chromium', 'gecko', 'webkit'];
export const REPORT_CHANNELS = ['chrome-store', 'edge-store', 'firefox-amo', 'safari-appstore', 'safari-dmg', 'unpacked', 'other'];
// Characters (code points) per field.
const SUMMARY_MAX = 4000, CONTACT_MAX = 120;
const GLAZE_FIELDS = { version: 40, browser: 80, os: 80, language: 35, timezone: 64 };

const DAY = 864e5;
const today = (t) => new Date(t).toISOString().slice(0, 10);
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const newId = () => `gr_${[...crypto.randomBytes(12)].map((b) => B32[b & 31]).join('')}`;
const sha = (v) => crypto.createHash('sha256').update(v).digest();
const length = (s) => [...s].length;
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// One line of text: control and format characters become spaces, runs of spaces shrink, the ends are trimmed.
const line = (s) => s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();
// Text with line breaks kept (at most one blank line in a row).
const lines = (s) => s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ' ')).replace(/[^\S\n]+/g, ' ')
  .replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const EMAIL = /^[^\s@<>()[\]\\,;:"']{1,64}@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"'.]{2,}$/u;
function isoDate(value) {
  if (typeof value !== 'string' || value.length > 40) return false;
  const match = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const day = new Date(match[1]);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === match[1];
}

/** A summary's first line, for lists: at most 160 characters. */
export const firstLine = (summary) => { const s = [...String(summary).split('\n')[0]]; return s.length > 160 ? `${s.slice(0, 159).join('')}…` : s.join(''); };

/**
 * A report as Glaze builds it, checked: { value } with the columns kept beside its JSON, or { problems } keyed by field.
 * Every `sections` member is optional and kept as sent; `logs` must be a list of entries.
 */
export function checkReport(body) {
  const problems = {};
  if (body.schema !== 1) problems.schema = 'This server takes schema 1.';
  let summary = '';
  if (typeof body.summary !== 'string') problems.summary = 'Say what went wrong.';
  else {
    summary = lines(body.summary);
    if (!summary) problems.summary = 'Say what went wrong.';
    else if (length(summary) > SUMMARY_MAX) problems.summary = `At most ${SUMMARY_MAX} characters.`;
  }
  let contact = '';
  if (body.contact !== undefined && body.contact !== null && body.contact !== '') {
    if (typeof body.contact !== 'string') problems.contact = 'An email address, or nothing.';
    else {
      contact = line(body.contact);
      if (length(contact) > CONTACT_MAX) problems.contact = `At most ${CONTACT_MAX} characters.`;
      else if (contact && !EMAIL.test(contact)) problems.contact = 'That isn’t an email address.';
    }
  }
  if (!isoDate(body.created)) problems.created = 'When the report was made, as an ISO date.';
  const glaze = {};
  if (!isObject(body.glaze)) problems.glaze = 'Glaze’s version, browser and system are required.';
  else {
    for (const [field, max] of Object.entries(GLAZE_FIELDS)) {
      const v = body.glaze[field];
      if (v === undefined || v === null) { glaze[field] = ''; continue; }
      if (typeof v !== 'string' || length(line(v)) > max) problems[`glaze.${field}`] = `Text, at most ${max} characters.`;
      else glaze[field] = line(v);
    }
    if (!problems['glaze.version'] && !/^[0-9A-Za-z][0-9A-Za-z.+-]*$/.test(glaze.version)) problems['glaze.version'] = 'Glaze’s version, such as 4.0.13.';
    for (const [field, allowed] of [['engine', REPORT_ENGINES], ['channel', REPORT_CHANNELS]]) {
      const v = body.glaze[field];
      if (v !== undefined && v !== null && !allowed.includes(v)) problems[`glaze.${field}`] = `One of ${allowed.join(', ')}.`;
      else glaze[field] = v || '';
    }
  }
  let lms = '';
  if (body.sections !== undefined && body.sections !== null) {
    if (!isObject(body.sections)) problems.sections = 'An object of sections.';
    else {
      const { logs, page } = body.sections;
      if (logs !== undefined && logs !== null && !(Array.isArray(logs) && logs.every(isObject))) problems['sections.logs'] = 'A list of log entries.';
      if (page !== undefined && page !== null && !isObject(page)) problems['sections.page'] = 'An object.';
      else if (page && typeof page.lms === 'string' && /^[a-z0-9-]{1,20}$/.test(page.lms)) lms = page.lms;
    }
  }
  if (Object.keys(problems).length) return { problems };
  return { value: { summary, contact, version: glaze.version, browser: glaze.browser, os: glaze.os, channel: glaze.channel, lms } };
}

// Only known product names and numeric releases can leave HQ in notification metadata.
// Keep unfamiliar client labels in the report, where the maintainer can read them as plain text.
const mailVersion = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const mailBrowser = /^(Chrome|Chromium|Edge|Firefox|Safari|Brave|Opera|Vivaldi|Arc)(?: (\d{1,4})(?:\.\d{1,6}){0,3})?$/i;
const mailSystem = /^(macOS|Windows|Linux|Android|iOS|iPadOS|ChromeOS|Chrome OS)(?: (\d{1,4}(?:\.\d{1,4})?)(?:\.\d{1,6}){0,2})?$/i;
const productLabel = (value, pattern) => {
  const match = pattern.exec(value);
  return match ? [match[1], match[2]].filter(Boolean).join(' ') : '—';
};
export const reportMail = (r, { siteOrigin, from, to }) => ({
  from, to, subject: `Glaze report ${r.id}`,
  text: [`Version: ${mailVersion.test(r.version) ? r.version : '—'}`, `Browser: ${productLabel(r.browser, mailBrowser)}`, `System: ${productLabel(r.os, mailSystem)}`, '', `${siteOrigin}/hq#glaze/reports/all/${r.id}`, ''].join('\n'),
});

function acceptsReportOrigin(headers) {
  const origin = headers.origin;
  if (origin !== 'null') return origin === undefined || EXTENSION_ORIGIN.test(origin);
  // Safari sends a host-granted request as no-cors. A page on our own site can also redact its Origin,
  // and can send JSON without a preflight. An ordinary page's no-cors request cannot set a JSON type.
  const mode = headers['sec-fetch-mode'];
  if (mode === 'no-cors') return true;
  return mode !== 'same-origin' && headers['sec-fetch-site'] !== 'same-origin';
}

/**
 * The reports' store and Glaze's two endpoints. db: the gallery's DatabaseSync (its quota table holds the daily counts);
 * clientKey(req, day): the sender's network as a keyed hash under today's key; mailOn: whether new reports wait for a mail
 * (the gallery's mailPending sends them); onNew(): called after a report is stored.
 */
export function glazeReports({ db, now = () => Date.now(), clientKey, mailOn = false, onNew = () => {} }) {
  db.exec(`CREATE TABLE IF NOT EXISTS glaze_reports (id TEXT PRIMARY KEY, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new',
      updated INTEGER NOT NULL, decided INTEGER NOT NULL, version TEXT NOT NULL DEFAULT '', browser TEXT NOT NULL DEFAULT '',
      os TEXT NOT NULL DEFAULT '', channel TEXT NOT NULL DEFAULT '', lms TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL,
      contact TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL, token BLOB NOT NULL,
      unmailed INTEGER NOT NULL DEFAULT 0, body TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS glaze_reports_list ON glaze_reports (status, created, id);
    CREATE INDEX IF NOT EXISTS glaze_reports_decided ON glaze_reports (status, decided);
    CREATE INDEX IF NOT EXISTS glaze_reports_created ON glaze_reports (created);
    CREATE TABLE IF NOT EXISTS quota (kind TEXT NOT NULL, key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (kind, key, day));`);
  const META = 'id, created, status, updated, decided, version, browser, os, channel, lms, summary, contact, note, size';
  const active = "created > ? AND (status NOT IN ('fixed', 'closed') OR decided > ?)";
  const cutoffs = (t = now()) => [t - REPORT_KEEP, t - REPORT_DONE_KEEP];
  const q = Object.fromEntries(Object.entries({
    used: 'SELECT n FROM quota WHERE kind = ? AND key = ? AND day = ?',
    take: 'INSERT INTO quota (kind, key, day, n) VALUES (?, ?, ?, 1) ON CONFLICT (kind, key, day) DO UPDATE SET n = n + 1',
    stored: 'SELECT COUNT(*) n, COALESCE(SUM(size), 0) bytes FROM glaze_reports',
    insert: `INSERT INTO glaze_reports (id, created, status, updated, decided, version, browser, os, channel, lms, summary, contact, size, token, unmailed, body)
      VALUES (?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    meta: `SELECT ${META} FROM glaze_reports WHERE id = ? AND ${active}`,
    body: `SELECT body FROM glaze_reports WHERE id = ? AND ${active}`,
    token: 'SELECT token FROM glaze_reports WHERE id = ?',
    // four status slots (a filter's statuses, repeated to fill them); the cursor is created and id of the last one shown
    page: `SELECT ${META} FROM glaze_reports WHERE ${active} AND status IN (?, ?, ?, ?) AND (created < ? OR (created = ? AND id < ?))
      ORDER BY created DESC, id DESC LIMIT ?`,
    counts: `SELECT status, COUNT(*) n FROM glaze_reports WHERE ${active} GROUP BY status`,
    update: 'UPDATE glaze_reports SET status = ?, note = ?, updated = ?, decided = ? WHERE id = ?',
    remove: 'DELETE FROM glaze_reports WHERE id = ?',
    unmailed: `SELECT id FROM glaze_reports WHERE unmailed = 1 AND ${active} ORDER BY created, id`,
    notification: `SELECT id, version, browser, os FROM glaze_reports WHERE id = ? AND unmailed = 1 AND ${active}`,
    mailed: 'UPDATE glaze_reports SET unmailed = 0 WHERE id = ?',
    oldCounts: "DELETE FROM quota WHERE kind IN ('glaze-report', 'glaze-report-all') AND day < ?",
    oldDone: "DELETE FROM glaze_reports WHERE status IN ('fixed', 'closed') AND decided <= ?",
    old: 'DELETE FROM glaze_reports WHERE created <= ?',
  }).map(([k, sql]) => [k, db.prepare(sql)]));
  const tx = (fn) => { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const view = (r, full = false) => ({ id: r.id, created: r.created, updated: r.updated, decided: r.decided, status: r.status, version: r.version,
    browser: r.browser, os: r.os, channel: r.channel, lms: r.lms, size: r.size, note: r.note,
    ...(full ? { summary: r.summary, contact: r.contact } : { summary: firstLine(r.summary) }) });
  const untilTomorrow = (t) => String(Math.max(1, Math.ceil((Date.parse(today(t)) + DAY - t) / 1000)));
  const metaOf = (id, t) => (REPORT_ID.test(id) ? q.meta.get(id, ...cutoffs(t)) : null);

  /** POST REPORTS_SUBMIT and REPORTS_DELETE. send(res, status, body, headers) and readJson(req, max) are the gallery's. */
  const handle = async (req, res, url, { readJson, send }) => {
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only.' }, { allow: 'POST' });
    if (!acceptsReportOrigin(req.headers)) return send(res, 403, { error: 'An extension Origin is required.' });
    if (url.pathname === REPORTS_DELETE) {
      const b = await readJson(req, REPORT_DELETE_MAX);
      const row = typeof b.ref === 'string' && REPORT_ID.test(b.ref) ? q.token.get(b.ref) : null;
      const token = typeof b.token === 'string' && /^[\w-]{43}$/.test(b.token) ? b.token : '';
      // an unknown report and a wrong token get the same answer
      if (!row || !token || !crypto.timingSafeEqual(Buffer.from(row.token), sha(token)) || q.remove.run(b.ref).changes !== 1) {
        return send(res, 404, { error: 'No such report, or it was deleted.' });
      }
      return send(res, 200, { ok: true });
    }
    const { value: body, source: text } = await readJson(req, REPORT_BODY_MAX, true);
    const checked = checkReport(body);
    if (checked.problems) return send(res, 422, { error: 'This report isn’t complete; nothing was sent.', problems: checked.problems });
    const t = now(), day = today(t), key = clientKey(req, day), v = checked.value;
    const size = Buffer.byteLength(text);
    const result = tx(() => {
      if ((q.used.get('glaze-report', key, day)?.n || 0) >= REPORTS_PER_NETWORK) return { status: 429, error: `Glaze can send ${REPORTS_PER_NETWORK} reports a day from one network. Try again tomorrow (UTC).` };
      if ((q.used.get('glaze-report-all', '', day)?.n || 0) >= REPORTS_PER_DAY) return { status: 429, error: 'We’ve had a lot of reports today. Try again tomorrow (UTC).' };
      const stored = q.stored.get();
      if (stored.n >= REPORTS_STORED_MAX || stored.bytes + size > REPORTS_BYTES_MAX) return { status: 503, error: 'Reports are full right now. Try again in a few days.' };
      q.take.run('glaze-report', key, day);
      q.take.run('glaze-report-all', '', day);
      const id = newId(), token = crypto.randomBytes(32).toString('base64url');
      q.insert.run(id, t, t, t, v.version, v.browser, v.os, v.channel, v.lms, v.summary, v.contact, size, sha(token), mailOn ? 1 : 0, text);
      return { id, token };
    });
    if (result.error) return send(res, result.status, { error: result.error }, result.status === 429 ? { 'retry-after': untilTomorrow(t) } : {});
    onNew();
    return send(res, 201, { ok: true, ref: result.id, token: result.token });
  };

  return {
    handle,
    limits: { perNetwork: REPORTS_PER_NETWORK, perDay: REPORTS_PER_DAY, stored: REPORTS_STORED_MAX, bytes: REPORTS_BYTES_MAX },
    /** Housekeeping, with the gallery's (hourly): past days' counts, reports fixed or closed long enough ago, old reports. */
    sweep: () => {
      const t = now();
      q.oldCounts.run(today(t));
      q.oldDone.run(t - REPORT_DONE_KEEP);
      q.old.run(t - REPORT_KEEP);
    },
    // The gallery's mailPending: reports whose mail hasn't gone out, and marking one sent.
    unmailed: () => q.unmailed.all(...cutoffs()),
    notification: (id) => q.notification.get(id, ...cutoffs()),
    mailed: (id) => { q.mailed.run(id); },
    // HQ's side (gallery-admin.mjs) and the CLI: everything is the owner's to read; nothing is sent anywhere.
    /** One page of a filter, newest first: → { reports, next } (next: the cursor for the page after it, or null), or
     *  { error } for an unknown filter or a malformed cursor. limit: Infinity for every one (the CLI). */
    list: ({ filter = 'open', before = '', limit = REPORT_PAGE } = {}) => {
      const statuses = Object.hasOwn(REPORT_FILTERS, filter) ? REPORT_FILTERS[filter] : null;
      if (!statuses) return { error: `The filter is one of ${Object.keys(REPORT_FILTERS).join(', ')}.` };
      const cursor = before ? REPORT_CURSOR.exec(before) : null;
      if (before && !cursor) return { error: 'That page cursor isn’t valid.' };
      const n = limit === Infinity ? -1 : Math.max(1, Math.min(REPORT_PAGE, Math.trunc(Number(limit)) || REPORT_PAGE));
      const slots = [0, 1, 2, 3].map((i) => statuses[Math.min(i, statuses.length - 1)]);
      const at = cursor ? Number(cursor[1]) : Number.MAX_SAFE_INTEGER, id = cursor ? cursor[2] : '';
      const rows = q.page.all(...cutoffs(), ...slots, at, at, id, n < 0 ? -1 : n + 1);
      const more = n > 0 && rows.length > n, shown = more ? rows.slice(0, n) : rows, last = shown.at(-1);
      return { reports: shown.map((r) => view(r)), next: more ? `${last.created}.${last.id}` : null };
    },
    counts: () => Object.fromEntries(REPORT_STATUSES.map((s) => [s, 0]).concat(q.counts.all(...cutoffs()).map((r) => [r.status, r.n]))),
    /** The report's record with its full summary and contact, or null. */
    get: (id) => { const r = metaOf(id); return r ? view(r, true) : null; },
    /** The report as stored: its JSON text, or null. */
    text: (id) => (REPORT_ID.test(id) ? q.body.get(id, ...cutoffs())?.body ?? null : null),
    /** → { value, was } the updated record, { error } for a 400, or null when there is no such report. */
    update: (id, b, onUpdate) => tx(() => {
      const t = now();
      const r = metaOf(id, t);
      if (!r) return null;
      const status = b.status === undefined ? r.status : b.status;
      if (!REPORT_STATUSES.includes(status)) return { error: `The status is one of ${REPORT_STATUSES.join(', ')}.` };
      const note = b.note === undefined ? r.note : typeof b.note === 'string' ? lines(b.note) : null;
      if (note === null || length(note) > REPORT_NOTE_MAX) return { error: `The note is text, at most ${REPORT_NOTE_MAX} characters.` };
      // Only a change of status restarts the retention clock.
      const decided = status === r.status ? r.decided : t;
      q.update.run(status, note, t, decided, id);
      onUpdate?.(status, r.status);
      return { value: view({ ...r, status, note, updated: t, decided }, true), was: r.status };
    }),
    remove: (id, onRemove) => tx(() => {
      if (!REPORT_ID.test(id) || q.remove.run(id).changes !== 1) return false;
      onRemove?.();
      return true;
    }),
  };
}
