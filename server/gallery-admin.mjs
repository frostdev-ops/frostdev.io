// The private dashboard, frostdev HQ (/hq, docs/hq.md): the gallery's moderation plus Kiln's, Glaze's and the site's
// numbers, behind Google or optional GitHub sign-in. Google tokens are accepted only from the server's direct TLS token exchange, never
// from a browser. Google documents this channel as authenticating the ID token without a second JWT signature check:
// https://developers.google.com/identity/openid-connect/openid-connect#exchangecode
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { runnerService } from './hq-runner.mjs';
import { kilnStatusService } from './kiln-status.mjs';
import { requestList } from './requests.mjs';
import { CARD_ID, DECISIONS, NOTE_MAX, cleanNote, requestDecisions } from './request-decisions.mjs';
import { allows, githubIdentity, hqAccess, memberStats, OWNER, sectionFor, sectionsOf, shellFor } from './hq-access.mjs';

const ROOT = '/hq';
// A path no HQ route matches (a NUL can't arrive in a request's path): where a non-owner admin's request for the owner's
// section goes, so it is answered as a route that doesn't exist is.
const NO_ROUTE = '/\u0000';
// Where the dashboard was before HQ. Its addresses (bookmarks, review emails already sent) are sent on to HQ.
const LEGACY = '/glaze/admin';
// The redirect URI registered with Google for this OAuth client. It stays where it was when the dashboard moved to /hq,
// so the move needed no change in Google Cloud; moving it means adding the new URI to the client there first.
const CALLBACK = `${LEGACY}/callback`;
const SESSION = '__Secure-fd_hq';
const FLOW = '__Secure-fd_hq_flow';
const GITHUB_CALLBACK = `${ROOT}/auth/github/callback`;
// Fixed registration and destination: never derived from Host, callback query or a caller-supplied return URL.
const GITHUB_REDIRECT = 'https://frostdev.io/hq/auth/github/callback';
// RFC 9207 issuer identifier advertised by GitHub OAuth discovery.
const GITHUB_ISSUER = 'https://github.com/login/oauth';
const GITHUB_FLOW = '__Secure-fd_hq_github_flow';
const HOURS12 = 12 * 3600e3;
const MINUTES10 = 10 * 60e3;
// Decisions on Kiln's request list (and undos) one account may send per 10 minutes.
const DECISIONS_PER_10_MINUTES = 120;
const DAY = 86400e3;
const random = () => crypto.randomBytes(32).toString('base64url');
const hash = (v) => crypto.createHash('sha256').update(v).digest('base64url');
const cookie = (name, value, seconds, at = ROOT) => `${name}=${value}; Path=${at}; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
const cookieOf = (req, name) => {
  const values = String(req.headers.cookie || '').split(';').map((p) => p.trim()).filter((p) => p.startsWith(`${name}=`));
  const value = values.length === 1 ? values[0].slice(name.length + 1) : '';
  return /^[\w-]{43}$/.test(value) ? value : '';
};
// img-src allows the site's own brand pictures (/projects/...), which nginx serves from the same origin.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self' https://accounts.google.com https://github.com; frame-ancestors 'none'; object-src 'none'";
const plain = 'text/plain; charset=utf-8';
const mediaTypes = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm' };
// The numbers stats/collect.mjs writes (docs/hq.md), read from STATS_DIR, which the container mounts read-only.
const STATS = new Set(['kiln', 'active', 'site', 'public', 'status']);
const ASSETS = {
  '': ['index.html', 'text/html; charset=utf-8'], '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/versus.js': ['versus.js', 'text/javascript; charset=utf-8'], '/charts.js': ['charts.js', 'text/javascript; charset=utf-8'],
  '/gallery.js': ['gallery.js', 'text/javascript; charset=utf-8'], '/crucible.js': ['crucible.js', 'text/javascript; charset=utf-8'], '/viewer.js': ['viewer.js', 'text/javascript; charset=utf-8'],
  '/security.js': ['security.js', 'text/javascript; charset=utf-8'], '/requests.js': ['requests.js', 'text/javascript; charset=utf-8'], '/reports.js': ['reports.js', 'text/javascript; charset=utf-8'],
  '/runner.js': ['runner.js', 'text/javascript; charset=utf-8'], '/notices.js': ['notices.js', 'text/javascript; charset=utf-8'],
  '/kiln-ai.js': ['kiln-ai.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
};
// No secret, and the sign-in page needs them before there is a session.
const PUBLIC_ASSETS = new Set(['/style.css', '/frostdev-icon.webp']);
const FILTER_HASH = '(?:/(?:pending|review|published|declined|removed|all))?';
const RETURN_HASHES = [
  /^#(?:overview|kiln|active|kiln\/crucible|crucible|requests|runner|notices|glaze|site|security|activity)$/,
  new RegExp(`^#(?:glaze/)?looks${FILTER_HASH}(?:/c-[0-9a-f]{10})?$`),
  new RegExp(`^#(?:glaze/)?mods${FILTER_HASH}(?:/[a-z2-7]{16}/[\\w-]{43})?$`),
  /^#glaze\/reports(?:\/(?:open|new|investigating|fixed|closed|all)(?:\/gr_[a-z2-7]{12})?)?$/,
];
const LOGIN_SCRIPT = `document.querySelectorAll('form').forEach((form) => form.addEventListener('submit', (event) => {
  if (location.hash) event.currentTarget.action = event.currentTarget.action.split('?')[0] + '?' + new URLSearchParams({ returnTo: location.hash });
}));`;

// The sign-in page only offers the optional provider when both credentials are configured.
const loginPage = (github) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta name="robots" content="noindex, nofollow"><title>Sign in · frostdev HQ</title><link rel="stylesheet" href="${ROOT}/style.css"><script src="${ROOT}/login.js" defer></script></head>
<body class="login">
  <div class="ground" aria-hidden="true"></div>
  <a class="skip" href="#sign-in">Skip to sign in</a>
  <main class="login-main" id="sign-in">
    <div class="login-card">
      <div class="brand big"><img src="${ROOT}/frostdev-icon.webp" width="56" height="56" alt=""><span class="wordmark">frostdev</span><span class="hq">HQ</span></div>
      <p class="eyebrow">Kiln · Glaze · frostdev.io</p>
      <h1>Everything behind the site, in one place.</h1>
      <p class="lead">Downloads and numbers for Kiln and Glaze, the site's page views, and the gallery's review queue.</p>
      <form method="post" action="${ROOT}/login"><button type="submit">Sign in with Google <span aria-hidden="true">→</span></button></form>
      ${github ? `<form method="post" action="${ROOT}/auth/github/login"><button type="submit">Sign in with GitHub <span aria-hidden="true">→</span></button></form>` : ''}
      <p class="login-note">Only approved ${github ? 'accounts' : 'Google accounts'} can sign in.</p>
    </div>
  </main>
  <footer class="login-foot"><a href="/">frostdev.io</a><span>Work · Play · Create</span></footer>
</body></html>`;

// Crucible (Kiln's modpacks, frostdev.io/kiln/crucible) is moderated from HQ through its local admin API (docs/hq.md,
// Crucible). Only these routes and methods pass, with their ids checked as Crucible checks them, a query rebuilt from
// known parameters and a body rebuilt from known fields. Crucible refuses any request carrying X-Real-IP or
// X-Forwarded-For, and gets neither, nor HQ's cookie: only its admin secret.
export const CRUCIBLE_ROUTES = [
  { method: 'GET', path: /^\/reports$/, query: { state: /^(?:open|closed)$/ } },
  { method: 'POST', path: /^\/reports\/(rpt_[a-z2-7]{26})\/close$/, body: 'close', audit: 'closed report' },
  { method: 'GET', path: /^\/packs$/, query: { visibility: /^(?:public|link|removed|deleted)$/, hidden: /^1$/ } },
  { method: 'POST', path: /^\/packs\/([A-Za-z0-9_-]{3,64})\/takedown$/, body: 'takedown', audit: 'took down pack' },
  { method: 'POST', path: /^\/versions\/(pv_[a-z2-7]{26})\/takedown$/, body: 'takedown', audit: 'took down version' },
  { method: 'POST', path: /^\/packs\/([A-Za-z0-9_-]{3,64})\/hide$/, audit: 'hid pack' },
  { method: 'POST', path: /^\/packs\/([A-Za-z0-9_-]{3,64})\/restore$/, audit: 'restored pack' },
  { method: 'POST', path: /^\/comments\/([A-Za-z0-9_]{3,64})\/remove$/, audit: 'removed comment' },
  { method: 'POST', path: /^\/comments\/([A-Za-z0-9_]{3,64})\/restore$/, audit: 'restored comment' },
  { method: 'GET', path: /^\/blocklist$/ },
  { method: 'POST', path: /^\/blocklist$/, body: 'block', audit: 'blocked file' },
  { method: 'DELETE', path: /^\/blocklist\/([0-9a-f]{64})$/, audit: 'unblocked file' },
  { method: 'GET', path: /^\/bans$/ },
  { method: 'POST', path: /^\/bans$/, body: 'ban', audit: 'banned account' },
  { method: 'DELETE', path: /^\/bans\/(\d{17,20})$/, audit: 'unbanned account' },
  { method: 'DELETE', path: /^\/users\/(\d{17,20})$/, audit: 'deleted the data of account' },
  { method: 'GET', path: /^\/stats$/ },
];
const CRUCIBLE_MAX = 8 << 20;
// Words a person typed for a reason: no control or format characters, trimmed, at most `max` characters.
const words = (v, max) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim() : null)?.slice(0, max) ?? null;
/** The body Crucible gets for a route, rebuilt from known fields, or { error } for a 400. */
export function crucibleBody(kind, b) {
  if (kind === 'close') {
    const outcome = b.outcome === undefined ? 'closed' : words(b.outcome, 200);
    return outcome ? { body: { outcome } } : { error: 'The outcome must be text.' };
  }
  if (kind === 'takedown') {
    const reason = words(b.reason, 500);
    if (!reason) return { error: 'Give a reason; the creator is told.' };
    if (b.blockAll !== undefined && typeof b.blockAll !== 'boolean') return { error: 'blockAll is true or false.' };
    return { body: { reason, blockAll: b.blockAll === true }, reason };
  }
  if (kind === 'block') {
    if (typeof b.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(b.sha256)) return { error: 'A sha256 is 64 lowercase hex characters.' };
    const reason = words(b.reason, 500);
    if (!reason) return { error: 'Give a reason for blocking the file.' };
    return { body: { sha256: b.sha256, reason }, id: b.sha256, reason };
  }
  if (kind === 'ban') {
    if (typeof b.userId !== 'string' || !/^\d{17,20}$/.test(b.userId)) return { error: 'A Discord id is 17 to 20 digits.' };
    const reason = b.reason === undefined ? '' : words(b.reason, 300);
    if (reason === null) return { error: 'The reason must be text.' };
    return { body: { userId: b.userId, reason }, id: b.userId, reason };
  }
  return { body: {} };
}

// Byte signatures, never a submitter's extension or MIME. Active formats (including SVG and Lottie) stay text.
export function adminFileType(bytes) {
  const b = Buffer.from(bytes);
  if (b.length >= 24 && b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) && b.toString('ascii', 12, 16) === 'IHDR') return 'image/png';
  if (b.length >= 4 && b[0] === 255 && b[1] === 216 && b[2] === 255) return 'image/jpeg';
  if (b.length >= 13 && /^GIF8[79]a$/.test(b.toString('ascii', 0, 6))) return 'image/gif';
  if (b.length >= 20 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' && b.readUInt32LE(4) === b.length - 8) return 'image/webp';
  if (b.length >= 24 && b.toString('ascii', 4, 8) === 'ftyp' && b.readUInt32BE(0) >= 16 && b.readUInt32BE(0) <= b.length) {
    const brands = b.toString('ascii', 8, b.readUInt32BE(0));
    if (/avif|avis/.test(brands)) return 'image/avif';
    if (/isom|iso[2-9]|mp4[12]|avc1|M4V |dash/.test(brands)) return 'video/mp4';
  }
  if (b.length >= 16 && b.subarray(0, 4).equals(Buffer.from('1a45dfa3', 'hex')) && b.subarray(4, 4096).includes(Buffer.from('webm'))) return 'video/webm';
  return plain;
}

export function galleryAdmin({ db, siteOrigin, now, clientKey, readJson, decide, decideMod, readMod, readLookMedia, permissionWords, live = () => new Map(),
  limits, blocklist, googleClientId, googleClientSecret, adminEmails, hqMembers = '', googleFetch = fetch, statsDir = '', reviewsPerDay = 0, modReviewsPerDay = 0,
  githubClientId = '', githubClientSecret = '', githubFetch = fetch, adminGithubAlias = '',
  mailOn = false, curated = () => 0, publicModCount = () => 0,
  crucibleAdminUrl = '', crucibleAdminSecret = '', crucibleFetch = fetch, security = null, reports = null, warn, runnerConfig, runnerFetch,
  kilnStatusDir = '', hqOwners = '', kilnAi = null }) {
  const crucibleBase = String(crucibleAdminUrl || 'http://127.0.0.1:8792/admin').replace(/\/+$/, '');
  // Who may sign in and see what (hq-access.mjs): looked up from the configuration on every request, never kept in a session.
  const access = hqAccess({ admins: adminEmails, members: hqMembers, adminGithubAlias, owners: hqOwners, ...(warn && { warn }) });
  const githubOn = !!(githubClientId && githubClientSecret);
  const providers = {
    google: { cookie: FLOW, callback: CALLBACK, redirect: `${siteOrigin}${CALLBACK}`, clientId: googleClientId },
    github: { cookie: GITHUB_FLOW, callback: GITHUB_CALLBACK, redirect: GITHUB_REDIRECT, clientId: githubClientId },
  };
  db.exec(`CREATE TABLE IF NOT EXISTS admin_sessions (token TEXT PRIMARY KEY, email TEXT NOT NULL, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_flows (state TEXT PRIMARY KEY, browser TEXT NOT NULL, verifier TEXT NOT NULL, nonce TEXT NOT NULL, expires INTEGER NOT NULL,
      return_hash TEXT NOT NULL DEFAULT '', previous_session TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS admin_login_limits (network TEXT PRIMARY KEY, started INTEGER NOT NULL, n INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS admin_audit (seq INTEGER PRIMARY KEY, email TEXT NOT NULL, action TEXT NOT NULL, kind TEXT NOT NULL,
      id TEXT NOT NULL, hash TEXT NOT NULL, at INTEGER NOT NULL, reason TEXT NOT NULL);`);
  const sql = (s) => db.prepare(s);
  // Legacy rows deliberately have no alias provenance: their account key is never remapped. Keep Google/member
  // sessions working, but only a fresh provider exchange can create a linked session with a fixed destination.
  const sessionColumns = new Set(sql('PRAGMA table_info(admin_sessions)').all().map(({ name }) => name));
  for (const column of ['auth_provider', 'auth_identity']) {
    if (!sessionColumns.has(column)) db.exec(`ALTER TABLE admin_sessions ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  }
  db.exec("UPDATE admin_audit SET reason = '' WHERE kind = 'glaze-report' AND reason != ''");
  // Kiln's request list (requests.mjs): synced from the owner's PC into STATS_DIR/requests/, parsed here, signed-in only
  const requests = requestList(statsDir);
  // the owner's decisions on it, waiting here until the PC writes them into the file (request-decisions.mjs)
  const decisions = requestDecisions({ db, now });
  const decisionTimes = new Map();
  const decisionAllowed = (email) => {
    const recent = (decisionTimes.get(email) || []).filter((t) => t > now() - MINUTES10);
    decisionTimes.set(email, recent);
    if (recent.length >= DECISIONS_PER_10_MINUTES) return false;
    recent.push(now());
    return true;
  };
  /** The list with each card's decision made in HQ and not yet in the file (or that the PC couldn't write), and the
   * decisions whose card is no longer in the list. */
  const withDecisions = (list, session) => {
    const shown = decisions.shown(), ids = new Set();
    // a member sees who decided only when it was them; another account's email is that person's own
    const byWhom = (d) => (session.who.role === 'admin' || d.by === session.email ? d : { ...d, by: '' });
    const entries = list.entries.map((e) => {
      ids.add(e.id);
      const d = shown.get(e.id);
      if (!d) return e;
      const { title, ...decision } = byWhom(d);
      return { ...e, decision };
    });
    const unplaced = [...shown].filter(([card]) => !ids.has(card)).map(([card, d]) => ({ card, ...byWhom(d) }));
    return { ...list, entries, unplaced };
  };
  const flowColumns = new Set(sql('PRAGMA table_info(admin_flows)').all().map(({ name }) => name));
  for (const column of ['return_hash', 'previous_session']) {
    if (!flowColumns.has(column)) db.exec(`ALTER TABLE admin_flows ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  }
  // Already pending flows belong to Google. Keep its callback and in-flight sign-ins working across an upgrade.
  if (!flowColumns.has('provider')) db.exec("ALTER TABLE admin_flows ADD COLUMN provider TEXT NOT NULL DEFAULT 'google'");
  const sweep = () => {
    sql('DELETE FROM admin_sessions WHERE expires <= ?').run(now());
    sql('DELETE FROM admin_flows WHERE expires <= ?').run(now());
    sql('DELETE FROM admin_login_limits WHERE started <= ?').run(now() - 3600e3);
  };
  const audit = (email, action, kind, id, bundleHash, reason) => sql('INSERT INTO admin_audit (email, action, kind, id, hash, at, reason) VALUES (?, ?, ?, ?, ?, ?, ?)').run(email, action, kind, id, bundleHash, now(), reason);
  const githubAliasValid = (actor, email) => access.githubAlias(actor) === email;
  const runner = runnerService({ db, now, config: runnerConfig, fetcher: runnerFetch, members: hqMembers, githubAliasValid });
  const kilnStatus = kilnStatusService({ dir: kilnStatusDir, now });
  const reply = (res, status, body, type = 'application/json; charset=utf-8', headers = {}) => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      // same-origin, not no-referrer: under no-referrer browsers send `Origin: null` on every POST (forms and same-origin
      // fetch alike), which the Origin checks below refuse.
      'content-security-policy': CSP, 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', ...headers });
    // a string under a JSON type is JSON already (a statistics file)
    res.end(type.startsWith('application/json') && typeof body !== 'string' ? JSON.stringify(body) : body);
  };
  const redirect = (res, to, headers = {}) => reply(res, 303, '', plain, { location: to, ...headers });
  const refuse = (res) => reply(res, 403, { error: 'Sign-in refused.' });
  const getSession = (req) => {
    const token = cookieOf(req, SESSION);
    const s = token && sql('SELECT * FROM admin_sessions WHERE token = ? AND expires > ?').get(hash(token), now());
    if (s?.auth_provider === 'github') {
      // A linked session retains both identities. Unlinking/repointing, admin removal or a member collision must
      // refuse it, never turn it into a different admin or fall back to a member grant on either account.
      if (s.email !== s.auth_identity && !githubAliasValid(s.auth_identity, s.email)) return null;
      if (!/^github:[1-9][0-9]*$/.test(s.auth_identity)) return null;
    } else if (s?.auth_provider === 'google') {
      if (s.email !== s.auth_identity || s.auth_identity.startsWith('github:')) return null;
    } else if (s && (s.auth_provider || s.auth_identity)) return null;
    // Ordinary/legacy sessions look up only their stored account, not an alias newly added to the configuration.
    const who = s && access.lookup(s.email);
    return who ? { ...s, who } : null;
  };
  const lookView = (r) => ({ id: r.id, name: r.name, credit: r.credit, status: r.status, created: r.created, decided: r.decided,
    reason: r.reason, decision: JSON.parse(r.decision), code: r.code, tags: JSON.parse(r.tags), described: JSON.parse(r.described),
    media: r.media ? `${ROOT}/files/looks/${r.id}` : null });
  const modView = (r) => ({ id: r.id, hash: r.hash, name: r.name, credit: r.credit, version: r.version, key: r.key,
    status: r.status, created: r.created, decided: r.decided, reason: r.reason, decision: JSON.parse(r.decision),
    summary: JSON.parse(r.summary), permissions: JSON.parse(r.permissions).map((p) => ({ ...p, ...permissionWords(p.id) })) });
  const fileReply = (req, res, bytes, name, { text = false, download = false } = {}) => {
    const type = adminFileType(bytes);
    const ext = name.split('.').pop().toLowerCase();
    if (!download && mediaTypes[ext] && type !== mediaTypes[ext]) return reply(res, 415, { error: 'The file bytes do not match its media type.' });
    // Binary formats outside the allowlist are download-only; even HTML and SVG are inert plain text.
    let utf8 = null;
    try { utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* binary */ }
    const binary = utf8 === null || /\x00/.test(utf8);
    const attachment = download || (type === plain && binary);
    let body = attachment ? bytes : text || type === plain ? utf8 || '' : bytes;
    const mime = attachment ? 'application/octet-stream' : text ? plain : type;
    const headers = { 'content-security-policy': "default-src 'none'; sandbox", 'content-disposition': attachment ? 'attachment; filename="gallery-file"' : 'inline' };
    let status = 200;
    if (mime.startsWith('video/')) {
      headers['accept-ranges'] = 'bytes';
      // Ignore multipart/invalid ranges and If-Range without a matching validator; always sniff the whole file first.
      const range = req.headers['if-range'] === undefined && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(bytes.length - 1, Number(range[2])) : bytes.length - 1;
        if (!Number.isSafeInteger(start) || start > end) return reply(res, 416, '', mime,
          { ...headers, 'content-range': `bytes */${bytes.length}`, 'content-length': 0 });
        body = bytes.subarray(start, end + 1);
        status = 206;
        headers['content-range'] = `bytes ${start}-${end}/${bytes.length}`;
      }
    }
    reply(res, status, body, mime, { ...headers, 'content-length': Buffer.byteLength(body) });
  };

  // Glaze's gallery in numbers, from its own records: what is in it, what came in over the last 30 days and how it went,
  // what the reviews cost and how much of today's review allowance is used. Nothing about visitors: the gallery keeps
  // nothing about them (docs/looks-gallery.md, Privacy). Declined submissions are deleted after 30 days.
  const glazeNumbers = () => {
    const today = new Date(now()).toISOString().slice(0, 10);
    const since = Date.parse(today) - 29 * DAY;
    const firstDay = new Date(since).toISOString().slice(0, 10);
    const counts = (table) => Object.fromEntries(sql(`SELECT status, COUNT(*) n FROM ${table} GROUP BY status`).all().map((r) => [r.status, r.n]));
    const parse = (text) => { try { return JSON.parse(text) || {}; } catch { return {}; } };
    const costOf = (d) => [d.first?.cost, d.escalation?.cost, d.review?.cost].reduce((sum, c) => sum + (typeof c === 'number' && c > 0 ? c : 0), 0);
    const days = {};
    const count = (day, kind, status) => { const b = (days[day] ||= { looks: {}, mods: {} })[kind]; b[status] = (b[status] || 0) + 1; };
    let spent = 0;
    for (const r of sql('SELECT status, created, decision FROM looks WHERE created >= ?').all(firstDay)) {
      count(r.created.slice(0, 10), 'looks', r.status);
      spent += costOf(parse(r.decision));
    }
    // a Look the review declined is kept only here, by day
    for (const r of sql('SELECT day, decision FROM rejected WHERE day >= ?').all(firstDay)) {
      count(r.day, 'looks', 'declined');
      spent += costOf(parse(r.decision));
    }
    for (const r of sql('SELECT status, created, decision FROM mods WHERE created >= ?').all(since)) {
      count(new Date(r.created).toISOString().slice(0, 10), 'mods', r.status);
      spent += costOf(parse(r.decision));
    }
    const used = (kind) => sql('SELECT n FROM quota WHERE kind = ? AND key = ? AND day = ?').get(kind, '', today)?.n || 0;
    return {
      looks: counts('looks'), mods: counts('mods'), modsLive: publicModCount(), curated: curated(),
      days, spent30: Math.round(spent * 1e4) / 1e4, mail: !!mailOn, limits: !!limits,
      reviewsToday: { looks: used('all'), looksLimit: reviewsPerDay || null, mods: used('mod-all'), modsLimit: modReviewsPerDay || null },
    };
  };

  // Only direct, non-redirecting TLS provider exchanges authenticate an identity. OAuth material stays in this call.
  const exchangeIdentity = async (provider, flow, code) => {
    const p = providers[provider];
    const response = await (provider === 'google' ? googleFetch : githubFetch)(provider === 'google'
      ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10e3),
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ code, client_id: p.clientId, client_secret: provider === 'google' ? googleClientSecret : githubClientSecret,
        redirect_uri: p.redirect, grant_type: 'authorization_code', code_verifier: flow.verifier }),
    });
    if (!response.ok) return '';
    const data = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.hasOwn(data, 'error')) return '';
    if (provider === 'github') {
      const token = data.access_token;
      // This app needs no scopes. Reject unexpected permissions as well as malformed bearer credentials.
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{20,255}$/.test(token)
        || typeof data.token_type !== 'string' || data.token_type.toLowerCase() !== 'bearer' || data.scope !== '') return '';
      const user = await githubFetch('https://api.github.com/user', { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(10e3),
        headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'hq-oauth', 'x-github-api-version': '2022-11-28' } });
      if (!user.ok) return '';
      const profile = await user.json();
      // Ignore login, name and email entirely. Only this authenticated numeric id may match the operator's explicit alias.
      return profile && typeof profile === 'object' && !Array.isArray(profile) ? githubIdentity(profile.id) : '';
    }
    const token = data.id_token;
    if (typeof token !== 'string' || token.length > 16384 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return '';
    const [header, payload] = token.split('.').slice(0, 2).map((s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8')));
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (header.alg !== 'RS256' || !['https://accounts.google.com', 'accounts.google.com'].includes(payload.iss) || payload.aud !== googleClientId
      || (payload.azp !== undefined && payload.azp !== googleClientId) || !Number.isFinite(payload.exp) || payload.exp * 1000 <= now()
      || !Number.isFinite(payload.iat) || payload.iat * 1000 > now() + 60e3 || typeof payload.sub !== 'string' || !payload.sub
      || payload.nonce !== flow.nonce || payload.email_verified !== true || !email.includes('@') || email.startsWith('github:')) return '';
    return email;
  };
  const callback = async (req, res, url, provider) => {
    const p = providers[provider], cleared = cookie(p.cookie, '', 0, p.callback);
    res.setHeader('set-cookie', cleared);
    const headers = { 'referrer-policy': 'no-referrer' };
    const denied = () => reply(res, 403, { error: 'Sign-in refused.' }, undefined, headers);
    const state = url.searchParams.get('state') || '', browser = cookieOf(req, p.cookie), code = url.searchParams.get('code');
    if (req.method !== 'GET' || !/^[\w-]{43}$/.test(state) || !browser) return denied();
    // Consume before any await, including failed exchanges and parallel replays; another provider cannot use this flow.
    const flow = sql('DELETE FROM admin_flows WHERE state = ? AND browser = ? AND provider = ? AND expires > ? RETURNING *')
      .get(hash(state), hash(browser), provider, now());
    const fields = provider === 'github' ? ['state', 'code', 'iss', 'error', 'error_description', 'error_uri']
      : ['state', 'code', 'scope', 'authuser', 'prompt', 'hd', 'iss', 'error', 'error_description', 'error_uri'];
    const iss = url.searchParams.get('iss');
    if (!flow || typeof code !== 'string' || !/^[\x21-\x7e]{1,4096}$/.test(code) || url.searchParams.has('error')
      || (provider === 'github' && iss !== null && iss !== GITHUB_ISSUER)
      || [...url.searchParams.keys()].some((key) => !fields.includes(key) || url.searchParams.getAll(key).length !== 1)) return denied();
    try {
      const actor = await exchangeIdentity(provider, flow, code);
      if (!actor) return denied();
      const email = (provider === 'github' && access.githubAlias(actor)) || actor;
      if (!access.lookup(email)) return denied();
      const session = random(), csrf = random();
      // email remains the canonical HQ account for /me, auditing and runner ownership; provenance is not a role.
      sql('INSERT INTO admin_sessions (token, email, csrf, expires, auth_provider, auth_identity) VALUES (?, ?, ?, ?, ?, ?)')
        .run(hash(session), email, csrf, now() + HOURS12, provider, actor);
      if (flow.previous_session) sql('DELETE FROM admin_sessions WHERE token = ?').run(flow.previous_session);
      return redirect(res, `${ROOT}${flow.return_hash}`, { ...headers, 'set-cookie': [cleared, cookie(SESSION, session, HOURS12 / 1000)] });
    } catch { return denied(); } // Provider errors can contain codes/tokens: never log, persist or return them.
  };

  // HQ's Crucible view: one allowlisted admin route, forwarded with Crucible's secret only (CRUCIBLE_ROUTES above).
  const crucible = async (req, res, sub, url, session) => {
    const routes = CRUCIBLE_ROUTES.filter((r) => r.path.test(sub));
    if (!routes.length) return reply(res, 404, { error: 'Crucible has no such admin route.' });
    const route = routes.find((r) => r.method === req.method);
    if (!route) return reply(res, 405, { error: 'That method is not allowed here.' }, undefined, { allow: routes.map((r) => r.method).join(', ') });
    if (req.method !== 'GET' && (req.headers.origin !== siteOrigin || req.headers['x-csrf-token'] !== session.csrf)) return reply(res, 403, { error: 'Request refused.' });
    const query = new URLSearchParams();
    for (const [name, value] of url.searchParams) {
      const allowed = route.query?.[name];
      if (!allowed || !allowed.test(value) || query.has(name)) return reply(res, 400, { error: `Invalid parameter ${name}.` });
      query.set(name, value);
    }
    let sent = null;
    if (route.body) {
      const built = crucibleBody(route.body, await readJson(req, 4096));
      if (built.error) return reply(res, 400, { error: built.error });
      sent = built;
    }
    if (!crucibleAdminSecret) return reply(res, 503, { error: 'Crucible isn’t set up on this server: CRUCIBLE_ADMIN_SECRET is missing from /etc/glaze-gallery.env.', setup: false });
    const target = `${crucibleBase}${sub}${query.size ? `?${query}` : ''}`;
    let response, text;
    try {
      response = await crucibleFetch(target, { method: req.method, redirect: 'error', signal: AbortSignal.timeout(req.method === 'GET' ? 10e3 : 30e3),
        headers: { 'x-crucible-admin': crucibleAdminSecret, accept: 'application/json', ...(sent && { 'content-type': 'application/json' }) },
        ...(sent && { body: JSON.stringify(sent.body) }) });
      if (Number(response.headers.get('content-length')) > CRUCIBLE_MAX) throw new Error('too big');
      text = await response.text();
      if (text.length > CRUCIBLE_MAX) throw new Error('too big');
    } catch {
      return reply(res, 503, { error: `Crucible isn’t answering at ${new URL(crucibleBase).host}. Is crucible.service running?` });
    }
    let body;
    try { body = JSON.parse(text); } catch { body = undefined; }
    if (!body || typeof body !== 'object') return reply(res, 502, { error: `Crucible answered ${response.status} without JSON.` });
    if (response.ok) {
      if (route.audit) audit(session.email, `crucible: ${route.audit}`, 'crucible', sent?.id || sub.match(route.path)[1] || '', '', sent?.reason || '');
      return reply(res, 200, body);
    }
    const said = typeof body.message === 'string' ? body.message.slice(0, 300) : typeof body.error === 'string' ? body.error.slice(0, 300) : '';
    // Never a 401: the page would take it for HQ's own sign-in running out.
    if (response.status === 401 || response.status === 403) return reply(res, 502, { error: 'Crucible refused HQ’s admin secret: CRUCIBLE_ADMIN_SECRET in /etc/glaze-gallery.env must match /etc/crucible.env.' });
    if (response.status >= 500) return reply(res, 502, { error: `Crucible failed (${response.status})${said ? `: ${said}` : '.'}` });
    return reply(res, [400, 404, 405, 409, 413, 429].includes(response.status) ? response.status : 400, { error: said || `Crucible refused (${response.status}).` });
  };

  const handle = async (req, res, url) => {
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-security-policy', CSP);
    res.setHeader('x-frame-options', 'DENY');
    if (!(googleClientId && googleClientSecret && access.hasAdmins())) return reply(res, 404, { error: 'Not found.' });
    let bearerSession = null;
    if (req.headers.authorization !== undefined) {
      const email = runner.authenticate(req.headers.authorization);
      const runnerPath = url.pathname.startsWith(`${ROOT}/api/runner/`) && sectionFor(url.pathname.slice(ROOT.length)) === 'runner';
      if (!email || !runnerPath) {
        runner.audit(email || 'runner-token', 'authorization refused', '', email ? 'non-runner route' : 'invalid credential');
        return reply(res, email ? 403 : 401, { error: 'Runner credential refused.' });
      }
      bearerSession = { email, bearer: true, who: { role: 'member', sections: new Set(['runner']) } };
    }
    if (url.pathname === CALLBACK) return callback(req, res, url, 'google');
    if (url.pathname === GITHUB_CALLBACK) return githubOn ? callback(req, res, url, 'github') : reply(res, 404, { error: 'Not found.' });
    if (url.pathname === LEGACY || url.pathname.startsWith(`${LEGACY}/`)) {
      // The old dashboard's addresses go to HQ; the browser keeps a #fragment (an emailed #looks/<id>) across the redirect.
      if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 404, { error: 'The dashboard moved to /hq.' });
      return reply(res, 302, '', plain, { location: url.pathname.startsWith(`${LEGACY}/kiln-stats`) ? `${ROOT}#kiln` : ROOT });
    }
    let p = url.pathname.slice(ROOT.length);
    if (p === '/login' && req.method === 'GET') return reply(res, 200, loginPage(githubOn), 'text/html; charset=utf-8');
    if (p === '/login.js' && req.method === 'GET') return reply(res, 200, LOGIN_SCRIPT, 'text/javascript; charset=utf-8');
    if (p === '/auth/github/login' && !githubOn) return reply(res, 404, { error: 'Not found.' });
    if ((p === '/login' || p === '/auth/github/login') && req.method === 'POST') {
      if (req.headers.origin !== siteOrigin) return refuse(res);
      const provider = p === '/login' ? 'google' : 'github', config = providers[provider];
      sweep();
      const key = clientKey(req);
      const bucket = sql('SELECT n FROM admin_login_limits WHERE network = ?').get(key);
      if (bucket?.n >= 10) return reply(res, 429, { error: 'Try sign-in again later.' }, undefined, { 'retry-after': '3600' });
      sql('INSERT INTO admin_login_limits VALUES (?, ?, 1) ON CONFLICT(network) DO UPDATE SET n = n + 1').run(key, now());
      const state = random(), browser = random(), verifier = random(), nonce = random();
      const target = url.searchParams.get('returnTo') || '';
      const returnHash = RETURN_HASHES.some((pattern) => pattern.test(target)) ? target : '';
      sql('INSERT INTO admin_flows (state, browser, verifier, nonce, expires, return_hash, previous_session, provider) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(hash(state), hash(browser), verifier, nonce, now() + MINUTES10, returnHash, getSession(req)?.token || '', provider);
      const auth = new URL(provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize');
      auth.search = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirect, response_type: 'code',
        scope: provider === 'google' ? 'openid email' : '', state, code_challenge: hash(verifier), code_challenge_method: 'S256',
        ...(provider === 'google' && { nonce, prompt: 'select_account' }) }).toString();
      // Each provider has its own callback-only browser cookie; both share the sign-in rate limit.
      return redirect(res, auth.href, { 'set-cookie': cookie(config.cookie, browser, 600, config.callback) });
    }
    if (PUBLIC_ASSETS.has(p) && req.method === 'GET') return reply(res, 200, readFileSync(new URL(`./admin${p}`, import.meta.url)), p.endsWith('.css') ? 'text/css; charset=utf-8' : 'image/webp');
    const session = bearerSession || getSession(req);
    if (!session) {
      if (p.startsWith('/api/runner/')) runner.audit('anonymous', 'authorization refused');
      return (p === '' || p === '/') && req.method === 'GET' ? redirect(res, `${ROOT}/login`) : reply(res, 401, { error: 'Sign in to continue.' });
    }
    // Every route below belongs to one section (hq-access.mjs, ROUTES); a route nobody mapped is the admins'. A member
    // is refused here, before any route looks at the request: hiding a link in the page is not the lock.
    const section = sectionFor(p);
    if (section === OWNER && session.who.role === 'admin' && !allows(session.who, section)) {
      // The owner's section (HQ_OWNER_EMAILS) answers another admin exactly as a route that doesn't exist would, so they
      // can't tell it is there: the request goes on as one for a path no route below matches, and gets that path's own
      // answer for its method (a 404 for GET, the CSRF 403 or a 404 for POST, a 405 otherwise) with the same headers.
      p = NO_ROUTE;
    } else if (!allows(session.who, section)) {
      // a member gets the 403 every route outside their sections gives (an unmapped one is the admins')
      if (p.startsWith('/api/runner/')) runner.audit(session.email, 'authorization refused');
      return reply(res, 403, { error: 'Not available for your account.' });
    }
    // Kiln AI's settings and test questions (server/docs-chat.mjs): the owner's alone, checked just above.
    if (section === OWNER && p.startsWith('/api/kiln-ai')) {
      if (!kilnAi) return reply(res, 404, { error: 'Not found.' });
      if (req.method === 'POST' && (req.headers.origin !== siteOrigin || req.headers['x-csrf-token'] !== session.csrf)) return reply(res, 403, { error: 'Request refused.' });
      if (p === '/api/kiln-ai/chat' && req.method === 'POST') {
        return kilnAi.handle(req, res, { readJson, send: (r, status, body, headers) => reply(r, status, body, undefined, headers), owner: true });
      }
      if (p === '/api/kiln-ai' && req.method === 'GET') return reply(res, 200, { ...kilnAi.owner.overview(), csrf: session.csrf });
      if (p === '/api/kiln-ai/catalog' && req.method === 'GET') {
        const cat = await kilnAi.owner.catalog(url.searchParams.get('provider') || '', url.searchParams.get('fresh') === '1');
        return cat ? reply(res, 200, cat) : reply(res, 400, { error: 'Pick openrouter or cloudflare.' });
      }
      if (p === '/api/kiln-ai/model' && req.method === 'POST') {
        const out = await kilnAi.owner.choose(await readJson(req, 1024));
        return out.error ? reply(res, 400, out) : reply(res, 200, out);
      }
      if (p === '/api/kiln-ai/reset' && req.method === 'POST') return reply(res, 200, kilnAi.owner.reset());
      return reply(res, 405, { error: 'Not allowed.' });
    }
    if (p.startsWith('/api/runner/')) return runner.handle(req, res, p.slice('/api/runner'.length), session, { readJson, reply, siteOrigin });
    if (p === '/api/crucible' || p.startsWith('/api/crucible/')) return crucible(req, res, p.slice('/api/crucible'.length), url, session);
    if (req.method === 'POST') {
      if (req.headers.origin !== siteOrigin || req.headers['x-csrf-token'] !== session.csrf) return reply(res, 403, { error: 'Request refused.' });
      if (p === '/logout') {
        sql('DELETE FROM admin_sessions WHERE token = ?').run(session.token);
        return reply(res, 200, { ok: true }, undefined, { 'set-cookie': cookie(SESSION, '', 0) });
      }
      // Kiln's static status feed (/kiln/status/feed.json): announcements and poll cadence.
      if (p === '/api/kiln-status/announcement') {
        const out = kilnStatus.upsertAnnouncement(await readJson(req, 16384));
        if (out.error) return reply(res, out.status, { error: out.error });
        audit(session.email, out.created ? 'kiln-status: created announcement' : 'kiln-status: updated announcement', 'kiln-status',
          out.announcement.id, '', `${out.announcement.severity}: ${out.announcement.title.slice(0, 120)}`);
        return reply(res, 200, out);
      }
      if (p === '/api/kiln-status/announcement/delete') {
        const out = kilnStatus.deleteAnnouncement(await readJson(req, 4096));
        if (out.error) return reply(res, out.status, { error: out.error });
        const deletedTitle = String(out.removed?.title || '').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 120);
        audit(session.email, 'kiln-status: deleted announcement', 'kiln-status', out.id, '', deletedTitle);
        return reply(res, 200, { ok: true, id: out.id, feed: out.feed });
      }
      if (p === '/api/kiln-status/poll') {
        const out = kilnStatus.updatePoll(await readJson(req, 4096));
        if (out.error) return reply(res, out.status, { error: out.error });
        audit(session.email, 'kiln-status: updated poll interval', 'kiln-status', 'pollSeconds', '', `${out.pollSeconds.min}-${out.pollSeconds.max}s`);
        return reply(res, 200, out);
      }
      // Kiln's request list: approve, decline, "later" or a custom note on a card, or undo that while the PC hasn't taken it.
      if (p === '/api/requests/decision') {
        const body = await readJson(req, 4096);
        const { id, decision } = body;
        if (Object.keys(body).some((k) => k !== 'id' && k !== 'decision' && !(k === 'note' && decision === 'custom')) || typeof id !== 'string' || !CARD_ID.test(id)
          || (decision !== 'undo' && !DECISIONS.includes(decision))) return reply(res, 400, { error: 'Send { id, decision: approve, decline, later, custom (with note) or undo }.' });
        const note = decision === 'custom' ? cleanNote(body.note) : '';
        if (decision === 'custom' && (!note || note.length > NOTE_MAX)) return reply(res, 400, { error: `Write a note of 1 to ${NOTE_MAX} characters.` });
        if (!decisionAllowed(session.email)) return reply(res, 429, { error: 'That is a lot of decisions at once. Wait a few minutes.' }, undefined, { 'retry-after': '600' });
        let list;
        try { list = requests(); } catch { return reply(res, 500, { error: 'The request list couldn’t be read.' }); }
        if (list.error) return reply(res, list.status, { error: list.error });
        const entry = list.entries.find((e) => e.id === id);
        if (decision === 'undo') {
          if (!entry && !decisions.hasOpen(id)) return reply(res, 404, { error: 'No such request.' });
          const undone = decisions.undo(id);
          if (undone.error) return reply(res, undone.status, { error: undone.error });
          audit(session.email, 'requests: undid decision on request', 'requests', id, '', entry ? entry.title.slice(0, 200) : '');
          return reply(res, 200, { id, decision: null });
        }
        if (!entry) return reply(res, 404, { error: 'No such request. The list may have changed: refresh it.' });
        if (!entry.decidable) return reply(res, 409, { error: 'This request isn’t waiting for a decision.' });
        const made = decisions.decide({ card: id, title: entry.title, decision, email: session.email, note });
        if (made.error) return reply(res, made.status, { error: made.error });
        audit(session.email, `requests: ${{ approve: 'approved', decline: 'declined', later: 'put off', custom: 'noted' }[decision]} request`, 'requests', id, '',
          note ? `${entry.title.slice(0, 120)} :: ${note}` : entry.title.slice(0, 200));
        return reply(res, 200, { id, decision: made.value });
      }
      // frostdev.io/security's review requests (security-requests.mjs): a status, a report link and a note, or deletion.
      const request = security && /^\/api\/security\/(sr_[a-z2-7]{12})(\/delete)?$/.exec(p);
      if (request) {
        const [, id, del] = request;
        if (del) {
          if (!security.remove(id)) return reply(res, 404, { error: 'No such request.' });
          audit(session.email, 'security: deleted request', 'security', id, '', '');
          return reply(res, 200, { ok: true, counts: security.counts() });
        }
        const changed = security.update(id, await readJson(req, 4096));
        if (!changed) return reply(res, 404, { error: 'No such request.' });
        if (changed.error) return reply(res, 400, { error: changed.error });
        const r = changed.value;
        audit(session.email, r.status === changed.was ? 'security: updated request' : `security: marked request ${r.status}`, 'security', id, '', r.note);
        return reply(res, 200, { request: r, counts: security.counts() });
      }
      // Activity keeps the action and reference. Free-form notes expire with the report.
      const report = reports && /^\/api\/glaze-reports\/(gr_[a-z2-7]{12})(\/delete)?$/.exec(p);
      if (report) {
        const [, ref, del] = report;
        if (del) {
          const removed = reports.remove(ref, () => audit(session.email, 'glaze-report: deleted', 'glaze-report', ref, '', ''));
          if (!removed) return reply(res, 404, { error: 'No such report.' });
          return reply(res, 200, { ok: true, counts: reports.counts() });
        }
        const changed = reports.update(ref, await readJson(req, 4096), (status, was) => {
          audit(session.email, status === was ? 'glaze-report: updated note' : `glaze-report: marked ${status}`, 'glaze-report', ref, '', '');
        });
        if (!changed) return reply(res, 404, { error: 'No such report.' });
        if (changed.error) return reply(res, 400, { error: changed.error });
        return reply(res, 200, { report: changed.value, counts: reports.counts() });
      }
      const action = /^\/api\/(looks|mods)\/([^/]+)(?:\/([\w-]{43}))?\/(approve|decline|remove|requeue)$/.exec(p);
      if (!action) return reply(res, 404, { error: 'Not found.' });
      const [, kind, id, bundleHash, verb] = action;
      if (verb === 'requeue' && kind !== 'mods') return reply(res, 400, { error: 'Only mods can be sent back to review.' });
      if (!(kind === 'looks' ? /^c-[0-9a-f]{10}$/.test(id) && !bundleHash : /^[a-z2-7]{16}$/.test(id) && !!bundleHash)) return reply(res, 400, { error: 'Invalid item.' });
      const body = await readJson(req, 4096);
      if (typeof body.reason !== 'string' || body.reason.length > 1200 || (verb === 'decline' && !body.reason.replace(/[\p{Cc}\p{Cf}\s]/gu, ''))) return reply(res, 400, { error: 'Give a reason for declining.' });
      const to = { approve: 'published', decline: 'declined', remove: 'removed', requeue: 'queued' }[verb];
      const ok = kind === 'looks' ? decide(id, to, body.reason, session.email) : await decideMod(id, bundleHash, to, body.reason, session.email);
      return reply(res, ok ? 200 : 409, ok ? { ok: true } : { error: 'The item changed, is blocked, or cannot take that action. Refresh and check it.' });
    }
    if (req.method !== 'GET') return reply(res, 405, { error: 'GET or POST only.' }, undefined, { allow: 'GET, POST' });
    // who is signed in, as what, and what the page may show (the page hides what its account can't use; the server refuses it above)
    if (p === '/api/me') return reply(res, 200, { email: session.email, csrf: session.csrf, role: session.who.role, sections: sectionsOf(session.who) });
    const asset = Object.hasOwn(ASSETS, p) && ASSETS[p];
    if (asset) {
      const file = readFileSync(new URL(`./admin/${asset[0]}`, import.meta.url));
      // the page itself is cut down to the account's sections (index.html's <!--hq:section--> markers); scripts are served as they are
      return reply(res, 200, asset[0] === 'index.html' ? shellFor(file.toString('utf8'), session.who) : file, asset[1]);
    }
    const stats = /^\/api\/stats\/([a-z]+)$/.exec(p);
    if (stats) {
      if (!STATS.has(stats[1])) return reply(res, 404, { error: 'Not found.' });
      if (!statsDir) return reply(res, 404, { error: 'This server has no statistics folder (STATS_DIR).' });
      let text;
      try { text = readFileSync(path.join(statsDir, `${stats[1]}.json`), 'utf8'); } catch { return reply(res, 404, { error: 'Nothing has been collected yet.' }); }
      // a member reads Kiln's numbers only: public.json and status.json lose what isn't Kiln's before they leave the server
      if (session.who.role !== 'admin') text = memberStats(stats[1], text);
      return text === null ? reply(res, 404, { error: 'Nothing has been collected yet.' }) : reply(res, 200, text);
    }
    if (p === '/api/glaze') return reply(res, 200, glazeNumbers());
    if (p === '/api/kiln-status') {
      const state = kilnStatus.readState();
      return state.error ? reply(res, state.status, { error: state.error }) : reply(res, 200, state);
    }
    if (p === '/api/requests') {
      let list;
      try { list = requests(); } catch { return reply(res, 500, { error: 'The request list couldn’t be read.' }); }
      return list.error ? reply(res, list.status, { error: list.error }) : reply(res, 200, withDecisions(list, session));
    }
    // Review requests from frostdev.io/security, newest first, one filter a page at a time (`?filter=`, `?before=` the
    // previous page's `next`). Their links are data: HQ shows them as text.
    if (p === '/api/security') {
      if (!security) return reply(res, 404, { error: 'Not found.' });
      const filter = url.searchParams.get('filter') || 'waiting', before = url.searchParams.get('before') || '';
      const page = security.list({ filter, before });
      if (page.error) return reply(res, 400, { error: page.error });
      return reply(res, 200, { filter, ...page, counts: security.counts(), limits: security.limits });
    }
    // Glaze's diagnostic reports, newest first, one filter a page at a time (`?filter=`, `?before=` the previous page's
    // `next`); one report with its JSON; or that JSON as a download. A report is data: HQ shows it as text.
    if (reports && p === '/api/glaze-reports') {
      const filter = url.searchParams.get('filter') || 'open', before = url.searchParams.get('before') || '';
      const page = reports.list({ filter, before });
      if (page.error) return reply(res, 400, { error: page.error });
      return reply(res, 200, { filter, ...page, counts: reports.counts(), limits: reports.limits });
    }
    const report = reports && /^\/api\/glaze-reports\/(gr_[a-z2-7]{12})(\/download)?$/.exec(p);
    if (report) {
      const text = reports.text(report[1]);
      if (text === null) return reply(res, 404, { error: 'No such report.' });
      if (report[2]) return reply(res, 200, text, 'application/json; charset=utf-8', {
        'content-disposition': `attachment; filename="glaze-report-${report[1]}.json"`, 'content-security-policy': "default-src 'none'; sandbox" });
      // The stored body is a validated JSON object. Keep its numbers and nesting intact.
      const meta = reports.get(report[1]);
      if (!meta) return reply(res, 404, { error: 'No such report.' });
      return reply(res, 200, `{"report":${JSON.stringify(meta)},"body":${text}}`);
    }
    if (p === '/api/data') {
      // shortcut: lists fit in one response today; page in SQL when the gallery holds thousands of submissions.
      const looks = sql('SELECT * FROM looks ORDER BY created, id').all().map((r) => {
        const decision = JSON.parse(r.decision);
        return { kind: 'looks', id: r.id, name: r.name, credit: r.credit, status: r.status, created: Date.parse(r.created), person: decision.person || decision.escalation?.reason || r.reason };
      });
      const mods = sql('SELECT * FROM mods ORDER BY created, hash').all().map((r) => ({ kind: 'mods', id: r.id, hash: r.hash, name: r.name, credit: r.credit, version: r.version, status: r.status, created: r.created, person: JSON.parse(r.decision).person || r.reason, reviewing: live().has(r.hash) }));
      let list = null;
      try { list = JSON.parse(blocklist()).list; } catch { /* none */ }
      return reply(res, 200, { email: session.email, csrf: session.csrf, looks, mods, limits, securityNew: security ? security.counts().new : 0,
        glazeReportsNew: reports ? reports.counts().new : 0,
        blocklist: list ? { seq: list.seq, expires: list.expires, mods: list.mods.length, bundles: list.bundles.length, authors: list.authors.length } : null,
        audit: sql('SELECT * FROM admin_audit ORDER BY seq DESC LIMIT 200').all() });
    }
    // The running review agents' events, newest last; `?hash=` for one.
    if (p === '/api/live') {
      const hash = url.searchParams.get('hash');
      const feeds = [...live()].filter(([h]) => !hash || h === hash).map(([h, f]) => ({ hash: h, id: f.id, name: f.name, version: f.version, started: f.started, rounds: f.rounds || 0, events: f.events }));
      return reply(res, 200, { feeds });
    }
    if (p === '/api/audit') {
      const before = Number(url.searchParams.get('before'));
      if (!Number.isSafeInteger(before) || before < 1) return reply(res, 400, { error: 'Invalid audit page.' });
      return reply(res, 200, sql('SELECT * FROM admin_audit WHERE seq < ? ORDER BY seq DESC LIMIT 200').all(before));
    }
    const look = /^\/(api|files)\/looks\/(c-[0-9a-f]{10})$/.exec(p);
    if (look) {
      const row = sql('SELECT * FROM looks WHERE id = ?').get(look[2]);
      if (!row) return reply(res, 404, { error: 'No such Look.' });
      const media = row.media && await readLookMedia(row.media);
      if (look[1] === 'api') return reply(res, 200, { ...lookView(row), mediaType: media ? media.mime : null });
      if (!media) return reply(res, 404, { error: 'The media file is unavailable.' });
      return fileReply(req, res, readFileSync(media.file), row.media, { text: media.mime === 'application/json' });
    }
    const mod = /^\/(api|files|bundles)\/mods\/([a-z2-7]{16})\/([\w-]{43})$/.exec(p);
    if (mod) {
      const row = sql('SELECT * FROM mods WHERE id = ? AND hash = ?').get(mod[2], mod[3]);
      if (!row) return reply(res, 404, { error: 'No such mod.' });
      let stored;
      try { stored = await readMod(row); } catch { /* show retained review even if its bundle is missing */ }
      if (mod[1] === 'api') return reply(res, 200, { ...modView(row), fileError: stored ? '' : 'The bundle is missing or failed its signature/hash check.',
        files: stored ? Object.entries(stored.got.files).map(([p, b]) => ({ path: p, bytes: b.length, type: adminFileType(b) })) : [],
        versions: sql('SELECT id, hash, version, status, created FROM mods WHERE id = ? ORDER BY created').all(row.id) });
      if (!stored) return reply(res, 404, { error: 'The bundle is unavailable.' });
      if (mod[1] === 'bundles') return reply(res, 200, stored.bytes, 'application/zip', {
        'content-disposition': `attachment; filename="${row.id}-${row.hash}.glazemod"`, 'content-security-policy': "default-src 'none'; sandbox" });
      const file = url.searchParams.get('path');
      if (!file || !Object.hasOwn(stored.got.files, file)) return reply(res, 404, { error: 'No such file.' });
      return fileReply(req, res, stored.got.files[file], file, { text: url.searchParams.get('view') === 'text', download: url.searchParams.get('download') === '1' });
    }
    return reply(res, 404, { error: 'Not found.' });
  };
  return { handle, audit, sweep };
}
