// Kiln Launcher static status feed (/opt/frostdev-downloads/kiln/status/feed.json, served at /kiln/status/feed.json).
// Release and pack publishers (publish.sh and tools/packs/publish.sh) write `latest` and `packs`; frostdev HQ manages
// `pollSeconds` and `announcements` via KILN_STATUS_DIR while preserving `latest` and `packs` verbatim across atomic writes.
import crypto from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const STATUS_FEED_FILENAME = 'feed.json';
export const STATUS_ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
export const STATUS_SEVERITIES = Object.freeze(['info', 'warning', 'critical']);
export const STATUS_CHANNELS = Object.freeze(['stable', 'dev', 'beta']);
export const STATUS_DISTRIBUTIONS = Object.freeze(['direct', 'nexus']);
export const STATUS_POLL_MIN = 60;
export const STATUS_POLL_MAX = 3600;
export const STATUS_DEFAULT_POLL = Object.freeze({ min: 60, max: 180 });
export const STATUS_LIMITS = Object.freeze({
  title: 120,
  body: 320,
  actionLabel: 40,
  actionUrl: 500,
  version: 64,
  announcements: 50,
  feedBytes: 256 * 1024,
});

const ANNOUNCEMENT_KEYS = new Set([
  'id', 'severity', 'title', 'body', 'actionLabel', 'actionUrl',
  'channels', 'distributions', 'minVersion', 'maxVersion',
  'dismissible', 'notify', 'startsAt', 'expiresAt',
]);
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?(Z|[+-]\d{2}:\d{2})$/;
const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const length = (s) => [...s].length;
const cleanText = (s, lines = false) => (lines
  ? s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ' ')).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n')
  : s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')).trim();
const formatIso = (ms) => new Date(ms).toISOString().replace(/\.000Z$/, 'Z');

export function compareKilnVersions(aRaw, bRaw) {
  const parse = (raw) => {
    const [withoutBuild, build = ''] = String(raw).trim().split('+', 2);
    const dash = withoutBuild.indexOf('-');
    const core = dash >= 0 ? withoutBuild.slice(0, dash) : withoutBuild;
    const preStr = dash >= 0 ? withoutBuild.slice(dash + 1) : '';
    const nums = core.split('.');
    if (nums.length !== 3 || nums.some((n) => !/^\d+$/.test(n))) return null;
    const pre = preStr ? preStr.split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [];
    let beta = null;
    if (build.startsWith('beta.')) {
      const numStr = build.slice(5);
      if (/^\d+$/.test(numStr)) beta = Number(numStr);
    }
    return { major: Number(nums[0]), minor: Number(nums[1]), patch: Number(nums[2]), pre, beta };
  };
  const a = parse(aRaw), b = parse(bRaw);
  if (!a || !b) return String(aRaw).localeCompare(String(bRaw));
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (!a.pre.length && b.pre.length) return 1;
  if (a.pre.length && !b.pre.length) return -1;
  const len = Math.max(a.pre.length, b.pre.length);
  for (let i = 0; i < len; i++) {
    if (i >= a.pre.length) return -1;
    if (i >= b.pre.length) return 1;
    const x = a.pre[i], y = b.pre[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    if (typeof x === 'number') return -1;
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  if (a.beta === null && b.beta !== null) return 1;
  if (a.beta !== null && b.beta === null) return -1;
  if (a.beta !== null && b.beta !== null) return a.beta - b.beta;
  return 0;
}

function validateTimestamp(value, label) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: `${label} must be an ISO-8601 timestamp.` };
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return { error: `${label} must not contain control characters.` };
  const raw = value.trim();
  if (!raw) return { value: null };
  const m = ISO_RE.exec(raw);
  if (!m) return { error: `${label} must be a valid ISO-8601 timestamp with timezone (e.g. 2026-12-09T16:00:00Z).` };
  const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  const hour = Number(m[4]), minute = Number(m[5]), second = Number(m[6] || 0);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return { error: `${label} has an out-of-range date or time.` };
  }
  const cal = new Date(Date.UTC(year, month - 1, day));
  if (cal.getUTCFullYear() !== year || cal.getUTCMonth() !== month - 1 || cal.getUTCDate() !== day) {
    return { error: `${label} is not a valid calendar date.` };
  }
  if (m[8] !== 'Z') {
    const offH = Number(m[8].slice(1, 3)), offM = Number(m[8].slice(4, 6));
    if (offH > 23 || offM > 59) return { error: `${label} has an invalid timezone offset.` };
  }
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return { error: `${label} could not be parsed.` };
  return { value: formatIso(ms), ms };
}

function validateHttpsUrl(value) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: 'Action URL must be text.' };
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return { error: 'Action URL must not contain control characters.' };
  const raw = value.trim();
  if (!raw) return { value: null };
  if (/\s/.test(raw)) return { error: 'Action URL must not contain spaces.' };
  if (!raw.toLowerCase().startsWith('https://')) {
    return { error: 'Action URL must use https:// only.' };
  }
  const authority = raw.slice('https://'.length).split(/[/?#]/, 1)[0];
  if (!authority || authority.includes('@')) {
    return { error: 'Action URL must not include a username or password.' };
  }
  let url;
  try { url = new URL(raw); } catch { return { error: 'Action URL must be a valid https:// URL.' }; }
  if (url.protocol !== 'https:' || !url.hostname) {
    return { error: 'Action URL must use https:// only.' };
  }
  if (url.username || url.password) {
    return { error: 'Action URL must not include a username or password.' };
  }
  const host = url.hostname.toLowerCase();
  if (host.startsWith('[') || host === 'localhost' || host.endsWith('.localhost')
    || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
    return { error: 'Action URL host must be a public domain name.' };
  }
  if (length(url.href) > STATUS_LIMITS.actionUrl) {
    return { error: `Action URL must be at most ${STATUS_LIMITS.actionUrl} characters.` };
  }
  return { value: url.href };
}

function validateVersion(value, label) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: `${label} must be text.` };
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return { error: `${label} must not contain control characters.` };
  const raw = value.trim();
  if (!raw) return { value: null };
  if (/\s/.test(raw) || length(raw) > STATUS_LIMITS.version || !VERSION_RE.test(raw)) {
    return { error: `${label} must be a valid version such as 0.2.0-dev.32.32.` };
  }
  return { value: raw };
}

function validateSubset(value, allowed, label) {
  if (value === undefined) return { value: [...allowed] };
  if (!Array.isArray(value)) return { error: `${label} must be an array.` };
  const picked = new Set();
  for (const item of value) {
    if (typeof item !== 'string' || !allowed.includes(item)) {
      return { error: `${label} may only include: ${allowed.join(', ')}.` };
    }
    picked.add(item);
  }
  if (!picked.size) return { error: `Choose at least one entry for ${label}.` };
  return { value: allowed.filter((x) => picked.has(x)) };
}

export function validatePollSeconds(input) {
  if (!isPlainObject(input)) return { error: 'Send { min, max } as a JSON object.' };
  if (Object.keys(input).some((k) => k !== 'min' && k !== 'max')) {
    return { error: 'Send only { min, max } for pollSeconds.' };
  }
  if (!Number.isInteger(input.min) || !Number.isInteger(input.max)) {
    return { error: 'Poll min and max must be whole integers.' };
  }
  if (input.min < STATUS_POLL_MIN || input.min > STATUS_POLL_MAX
    || input.max < STATUS_POLL_MIN || input.max > STATUS_POLL_MAX) {
    return { error: `Poll min and max must be between ${STATUS_POLL_MIN} and ${STATUS_POLL_MAX} seconds.` };
  }
  if (input.min > input.max) {
    return { error: 'Minimum poll interval must be less than or equal to maximum.' };
  }
  return { value: { min: input.min, max: input.max } };
}

export function validateAnnouncement(input) {
  if (!isPlainObject(input)) return { error: 'Send an announcement JSON object.' };
  if (Object.keys(input).some((k) => !ANNOUNCEMENT_KEYS.has(k))) {
    return { error: 'Unexpected field in announcement.' };
  }
  if (typeof input.id !== 'string' || !STATUS_ID_RE.test(input.id)) {
    return { error: 'ID must be 2 to 64 characters of lowercase letters, digits, ".", "_", or "-", starting with a letter or digit.' };
  }
  if (typeof input.severity !== 'string' || !STATUS_SEVERITIES.includes(input.severity)) {
    return { error: 'Severity must be info, warning, or critical.' };
  }
  if (typeof input.title !== 'string') return { error: 'Title is required.' };
  const title = cleanText(input.title, false);
  if (!title) return { error: 'Title is required.' };
  if (length(title) > STATUS_LIMITS.title) {
    return { error: `Title must be at most ${STATUS_LIMITS.title} characters.` };
  }

  let body = null;
  if (input.body !== undefined && input.body !== null) {
    if (typeof input.body !== 'string') return { error: 'Body must be text.' };
    const cleaned = cleanText(input.body, true);
    if (length(cleaned) > STATUS_LIMITS.body) {
      return { error: `Body must be at most ${STATUS_LIMITS.body} characters.` };
    }
    body = cleaned || null;
  }

  let actionLabel = null;
  if (input.actionLabel !== undefined && input.actionLabel !== null) {
    if (typeof input.actionLabel !== 'string') return { error: 'Action label must be text.' };
    const cleaned = cleanText(input.actionLabel, false);
    if (length(cleaned) > STATUS_LIMITS.actionLabel) {
      return { error: `Action label must be at most ${STATUS_LIMITS.actionLabel} characters.` };
    }
    actionLabel = cleaned || null;
  }

  const actionUrl = validateHttpsUrl(input.actionUrl);
  if (actionUrl.error) return { error: actionUrl.error };

  if (actionLabel && !actionUrl.value) {
    return { error: 'Action URL is required when an action label is set.' };
  }
  if (actionUrl.value && !actionLabel) {
    return { error: 'Action label is required when an action URL is set.' };
  }

  const channels = validateSubset(input.channels, STATUS_CHANNELS, 'channels');
  if (channels.error) return { error: channels.error };

  const distributions = validateSubset(input.distributions, STATUS_DISTRIBUTIONS, 'distributions');
  if (distributions.error) return { error: distributions.error };

  const minVersion = validateVersion(input.minVersion, 'minVersion');
  if (minVersion.error) return { error: minVersion.error };

  const maxVersion = validateVersion(input.maxVersion, 'maxVersion');
  if (maxVersion.error) return { error: maxVersion.error };

  if (minVersion.value && maxVersion.value && compareKilnVersions(minVersion.value, maxVersion.value) > 0) {
    return { error: 'maxVersion must be greater than or equal to minVersion.' };
  }

  let dismissible = true;
  if (input.dismissible !== undefined) {
    if (typeof input.dismissible !== 'boolean') return { error: 'dismissible must be true or false.' };
    dismissible = input.dismissible;
  }

  let notify = false;
  if (input.notify !== undefined) {
    if (typeof input.notify !== 'boolean') return { error: 'notify must be true or false.' };
    notify = input.notify;
  }

  const startsAt = validateTimestamp(input.startsAt, 'startsAt');
  if (startsAt.error) return { error: startsAt.error };

  const expiresAt = validateTimestamp(input.expiresAt, 'expiresAt');
  if (expiresAt.error) return { error: expiresAt.error };

  if (startsAt.value && expiresAt.value && expiresAt.ms <= startsAt.ms) {
    return { error: 'expiresAt must be later than startsAt.' };
  }

  return {
    value: {
      id: input.id,
      severity: input.severity,
      title,
      body,
      actionLabel,
      actionUrl: actionUrl.value,
      channels: channels.value,
      distributions: distributions.value,
      minVersion: minVersion.value,
      maxVersion: maxVersion.value,
      dismissible,
      notify,
      startsAt: startsAt.value,
      expiresAt: expiresAt.value,
    },
  };
}

export function defaultFeed(now = Date.now) {
  return {
    format: 1,
    updatedAt: formatIso(now()),
    pollSeconds: { ...STATUS_DEFAULT_POLL },
    latest: { stable: null, dev: null, beta: null },
    packs: null,
    announcements: [],
  };
}

function normalizePollOnRead(raw) {
  if (raw === undefined || raw === null) return { value: { ...STATUS_DEFAULT_POLL } };
  if (!isPlainObject(raw)) return { error: 'Status feed pollSeconds must be an object.', status: 500 };
  if (typeof raw.min !== 'number' || !Number.isFinite(raw.min)
    || typeof raw.max !== 'number' || !Number.isFinite(raw.max)) {
    return { error: 'Status feed pollSeconds min/max must be numbers.', status: 500 };
  }
  const min = Math.min(STATUS_POLL_MAX, Math.max(STATUS_POLL_MIN, Math.round(raw.min)));
  const max = Math.min(STATUS_POLL_MAX, Math.max(STATUS_POLL_MIN, Math.round(raw.max)));
  return { value: { ...structuredClone(raw), min, max: Math.max(min, max) } };
}

function normalizeExistingFeed(raw, now) {
  if (!isPlainObject(raw)) return { error: 'Status feed file must be a JSON object.', status: 500 };
  if (raw.format !== undefined && raw.format !== 1) {
    return { error: `Unsupported status feed format (${String(raw.format)}).`, status: 500 };
  }
  const pollChecked = normalizePollOnRead(raw.pollSeconds);
  if (pollChecked.error) return pollChecked;
  if (raw.latest !== undefined && raw.latest !== null && !isPlainObject(raw.latest)) {
    return { error: 'Status feed latest must be an object or null.', status: 500 };
  }
  if (raw.packs !== undefined && raw.packs !== null && !isPlainObject(raw.packs)) {
    return { error: 'Status feed packs must be an object or null.', status: 500 };
  }
  if (raw.announcements !== undefined && !Array.isArray(raw.announcements)) {
    return { error: 'Status feed announcements must be an array.', status: 500 };
  }
  if (Array.isArray(raw.announcements) && raw.announcements.some((a) => !isPlainObject(a))) {
    return { error: 'Status feed announcements must contain objects.', status: 500 };
  }
  const base = structuredClone(raw);
  const latest = isPlainObject(raw.latest) ? structuredClone(raw.latest) : { stable: null, dev: null, beta: null };
  const packs = Object.hasOwn(raw, 'packs') ? structuredClone(raw.packs) : null;
  const announcements = Array.isArray(raw.announcements) ? raw.announcements.map((a) => structuredClone(a)) : [];
  const updatedAt = typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : formatIso(now());
  return {
    feed: {
      ...base,
      format: 1,
      updatedAt,
      pollSeconds: pollChecked.value,
      latest,
      packs,
      announcements,
    },
  };
}

export function kilnStatusService({ dir = '', now = Date.now } = {}) {
  const statusDir = String(dir || '').trim();
  const configured = Boolean(statusDir);
  const feedPath = configured ? path.join(statusDir, STATUS_FEED_FILENAME) : '';

  const readState = () => {
    if (!configured) return { configured: false, exists: false, feed: defaultFeed(now) };
    let text;
    try { text = readFileSync(feedPath, 'utf8'); } catch (error) {
      if (error?.code === 'ENOENT') return { configured: true, exists: false, feed: defaultFeed(now) };
      return { error: 'Status feed file could not be read.', status: 500 };
    }
    let parsed;
    try { parsed = JSON.parse(text); } catch {
      return { error: 'Status feed file contains invalid JSON.', status: 500 };
    }
    const normalized = normalizeExistingFeed(parsed, now);
    if (normalized.error) return normalized;
    return { configured: true, exists: true, feed: normalized.feed };
  };

  const writeFeedAtomic = (feed, { enforceCap = false } = {}) => {
    const payload = `${JSON.stringify(feed, null, 2)}\n`;
    if (enforceCap && Buffer.byteLength(payload, 'utf8') > STATUS_LIMITS.feedBytes) {
      return { error: `Status feed exceeds the ${STATUS_LIMITS.feedBytes / 1024} KiB launcher limit.`, status: 409 };
    }
    mkdirSync(statusDir, { recursive: true, mode: 0o755 });
    const tmpPath = path.join(statusDir, `.feed.json.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
    try {
      writeFileSync(tmpPath, payload, { encoding: 'utf8', mode: 0o644 });
      chmodSync(tmpPath, 0o644);
      renameSync(tmpPath, feedPath);
    } catch (error) {
      try { unlinkSync(tmpPath); } catch { /* best-effort cleanup */ }
      throw error;
    }
    return null;
  };

  const commit = (next, opts) => {
    try {
      return writeFeedAtomic(next, opts);
    } catch {
      return { error: 'Status feed file could not be written.', status: 500 };
    }
  };

  const upsertAnnouncement = (input) => {
    if (!configured) return { error: 'Kiln status feed is not configured on this server (KILN_STATUS_DIR).', status: 503 };
    const checked = validateAnnouncement(input);
    if (checked.error) return { error: checked.error, status: 400 };
    const state = readState();
    if (state.error) return state;
    const next = structuredClone(state.feed);
    const idx = next.announcements.findIndex((a) => a.id === checked.value.id);
    const created = idx < 0;
    if (created && next.announcements.length >= STATUS_LIMITS.announcements) {
      return { error: `At most ${STATUS_LIMITS.announcements} announcements may be stored at once.`, status: 409 };
    }
    if (created) next.announcements.unshift(checked.value);
    else next.announcements[idx] = checked.value;
    next.format = 1;
    next.updatedAt = formatIso(now());
    const writeErr = commit(next, { enforceCap: true });
    if (writeErr) return writeErr;
    return { ok: true, created, announcement: checked.value, feed: next };
  };

  const deleteAnnouncement = (input) => {
    if (!configured) return { error: 'Kiln status feed is not configured on this server (KILN_STATUS_DIR).', status: 503 };
    if (!isPlainObject(input) || Object.keys(input).some((k) => k !== 'id') || typeof input.id !== 'string' || !STATUS_ID_RE.test(input.id)) {
      return { error: 'Send { id } for a valid announcement id.', status: 400 };
    }
    const state = readState();
    if (state.error) return state;
    if (!state.exists) return { error: 'No such announcement.', status: 404 };
    const idx = state.feed.announcements.findIndex((a) => a.id === input.id);
    if (idx < 0) return { error: 'No such announcement.', status: 404 };
    const next = structuredClone(state.feed);
    const [removed] = next.announcements.splice(idx, 1);
    next.format = 1;
    next.updatedAt = formatIso(now());
    const writeErr = commit(next);
    if (writeErr) return writeErr;
    return { ok: true, id: input.id, removed, feed: next };
  };

  const updatePoll = (input) => {
    if (!configured) return { error: 'Kiln status feed is not configured on this server (KILN_STATUS_DIR).', status: 503 };
    const checked = validatePollSeconds(input);
    if (checked.error) return { error: checked.error, status: 400 };
    const state = readState();
    if (state.error) return state;
    const next = structuredClone(state.feed);
    next.format = 1;
    next.pollSeconds = checked.value;
    next.updatedAt = formatIso(now());
    const writeErr = commit(next);
    if (writeErr) return writeErr;
    return { ok: true, pollSeconds: next.pollSeconds, feed: next };
  };

  return {
    configured,
    feedPath,
    readState,
    upsertAnnouncement,
    deleteAnnouncement,
    updatePoll,
  };
}
