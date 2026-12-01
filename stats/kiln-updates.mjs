// Kiln's active launchers: how often the launcher asked for its update manifest (/kiln/updates/<channel>/latest.json),
// per day, channel, country, kind of program and system. Owner 2026-11-30: "count the update check on our side": the
// launcher asks once about 8 s after it starts and again every 6 hours while it stays open, so a day's count is close
// to the number of launcher starts that day. Counted from Cloudflare's own numbers, as the downloads are
// (stats/kiln-downloads.mjs): no IP address, no id, no User-Agent text is asked for or kept, and the server still
// keeps no access log for /kiln/updates/. Since Kiln 0.2.0-dev.32.3 every launcher build (the Nexus Mods build too,
// which has no update check) also sends one GET /kiln/game-start/<channel> per game start it makes, with the agent
// `kiln-launcher` and nothing else (not under /kiln/updates/: the Nexus build may hold nothing of an update feed);
// those are counted apart (`starts`), the same way, and nginx keeps no log of them either. Day files:
// $DATA_DIR/days/<day>.json; the dashboard reads $OUT_DIR/active.json (with another loader's public numbers beside them when COMPARE_REPO names its repository). docs/kiln-download-stats.md has the details.
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classifyAgent, daysToFetch, fetchLimits, fetchWindow, readDays, redactStatsError, writeAtomic } from './kiln-downloads.mjs';

const DAY_MS = 86_400_000;
const SETTLE_MS = 6 * 3_600_000;
export const UPDATES_PREFIX = '/kiln/updates/';
export const UPDATES_SCOPE = { filters: [`clientRequestPath_like: "${UPDATES_PREFIX}%"`] };
export const STARTS_PREFIX = '/kiln/game-start/';
export const STARTS_SCOPE = { filters: [`clientRequestPath_like: "${STARTS_PREFIX}%"`] };
const CHANNEL = /^\/kiln\/updates\/(stable|release|beta|dev)\/latest\.json$/;
const GAME_START = /^\/kiln\/game-start\/(stable|release|beta|dev)$/;
/** A game start counts whatever nginx answered short of a server error: 204 once its location is deployed, 404 before
 *  (the launcher's request arrived either way; it never reads the answer). */
const startCounts = (status) => status >= 200 && status < 500;

/** Cloudflare's groups of one day -> rows [channel, country, client, os, requests]: `rows`, answered checks (status
 *  200) of a channel's latest.json; `starts`, the game-start requests of a channel ([[startCounts]]). Everything else
 *  is counted in `skipped` by reason. */
export function reduceUpdateGroups(groups, newest) {
  const rows = new Map(), starts = new Map();
  const skipped = {};
  const skip = (why, n) => { skipped[why] = (skipped[why] || 0) + n; };
  const list = (m) => [...m].map(([key, n]) => [...JSON.parse(key), n]).sort((a, b) => b[4] - a[4]);
  for (const group of groups) {
    const d = group.dimensions || {};
    const n = Number(group.count) || 0;
    const path = String(d.clientRequestPath || '');
    const status = Number(d.edgeResponseStatus);
    let into = rows, channel = CHANNEL.exec(path)?.[1];
    if (channel) {
      if (status !== 200) { skip(`status ${d.edgeResponseStatus}`, n); continue; }
    } else if ((channel = GAME_START.exec(path)?.[1])) {
      into = starts;
      if (!startCounts(status)) { skip(`game start, status ${d.edgeResponseStatus}`, n); continue; }
    } else { skip('not a manifest', n); continue; }
    const { client, os } = 'userAgent' in d ? classifyAgent(d.userAgent, { verifiedBot: d.verifiedBotCategory, newest }) : { client: 'unknown', os: '' };
    const key = JSON.stringify([channel, String(d.clientCountryName || ''), client, os || '']);
    into.set(key, (into.get(key) || 0) + n);
  }
  return { rows: list(rows), starts: list(starts), skipped };
}

/** What the dashboard reads: per day the launcher's checks (all, and per channel and system), its game starts (all, and
 *  per channel; none on days stored before they were counted), and everything else. */
export function buildUpdatesData(days, now, other = null) {
  const out = { generated: new Date(now).toISOString(), note: 'Launcher update checks: one about 8 s after the launcher starts, then every 6 hours while it is open. Game starts: one per game start made through the launcher (Kiln 0.2.0-dev.32.3 on, every build). A count of requests, not of people.', days: [] };
  for (const day of days) {
    const sum = { day: day.day, final: !!day.final, launcher: 0, channels: {}, systems: {}, countries: {}, starts: 0, startChannels: {}, other: 0 };
    for (const [channel, country, client, os, n] of day.rows) {
      if (client !== 'launcher') { sum.other += n; continue; }
      sum.launcher += n;
      sum.channels[channel] = (sum.channels[channel] || 0) + n;
      sum.systems[os || 'unknown'] = (sum.systems[os || 'unknown'] || 0) + n;
      sum.countries[country || '?'] = (sum.countries[country || '?'] || 0) + n;
    }
    for (const [channel, , client, , n] of day.starts || []) {
      if (client !== 'launcher') { sum.other += n; continue; }
      sum.starts += n;
      sum.startChannels[channel] = (sum.startChannels[channel] || 0) + n;
    }
    out.days.push(sum);
  }
  if (other) out.other = other;
  return out;
}

// ---- another loader's public numbers, for comparison ---------------------------------------------------------------
// ShroudForge's updater fetches the small `<release zip>.sha256` asset of its GitHub releases when it checks for an
// update (its bootstrap runs `--startup-check` at each game start), so that asset's public download counter grows by
// about one per check. GitHub shows only running totals: the last total of each day is kept, and a day's checks are
// that total minus the day before's. Only what GitHub shows anyone; nothing about ShroudForge's users is read.

/** The totals of one repository's release assets: checks (`*.zip.sha256`) and downloads (`*.zip` of the loader). */
export async function otherLoaderTotals(repo, { fetcher = fetch, token = '' } = {}) {
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'frostdev-stats', ...(token && { authorization: `Bearer ${token}` }) };
  let checks = 0, zips = 0, stable = null;
  const stables = [];
  for (let page = 1; page <= 10; page++) {
    const res = await fetcher(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`, { headers });
    if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${repo}`);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error('GitHub answered something other than a list of releases');
    for (const r of list) {
      if (r.draft) continue;
      let c = 0;
      for (const a of r.assets || []) {
        const n = Number(a.download_count) || 0;
        if (/^shroudforge-.*\.zip\.sha256$/i.test(a.name)) { checks += n; c += n; } else if (/^shroudforge-.*\.zip$/i.test(a.name)) zips += n;
      }
      // the newest release that is not a pre-release: its own counter over its age is an average to start from
      if (!r.prerelease && c > 0 && (!stable || r.published_at > stable.published)) stable = { tag: r.tag_name, published: r.published_at, checks: c };
      if (!r.prerelease && c > 0) stables.push({ tag: r.tag_name, published: r.published_at, checks: c });
    }
    if (list.length < 100) break;
  }
  return { checks, zips, stable, eras: otherLoaderEras(stables) };
}

/** Each stable release's checks per day over the time it was the newest one (the newest: until now). A release's counter
 *  keeps growing a little after the next one is out (players who have not updated), so an era is an estimate; eras
 *  shorter than two days or with under 500 checks say too little and are left out. */
export function otherLoaderEras(stables, now = Date.now()) {
  const sorted = [...stables].sort((a, b) => a.published.localeCompare(b.published));
  const eras = [];
  for (let i = 0; i < sorted.length; i++) {
    const from = Date.parse(sorted[i].published), to = i + 1 < sorted.length ? Date.parse(sorted[i + 1].published) : now;
    const days = (to - from) / DAY_MS;
    if (days < 2 || sorted[i].checks < 500) continue;
    eras.push({ tag: sorted[i].tag, from: sorted[i].published.slice(0, 10), to: new Date(to).toISOString().slice(0, 10), days: Math.round(days * 10) / 10, perDay: Math.round(sorted[i].checks / days) });
  }
  return eras;
}

/** The stored day totals -> per day: the checks and downloads since the day before's last total (null for the first). */
export function otherLoaderDays(snapshots) {
  const sorted = [...snapshots].sort((a, b) => a.day.localeCompare(b.day));
  return sorted.map((s, i) => {
    const prev = sorted[i - 1];
    const next = Date.parse(`${s.day}T00:00:00Z`) - DAY_MS;
    const follows = prev && Date.parse(`${prev.day}T00:00:00Z`) === next;
    return { day: s.day, at: s.at, checksTotal: s.checks, zipsTotal: s.zips, checks: follows ? Math.max(0, s.checks - prev.checks) : null, zips: follows ? Math.max(0, s.zips - prev.zips) : null };
  });
}

function readOther(dataDir) {
  const dir = join(dataDir, 'other');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => /^\d{4}-\d\d-\d\d\.json$/.test(name)).sort().map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')));
}

function otherData(env, now) {
  const repo = env.COMPARE_REPO || '';
  if (!repo) return null;
  const snaps = readOther(env.DATA_DIR);
  const last = snaps.at(-1);
  let average = null;
  if (last?.stable?.published) {
    const days = (Date.parse(last.at) - Date.parse(last.stable.published)) / DAY_MS;
    if (days >= 1) average = { tag: last.stable.tag, since: last.stable.published.slice(0, 10), days: Math.round(days * 10) / 10, perDay: Math.round(last.stable.checks / days) };
  }
  return { repo, note: 'Fetches of the release checksum file its updater reads at each game start (GitHub\'s public download counter), per day from the difference of the daily totals.', days: otherLoaderDays(snaps), average, eras: last?.eras || [], error: env.__otherError || undefined };
}

export function renderUpdates(env, now = Date.now()) {
  mkdirSync(env.OUT_DIR, { recursive: true });
  writeAtomic(join(env.OUT_DIR, 'active.json'), JSON.stringify(buildUpdatesData(readDays(env.DATA_DIR), now, otherData(env, now))));
}

export async function collectUpdates(env, now = Date.now(), options = {}) {
  if (!env.CF_API_TOKEN) throw new Error('CF_API_TOKEN is not set');
  mkdirSync(join(env.DATA_DIR, 'days'), { recursive: true });
  const run = { at: new Date(now).toISOString(), ok: false };
  try {
    const limits = await fetchLimits(env);
    // a day stored before game starts were counted (no `starts`) is asked again once while Cloudflare still has it, so
    // starts that arrived before this collection was deployed are not lost
    const stored = readDays(env.DATA_DIR).map((day) => (Array.isArray(day.starts) ? day : { ...day, final: false }));
    const wanted = daysToFetch(stored, now, Math.max(1, Number(env.DAYS_BACK) || 3), limits.notOlderThan);
    const state = { queries: 0, truncated: 0 };
    const newest = env.NEWEST_FILE && existsSync(env.NEWEST_FILE) ? JSON.parse(readFileSync(env.NEWEST_FILE, 'utf8')) : undefined;
    for (const name of wanted) {
      const from = Date.parse(`${name}T00:00:00Z`);
      const before = state.truncated;
      const window = [new Date(from), new Date(Math.min(from + DAY_MS, now))];
      // the update checks, then the game starts (two queries of the same shape: one path prefix each)
      const groups = [...await fetchWindow(env, limits, ...window, state, UPDATES_SCOPE), ...await fetchWindow(env, limits, ...window, state, STARTS_SCOPE)];
      const { rows, starts, skipped } = reduceUpdateGroups(groups, newest);
      writeAtomic(join(env.DATA_DIR, 'days', `${name}.json`), JSON.stringify({ day: name, fetched: run.at, final: now >= from + DAY_MS + SETTLE_MS, truncated: state.truncated - before, dropped: limits.dropped || [], skipped, rows, starts }));
    }
    Object.assign(run, { ok: true, days: wanted.length, queries: state.queries });
  } catch (error) {
    run.error = redactStatsError(`${error.name}: ${error.message}`, env);
  }
  // the other loader's totals: its failure never fails Kiln's own count; the dashboard shows why
  if (env.COMPARE_REPO) {
    try {
      const totals = await otherLoaderTotals(env.COMPARE_REPO, { fetcher: options.fetcher || fetch, token: env.GITHUB_TOKEN || '' });
      mkdirSync(join(env.DATA_DIR, 'other'), { recursive: true });
      const day = new Date(now).toISOString().slice(0, 10);
      writeAtomic(join(env.DATA_DIR, 'other', `${day}.json`), JSON.stringify({ day, at: run.at, ...totals }));
    } catch (error) {
      env = { ...env, __otherError: redactStatsError(String(error.message || error), env).slice(0, 200) };
    }
  }
  writeAtomic(join(env.DATA_DIR, 'last-run.json'), JSON.stringify(run));
  renderUpdates(env, now);
  if (!run.ok) throw new Error(run.error);
  return run;
}
