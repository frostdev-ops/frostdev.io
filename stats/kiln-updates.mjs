// Kiln's active launchers: how often the launcher asked for its update manifest (/kiln/updates/<channel>/latest.json),
// per day, channel, country, kind of program and system. Owner 2026-11-30: "count the update check on our side": the
// launcher asks once about 8 s after it starts and again every 6 hours while it stays open, so a day's count is close
// to the number of launcher starts that day. Only the launcher's own updater (user agent tauri-plugin-updater/<version>)
// counts as a launcher check; our own programs that read the feed (kiln-build-status, kiln-dev, ...) are "ours"
// (classifyFeedAgent), since 2026-12-07: from 2026-12-01 our build page's poller made about 17,000 requests a day.
// Counted from Cloudflare's own numbers, as the downloads are (stats/kiln-downloads.mjs): no IP address, no id, no User-Agent text is asked for or kept, and the server still
// keeps no access log for /kiln/updates/. Since Kiln 0.2.0-dev.32.3 every launcher build (the Nexus Mods build too,
// which has no update check) also sends one GET /kiln/game-start/<channel> per game start it makes, with the agent
// `kiln-launcher` and nothing else (not under /kiln/updates/: the Nexus build may hold nothing of an update feed);
// those are counted apart (`starts`), the same way, and nginx keeps no log of them either. Day files:
// $DATA_DIR/days/<day>.json; the dashboard reads $OUT_DIR/active.json (with another loader's public numbers beside them when COMPARE_REPO names its repository). docs/kiln-download-stats.md has the details.
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classifyAgent, classifyFeedAgent, daysToFetch, fetchLimits, fetchWindow, readDays, redactStatsError, writeAtomic } from './kiln-downloads.mjs';

const DAY_MS = 86_400_000;
const SETTLE_MS = 6 * 3_600_000;
/** Which rule classified a stored day's rows: absent = 1, every agent saying "kiln" or "tauri" was a launcher check;
 *  2 = only the launcher's updater is, our own programs are "ours" (stats/kiln-downloads.mjs classifyFeedAgent). A day
 *  stored under rule 1 is asked again once while Cloudflare still has it. */
export const CLASSIFIED = 2;
/** From this day our own programs may have read the feed under rule 1: the dev TUI (kiln-dev) since 2026-11-21 (a request
 *  every 10 minutes while it is open), the build page's poller since 2026-12-01 (about 12 a minute). A day from here that
 *  is stored under rule 1 and that Cloudflare no longer has is "inflated": it is shown as such, never as a real count. */
export const OWN_AGENTS_SINCE = '2026-11-21';
/** The days the estimate of game starts from checks is calibrated on: the last this many clean days. */
export const CALIBRATION_DAYS = 7;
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
    // an update check counts for the launcher only when its own updater sent it; a game start as it always has
    const classify = into === rows ? classifyFeedAgent : classifyAgent;
    const { client, os } = 'userAgent' in d ? classify(d.userAgent, { verifiedBot: d.verifiedBotCategory, newest }) : { client: 'unknown', os: '' };
    const key = JSON.stringify([channel, String(d.clientCountryName || ''), client, os || '']);
    into.set(key, (into.get(key) || 0) + n);
  }
  return { rows: list(rows), starts: list(starts), skipped };
}

/** The ratio game starts are estimated from checks with: game starts per launcher check (and the other way round),
 *  the median over the last [[CALIBRATION_DAYS]] clean days of the day's starts divided by its checks. A clean day is a
 *  final day whose checks are counted by the updater alone (not `inflated`) and that has at least 50 checks and 50 game
 *  starts. The first day with game starts is left out (only the launchers that had already updated to 0.2.0-dev.32.3 sent
 *  one); the median lets one odd day move it little. Null when fewer than two days qualify. `days` are summaries as
 *  [[buildUpdatesData]] makes them. */
export function startsPerCheck(days) {
  const first = days.findIndex((d) => d.starts > 0);
  const clean = days.filter((d, i) => i > first && first >= 0 && d.final && !d.inflated && d.launcher >= 50 && d.starts >= 50);
  const basis = clean.slice(-CALIBRATION_DAYS);
  if (basis.length < 2) return null;
  const ratios = basis.map((d) => d.starts / d.launcher).sort((a, b) => a - b);
  const mid = ratios.length >> 1;
  const ratio = ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2;
  return { startsPerCheck: Math.round(ratio * 1000) / 1000, checksPerStart: Math.round(1000 / ratio) / 1000, basis: basis.map((d) => d.day) };
}

/** What the dashboard reads: per day the launcher's checks (all, and per channel and system), its game starts (all, and
 *  per channel and country; none on days stored before they were counted), our own programs' reads of the feed (`ours`),
 *  everything else, and an estimate of game starts from the checks (checks times the game starts per check of clean days, see
 *  [[startsPerCheck]]; null for a day that is `inflated`). A day stored under the old rule (see [[CLASSIFIED]]) from
 *  [[OWN_AGENTS_SINCE]] on is `inflated`: its checks include our own programs' reads and must not be shown as real. */
export function buildUpdatesData(days, now, other = null) {
  const out = { generated: new Date(now).toISOString(), note: 'Launcher update checks: one about 8 s after the launcher starts, then every 6 hours while it is open, counted when the launcher\'s own updater (tauri-plugin-updater) sent it. Game starts: one per game start made through the launcher (Kiln 0.2.0-dev.32.3 on, every build). A count of requests, not of people.', days: [] };
  for (const day of days) {
    const sum = { day: day.day, final: !!day.final, launcher: 0, channels: {}, systems: {}, countries: {}, starts: 0, startChannels: {}, startCountries: {}, ours: 0, other: 0 };
    if (day.classified !== CLASSIFIED && day.day >= OWN_AGENTS_SINCE) sum.inflated = true;
    for (const [channel, country, client, os, n] of day.rows) {
      if (client === 'ours') { sum.ours += n; continue; }
      if (client !== 'launcher') { sum.other += n; continue; }
      sum.launcher += n;
      sum.channels[channel] = (sum.channels[channel] || 0) + n;
      sum.systems[os || 'unknown'] = (sum.systems[os || 'unknown'] || 0) + n;
      sum.countries[country || '?'] = (sum.countries[country || '?'] || 0) + n;
    }
    for (const [channel, country, client, , n] of day.starts || []) {
      if (client !== 'launcher') { sum.other += n; continue; }
      sum.starts += n;
      sum.startChannels[channel] = (sum.startChannels[channel] || 0) + n;
      sum.startCountries[country || '?'] = (sum.startCountries[country || '?'] || 0) + n;
    }
    out.days.push(sum);
  }
  const ratio = startsPerCheck(out.days);
  if (ratio) {
    out.normal = { ...ratio, note: 'Game starts estimated from checks = real launcher checks x game starts per check, the median of the last clean days: an estimate of game starts (Nexus builds included), not of launcher starts, and not a count.' };
    for (const d of out.days) if (!d.inflated && d.launcher > 0) d.estStarts = Math.round(d.launcher * ratio.startsPerCheck);
  }
  const inflated = out.days.filter((d) => d.inflated).map((d) => d.day);
  if (inflated.length) out.inflated = { days: inflated, note: 'Stored before our own programs were told apart from launchers (2026-12-07): their checks include our own build-status poller and the dev tool, so they are not real counts. A collection asks Cloudflare for them again while it still has them; a day it no longer has stays inflated.' };
  if (other) out.other = other;
  return out;
}

// ---- another loader's public numbers, for comparison ---------------------------------------------------------------
// ShroudForge's updater fetches the small `<release zip>.sha256` asset of its GitHub releases when it checks for an
// update (its bootstrap runs `--startup-check` at each game start), so that asset's public download counter grows by
// about one per check. GitHub shows only running totals: the last total of each day is kept, and a day's checks are
// that total minus the day before's. Only what GitHub shows anyone; nothing about ShroudForge's users is read.
// Its updater asks for the newest stable release's file, so a day is counted on that release alone. The sum over all
// releases is not a count of checks: shroudforge.net's build reads the checksum file of every release each time a build
// is published (website/tools/security-reports.mjs there), which adds one fetch per release per build. Twelve builds on
// 2026-12-17 made that day's sum 3,086 against 532 on the newest stable release.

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
  return { checks, zips, stable, stables, eras: otherLoaderEras(stables) };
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

/** The stable releases one stored total names, by tag. Totals stored before 2026-12-18 name only the newest one. */
function stableCounters(snapshot) {
  return new Map((snapshot.stables || (snapshot.stable ? [snapshot.stable] : [])).map((r) => [r.tag, r]));
}

/** The stored day totals -> per day: the checks and downloads since the day before's last total (null for the first).
 *  Checks are counted on the stable releases that were the newest during the day: the newest one at the day before's
 *  total, and any published since. The other releases' counters grow only when shroudforge.net's build reads them.
 *  A release that an older total does not name is read from the next total that does: its fetches since then count
 *  for the day it was replaced, so that day is `approx`. A total that names no stable release falls back to the sum. */
export function otherLoaderDays(snapshots) {
  const sorted = [...snapshots].sort((a, b) => a.day.localeCompare(b.day));
  const counters = sorted.map(stableCounters);
  const later = (tag, from) => { for (let j = from; j < counters.length; j++) if (counters[j].has(tag)) return counters[j].get(tag).checks; return null; };
  return sorted.map((s, i) => {
    const prev = sorted[i - 1];
    const next = Date.parse(`${s.day}T00:00:00Z`) - DAY_MS;
    const follows = prev && Date.parse(`${prev.day}T00:00:00Z`) === next;
    const day = { day: s.day, at: s.at, checksTotal: s.checks, zipsTotal: s.zips, checks: null, zips: follows ? Math.max(0, s.zips - prev.zips) : null };
    if (!follows) return day;
    const now = counters[i], before = counters[i - 1];
    if (!now.size || !before.size) return { ...day, checks: Math.max(0, s.checks - prev.checks) };
    const newest = [...before.values()].reduce((a, b) => (b.published > a.published ? b : a));
    const since = [...now.values()].filter((r) => Date.parse(r.published) > Date.parse(prev.at)).map((r) => r.tag);
    day.checks = 0;
    for (const tag of new Set([newest.tag, ...since])) {
      let count = now.get(tag)?.checks;
      if (count === undefined) { count = later(tag, i + 1); day.approx = true; }
      if (count !== null) day.checks += Math.max(0, count - (before.get(tag)?.checks || 0));
    }
    return day;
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
  return { repo, note: 'Fetches of the checksum file of its newest stable release, which its updater reads at each game start (GitHub\'s public download counter), per day from the difference of the daily totals. The other releases\' files are left out: its website build reads every one of them each time a build is published.', days: otherLoaderDays(snaps), average, eras: last?.eras || [], error: env.__otherError || undefined };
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
    // starts that arrived before this collection was deployed are not lost; so is a day stored under the old rule that
    // counted every agent saying "kiln" or "tauri" (our own build-status poller, the dev tool) as a launcher check
    // Without user agents nothing can be classified: then no stored final day is asked again, and one is never replaced by
    // an answer without them (a field Cloudflare refuses mid-run is dropped from `limits` for the rest of the run).
    const onDisk = readDays(env.DATA_DIR);
    const keep = new Set(onDisk.filter((day) => day.final).map((day) => day.day));
    const agents = () => limits.fields.includes('userAgent');
    const stored = agents() ? onDisk.map((day) => (Array.isArray(day.starts) && day.classified === CLASSIFIED ? day : { ...day, final: false })) : onDisk;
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
      if (!agents() && keep.has(name)) continue;
      writeAtomic(join(env.DATA_DIR, 'days', `${name}.json`), JSON.stringify({ day: name, fetched: run.at, classified: CLASSIFIED, final: now >= from + DAY_MS + SETTLE_MS, truncated: state.truncated - before, dropped: limits.dropped || [], skipped, rows, starts }));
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
