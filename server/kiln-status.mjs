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
});

const ANNOUNCEMENT_KEYS = new Set([
  'id', 'severity', 'title', 'body', 'actionLabel', 'actionUrl',
  'channels', 'distributions', 'minVersion', 'maxVersion',
  'dismissible', 'notify', 'startsAt', 'expiresAt',
]);
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,6}))?)?(Z|[+-]\d{2}:\d{2})$/;
const VERSION_RE = /^[0-9]+(?:\.[0-9]+){1,2}(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const length = (s) => [...s].length;
const cleanText = (s, lines = false) => (lines
  ? s.replace(/\r\n?/g, '\n').replace(/[\p{Cc}\p{Cf}]/gu, (c) => (c === '\n' ? c : ' ')).replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n')
  : s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')).trim();
const formatIso = (ms) => new Date(ms).toISOString().replace(/\.000Z$/, 'Z');

function validateTimestamp(value, label) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: `${label} must be an ISO-8601 timestamp.` };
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
  const raw = cleanText(value, false);
  if (!raw) return { value: null };
  if (/\s/.test(raw)) return { error: 'Action URL must not contain spaces.' };
  let url;
  try { url = new URL(raw); } catch { return { error: 'Action URL must be a valid https:// URL.' }; }
  if (url.protocol !== 'https:' || !url.hostname) {
    return { error: 'Action URL must use https:// only.' };
  }
  if (url.username || url.password) {
    return { error: 'Action URL must not include a username or password.' };
  }
  if (length(url.href) > STATUS_LIMITS.actionUrl) {
    return { error: `Action URL must be at most ${STATUS_LIMITS.actionUrl} characters.` };
  }
  return { value: url.href };
}

function validateVersion(value, label) {
  if (value === undefined || value === null || value === '') return { value: null };
  if (typeof value !== 'string') return { error: `${label} must be text.` };
  const raw = cleanText(value, false);
  if (!raw) return { value: null };
  if (length(raw) > STATUS_LIMITS.version || !VERSION_RE.test(raw)) {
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
  if (typeof input.min !== 'number' || !Number.isFinite(input.min)
    || typeof input.max !== 'number' || !Number.isFinite(input.max)) {
    return { error: 'Poll min and max must be finite numbers.' };
  }
  const min = Math.min(STATUS_POLL_MAX, Math.max(STATUS_POLL_MIN, Math.round(input.min)));
  const max = Math.min(STATUS_POLL_MAX, Math.max(STATUS_POLL_MIN, Math.round(input.max)));
  if (input.min > input.max || min > max) {
    return { error: 'Minimum poll interval must be less than or equal to maximum.' };
  }
  return { value: { min, max } };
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

  const channels = validateSubset(input.channels, STATUS_CHANNELS, 'channels');
  if (channels.error) return { error: channels.error };

  const distributions = validateSubset(input.distributions, STATUS_DISTRIBUTIONS, 'distributions');
  if (distributions.error) return { error: distributions.error };

  const minVersion = validateVersion(input.minVersion, 'minVersion');
  if (minVersion.error) return { error: minVersion.error };

  const maxVersion = validateVersion(input.maxVersion, 'maxVersion');
  if (maxVersion.error) return { error: maxVersion.error };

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

function normalizeExistingFeed(raw, now) {
  if (!isPlainObject(raw)) return { error: 'Status feed file must be a JSON object.', status: 500 };
  if (raw.format !== undefined && raw.format !== 1) {
    return { error: `Unsupported status feed format (${String(raw.format)}).`, status: 500 };
  }
  const pollChecked = isPlainObject(raw.pollSeconds) ? validatePollSeconds({ min: raw.pollSeconds.min, max: raw.pollSeconds.max }) : null;
  const pollSeconds = pollChecked?.value || { ...STATUS_DEFAULT_POLL };
  const latest = isPlainObject(raw.latest) ? structuredClone(raw.latest) : { stable: null, dev: null, beta: null };
  const packs = Object.hasOwn(raw, 'packs') ? structuredClone(raw.packs) : null;
  const announcements = Array.isArray(raw.announcements) ? raw.announcements.filter(isPlainObject).map((a) => structuredClone(a)) : [];
  const updatedAt = typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : formatIso(now());
  return {
    feed: {
      format: 1,
      updatedAt,
      pollSeconds,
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

  const writeFeedAtomic = (feed) => {
    mkdirSync(statusDir, { recursive: true });
    const tmpPath = path.join(statusDir, `.feed.json.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
    const payload = `${JSON.stringify(feed, null, 2)}\n`;
    try {
      writeFileSync(tmpPath, payload, { encoding: 'utf8', mode: 0o644 });
      chmodSync(tmpPath, 0o644);
      renameSync(tmpPath, feedPath);
    } catch (error) {
      try { unlinkSync(tmpPath); } catch { /* best-effort cleanup */ }
      throw error;
    }
  };

  const commit = (next) => {
    try {
      writeFeedAtomic(next);
    } catch {
      return { error: 'Status feed file could not be written.', status: 500 };
    }
    return null;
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
    const writeErr = commit(next);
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
