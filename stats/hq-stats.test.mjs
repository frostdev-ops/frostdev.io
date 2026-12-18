// Tests of frostdev HQ's other numbers. Requests to Cloudflare and other public sources use in-process fixtures.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import vm from 'node:vm';
import test from 'node:test';
import { buildSiteData, collectSite, isGlaze, pageOf, reduceSiteGroups } from './site-pages.mjs';
import { assetKind, buildPublicData, collectPublic, cwsUsers, github, SOURCES } from './public-numbers.mjs';
import { collectAll } from './collect.mjs';
import { classifyFeedAgent } from './kiln-downloads.mjs';

const ZONE = '0123456789abcdef0123456789abcdef';
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36';
const at = (day, hour = 12) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
const tmp = (t) => { const dir = mkdtempSync(join(tmpdir(), 'hq-stats-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };

/** Cloudflare's stand-in. An event: {at, host, path, type, status, agent, country, referrer, bytes}. A query counts the
 *  events its scope's filters match, grouped by the dimensions it asks for. */
function cloudflare(t, events, { fail } = {}) {
  const state = { queries: [], fail };
  const url = 'https://cloudflare.invalid/graphql';
  t.mock.method(globalThis, 'fetch', async (endpoint, init) => {
    assert.equal(endpoint, url);
    const { query } = JSON.parse(init.body);
    state.queries.push(query);
    const send = (value) => Response.json(value);
    const failure = typeof state.fail === 'function' ? state.fail(query) : state.fail;
    if (failure) return send({ data: null, errors: [{ message: failure }] });
    if (query.includes('settings')) return send({ data: { viewer: { zones: [{ settings: { httpRequestsAdaptiveGroups: { enabled: true, maxDuration: 2_592_000, maxPageSize: 10_000, notOlderThan: 2_678_400,
      availableFields: ['count', ...['clientRequestPath', 'clientCountryName', 'edgeResponseStatus', 'userAgent', 'verifiedBotCategory', 'clientRefererHost', 'requestSource', 'clientRequestHTTPMethodName'].map((n) => `dimensions_${n}`)] } } }] } } });
    const wanted = /dimensions \{ ([^}]+) \}/.exec(query)[1].trim().split(/\s+/);
    const from = Date.parse(/datetime_geq: "([^"]+)"/.exec(query)[1]), to = Date.parse(/datetime_lt: "([^"]+)"/.exec(query)[1]);
    const prefix = /clientRequestPath_like: "([^"%]*)%"/.exec(query)?.[1];
    const host = /clientRequestHTTPHost: "([^"]+)"/.exec(query)?.[1];
    const type = /edgeResponseContentTypeName: "([^"]+)"/.exec(query)?.[1];
    const status = /edgeResponseStatus: (\d+)/.exec(query)?.[1];
    const method = /clientRequestHTTPMethodName: "([^"]+)"/.exec(query)?.[1];
    const source = /requestSource: "([^"]+)"/.exec(query)?.[1];
    const value = { clientRequestPath: 'path', clientCountryName: 'country', edgeResponseStatus: 'status', userAgent: 'agent', verifiedBotCategory: 'bot', clientRefererHost: 'referrer' };
    const groups = new Map();
    for (const e of events) {
      if (e.at < from || e.at >= to || (prefix !== undefined && !e.path.startsWith(prefix)) || (host && e.host !== host) || (type && e.type !== type) || (status && String(e.status) !== status)) continue;
      if ((method && (e.method || 'GET') !== method) || (source && (e.source || 'eyeball') !== source)) continue;
      const dimensions = Object.fromEntries(wanted.map((name) => [name, e[value[name]] ?? '']));
      const key = JSON.stringify(dimensions);
      const group = groups.get(key) || { count: 0, sum: { edgeResponseBytes: 0 }, avg: { sampleInterval: 1 }, dimensions };
      group.count += 1; group.sum.edgeResponseBytes += e.bytes || 0; group.avg.sampleInterval = Math.max(group.avg.sampleInterval, e.sample || 1);
      groups.set(key, group);
    }
    return send({ data: { viewer: { zones: [{ httpRequestsAdaptiveGroups: [...groups.values()] }] } } });
  });
  state.env = { CF_API: url, CF_API_TOKEN: 'secret-token-for-tests', CF_ZONE_ID: ZONE };
  return state;
}
const view = (day, path, extra = {}) => ({ at: at(day), host: 'frostdev.io', path, type: 'html', status: 200, agent: CHROME, country: 'US', referrer: '', ...extra });

/** A built site with a few pages, as the static site's build lays them out. */
function site(dir) {
  for (const page of ['', 'kiln', 'kiln/wiki/install', 'guides/rimeward-first-workspace', 'glaze', 'glaze/looks', 'guides/glaze-chrome', 'privacy', 's/abc123token', 'rimeward/settings']) {
    mkdirSync(join(dir, page), { recursive: true });
    writeFileSync(join(dir, page, 'index.html'), '<!doctype html>');
  }
  return dir;
}

test('only the public site\'s own pages count, and no path naming Glaze ever does', (t) => {
  const dir = site(join(tmp(t), 'site'));
  for (const [path, page] of [['/', '/'], ['/kiln', '/kiln'], ['/kiln/', '/kiln'], ['/kiln/wiki/install', '/kiln/wiki/install'], ['/kiln/wiki/install/', '/kiln/wiki/install'], ['/kiln/wiki/install/index.html', '/kiln/wiki/install'],
    ['/kiln/downloads/0.2.0-dev.29/sdk/api/Kiln.Mods.html', '/kiln/downloads/*/sdk/api/'], ['/privacy', '/privacy']]) assert.equal(pageOf(path, dir), page, path);
  for (const path of ['/glaze', '/glaze/looks', '/Glaze/', '/gl%61ze', '/guides/glaze-chrome', '/guides/GLAZE-chrome', '/kiln/../glaze', '/login', '/dash', '/s/abc123token',
    '/index.html', '/rimeward/settings', '/kiln/missing', '/kiln/%2e%2e/glaze', 'kiln', '', null, `/${'a'.repeat(300)}`, '/kiln//wiki', '/%E0%A4%A', '/kiln/downloads/1.0/sdk/api/%25bad']) assert.equal(pageOf(path, dir), null, String(path));
  assert.ok(isGlaze('/gl%61ze/looks')); assert.ok(isGlaze('/guides/glaze-agents')); assert.ok(!isGlaze('/kiln/wiki/glass'));
  assert.equal(pageOf('/guides/anything'), null); assert.equal(pageOf('/'), null); assert.equal(pageOf('/', join(dir, 'missing')), null);
});

test('only public pages affect saved rows or sampling, and only browsers keep a system or referrer', (t) => {
  const siteDir = site(join(tmp(t), 'site'));
  const g = (path, count, d = {}) => ({ count, avg: { sampleInterval: 1 }, dimensions: { clientRequestPath: path, clientCountryName: 'DE', userAgent: CHROME, verifiedBotCategory: '', clientRefererHost: 'www.Google.com', ...d } });
  const excluded = ['/glaze', '/gl%61ze', '/gl%2561ze', '/%xx/gl%61ze', '/guides/glaze-chrome', '/login', '/s/abc123token'];
  const result = reduceSiteGroups([g('/kiln', 3), g('/kiln/', 2), ...excluded.map((p) => ({ ...g(p, 50), avg: { sampleInterval: 91 } })),
    g('/kiln', 4, { userAgent: 'Googlebot/2.1 (+http://www.google.com/bot.html)' }), g('/kiln', 2, { userAgent: 'curl/8.0 (Linux)' }),
    g('/', 1, { clientCountryName: 'not a code' })], { newest: { chrome: 157, firefox: 160 }, siteDir });
  const { rows } = result;
  assert.deepEqual(rows, [['/', 'XX', 'browser', 'windows', 'google.com', 1], ['/kiln', 'DE', 'bot', '', '', 4], ['/kiln', 'DE', 'browser', 'windows', 'google.com', 5], ['/kiln', 'DE', 'tool', '', '', 2]]);
  assert.deepEqual(result, { rows, sampled: 1 });
});

test('site.json holds the last 120 days with the gaps filled, and nothing about Glaze', () => {
  const now = at('2026-11-18');
  const days = [{ day: '2026-06-01', final: true, rows: [['/kiln', 'US', 'browser', 'linux', '', 9]] },
    { day: '2026-11-15', final: true, rows: [['/kiln', 'US', 'browser', 'linux', '', 2], ['/glaze', 'US', 'browser', 'linux', '', 5]] },
    { day: '2026-11-17', final: false, rows: [['/', 'CA', 'bot', '', '', 3]] }];
  const data = buildSiteData(days, now);
  assert.deepEqual(data.days.map((d) => d.day), ['2026-11-15', '2026-11-16', '2026-11-17']);
  assert.equal(data.days[1].missing, true);
  assert.deepEqual(data.pages, ['/kiln', '/']);
  assert.deepEqual(data.rows, [[0, 0, 0, 0, 0, 0, 2], [2, 1, 1, 1, 1, 0, 3]]);
  assert.match(data.notes[0], /1 day was never collected/);
});

test('a site collection asks Cloudflare for frostdev.io\'s HTML pages only and stores no Glaze path, token or User-Agent', async (t) => {
  const dir = tmp(t), now = at('2026-11-13', 15);
  const cf = cloudflare(t, [view('2026-11-13', '/kiln'), view('2026-11-13', '/glaze/looks', { sample: 39 }), view('2026-11-12', '/guides/glaze-chrome'),
    view('2026-11-13', '/s/abc123token'), view('2026-11-13', '/kiln', { method: 'POST' }), view('2026-11-13', '/kiln', { source: 'edgeWorkerFetch' }),
    view('2026-11-13', '/kiln', { host: 'sim.frostdev.io' }), view('2026-11-13', '/kiln', { type: 'js' }), view('2026-11-13', '/kiln', { status: 404 }),
    view('2026-11-12', '/kiln/wiki/install', { referrer: 'www.nexusmods.com', country: 'DE' })]);
  const env = { ...cf.env, DATA_DIR: join(dir, 'site'), OUT_DIR: join(dir, 'out'), SITE_DIR: site(join(dir, 'built')) };
  const run = await collectSite(env, now);
  assert.equal(run.ok, true);
  const data = cf.queries.filter((q) => q.includes('httpRequestsAdaptiveGroups(limit'));
  assert.ok(data.length >= 1 && data.every((q) => q.includes('clientRequestHTTPHost: "frostdev.io"') && q.includes('edgeResponseContentTypeName: "html"') && q.includes('edgeResponseStatus: 200') && q.includes('clientRequestHTTPMethodName: "GET"') && q.includes('requestSource: "eyeball"')));
  const stored = readdirSync(join(env.DATA_DIR, 'days')).map((n) => readFileSync(join(env.DATA_DIR, 'days', n), 'utf8')).join('\n');
  assert.doesNotMatch(stored, /glaze|abc123token|Mozilla|"skipped"|"sampled":39/i);
  const out = readFileSync(join(env.OUT_DIR, 'site.json'), 'utf8');
  assert.ok(!/glaze/i.test(out)); assert.ok(!out.includes('secret-token-for-tests'));
  const json = JSON.parse(out);
  assert.equal(json.rows.reduce((s, r) => s + r[6], 0), 2, 'the one /kiln view and the wiki page');
  assert.deepEqual(json.referrers.sort(), ['', 'nexusmods.com']);
  cf.fail = 'Authentication error for secret-token-for-tests';
  await assert.rejects(collectSite(env, now + 3_600_000), /\[token\]/);
  const after = JSON.parse(readFileSync(join(env.OUT_DIR, 'site.json'), 'utf8'));
  assert.match(after.alerts[0], /failed: Authentication error for \[token\]/); assert.equal(after.rows.length, json.rows.length);
});

test('the site collector fails closed on a missing build or a refused GET filter and preserves the previous rows', async (t) => {
  const dir = tmp(t), now = at('2026-11-13', 15);
  const cf = cloudflare(t, [view('2026-11-13', '/kiln')]);
  const env = { ...cf.env, DATA_DIR: join(dir, 'site'), OUT_DIR: join(dir, 'out'), SITE_DIR: site(join(dir, 'built')) };
  await collectSite(env, now);
  const filename = join(env.DATA_DIR, 'days', '2026-11-13.json');
  const saved = readFileSync(filename, 'utf8');
  const queriesBefore = cf.queries.length;
  await assert.rejects(collectSite({ ...env, SITE_DIR: '' }, now), /SITE_DIR does not contain the built site/);
  assert.equal(cf.queries.length, queriesBefore);
  cf.fail = (query) => query.includes('clientRequestHTTPMethodName') && 'Unknown field "clientRequestHTTPMethodName"';
  await assert.rejects(collectSite(env, now), /Unknown field "clientRequestHTTPMethodName"/);
  assert.equal(cf.queries.length, queriesBefore + 2);
  assert.equal(readFileSync(filename, 'utf8'), saved);
});

/** A fake fetch for GitHub, Nexus, Firefox Add-ons and the Chrome Web Store. */
const fakeFetch = (over = {}) => async (url, init = {}) => {
  const u = new URL(url);
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
  if (over[u.host]) return over[u.host](u, init);
  if (u.host === 'api.github.com' && u.pathname.endsWith('/releases')) return json(u.searchParams.get('page') === '1' ? [
    { tag_name: 'v2', published_at: '2026-11-15T00:00:00Z', assets: [{ name: 'glaze-2-safari-macos.dmg', download_count: 4 }, { name: 'glaze-v2.zip', download_count: 3 }, { name: 'SHA256SUMS', download_count: 99 }, { name: 'glaze-2.dmg.sha256', download_count: 9 }] },
    { tag_name: 'v1', published_at: '2026-11-01T00:00:00Z', draft: true, assets: [{ name: 'x.zip', download_count: 50 }] },
  ] : []);
  if (u.host === 'api.github.com') return json({ stargazers_count: 6, forks_count: 2, subscribers_count: 1, open_issues_count: 17, pushed_at: '2026-11-18T00:00:00Z' });
  if (u.host === 'api.nexusmods.com') { assert.equal(init.method, 'POST'); return json({ data: { mods: { nodes: [{ modId: 301, downloads: 504, endorsements: 8, version: '0.2.0-dev.29.17', updatedAt: 'x' }] } } }); }
  if (u.host === 'addons.mozilla.org') return json({ average_daily_users: 1, weekly_downloads: 2, ratings: { average: 0, count: 0 }, current_version: { version: '4.0.9' } });
  if (u.host === 'chromewebstore.google.com') return new Response('<div><a href="/category">Functionality &amp; UI</a>1,232 users</div><div>Average rating 4.7 out of 5 stars.</div>');
  throw new Error(`unexpected ${url}`);
};

test('release assets are counted by kind, without checksums or the update feed; the store page says how many users', () => {
  assert.deepEqual(['glaze-4.0.9-safari-macos.dmg', 'glaze-4.0.9-safari-macos.zip', 'glaze-v4.0.9.zip', 'glaze-v4.0.9-firefox.zip', 'glaze-mcp-4.0.9.mcpb', 'SHA256SUMS', 'a.dmg.sha256', 'appcast.xml', 'x.sig', 'kiln_x64-setup.exe', 'kiln.AppImage', 'notes.txt'].map(assetKind),
    ['mac', 'mac-zip', 'chrome', 'firefox', 'mcp', null, null, null, null, 'windows', 'linux', 'other']);
  assert.equal(cwsUsers('<a>Productivity</a>32 users</div>'), 32);
  assert.equal(cwsUsers('<a>x</a> 10,000+ users <'), 10000);
  assert.equal(cwsUsers('<p>no count here</p>'), null);
});

test('the public numbers keep the latest answer of each day; a failing source keeps today\'s earlier one and says why', async (t) => {
  const dir = tmp(t), env = { DATA_DIR: join(dir, 'public'), OUT_DIR: join(dir, 'out'), GITHUB_TOKEN: 'gh-secret' };
  const now = at('2026-11-18', 10);
  const first = await collectPublic(env, now, { fetcher: fakeFetch() });
  assert.equal(first.ok, true); assert.deepEqual(first.failed, []);
  const pub = JSON.parse(readFileSync(join(env.OUT_DIR, 'public.json'), 'utf8'));
  const gh = pub.sources['github:glaze'].latest;
  assert.equal(gh.downloads, 7, 'the draft and the checksums are left out'); assert.deepEqual(gh.releases[0].kinds, { mac: 4, chrome: 3 });
  assert.equal(pub.sources['nexus:kiln'].latest.downloads, 504); assert.equal(pub.sources['cws:glaze'].latest.users, 1232); assert.equal(pub.sources['amo:glaze'].latest.users, 1);
  assert.deepEqual(pub.history.map((p) => p.day), ['2026-11-18']); assert.equal(pub.history[0]['nexus:kiln'].downloads, 504);
  // an hour later the store page changed and GitHub is down; the token never reaches a message
  const second = await collectPublic(env, now + 3_600_000, { fetcher: fakeFetch({
    'chromewebstore.google.com': () => new Response('<p>redesigned</p>'),
    'api.github.com': () => { throw new Error('connect refused for gh-secret'); },
  }) });
  assert.equal(second.ok, true); assert.deepEqual(second.failed.sort(), ['cws:glaze', 'github:glaze', 'github:kiln']);
  const later = JSON.parse(readFileSync(join(env.OUT_DIR, 'public.json'), 'utf8'));
  assert.equal(later.sources['cws:glaze'].latest.users, 1232, 'the earlier answer stays');
  assert.match(later.errors['cws:glaze'], /no longer says how many users/);
  assert.ok(!JSON.stringify(later).includes('gh-secret'));
  // the next day starts its own point
  await collectPublic(env, at('2026-11-19', 1), { fetcher: fakeFetch() });
  assert.deepEqual(JSON.parse(readFileSync(join(env.OUT_DIR, 'public.json'), 'utf8')).history.map((p) => p.day), ['2026-11-18', '2026-11-19']);
  const none = await collectPublic({ ...env, DATA_DIR: join(dir, 'p2') }, now, { fetcher: async () => { throw new Error('offline'); } });
  assert.equal(none.ok, false); assert.equal(none.failed.length, Object.keys(SOURCES).length);
});

test('GitHub totals include releases after the third page, and history limits leave old source answers available', async () => {
  const release = { tag_name: 'v1', assets: [{ name: 'sample.zip', download_count: 1 }] };
  const result = await github(SOURCES['github:glaze'], { fetcher: async (url) => {
    const page = Number(new URL(url).searchParams.get('page'));
    return Response.json(page ? Array.from({ length: page <= 3 ? 100 : 1 }, () => release) : {});
  } });
  assert.equal(result.downloads, 301);
  assert.equal(result.releases.length, 30);
  const past = { day: '2025-10-01', sources: { 'github:glaze': result } };
  const data = buildPublicData([past, ...Array.from({ length: 401 }, (_, i) => ({ day: new Date(at('2025-10-02') + i * 86400e3).toISOString().slice(0, 10) }))], at('2026-11-18', 10));
  assert.equal(data.history.length, 400);
  assert.equal(data.sources['github:glaze'].latest.downloads, 301);
});

test('the whole collection: each part on its own, status.json says which failed, and the token is in nothing written', async (t) => {
  const dir = tmp(t), now = at('2026-11-13', 15);
  const cf = cloudflare(t, [view('2026-11-13', '/kiln'), { at: at('2026-11-13'), host: 'frostdev.io', path: '/kiln/downloads/0.2.0-dev.26/SHA256SUMS', type: 'text', status: 200, agent: 'curl/8.0', country: 'US', bytes: 10 }]);
  const env = { ...cf.env, DATA_DIR: join(dir, 'data'), OUT_DIR: join(dir, 'data', 'out'), SITE_DIR: site(join(dir, 'built')) };
  const status = await collectAll(env, now, { fetcher: fakeFetch() });
  assert.deepEqual(Object.fromEntries(Object.entries(status.parts).map(([k, v]) => [k, v.ok])), { kiln: true, updates: true, site: true, public: true });
  assert.deepEqual(readdirSync(env.OUT_DIR).sort(), ['active.json', 'kiln.json', 'public.json', 'site.json', 'status.json']);
  assert.deepEqual(readdirSync(env.DATA_DIR).sort(), ['kiln', 'kiln-updates', 'out', 'public', 'site']);
  assert.equal(JSON.parse(readFileSync(join(env.OUT_DIR, 'kiln.json'), 'utf8')).rows.length, 1);
  cf.fail = 'Authentication error for secret-token-for-tests';
  const failed = await collectAll(env, now + 3_600_000, { fetcher: fakeFetch() });
  assert.equal(failed.parts.kiln.ok, false); assert.equal(failed.parts.site.ok, false); assert.equal(failed.parts.public.ok, true);
  for (const name of readdirSync(env.OUT_DIR)) assert.ok(!readFileSync(join(env.OUT_DIR, name), 'utf8').includes('secret-token-for-tests'), name);
  assert.match(JSON.parse(readFileSync(join(env.OUT_DIR, 'status.json'), 'utf8')).parts.kiln.error, /\[token\]/);
  assert.ok(existsSync(join(env.DATA_DIR, 'kiln', 'newest-browsers.json')), 'the site reads the browsers Kiln measured');

  // Redact before provider error messages are capped, even when a token straddles the cap.
  cf.fail = `Authentication ${'x'.repeat(575)} ${env.CF_API_TOKEN}`;
  const more = await collectAll({ ...env, GITHUB_TOKEN: 'github-secret' }, now, { fetcher: fakeFetch({
    'api.nexusmods.com': () => Response.json({ errors: [{ message: `${'x'.repeat(190)}${env.CF_API_TOKEN} github-secret` }] }),
  }) });
  assert.equal(more.parts.site.ok, false);
  const outputs = [join(env.DATA_DIR, 'site', 'last-run.json'), join(env.DATA_DIR, 'kiln', 'last-run.json'), join(env.DATA_DIR, 'public', '2026-11-13.json'),
    ...readdirSync(env.OUT_DIR).map((name) => join(env.OUT_DIR, name))];
  for (const file of outputs) assert.doesNotMatch(readFileSync(file, 'utf8'), /secret-token|github-secret/, file);
});

// ---- launcher update checks (stats/kiln-updates.mjs) ----
import { reduceUpdateGroups, buildUpdatesData, collectUpdates, otherLoaderDays, otherLoaderTotals, startsPerCheck, CLASSIFIED, OWN_AGENTS_SINCE } from './kiln-updates.mjs';
test('update checks: only answered manifest requests count, by channel and client', () => {
  const g = (path, status, ua, count, country = 'US') => ({ count, dimensions: { clientRequestPath: path, edgeResponseStatus: status, userAgent: ua, clientCountryName: country } });
  const { rows, skipped } = reduceUpdateGroups([
    g('/kiln/updates/dev/latest.json', 200, 'tauri-plugin-updater', 7),
    g('/kiln/updates/dev/latest.json', 200, 'tauri-plugin-updater', 3, 'DE'),
    g('/kiln/updates/beta/latest.json', 200, 'curl/8.5.0', 2),
    g('/kiln/updates/stable/latest.json', 404, 'tauri-plugin-updater', 4),
    g('/kiln/updates/dev/other.txt', 200, 'tauri-plugin-updater', 5),
  ]);
  assert.deepEqual(skipped, { 'status 404': 4, 'not a manifest': 5 });
  const launcher = rows.filter((r) => r[2] === 'launcher');
  assert.equal(launcher.reduce((a, r) => a + r[4], 0), 10);
  const data = buildUpdatesData([{ day: '2026-11-30', final: true, rows }], Date.parse('2026-12-01T12:00:00Z'));
  assert.equal(data.days[0].launcher, 10);
  assert.deepEqual(data.days[0].channels, { dev: 10 });
  assert.equal(data.days[0].other, 2);
  assert.deepEqual(data.days[0].countries, { US: 7, DE: 3 });
});

test('game starts: /kiln/game-start/<channel> is counted apart from the manifest, launcher requests only', () => {
  const g = (path, status, ua, count, country = 'US') => ({ count, dimensions: { clientRequestPath: path, edgeResponseStatus: status, userAgent: ua, clientCountryName: country } });
  const { rows, starts, skipped } = reduceUpdateGroups([
    g('/kiln/updates/dev/latest.json', 200, 'tauri-plugin-updater/2.14.1', 5),
    g('/kiln/game-start/dev', 204, 'kiln-launcher', 9),
    g('/kiln/game-start/beta', 204, 'kiln-launcher', 2, 'DE'),
    // before nginx answers the path the launcher's request still arrives (404): it is a game start all the same
    g('/kiln/game-start/dev', 404, 'kiln-launcher', 3),
    g('/kiln/game-start/dev', 204, 'curl/8.5.0', 4),
    g('/kiln/game-start/dev', 500, 'kiln-launcher', 6),
    g('/kiln/game-start/dev/x', 204, 'kiln-launcher', 7),
    g('/kiln/game-start/nightly', 204, 'kiln-launcher', 8),
  ]);
  assert.deepEqual(skipped, { 'game start, status 500': 6, 'not a manifest': 15 });
  assert.equal(rows.reduce((a, r) => a + r[4], 0), 5, 'the manifest rows hold no game start');
  assert.equal(starts.filter((r) => r[2] === 'launcher').reduce((a, r) => a + r[4], 0), 14);
  const data = buildUpdatesData([{ day: '2026-12-02', final: true, rows, starts }, { day: '2026-12-01', final: true, rows: [] }], Date.parse('2026-12-03T12:00:00Z'));
  assert.equal(data.days[0].launcher, 5, 'update checks stay as they were');
  assert.equal(data.days[0].starts, 14);
  assert.deepEqual(data.days[0].startChannels, { dev: 12, beta: 2 });
  assert.equal(data.days[0].other, 4, 'a non-launcher game-start request is "other"');
  // a day stored before game starts were counted has none
  assert.equal(data.days[1].starts, 0);
  assert.deepEqual(data.days[1].startChannels, {});
});

test('a collection asks for the update checks and the game starts and writes both into active.json', async (t) => {
  const dir = tmp(t), day = '2026-12-02';
  const ev = (path, status, agent, hour = 10) => ({ at: at(day, hour), host: 'frostdev.io', path, type: 'json', status, agent, country: 'US' });
  const cf = cloudflare(t, [
    ev('/kiln/updates/dev/latest.json', 200, 'tauri-plugin-updater/2.14.1'),
    ev('/kiln/game-start/dev', 204, 'kiln-launcher'), ev('/kiln/game-start/dev', 204, 'kiln-launcher', 11), ev('/kiln/game-start/beta', 404, 'kiln-launcher'),
    ev('/kiln/downloads/0.2.0-dev.32.3/SHA256SUMS', 200, 'curl/8.0'),
  ]);
  const env = { ...cf.env, DATA_DIR: join(dir, 'kiln-updates'), OUT_DIR: join(dir, 'out') };
  await collectUpdates(env, at('2026-12-03', 12));
  assert.ok(cf.queries.some((q) => q.includes('clientRequestPath_like: "/kiln/game-start/%"')), 'the game starts are asked for');
  const stored = JSON.parse(readFileSync(join(env.DATA_DIR, 'days', `${day}.json`), 'utf8'));
  assert.equal(stored.starts.reduce((a, r) => a + r[4], 0), 3);
  const active = JSON.parse(readFileSync(join(env.OUT_DIR, 'active.json'), 'utf8'));
  const d = active.days.find((x) => x.day === day);
  assert.deepEqual({ launcher: d.launcher, starts: d.starts, startChannels: d.startChannels }, { launcher: 1, starts: 3, startChannels: { dev: 2, beta: 1 } });
});

test('a final day stored before game starts were counted is asked again once, then left alone', async (t) => {
  const dir = tmp(t), old = '2026-11-20', done = '2026-11-21';
  const cf = cloudflare(t, [
    { at: at(old, 10), host: 'frostdev.io', path: '/kiln/game-start/dev', type: 'json', status: 404, agent: 'kiln-launcher', country: 'US' },
    { at: at(done, 10), host: 'frostdev.io', path: '/kiln/game-start/dev', type: 'json', status: 404, agent: 'kiln-launcher', country: 'US' },
  ]);
  const env = { ...cf.env, DATA_DIR: join(dir, 'kiln-updates'), OUT_DIR: join(dir, 'out'), DAYS_BACK: '1' };
  mkdirSync(join(env.DATA_DIR, 'days'), { recursive: true });
  // the old collection's final day (no `starts`), and one this collection already wrote (starts: [] stays as it is)
  writeFileSync(join(env.DATA_DIR, 'days', `${old}.json`), JSON.stringify({ day: old, final: true, rows: [] }));
  writeFileSync(join(env.DATA_DIR, 'days', `${done}.json`), JSON.stringify({ day: done, classified: CLASSIFIED, final: true, rows: [], starts: [] }));
  await collectUpdates(env, at('2026-12-03', 12));
  const read = (day) => JSON.parse(readFileSync(join(env.DATA_DIR, 'days', `${day}.json`), 'utf8'));
  assert.deepEqual(read(old).starts.map((r) => r[4]), [1], 'the old day got its starts');
  assert.ok(read(old).final);
  assert.deepEqual(read(done).starts, [], 'a day stored with starts is final as it is');
  const asked = cf.queries.length;
  await collectUpdates(env, at('2026-12-03', 13));
  assert.ok(!cf.queries.slice(asked).some((q) => q.includes(`datetime_geq: "${old}T00:00:00.000Z"`)), 'the old day is not asked again');
});

test('update checks: the launcher\'s updater counts, our own programs are "ours", tools and the rest are "other"', () => {
  const g = (ua, count, extra = {}) => ({ count, dimensions: { clientRequestPath: '/kiln/updates/dev/latest.json', edgeResponseStatus: 200, userAgent: ua, clientCountryName: 'US', ...extra } });
  const { rows } = reduceUpdateGroups([
    g('tauri-plugin-updater/2.14.1', 40), g('tauri-plugin-updater/2.14.1', 6, { clientCountryName: 'DE' }),
    g('kiln-build-status', 17000), g('kiln-dev', 112), g('curl/8.5.0', 3), g('', 2), g('Some-Tauri-App/1', 4),
    g('tauri-plugin-updater/2.14.1', 5, { verifiedBotCategory: 'Monitoring & Analytics' }),
  ]);
  const by = (client) => rows.filter((r) => r[2] === client).reduce((a, r) => a + r[4], 0);
  assert.deepEqual({ launcher: by('launcher'), ours: by('ours'), tool: by('tool'), other: by('other'), bot: by('bot') }, { launcher: 46, ours: 17112, tool: 3, other: 6, bot: 5 });
  const [day] = buildUpdatesData([{ day: '2026-12-02', classified: CLASSIFIED, final: true, rows, starts: [] }], Date.parse('2026-12-03T12:00:00Z')).days;
  assert.equal(day.launcher, 46, 'the check count is the updater\'s alone');
  assert.equal(day.ours, 17112, 'our own reads of the feed are told apart, not dropped');
  assert.equal(day.other, 14, 'tools, bots and unknown agents');
  assert.deepEqual(day.channels, { dev: 46 });
  assert.equal(day.inflated, undefined);
  // a game start keeps the rule it always had: the launcher's own agent
  const starts = reduceUpdateGroups([{ count: 9, dimensions: { clientRequestPath: '/kiln/game-start/dev', edgeResponseStatus: 204, userAgent: 'kiln-launcher', clientCountryName: 'US' } }]).starts;
  assert.deepEqual(starts, [['dev', 'US', 'launcher', '', 9]]);
});

test('a day stored under the old rule is asked again once while Cloudflare has it; one it no longer has is marked inflated, never shown as real', async (t) => {
  const dir = tmp(t), now = at('2026-12-25', 12);
  // oldest whole day Cloudflare keeps for a window of 2,678,400 s: 2026-11-25 (the stand-in's settings)
  const tooOld = '2026-11-24', old = '2026-12-01', marked = '2026-12-02', before = '2026-11-10';
  const ev = (day, agent, hour = 10, path = '/kiln/updates/dev/latest.json') => ({ at: at(day, hour), host: 'frostdev.io', path, type: 'json', status: 200, agent, country: 'US' });
  const events = [
    ev(old, 'tauri-plugin-updater/2.14.1'), ev(old, 'tauri-plugin-updater/2.14.1', 11), ev(old, 'kiln-build-status', 12), ev(old, 'kiln-build-status', 13), ev(old, 'kiln-build-status', 14), ev(old, 'kiln-dev', 15),
    ev(marked, 'kiln-build-status'),                      // would be counted again if this day were asked: it is not
  ];
  const cf = cloudflare(t, events);
  const env = { ...cf.env, DATA_DIR: join(dir, 'kiln-updates'), OUT_DIR: join(dir, 'out'), DAYS_BACK: '1' };
  mkdirSync(join(env.DATA_DIR, 'days'), { recursive: true });
  const store = (day, extra) => writeFileSync(join(env.DATA_DIR, 'days', `${day}.json`), JSON.stringify({ day, final: true, starts: [], ...extra }));
  // the old rule counted every agent that says "kiln" or "tauri": 2 checks + 3 of our poller + 1 dev tool = 6
  store(old, { rows: [['dev', 'US', 'launcher', '', 6]] });
  store(tooOld, { rows: [['dev', 'US', 'launcher', '', 900]] });
  store(before, { rows: [['dev', 'US', 'launcher', '', 400]] });
  store(marked, { classified: CLASSIFIED, rows: [['dev', 'US', 'launcher', '', 1]] });
  await collectUpdates(env, now);
  const read = (day) => JSON.parse(readFileSync(join(env.DATA_DIR, 'days', `${day}.json`), 'utf8'));
  assert.deepEqual(read(old).rows.map((r) => r.slice(2)).sort(), [['launcher', '', 2], ['ours', '', 4]].sort(), 'asked again: the updater alone is a launcher check');
  assert.equal(read(old).classified, CLASSIFIED);
  assert.ok(read(old).final);
  assert.deepEqual(read(marked).rows, [['dev', 'US', 'launcher', '', 1]], 'a day stored under the new rule is left as it is');
  assert.deepEqual(read(tooOld).rows, [['dev', 'US', 'launcher', '', 900]], 'a day Cloudflare no longer has is not overwritten with nothing');
  assert.ok(!cf.queries.some((q) => q.includes(`datetime_geq: "${tooOld}T`)), 'and is not asked');
  assert.ok(cf.queries.some((q) => q.includes(`datetime_geq: "${old}T00:00:00.000Z"`)));
  const active = JSON.parse(readFileSync(join(env.OUT_DIR, 'active.json'), 'utf8'));
  const day = (name) => active.days.find((d) => d.day === name);
  assert.deepEqual({ launcher: day(old).launcher, ours: day(old).ours, inflated: day(old).inflated }, { launcher: 2, ours: 4, inflated: undefined });
  assert.equal(day(tooOld).inflated, true, 'a day from the time our own programs polled the feed, stored under the old rule, is flagged');
  assert.equal(day(before).inflated, undefined, `before ${OWN_AGENTS_SINCE} nothing of ours read the feed`);
  assert.equal(day(tooOld).estStarts, undefined, 'and gets no estimate');
  assert.deepEqual(active.inflated.days, [tooOld]);
  // the next runs leave it alone: nothing is asked for the old day again
  const asked = cf.queries.length;
  await collectUpdates(env, now + 3_600_000);
  assert.ok(!cf.queries.slice(asked).some((q) => q.includes(`datetime_geq: "${old}T00:00:00.000Z"`)), 'the repaired day is not asked again');
});

test('when Cloudflare refuses user agents, no stored final day is replaced by an answer that cannot be classified', async (t) => {
  const dir = tmp(t), now = at('2026-12-10', 12), old = '2026-12-02';
  const ev = (day, agent, path = '/kiln/updates/dev/latest.json') => ({ at: at(day, 10), host: 'frostdev.io', path, type: 'json', status: 200, agent, country: 'US' });
  const cf = cloudflare(t, [ev(old, 'tauri-plugin-updater/2.14.1'), ev('2026-12-10', 'tauri-plugin-updater/2.14.1')],
    { fail: (q) => (!q.includes('settings') && q.includes('userAgent') ? 'unknown field "userAgent"' : '') });
  const env = { ...cf.env, DATA_DIR: join(dir, 'kiln-updates'), OUT_DIR: join(dir, 'out'), DAYS_BACK: '1' };
  mkdirSync(join(env.DATA_DIR, 'days'), { recursive: true });
  const before = { day: old, final: true, rows: [['dev', 'US', 'launcher', '', 6]], starts: [['dev', 'US', 'launcher', '', 9]] };
  writeFileSync(join(env.DATA_DIR, 'days', `${old}.json`), JSON.stringify(before));
  await collectUpdates(env, now);
  assert.deepEqual(JSON.parse(readFileSync(join(env.DATA_DIR, 'days', `${old}.json`), 'utf8')), before, 'the stored day and its game starts stay as they were');
  assert.ok(existsSync(join(env.DATA_DIR, 'days', '2026-12-10.json')), 'a day not stored yet is still written');
});

test('game starts estimated from checks: real checks times the median game starts per check of the last clean days', () => {
  const day = (name, launcher, starts, extra = {}) => ({ day: name, final: true, launcher, starts, ...extra });
  // 12-01 is the first day with game starts (only launchers that had updated sent one): left out
  const days = [
    day('2026-11-29', 1500, 0), day('2026-12-01', 1500, 1800),
    day('2026-12-02', 1000, 2000), day('2026-12-03', 1000, 2400), day('2026-12-04', 1000, 3000), day('2026-12-05', 1000, 1000), day('2026-12-06', 1000, 2600),
    day('2026-12-07', 400, 900, { final: false }),
  ];
  const r = startsPerCheck(days);
  assert.deepEqual(r.basis, ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.equal(r.startsPerCheck, 2.4, 'the median of 2.0, 2.4, 3.0, 1.0, 2.6: one odd day moves it little');
  assert.equal(r.checksPerStart, 0.417);
  // not clean: too few checks, an inflated day, too few game starts, a day that is not over; the first day with starts too
  const mixed = [day('2026-12-01', 10, 10), day('2026-12-02', 20, 2000), day('2026-12-03', 5000, 2000, { inflated: true }), day('2026-12-04', 1000, 1),
    day('2026-12-05', 1000, 2000, { final: false }), day('2026-12-06', 1000, 2000), day('2026-12-07', 1000, 3000)];
  assert.deepEqual(startsPerCheck(mixed).basis, ['2026-12-06', '2026-12-07']);
  assert.equal(startsPerCheck(mixed).startsPerCheck, 2.5);
  // only the last 7 clean days: ratios 1..9 on 12-02..12-10 leave 3..9, whose median is 6
  const long = [day('2026-12-01', 1000, 1000), ...Array.from({ length: 9 }, (_, i) => day(`2026-12-${String(i + 2).padStart(2, '0')}`, 1000, 1000 * (i + 1)))];
  assert.equal(startsPerCheck(long).basis.length, 7);
  assert.equal(startsPerCheck(long).basis[0], '2026-12-04');
  assert.equal(startsPerCheck(long).startsPerCheck, 6);
  assert.equal(startsPerCheck([day('2026-12-01', 1000, 2000), day('2026-12-02', 1000, 2000)]), null, 'one clean day after the first is not enough');
  assert.equal(startsPerCheck([day('2026-12-01', 1000, 0), day('2026-12-02', 1000, 0), day('2026-12-03', 1000, 0)]), null, 'no game starts, no ratio');
  // active.json: the estimate per day, none for an inflated day, none without a ratio
  const rows = (n) => [['dev', 'US', 'launcher', '', n]], starts = (n) => [['dev', 'US', 'launcher', '', n]];
  const data = buildUpdatesData([
    { day: '2026-12-01', classified: CLASSIFIED, final: true, rows: rows(1500), starts: starts(1800) },
    { day: '2026-12-02', classified: CLASSIFIED, final: true, rows: rows(1000), starts: starts(2000) },
    { day: '2026-12-03', classified: CLASSIFIED, final: true, rows: rows(1000), starts: starts(2400) },
    { day: '2026-12-04', final: true, rows: rows(18000), starts: starts(3000) },
    { day: '2026-12-05', classified: CLASSIFIED, final: false, rows: rows(500), starts: starts(1200) },
  ], Date.parse('2026-12-05T12:00:00Z'));
  assert.equal(data.normal.startsPerCheck, 2.2, 'two clean days after the first: the median of 2.0 and 2.4');
  assert.deepEqual(data.days.map((d) => d.estStarts), [3300, 2200, 2200, undefined, 1100]);
  assert.equal(data.days[3].inflated, true);
  assert.equal(buildUpdatesData([{ day: '2026-12-02', classified: CLASSIFIED, final: true, rows: rows(1000), starts: [] }], Date.now()).days[0].estStarts, undefined);
});

test('the build page\'s poller reads the update feed once every 10 minutes, as a program of ours', (t) => {
  const py = spawnSync('python3', ['--version']);
  if (py.status !== 0) return t.skip('python3 is not installed');
  // the unit's loop runs every 5 s: 1,200 s of it is 240 asks of live_version(); the feed sees 3 (at 0, 600 and 1,200 s)
  const script = `
import importlib.util, io, json, sys
spec = importlib.util.spec_from_file_location('kbs', sys.argv[1]); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
agents, state = [], {'fail': False}
class Answer(io.BytesIO):
    def __enter__(self): return self
    def __exit__(self, *a): return False
def fake(request, timeout=0):
    agents.append(request.get_header('User-agent'))
    if state['fail']: raise OSError('down')
    return Answer(json.dumps({'version': '0.2.0-dev.32.26'}).encode())
m.urllib.request.urlopen = fake
seen = [m.live_version(float(at)) for at in range(0, 1201, 5)]
asks = len(agents)
state['fail'] = True
after = [m.live_version(float(at)) for at in range(1800, 1805)]   # one failed ask at 1,800 s: the last answer is kept
print(json.dumps({'asks': asks, 'failed': len(agents) - asks, 'agents': sorted(set(agents)), 'first': seen[0], 'last': seen[-1], 'kept': after}))
`;
  const out = JSON.parse(execFileSync('python3', ['-I', '-B', '-c', script, new URL('../ops/kiln-build-status.py', import.meta.url).pathname], { encoding: 'utf8' }));
  assert.deepEqual(out, { asks: 3, failed: 1, agents: ['kiln-build-status'], first: '0.2.0-dev.32.26', last: '0.2.0-dev.32.26', kept: Array(5).fill('0.2.0-dev.32.26') });
  assert.equal(classifyFeedAgent(out.agents[0]).client, 'ours', 'what the poller says it is, is not a launcher check');
});

// ---- HQ's Active users numbers (server/admin/versus.js), loaded the way the page does: a script in a context ----
function versusInPage() {
  const context = vm.createContext({ HQCharts: { el() {}, svg() {}, fmt: String, dayLabel: String }, performance: { now: () => 0 } });
  vm.runInContext(readFileSync(new URL('../server/admin/versus.js', import.meta.url), 'utf8'), context);
  return context.HQVersus;
}
const plain = (value) => JSON.parse(JSON.stringify(value));

test('Kiln game starts are paired with ShroudForge update checks by day, each with its own 7-day peak and the ratio of the peaks', () => {
  const { pair } = versusInPage();
  const kilnDay = (day, starts, final = true) => ({ day, final, starts, launcher: 1000 });
  const data = {
    days: [kilnDay('2026-11-30', 0), kilnDay('2026-12-01', 1800), kilnDay('2026-12-02', 3200), kilnDay('2026-12-03', 3300), kilnDay('2026-12-04', 3200),
      kilnDay('2026-12-05', 4300), kilnDay('2026-12-06', 4500), kilnDay('2026-12-07', 2200, false)],
    other: { days: [{ day: '2026-11-30', checks: 900 }, { day: '2026-12-01', checks: null }, { day: '2026-12-02', checks: 1400 }, { day: '2026-12-03', checks: 1150 },
      { day: '2026-12-04', checks: 900 }, { day: '2026-12-05', checks: 950 }, { day: '2026-12-06', checks: 800 }, { day: '2026-12-07', checks: 400 }] },
  };
  const p = pair(data, Date.parse('2026-12-07T15:30:00Z'));
  // before the first game start (11-30) and where ShroudForge has no difference yet (12-01) there is no pair
  assert.deepEqual(p.rows.map((r) => r.day), ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']);
  assert.deepEqual(p.rows.map((r) => r.final), [true, true, true, true, true, false], 'today is not final');
  assert.deepEqual(p.rows.map((r) => r.kilnPeak), [3200, 3300, 3300, 4300, 4500, null]);
  assert.deepEqual(p.rows.map((r) => r.sfPeak), [1400, 1400, 1400, 1400, 1400, null]);
  assert.equal(p.rows[0].ratio, 3200 / 1400);
  assert.equal(p.rows.at(-1).ratio, null, 'no peak, no ratio, for a day that is not over');
  assert.equal(p.rows.at(-1).daily, null);
  assert.equal(p.rows[3].daily, 4300 / 950);
  assert.deepEqual({ kilnNow: p.kilnNow, sfNow: p.sfNow, ratioNow: p.ratioNow }, { kilnNow: 4500, sfNow: 1400, ratioNow: 4500 / 1400 }, 'the latest finished day');
  // the peak is of the last 7 days: a high day drops out after a week
  const long = { days: Array.from({ length: 9 }, (_, i) => kilnDay(`2026-12-0${i + 1}`, 100 * (i + 1))), other: { days: Array.from({ length: 9 }, (_, i) => ({ day: `2026-12-0${i + 1}`, checks: i === 0 ? 900 : 50 })) } };
  const l = pair(long, Date.parse('2026-12-20T12:00:00Z'));
  assert.deepEqual(l.rows.map((r) => r.sfPeak), [900, 900, 900, 900, 900, 900, 900, 50, 50], 'the 900 of the first day is in the peaks of 7 days');
  assert.equal(l.ratioNow, 900 / 50);
  // nothing paired: no game starts yet, or no daily numbers of ShroudForge's
  assert.deepEqual(plain(pair({ days: [kilnDay('2026-12-02', 0)], other: { days: [{ day: '2026-12-02', checks: 5 }] } })), { rows: [], kilnNow: null, sfNow: null, ratioNow: null });
  assert.deepEqual(plain(pair({ days: [kilnDay('2026-12-02', 5)] })).rows, []);
  // a day that is only partly paired is left out, not zero-filled: ShroudForge has no number for it
  assert.deepEqual(pair({ days: [kilnDay('2026-12-02', 5), kilnDay('2026-12-03', 6)], other: { days: [{ day: '2026-12-03', checks: 7 }] } }, Date.parse('2026-12-09T00:00:00Z')).rows.map((r) => r.day), ['2026-12-03']);
});

test('the launcher\'s self-updates are counted by system, and a day that is not a real count does not take part in the older view', () => {
  const { systemMix, model } = versusInPage();
  const kiln = { days: [{ day: '2026-12-05', final: true }, { day: '2026-12-06', final: false }], clients: ['browser', 'launcher'],
    files: [{ kind: 'launcher', file: 'windows/kiln-launcher_1_x64-setup.exe' }, { kind: 'launcher', file: 'linux/kiln-launcher_1_amd64.AppImage' }, { kind: 'server', file: 'runtime/kiln-server-1.zip' }],
    // [day, file, country, client, system, referrer, downloads, requests]
    rows: [[0, 0, 0, 1, 0, 0, 300.5, 301], [0, 1, 0, 1, 0, 0, 20, 20], [0, 0, 0, 0, 0, 0, 40, 40], [0, 2, 0, 1, 0, 0, 9, 9], [1, 0, 0, 1, 0, 0, 100, 100]] };
  assert.deepEqual(plain(systemMix(kiln)), [{ day: '2026-12-05', final: true, values: [300.5, 20, 0] }, { day: '2026-12-06', final: false, values: [100, 0, 0] }],
    'self-updates only: not a person\'s installer download and not a server pack');
  assert.deepEqual(plain(systemMix(null)), []);
  const days = [{ day: '2026-12-01', final: true, launcher: 18000, inflated: true, starts: 0 }, { day: '2026-12-02', final: true, launcher: 1500, starts: 0 }, { day: '2026-12-03', final: true, launcher: 1600, starts: 0 }];
  const m = model({ days, other: {} }, Date.parse('2026-12-04T12:00:00Z'), null);
  assert.deepEqual(m.kiln.map((p) => p[2]), ['2026-12-02', '2026-12-03'], 'the inflated day is not on the line');
  assert.equal(m.kilnCounted, 1600);
});

test('the other loader: checksum fetches and zips are summed, days are differences of the daily totals', async () => {
  const fetcher = async () => Response.json([
    { tag_name: 'v2', prerelease: false, published_at: '2026-11-05T00:00:00Z', assets: [{ name: 'shroudforge-2.zip', download_count: 50 }, { name: 'shroudforge-2.zip.sha256', download_count: 1000 }, { name: 'security-report-2.zip.sha256', download_count: 9 }] },
    { tag_name: 'v3-dev', prerelease: true, published_at: '2026-11-20T00:00:00Z', assets: [{ name: 'shroudforge-3.zip.sha256', download_count: 20 }] },
    { tag_name: 'draft', draft: true, assets: [{ name: 'shroudforge-9.zip.sha256', download_count: 7777 }] },
  ]);
  const totals = await otherLoaderTotals('a/b', { fetcher });
  assert.deepEqual({ checks: totals.checks, zips: totals.zips, stable: totals.stable }, { checks: 1020, zips: 50, stable: { tag: 'v2', published: '2026-11-05T00:00:00Z', checks: 1000 } });
  assert.equal(totals.eras.length, 1); assert.equal(totals.eras[0].tag, 'v2'); assert.ok(totals.eras[0].perDay > 0);
  const days = otherLoaderDays([{ day: '2026-11-30', at: 'x', checks: 100, zips: 5 }, { day: '2026-12-01', at: 'y', checks: 160, zips: 6 }, { day: '2026-12-03', at: 'z', checks: 300, zips: 9 }]);
  assert.deepEqual(days.map((d) => d.checks), [null, 60, null]); // a gap of a day gives no difference
});

test('the other loader: a day counts the newest stable release, not the files a website build reads', async () => {
  const st = (tag, published, checks) => ({ tag, published, checks });
  const v4 = '2026-12-09T16:48:07Z', v5 = '2026-12-16T18:49:00Z', v6 = '2026-12-19T10:00:00Z';
  const days = otherLoaderDays([
    { day: '2026-12-15', at: '2026-12-15T23:07:06.255Z', checks: 208764, zips: 10, stable: st('v4', v4, 2714) },
    { day: '2026-12-16', at: '2026-12-16T23:08:56.602Z', checks: 209991, zips: 20, stable: st('v5', v5, 202) }, // v4 is replaced: read from the next total that names it
    { day: '2026-12-17', at: '2026-12-17T23:08:24.422Z', checks: 213077, zips: 30, stable: st('v5', v5, 734) }, // twelve builds published: the sum grows by 3,086
    { day: '2026-12-18', at: '2026-12-18T23:08:00.000Z', checks: 213900, zips: 40, stable: st('v5', v5, 1100), stables: [st('v4', v4, 3036), st('v5', v5, 1100)] },
    { day: '2026-12-19', at: '2026-12-19T23:08:00.000Z', checks: 215000, zips: 50, stable: st('v6', v6, 300), stables: [st('v4', v4, 3050), st('v5', v5, 1500), st('v6', v6, 300)] },
  ]);
  assert.deepEqual(days.map((d) => d.checks), [null, 202 + (3036 - 2714), 532, 366, 400 + 300]);
  assert.deepEqual(days.map((d) => !!d.approx), [false, true, false, false, false]);
  assert.deepEqual(days.map((d) => d.zips), [null, 10, 10, 10, 10]);
  assert.deepEqual(days.map((d) => d.checksTotal), [208764, 209991, 213077, 213900, 215000]);
  // the totals GitHub is asked for carry every stable release, so the next day needs no later total
  const fetcher = async () => Response.json([
    { tag_name: 'v4', prerelease: false, published_at: v4, assets: [{ name: 'shroudforge-4.zip.sha256', download_count: 3036 }] },
    { tag_name: 'v5', prerelease: false, published_at: v5, assets: [{ name: 'shroudforge-5.zip.sha256', download_count: 1100 }] },
    { tag_name: 'v6-dev', prerelease: true, published_at: v6, assets: [{ name: 'shroudforge-6.zip.sha256', download_count: 9 }] },
  ]);
  const totals = await otherLoaderTotals('a/b', { fetcher });
  assert.deepEqual(totals.stables, [st('v4', v4, 3036), st('v5', v5, 1100)]);
  assert.equal(totals.stable.tag, 'v5');
});
