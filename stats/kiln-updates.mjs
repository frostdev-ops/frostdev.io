// Kiln's active launchers: how often the launcher asked for its update manifest (/kiln/updates/<channel>/latest.json),
// per day, channel, country, kind of program and system. Owner 2026-11-30: "count the update check on our side": the
// launcher asks once about 8 s after it starts and again every 6 hours while it stays open, so a day's count is close
// to the number of launcher starts that day. Counted from Cloudflare's own numbers, as the downloads are
// (stats/kiln-downloads.mjs): no IP address, no id, no User-Agent text is asked for or kept, and the server still
// keeps no access log for /kiln/updates/. Day files: $DATA_DIR/days/<day>.json; the dashboard reads
// $OUT_DIR/kiln-updates.json. docs/kiln-download-stats.md has the details.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classifyAgent, daysToFetch, fetchLimits, fetchWindow, readDays, redactStatsError, writeAtomic } from './kiln-downloads.mjs';

const DAY_MS = 86_400_000;
const SETTLE_MS = 6 * 3_600_000;
export const UPDATES_PREFIX = '/kiln/updates/';
export const UPDATES_SCOPE = { filters: [`clientRequestPath_like: "${UPDATES_PREFIX}%"`] };
const CHANNEL = /^\/kiln\/updates\/(stable|release|beta|dev)\/latest\.json$/;

/** Cloudflare's groups of one day -> rows [channel, country, client, os, requests], answered checks (status 200) of a
 *  channel's latest.json only. Everything else is counted in `skipped` by reason. */
export function reduceUpdateGroups(groups, newest) {
  const rows = new Map();
  const skipped = {};
  const skip = (why, n) => { skipped[why] = (skipped[why] || 0) + n; };
  for (const group of groups) {
    const d = group.dimensions || {};
    const n = Number(group.count) || 0;
    const channel = CHANNEL.exec(String(d.clientRequestPath || ''))?.[1];
    if (!channel) { skip('not a manifest', n); continue; }
    if (Number(d.edgeResponseStatus) !== 200) { skip(`status ${d.edgeResponseStatus}`, n); continue; }
    const { client, os } = 'userAgent' in d ? classifyAgent(d.userAgent, { verifiedBot: d.verifiedBotCategory, newest }) : { client: 'unknown', os: '' };
    const key = JSON.stringify([channel, String(d.clientCountryName || ''), client, os || '']);
    rows.set(key, (rows.get(key) || 0) + n);
  }
  return { rows: [...rows].map(([key, n]) => [...JSON.parse(key), n]).sort((a, b) => b[4] - a[4]), skipped };
}

/** What the dashboard reads: per day the launcher's checks (all, and per channel and system), and everything else. */
export function buildUpdatesData(days, now) {
  const out = { generated: new Date(now).toISOString(), note: 'Launcher update checks: one about 8 s after the launcher starts, then every 6 hours while it is open. A count of requests, not of people.', days: [] };
  for (const day of days) {
    const sum = { day: day.day, final: !!day.final, launcher: 0, channels: {}, systems: {}, countries: {}, other: 0 };
    for (const [channel, country, client, os, n] of day.rows) {
      if (client !== 'launcher') { sum.other += n; continue; }
      sum.launcher += n;
      sum.channels[channel] = (sum.channels[channel] || 0) + n;
      sum.systems[os || 'unknown'] = (sum.systems[os || 'unknown'] || 0) + n;
      sum.countries[country || '?'] = (sum.countries[country || '?'] || 0) + n;
    }
    out.days.push(sum);
  }
  return out;
}

export function renderUpdates(env, now = Date.now()) {
  mkdirSync(env.OUT_DIR, { recursive: true });
  writeAtomic(join(env.OUT_DIR, 'kiln-updates.json'), JSON.stringify(buildUpdatesData(readDays(env.DATA_DIR), now)));
}

export async function collectUpdates(env, now = Date.now()) {
  if (!env.CF_API_TOKEN) throw new Error('CF_API_TOKEN is not set');
  mkdirSync(join(env.DATA_DIR, 'days'), { recursive: true });
  const run = { at: new Date(now).toISOString(), ok: false };
  try {
    const limits = await fetchLimits(env);
    const wanted = daysToFetch(readDays(env.DATA_DIR), now, Math.max(1, Number(env.DAYS_BACK) || 3), limits.notOlderThan);
    const state = { queries: 0, truncated: 0 };
    const newest = env.NEWEST_FILE && existsSync(env.NEWEST_FILE) ? JSON.parse(readFileSync(env.NEWEST_FILE, 'utf8')) : undefined;
    for (const name of wanted) {
      const from = Date.parse(`${name}T00:00:00Z`);
      const before = state.truncated;
      const groups = await fetchWindow(env, limits, new Date(from), new Date(Math.min(from + DAY_MS, now)), state, UPDATES_SCOPE);
      const { rows, skipped } = reduceUpdateGroups(groups, newest);
      writeAtomic(join(env.DATA_DIR, 'days', `${name}.json`), JSON.stringify({ day: name, fetched: run.at, final: now >= from + DAY_MS + SETTLE_MS, truncated: state.truncated - before, dropped: limits.dropped || [], skipped, rows }));
    }
    Object.assign(run, { ok: true, days: wanted.length, queries: state.queries });
  } catch (error) {
    run.error = redactStatsError(`${error.name}: ${error.message}`, env);
  }
  writeAtomic(join(env.DATA_DIR, 'last-run.json'), JSON.stringify(run));
  renderUpdates(env, now);
  if (!run.ok) throw new Error(run.error);
  return run;
}
