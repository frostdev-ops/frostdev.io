// frostdev security reviews (frostdev.io/security; docs/public-pages.md, Security reviews): the form's requests. Anyone may
// ask for a review of a mod or file by sending its name and a link to where it is published. Requests are kept in the
// gallery's database and handled in HQ (docs/hq.md, Security requests).
// The link is untrusted: nothing here fetches, opens, resolves or previews it, and HQ shows it as text. Only what the
// form asks for is kept. The visitor's network counts toward the daily limit as the gallery counts it (a keyed hash,
// the key replaced every UTC day); those counts are deleted when the day ends and are never attached to a request.
// No request is logged.
import crypto from 'node:crypto';

export const SECURITY_PATH = '/security/api/request';
// The largest request a browser sends: every field at its limit in 4-byte UTF-8 characters, as JSON with its keys, is
// under 8 KiB (the test builds it). nginx's client_max_body_size for SECURITY_PATH says the same (ops/public-site.nginx.conf).
export const SECURITY_BODY_MAX = 16 * 1024;
// Characters (code points) per field, as the form's maxlength says.
export const SECURITY_FIELDS = { name: 120, link: 500, version: 40, why: 1000, contact: 120 };
// Accepted requests per UTC day: from one network (an IPv4 address or an IPv6 /64), and from everyone together.
export const SECURITY_PER_NETWORK = 3;
export const SECURITY_PER_DAY = 50;
// Requests waiting for a decision (new or accepted) at once; above it the form says to try later.
export const SECURITY_OPEN_MAX = 500;
export const SECURITY_STATUSES = ['new', 'accepted', 'declined', 'done'];
// Counted from the request's last status change (`decided`), never from a later edit of its report or note: a declined
// request is deleted SECURITY_KEEP after the decision and a done one loses its contact details then; a done request
// itself is deleted SECURITY_DONE_KEEP after it was marked done (the published review is the lasting record).
// New and accepted requests wait for a decision; there are at most SECURITY_OPEN_MAX of them.
export const SECURITY_KEEP = 30 * 864e5;
export const SECURITY_DONE_KEEP = 365 * 864e5;
export const SECURITY_NOTE_MAX = 500;
// A hidden field people never see or fill in (the page's honeypot). A request that fills it is answered as if it were
// accepted and dropped.
export const SECURITY_HONEYPOT = 'website';
export const SECURITY_ID = /^sr_[a-z2-7]{12}$/;
// A report on this site, /security/reports/<slug> (src/data/securityReviews.json).
export const SECURITY_REPORT = /^\/security\/reports\/[a-z0-9][a-z0-9-]{0,79}$/;
// HQ's list: which statuses each filter shows, filtered in SQL, newest first, a page at a time. A page's `next` is the
// cursor for the one after it: the last request's created time and id.
export const SECURITY_FILTERS = { waiting: ['new', 'accepted'], new: ['new'], accepted: ['accepted'], declined: ['declined'], done: ['done'], all: SECURITY_STATUSES };
export const SECURITY_PAGE = 50;
export const SECURITY_CURSOR = /^(\d{1,15})\.(sr_[a-z2-7]{12})$/;

const DAY = 864e5;
const today = (t) => new Date(t).toISOString().slice(0, 10);
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const newId = () => `sr_${[...crypto.randomBytes(12)].map((b) => B32[b & 31]).join('')}`;
const length = (s) => [...s].length;
// Text a person typed: control and format characters become spaces (line breaks stay where `lines`), runs of spaces
// shrink, and the ends are trimmed.
const clean = (s, lines = false) => (lines
  ? s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ' ')).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n')
  : s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')).trim();
const EMAIL = /^[^\s@<>()[\]\\,;:"']{1,64}@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"'.]{2,}$/u;
// Discord usernames: 2 to 32 of a-z, 0-9, _ and . (case ignored); an older Name#1234 tag too.
const DISCORD = /^(?:[a-z0-9_.]{2,32}|[^@#:`\s][^@#:`]{0,30}[^@#:`\s]#\d{4})$/i;

/**
 * The form's fields, checked: { value } with only what the form asks for, or { problems } keyed by field. Unknown fields
 * are ignored; the honeypot is the caller's business.
 */
export function checkSecurityRequest(body) {
  const problems = {};
  const text = (field, { required = false, lines = false } = {}) => {
    const v = body[field];
    if (v === undefined || v === null) {
      if (required) problems[field] = 'This is required.';
      return '';
    }
    if (typeof v !== 'string') { problems[field] = 'This must be text.'; return ''; }
    const s = clean(v, lines);
    if (required && !s) problems[field] = 'This is required.';
    else if (length(s) > SECURITY_FIELDS[field]) problems[field] = `At most ${SECURITY_FIELDS[field]} characters.`;
    return s;
  };
  const name = text('name', { required: true });
  const rawLink = text('link', { required: true });
  const version = text('version');
  const why = text('why', { lines: true });
  let link = '';
  if (rawLink && !problems.link) {
    let url = null;
    try { url = new URL(rawLink); } catch { /* not a URL */ }
    if (!url || !/^https?:$/.test(url.protocol) || !url.hostname || /\s/.test(rawLink)) problems.link = 'Give the address of the download page, starting with https:// or http://.';
    else if (url.username || url.password) problems.link = 'Leave out any user name or password in the address.';
    else if (length(url.href) > SECURITY_FIELDS.link) problems.link = `At most ${SECURITY_FIELDS.link} characters.`;
    // the normalized address: an international domain name is shown as its punycode, which reveals look-alike names
    else link = url.href;
  }
  let kind = body.contactKind;
  if (kind === undefined || kind === null) kind = '';
  let contact = text('contact');
  if (!['', 'discord', 'email'].includes(kind)) problems.contact = 'Choose Discord or email, or leave it empty.';
  else if (!kind && contact) problems.contact = 'Say whether this is a Discord name or an email address.';
  else if (kind && !contact && !problems.contact) problems.contact = kind === 'email' ? 'Give your email address, or choose no contact.' : 'Give your Discord name, or choose no contact.';
  else if (kind === 'discord' && contact && !problems.contact) {
    contact = contact.replace(/^@/, '');
    if (!DISCORD.test(contact)) problems.contact = 'That isn’t a Discord username (2 to 32 letters, numbers, _ or .).';
  } else if (kind === 'email' && contact && !problems.contact && !EMAIL.test(contact)) problems.contact = 'That isn’t an email address.';
  if (Object.keys(problems).length) return { problems };
  return { value: { name, link, version, why, contactKind: kind, contact } };
}

/** The visitor filled the hidden field: anything but empty or missing. */
export const trapped = (body) => body[SECURITY_HONEYPOT] !== undefined && body[SECURITY_HONEYPOT] !== '';

/**
 * The requests' store and the form's endpoint. db: the gallery's DatabaseSync (its quota table holds the daily counts);
 * clientKey(req): the visitor's network as a keyed hash under today's key.
 */
export function securityRequests({ db, now = () => Date.now(), clientKey }) {
  db.exec(`CREATE TABLE IF NOT EXISTS security_requests (id TEXT PRIMARY KEY, created INTEGER NOT NULL, name TEXT NOT NULL,
      link TEXT NOT NULL, version TEXT NOT NULL DEFAULT '', why TEXT NOT NULL DEFAULT '', contact_kind TEXT NOT NULL DEFAULT '',
      contact TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', report TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL, decided INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS security_requests_list ON security_requests (status, created, id);
    CREATE INDEX IF NOT EXISTS security_requests_decided ON security_requests (status, decided);
    CREATE TABLE IF NOT EXISTS quota (kind TEXT NOT NULL, key TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (kind, key, day));`);
  const q = Object.fromEntries(Object.entries({
    used: 'SELECT n FROM quota WHERE kind = ? AND key = ? AND day = ?',
    take: 'INSERT INTO quota (kind, key, day, n) VALUES (?, ?, ?, 1) ON CONFLICT (kind, key, day) DO UPDATE SET n = n + 1',
    open: "SELECT COUNT(*) n FROM security_requests WHERE status IN ('new', 'accepted')",
    insert: `INSERT INTO security_requests (id, created, name, link, version, why, contact_kind, contact, status, updated, decided)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`,
    byId: 'SELECT * FROM security_requests WHERE id = ?',
    // four status slots (a filter's statuses, repeated to fill them); the cursor is created and id of the last one shown
    page: `SELECT * FROM security_requests WHERE status IN (?, ?, ?, ?) AND (created < ? OR (created = ? AND id < ?))
      ORDER BY created DESC, id DESC LIMIT ?`,
    counts: 'SELECT status, COUNT(*) n FROM security_requests GROUP BY status',
    update: 'UPDATE security_requests SET status = ?, report = ?, note = ?, updated = ?, decided = ? WHERE id = ?',
    remove: 'DELETE FROM security_requests WHERE id = ?',
    oldCounts: "DELETE FROM quota WHERE kind IN ('security', 'security-all') AND day < ?",
    oldDeclined: "DELETE FROM security_requests WHERE status = 'declined' AND decided <= ?",
    oldContacts: "UPDATE security_requests SET contact_kind = '', contact = '' WHERE status = 'done' AND contact != '' AND decided <= ?",
    oldDone: "DELETE FROM security_requests WHERE status = 'done' AND decided <= ?",
  }).map(([k, sql]) => [k, db.prepare(sql)]));
  const tx = (fn) => { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const view = (r) => ({ id: r.id, created: r.created, updated: r.updated, decided: r.decided, name: r.name, link: r.link, version: r.version, why: r.why,
    contactKind: r.contact_kind, contact: r.contact, status: r.status, report: r.report, note: r.note });
  const untilTomorrow = (t) => String(Math.max(60, Math.ceil((Date.parse(today(t)) + DAY - t) / 1000)));

  /** POST /security/api/request. send(res, status, body, headers) and readJson(req, max) are the gallery's. */
  const handle = async (req, res, { readJson, send, siteOrigin }) => {
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only.' }, { allow: 'POST' });
    // Only the page on frostdev.io may post: its Origin and a JSON body, and no CORS headers ever.
    if (req.headers.origin !== siteOrigin) return send(res, 403, { error: 'Requests come from frostdev.io/security only.' });
    const body = await readJson(req, SECURITY_BODY_MAX);
    // the same answer as an accepted request, so the hidden field tells a program nothing
    if (trapped(body)) return send(res, 201, { ok: true, ref: newId() });
    const checked = checkSecurityRequest(body);
    if (checked.problems) return send(res, 422, { error: 'Fix these first; nothing was sent.', problems: checked.problems });
    const t = now(), day = today(t), key = clientKey(req), v = checked.value;
    const result = tx(() => {
      if ((q.used.get('security', key, day)?.n || 0) >= SECURITY_PER_NETWORK) return { status: 429, error: `You can send ${SECURITY_PER_NETWORK} requests a day. Try again tomorrow (UTC).` };
      if ((q.used.get('security-all', '', day)?.n || 0) >= SECURITY_PER_DAY) return { status: 429, error: 'We’ve had a lot of requests today. Try again tomorrow (UTC).' };
      if (q.open.get().n >= SECURITY_OPEN_MAX) return { status: 503, error: 'The request list is full right now. Try again in a few days.' };
      q.take.run('security', key, day);
      q.take.run('security-all', '', day);
      const id = newId();
      q.insert.run(id, t, v.name, v.link, v.version, v.why, v.contactKind, v.contact, t, t);
      return { id };
    });
    if (result.error) return send(res, result.status, { error: result.error }, result.status === 429 ? { 'retry-after': untilTomorrow(t) } : {});
    return send(res, 201, { ok: true, ref: result.id });
  };

  return {
    handle,
    limits: { perNetwork: SECURITY_PER_NETWORK, perDay: SECURITY_PER_DAY, open: SECURITY_OPEN_MAX },
    /** Housekeeping, with the gallery's (hourly): past days' counts, then what has been decided long enough ago. */
    sweep: () => {
      const t = now();
      q.oldCounts.run(today(t));
      q.oldDeclined.run(t - SECURITY_KEEP);
      q.oldContacts.run(t - SECURITY_KEEP);
      q.oldDone.run(t - SECURITY_DONE_KEEP);
    },
    // HQ's side (gallery-admin.mjs): everything is the owner's to read; nothing is sent anywhere.
    /** One page of a filter, newest first: → { requests, next } (next: the cursor for the page after it, or null),
     *  or { error } for an unknown filter or a malformed cursor. */
    list: ({ filter = 'waiting', before = '', limit = SECURITY_PAGE } = {}) => {
      const statuses = Object.hasOwn(SECURITY_FILTERS, filter) ? SECURITY_FILTERS[filter] : null;
      if (!statuses) return { error: `The filter is one of ${Object.keys(SECURITY_FILTERS).join(', ')}.` };
      const cursor = before ? SECURITY_CURSOR.exec(before) : null;
      if (before && !cursor) return { error: 'That page cursor isn’t valid.' };
      const n = Math.max(1, Math.min(SECURITY_PAGE, Math.trunc(Number(limit)) || SECURITY_PAGE));
      const slots = [0, 1, 2, 3].map((i) => statuses[Math.min(i, statuses.length - 1)]);
      const at = cursor ? Number(cursor[1]) : Number.MAX_SAFE_INTEGER, id = cursor ? cursor[2] : '';
      const rows = q.page.all(...slots, at, at, id, n + 1);
      const more = rows.length > n, shown = rows.slice(0, n), last = shown.at(-1);
      return { requests: shown.map(view), next: more ? `${last.created}.${last.id}` : null };
    },
    counts: () => Object.fromEntries(SECURITY_STATUSES.map((s) => [s, 0]).concat(q.counts.all().map((r) => [r.status, r.n]))),
    get: (id) => { const r = SECURITY_ID.test(id) ? q.byId.get(id) : null; return r ? view(r) : null; },
    /** → { value } the updated request, { error } for a 400, or null when there is no such request. */
    update: (id, b) => {
      const r = SECURITY_ID.test(id) ? q.byId.get(id) : null;
      if (!r) return null;
      const status = b.status === undefined ? r.status : b.status;
      if (!SECURITY_STATUSES.includes(status)) return { error: `The status is one of ${SECURITY_STATUSES.join(', ')}.` };
      const report = b.report === undefined ? r.report : typeof b.report === 'string' ? b.report.trim() : null;
      if (report === null || (report && !SECURITY_REPORT.test(report))) return { error: 'The report is a page on this site: /security/reports/<slug>, or empty.' };
      const note = b.note === undefined ? r.note : typeof b.note === 'string' ? clean(b.note, true) : null;
      if (note === null || length(note) > SECURITY_NOTE_MAX) return { error: `The note is text, at most ${SECURITY_NOTE_MAX} characters.` };
      const t = now();
      // only a change of status restarts the retention clock; editing the report or note does not
      q.update.run(status, report, note, t, status === r.status ? r.decided : t, id);
      return { value: view(q.byId.get(id)), was: r.status };
    },
    remove: (id) => SECURITY_ID.test(id) && q.remove.run(id).changes === 1,
  };
}
