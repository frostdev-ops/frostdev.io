/* frostdev HQ, the shell: the rail, the routes and the views that are not the gallery's review (gallery.js),
   Crucible's moderation (crucible.js), Kiln's request list (requests.js), frostdev.io/security's review requests
   (security.js) or Glaze's diagnostic reports (reports.js) — the overview, Kiln's
   downloads, Glaze's numbers and the site's page views. Their numbers come from stats/collect.mjs's files
   (/hq/api/stats/<name>) and the gallery's own records (/hq/api/glaze). Text from data goes in as text only. */
'use strict';
(() => {
  const ROOT = '/hq';
  const C = globalThis.HQCharts;
  const { el, fmt, compact, spark, tile, dayLabel } = C;
  const $ = (id) => document.getElementById(id);
  const VIEWS = ['overview', 'kiln', 'active', 'crucible', 'requests', 'runner', 'notices', 'glaze', 'site', 'security', 'reports', 'gallery', 'activity'];
  // The section each view belongs to (server/hq-access.mjs has the same table for the routes). The page hides what the
  // account can't use; the server is what refuses it. A view nobody listed is the admins'.
  const VIEW_SECTION = { overview: 'any', kiln: 'kiln-stats', active: 'kiln-stats', crucible: 'crucible', requests: 'requests', runner: 'runner' };
  const NAV = { overview: 'nav-overview', kiln: 'nav-kiln', active: 'nav-active', crucible: 'nav-crucible', requests: 'nav-requests', runner: 'nav-runner', notices: 'nav-notices', glaze: 'nav-glaze', site: 'nav-site', security: 'nav-security', reports: 'nav-reports', mods: 'nav-mods', looks: 'nav-looks', activity: 'nav-activity' };
  let csrf = '', gallery = null, route = { view: 'overview' }, needsShown = -1, ready = false;
  // the sections of the signed-in account (GET /hq/api/me); an admin has them all and `admin`
  let sections = new Set();
  const can = (section) => section === 'any' || sections.has(section);
  // Views a section-gated script adds (kiln-ai.js: { title, nav, view(host, ctx), hide() }). The server sends such a script
  // only to an account that may use its section, so a view listed here is one this account may use.
  const extra = () => globalThis.HQExtraViews || {};
  const isExtra = (view) => Object.hasOwn(extra(), view);
  const viewAllowed = (view) => (isExtra(view) ? true : can(VIEW_SECTION[view] || 'admin'));
  // a count beside a name in the rail; a member's page has no rail entry for what they can't use
  const setCount = (id, text) => { const node = document.getElementById(id); if (node) node.textContent = text; };
  const cache = {};
  const explorers = {}, explorerState = {};

  const toast = (text, error = false) => {
    const m = $('message'); m.textContent = text; m.className = `toast${error ? ' error' : ''}`; m.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { m.hidden = true; }, error ? 7000 : 3500);
  };
  const api = async (path, init) => {
    const r = await fetch(`${ROOT}${path}`, { credentials: 'same-origin', ...init });
    if (r.status === 401) { location.assign(`${ROOT}/login${location.hash}`); throw new Error('Signed out.'); }
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error || `Request failed (${r.status}).`);
    return r.json();
  };
  /** A statistics file or the gallery's numbers, kept for ten minutes; null when it is not there. */
  const get = async (name, fresh = false) => {
    const hit = cache[name];
    if (hit && !fresh && Date.now() - hit.at < 600e3) return hit.value;
    const value = await (async () => (name === 'crucible' ? crucibleStats() : name === 'requests' ? { waiting: await globalThis.HQRequests.count(requestsCtx()) }
      : api(name === 'glaze' ? '/api/glaze' : `/api/stats/${name}`)))().catch((e) => ({ __error: e.message }));
    cache[name] = { at: Date.now(), value };
    return value;
  };
  const ok = (v) => v && !v.__error;
  // Crucible's open reports beside its name in the rail
  const crucibleCount = (s) => setCount('count-crucible', ok(s) && s.openReports ? String(s.openReports) : '');
  const crucibleCtx = () => ({ csrf: () => csrf, toast, head, onStats: crucibleCount, canErase: can('admin') });
  const crucibleStats = async () => { const s = await globalThis.HQCrucible.stats(crucibleCtx()); crucibleCount(s); return s; };
  // frostdev.io/security's new review requests beside their name in the rail
  const securityCount = (n) => setCount('count-security', n ? String(n) : '');
  // Glaze's new diagnostic reports beside "Reports" in the rail
  let reportsNew = null;
  const reportsCount = (n) => { reportsNew = n || 0; setCount('count-reports', n ? String(n) : ''); };
  // Kiln requests waiting for the owner beside their name in the rail
  const requestsCount = (n) => setCount('count-requests', n ? String(n) : '');
  const requestsCtx = () => ({ csrf: () => csrf, toast, head, onCount: requestsCount });
  // Active Kiln notices beside Notices in the rail
  const noticesCount = (n) => setCount('count-notices', n ? String(n) : '');
  const money = (n) => `$${(Number(n) || 0).toFixed(Number(n) >= 100 ? 0 : 2)}`;
  const ago = (iso) => {
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (!Number.isFinite(s)) return '';
    if (s < 90) return 'just now';
    if (s < 5400) return `${Math.round(s / 60)} min ago`;
    if (s < 172800) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} days ago`;
  };
  const head = (eyebrow, title, sub, ...extra) => el('div', { class: 'view-head' }, el('div', {}, el('p', { class: 'eyebrow', text: eyebrow }), el('h1', { text: title }), sub ? el('p', { class: 'sub', text: sub }) : null), ...extra);
  const card = (title, sub, ...kids) => el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('div', {}, el('h2', { text: title }), sub ? el('p', { class: 'sub', text: sub }) : null)), ...kids);
  const missing = (what, value) => el('p', { class: 'warn', text: `${what}: ${value?.__error || 'not available'}` });

  // ---- kinds of program: one color per kind everywhere (style.css) -------------------------------------------------
  const KILN_KINDS = [
    { id: 'people', name: 'People', color: 'var(--people)', clients: ['browser'] },
    { id: 'launcher', name: 'Launcher updates', color: 'var(--launcher)', clients: ['launcher'] },
    { id: 'tool', name: 'Tools', color: 'var(--tool)', clients: ['tool'] },
    { id: 'auto', name: 'Automated', color: 'var(--auto)', clients: ['bot', 'automated', 'other', 'unknown'] },
  ];
  const SITE_KINDS = [
    { id: 'people', name: 'People', color: 'var(--people)', clients: ['browser'] },
    { id: 'auto', name: 'Automated', color: 'var(--auto)', clients: ['bot', 'automated', 'other', 'unknown'] },
    { id: 'tool', name: 'Tools and apps', color: 'var(--tool)', clients: ['tool', 'launcher'] },
  ];
  /** Per day for the last `n` days: the sum of the rows whose client is one of `clients`. */
  const perDay = (data, clients, n = 30) => {
    if (!data?.days?.length) return [];
    const wanted = new Set(data.clients.map((c, i) => (clients.includes(c) ? i : -1)).filter((i) => i >= 0));
    const first = Math.max(0, data.days.length - n);
    const out = data.days.slice(first).map(() => 0);
    for (const row of data.rows) if (row[0] >= first && wanted.has(row[3])) out[row[0] - first] += row[6];
    return out;
  };
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  /** A number from public.json's daily history, oldest first. */
  const trend = (pub, source, field, n = 30) => (pub?.history || []).slice(-n).map((p) => p[source]?.[field]).filter((v) => typeof v === 'number');
  const latest = (pub, source) => pub?.sources?.[source]?.latest || null;
  const sinceFirst = (values) => (values.length > 1 ? values.at(-1) - values[0] : null);
  const numberTile = (product, label, value, { values = [], note = '', href = '', attention = false } = {}) => {
    const t = tile(label, value === null || value === undefined ? '—' : typeof value === 'number' ? compact(value) : value,
      note ? el('div', { class: 'note', text: note }) : null, values.length > 1 ? spark(values, { label: `${label}, last ${values.length} days` }) : null);
    if (product) t.prepend(el('span', { class: 'product', text: product }));
    if (attention) t.classList.add('attention');
    if (!href) return t;
    const a = el('a', { class: t.className, href }); a.append(...t.childNodes); return a;
  };

  // ---- overview ----------------------------------------------------------------------------------------------------
  async function overview(host) {
    // only what the account may read is asked for: a member's Overview is Kiln's, and the rest is never fetched (the server would refuse it)
    const full = can('admin');
    const want = (name, section) => (can(section) ? get(name) : Promise.resolve(null));
    const [kiln, site, pub, status, glaze, crucible, requests] = await Promise.all([want('kiln', 'kiln-stats'), want('site', 'admin'), want('public', 'kiln-stats'),
      want('status', 'kiln-stats'), want('glaze', 'admin'), want('crucible', 'crucible'), want('requests', 'requests')]);
    const g = gallery?.data();
    const kilnDays = ok(kiln) ? perDay(kiln, ['browser', 'launcher', 'tool']) : [];
    const siteDays = ok(site) ? perDay(site, ['browser']) : [];
    const nexus = latest(pub, 'nexus:kiln'), ghKiln = latest(pub, 'github:kiln'), ghGlaze = latest(pub, 'github:glaze');
    const cws = latest(pub, 'cws:glaze'), amo = latest(pub, 'amo:glaze');
    const needs = g ? g.looks.filter((r) => r.status === 'pending').length + g.mods.filter((r) => r.status === 'pending').length : 0;
    needsShown = needs;
    const hello = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
    const nexusDays = trend(pub, 'nexus:kiln', 'downloads');
    const tiles = [
      full && numberTile('Glaze', 'Needs you', g ? needs : null, { note: needs ? 'Gallery submissions a reviewer handed to a person.' : 'Nothing in the gallery is waiting for you.', href: needs ? (g.mods.some((r) => r.status === 'pending') ? '#glaze/mods/pending' : '#glaze/looks/pending') : '', attention: needs > 0 }),
      can('kiln-stats') && numberTile('Kiln', 'Downloads, 30 days', ok(kiln) ? sum(kilnDays) : null, { values: kilnDays, note: 'People, launcher updates and tools on frostdev.io.', href: '#kiln' }),
      can('crucible') && numberTile('Kiln', 'Crucible reports', ok(crucible) ? crucible.openReports : null, { href: '#crucible', attention: ok(crucible) && crucible.openReports > 0,
        note: ok(crucible) ? `${fmt(crucible.packs.public)} public · ${fmt(crucible.packs.link)} private packs · ${fmt(crucible.installsToday)} installs today` : crucible?.setup === false ? 'Not set up: CRUCIBLE_ADMIN_SECRET is missing.' : 'Crucible isn’t answering.' }),
      can('requests') && numberTile('Kiln', 'Requests waiting', ok(requests) ? requests.waiting : null, { href: '#requests', attention: ok(requests) && requests.waiting > 0,
        note: ok(requests) && requests.waiting !== null ? 'Requests in REQUESTS.md with no decision yet.' : 'The request list hasn’t been synced.' }),
      can('kiln-stats') && numberTile('Kiln', 'Nexus downloads', nexus?.downloads ?? null, { values: nexusDays, note: nexus ? `${fmt(nexus.endorsements || 0)} endorsements · ${nexus.version || ''}` : '', href: '#kiln' }),
      full && numberTile('Glaze', 'Chrome Web Store users', cws?.users ?? null, { note: `Firefox daily users ${amo?.users != null ? fmt(amo.users) : '—'}`, href: '#glaze' }),
      full && numberTile('Glaze', 'Release downloads', ghGlaze?.downloads ?? null, { values: trend(pub, 'github:glaze', 'downloads'), note: 'Every GitHub release, all time.', href: '#glaze' }),
      full && numberTile('frostdev.io', 'Page views, 30 days', ok(site) ? sum(siteDays) : null, { values: siteDays, note: 'People only; Glaze pages are never counted.', href: '#site' }),
      full && numberTile('frostdev.io', 'Security requests', g ? g.securityNew || 0 : null, { href: '#security', attention: !!g?.securityNew,
        note: g?.securityNew ? 'New review requests from frostdev.io/security.' : 'No new review requests.' }),
      full && numberTile('Glaze', 'New reports', reportsNew, { href: '#glaze/reports/new', attention: !!reportsNew,
        note: reportsNew ? 'Diagnostic reports sent from Glaze.' : 'No new reports.' }),
    ].filter(Boolean);
    host.replaceChildren(
      head(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), hello, full ? 'Kiln, Glaze and frostdev.io at a glance. Numbers are collected once an hour.' : 'Kiln at a glance. Numbers are collected once an hour.'),
      el('section', { class: 'tiles', 'aria-label': 'At a glance' }, ...tiles),
      el('div', { class: 'grid two' }, can('kiln-stats') ? healthCard(status, pub, glaze, g) : null, card('Projects', 'Where each one lives.', projects(ghKiln, ghGlaze, full))),
    );
  }

  function healthCard(status, pub, glaze, g) {
    const items = [];
    const check = (state, title, detail, whenText = '') => items.push(el('li', { class: state }, el('span', { class: 'icon', 'aria-hidden': 'true', text: state === 'ok' ? '✓' : state === 'bad' ? '!' : '•' }),
      el('span', {}, el('span', { text: title }), detail ? el('small', { text: ` — ${detail}` }) : null), el('span', { class: 'when', text: whenText })));
    if (ok(status)) {
      const stale = Date.now() - Date.parse(status.at) > 3 * 3600e3;
      for (const [name, part] of Object.entries(status.parts)) {
        const label = { kiln: 'Kiln downloads', updates: 'Kiln launcher checks', site: 'Page views', public: 'Store and GitHub numbers' }[name] || name;
        check(!part.ok ? 'bad' : stale ? 'wait' : 'ok', `${label} collected`, part.ok ? (stale ? 'no run for over 3 hours' : part.note) : part.error, ago(status.at));
      }
    } else check('bad', 'Statistics', status?.__error || 'not collected yet');
    for (const [id, error] of Object.entries(pub?.errors || {})) check('wait', `Source ${id}`, error);
    if (ok(glaze)) {
      check(glaze.mail ? 'ok' : 'wait', 'Pending-review email', glaze.mail ? 'on: a person is mailed when a submission needs them' : 'off: MAIL_URL and MAIL_FROM are required');
      check(glaze.limits ? 'ok' : 'wait', 'Submit limits', glaze.limits ? 'on' : 'OFF: anyone can submit without daily limits');
      const r = glaze.reviewsToday;
      check('ok', 'Reviews today', `${r.looks}${r.looksLimit ? ` of ${r.looksLimit}` : ''} Looks · ${r.mods}${r.modsLimit ? ` of ${r.modsLimit}` : ''} mods`);
    }
    if (g) {
      const b = g.blocklist;
      if (!b) check('wait', 'Mod blocklist', 'none published');
      else {
        const left = (Date.parse(b.expires) - Date.now()) / 86400e3;
        check(left < 0 ? 'bad' : left < 7 ? 'wait' : 'ok', `Mod blocklist #${b.seq}`, `${b.mods} mods, ${b.bundles} bundles, ${b.authors} authors · expires ${new Date(b.expires).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`);
      }
    }
    return card('Health', 'Collections, mail and the gallery’s switches.', el('ul', { class: 'checks' }, ...items));
  }

  function projects(ghKiln, ghGlaze, full = true) {
    const link = (text, href) => el('a', { href, rel: href.startsWith('http') ? 'noopener noreferrer' : null, text });
    const row = (name, detail, ...links) => el('li', { class: 'ok' }, el('span', { class: 'icon', text: '❄', 'aria-hidden': 'true' }), el('span', {}, el('span', { text: name }), el('small', { text: ` — ${detail}` })), el('span', { class: 'links' }, ...links));
    return el('ul', { class: 'checks' },
      row('Kiln', ghKiln ? `${fmt(ghKiln.stars || 0)} star${ghKiln.stars === 1 ? '' : 's'} · ${fmt(ghKiln.openIssues || 0)} open issues and PRs` : 'mod framework for Enshrouded', link('Page', '/kiln'), link('Nexus', 'https://www.nexusmods.com/enshrouded/mods/301'), link('GitHub', 'https://github.com/frostdev-ops/kiln')),
      ...(full ? [
        row('Glaze', ghGlaze ? `${fmt(ghGlaze.stars || 0)} star${ghGlaze.stars === 1 ? '' : 's'} · ${fmt(ghGlaze.openIssues || 0)} open issues and PRs` : 'for Blackboard, Canvas and Moodle', link('Page', '/glaze'), link('Gallery', '/glaze/looks'), link('GitHub', 'https://github.com/frostdev-ops/glaze')),
        row('Rimeward', 'the signed-in app at frostdev.io', link('Admin', '/admin/users'), link('Page', '/rimeward')),
        row('Guides', 'how-tos for every project', link('Guides', '/guides')),
      ] : []),
    );
  }

  // ---- Kiln --------------------------------------------------------------------------------------------------------
  const versionOrder = (a, b) => (/^\d/.test(b) - /^\d/.test(a)) || b.localeCompare(a, 'en', { numeric: true });
  const GROUPS = [['', 'All files'], ['launcher', 'Launcher'], ['server', 'Dedicated servers'], ['runtime', 'Runtime zip'], ['sdk', 'SDK and tools'], ['samples', 'Sample mods'], ['source', 'Source'], ['notes', 'Notes and checksums']];

  async function kilnView(host) {
    const [kiln, pub] = await Promise.all([get('kiln'), get('public')]);
    const nexus = latest(pub, 'nexus:kiln'), gh = latest(pub, 'github:kiln');
    const nexusDays = trend(pub, 'nexus:kiln', 'downloads');
    const nexusDelta = sinceFirst(nexusDays);
    const explorer = el('div');
    explorers.kiln?.destroy();
    host.replaceChildren(
      head('Kiln', 'Downloads', 'Files under frostdev.io/kiln/downloads, from Cloudflare’s request data, plus Nexus and GitHub.',
        el('div', { class: 'links' }, el('a', { href: '/kiln/download', text: 'Download page ↗' }), el('a', { href: 'https://www.nexusmods.com/enshrouded/mods/301', rel: 'noopener noreferrer', text: 'Nexus ↗' }))),
      el('section', { class: 'tiles', 'aria-label': 'Elsewhere' },
        numberTile('Nexus', 'Downloads', nexus?.downloads ?? null, { values: nexusDays, note: nexusDelta !== null ? `${nexusDelta >= 0 ? '+' : ''}${fmt(nexusDelta)} across ${nexusDays.length} recorded days` : 'Grows a trend line as days are collected.' }),
        numberTile('Nexus', 'Endorsements', nexus?.endorsements ?? null, { note: nexus?.version ? `Listed version ${nexus.version}` : '' }),
        numberTile('GitHub', 'Stars', gh?.stars ?? null, { values: trend(pub, 'github:kiln', 'stars'), note: gh ? `${fmt(gh.forks || 0)} forks` : '' }),
        numberTile('GitHub', 'Open issues and PRs', gh?.openIssues ?? null, { note: gh ? `${fmt(gh.downloads || 0)} release asset downloads` : '' }),
      ),
      explorer,
    );
    if (!ok(kiln)) { explorer.append(missing('Kiln downloads', kiln)); return; }
    const files = kiln.files;
    explorers.kiln = C.Explorer(explorer, {
      data: kiln, measure: 'Downloads', kinds: KILN_KINDS, defaultKinds: ['people', 'launcher', 'tool'],
      answers: (row) => row[7] || 0,
      selects: [
        { id: 'version', label: 'Version', options: [['', 'All versions'], ...[...new Set(files.map((f) => f.version))].sort(versionOrder).map((v) => [v, v])], test: (row, v) => files[row[1]].version === v },
        { id: 'group', label: 'Files', options: GROUPS.filter(([id]) => !id || files.some((f) => f.kind === id)), test: (row, v) => files[row[1]].kind === v },
      ],
      item: {
        title: 'Files', head: 'File',
        of: (row, state) => { const f = files[row[1]]; return state.selects.version ? { key: `${f.version}/${f.file}`, name: f.label, detail: f.file } : { key: f.key, name: f.label, detail: f.key.replace('*', '<version>') }; },
        subOf: (state, n) => (state.selects.version ? `${n} files of ${state.selects.version}.` : `${n} files; the same file of every version added up.`),
      },
      tables: [
        { title: 'Versions', head: 'Version', sub: 'Newest first.', of: (row) => ({ key: files[row[1]].version, name: files[row[1]].version }), sort: (a, b) => versionOrder(a.name, b.name) },
        { title: 'Systems', head: 'System', sub: 'What the program said it runs on; for a launcher update, the file it fetched.', of: (row) => ({ key: row[4], name: C.SYSTEMS[kiln.systems[row[4]]] ?? kiln.systems[row[4]] }) },
        { title: 'Came from', head: 'Site', sub: 'The site the download link was on.', hideEmpty: true, of: (row) => ({ key: row[5], name: kiln.referrers[row[5]] || 'No referring site', empty: !kiln.referrers[row[5]] }) },
      ],
      notes: [
        el('p', {}, el('strong', { text: 'How this is counted. ' }), 'Cloudflare’s request statistics for /kiln/downloads/, read once an hour. For a file of a megabyte or more, a download is the file’s size in bytes sent: a download that was resumed or fetched in parts counts once, one that was given up counts as the part that arrived. For small files and text files it is a complete answer.'),
        el('p', {}, el('strong', { text: 'Who. ' }), 'People: a current web browser. Launcher updates: the Kiln launcher fetching its own update. Tools: curl, PowerShell, NuGet, download managers. Automated: crawlers, link previews, scanners, and programs that claim to be a browser nobody runs any more. A program can claim anything, so these are estimates.'),
        el('p', {}, el('strong', { text: 'What is kept. ' }), 'Per day: file, country, kind of program, system, a count and the bytes. No IP address and no User-Agent text.'),
      ],
    }, explorerState.kiln);
    if (explorers.kiln) explorerState.kiln = explorers.kiln.state;
  }

  // ---- Glaze -------------------------------------------------------------------------------------------------------
  const STATES = [
    ['published', 'Published', 'var(--good)'], ['pending', 'Sent to a person', 'var(--warn)'], ['queued', 'Waiting for review', 'var(--bright)'],
    ['declined', 'Declined', 'var(--danger)'], ['removed', 'Removed', 'var(--dim)'],
  ];
  const ASSETS = [['mac', 'Mac app'], ['mac-zip', 'Mac zip'], ['chrome', 'Chrome zip'], ['firefox', 'Firefox zip'], ['mcp', 'Agents (MCP)']];

  async function glazeView(host) {
    const [pub, glaze] = await Promise.all([get('public'), get('glaze')]);
    const cws = latest(pub, 'cws:glaze'), amo = latest(pub, 'amo:glaze'), gh = latest(pub, 'github:glaze');
    const g = gallery?.data();
    const parts = [
      head('Glaze', 'Numbers', 'What the stores and GitHub show anyone, and the gallery’s own records.'),
      el('section', { class: 'tiles', 'aria-label': 'Stores and releases' },
        numberTile('Chrome', 'Chrome Web Store users', cws?.users ?? null, { values: trend(pub, 'cws:glaze', 'users'), note: 'As the store’s page shows it.' }),
        numberTile('Firefox', 'Daily users', amo?.users ?? null, { values: trend(pub, 'amo:glaze', 'users'), note: amo ? `${fmt(amo.weeklyDownloads || 0)} downloads this week · ${amo.version || ''}` : '' }),
        numberTile('GitHub', 'Release downloads', gh?.downloads ?? null, { values: trend(pub, 'github:glaze', 'downloads'), note: 'Mac app, zips and the agents bundle; checksums left out.' }),
        numberTile('GitHub', 'Stars', gh?.stars ?? null, { note: gh ? `${fmt(gh.openIssues || 0)} open issues and PRs` : '' }),
      ),
    ];
    if (gh?.releases?.length) {
      const rows = gh.releases.slice(0, 12);
      const body = el('tbody', {}, ...rows.map((r) => el('tr', {}, el('td', { class: 'name' }, el('span', { text: r.tag }), el('small', { text: r.published ? dayLabel(r.published.slice(0, 10), true) : '' })),
        ...ASSETS.map(([k]) => el('td', { class: 'num', text: r.kinds?.[k] ? fmt(r.kinds[k]) : '—' })), el('td', { class: 'num', text: fmt(r.downloads) }))));
      parts.push(card('Releases on GitHub', 'Downloads of each release’s files since it was published. Store installs are not here.',
        el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { text: 'Release' }), ...ASSETS.map(([, label]) => el('th', { class: 'num', text: label })), el('th', { class: 'num', text: 'All' }))), body))));
    }
    if (ok(glaze)) {
      const looksLive = (glaze.looks.published || 0) + (glaze.curated || 0);
      const needs = (glaze.looks.pending || 0) + (glaze.mods.pending || 0);
      parts.push(el('section', { class: 'tiles', 'aria-label': 'Gallery' },
        numberTile('Gallery', 'Looks in the gallery', looksLive, { note: `${fmt(glaze.curated || 0)} curated · ${fmt(glaze.looks.published || 0)} from the community`, href: '#glaze/looks/published' }),
        numberTile('Gallery', 'Mods live', glaze.modsLive, { note: `${fmt(glaze.mods.published || 0)} published versions`, href: '#glaze/mods/published' }),
        numberTile('Gallery', 'Needs you', needs, { href: glaze.mods.pending ? '#glaze/mods/pending' : needs ? '#glaze/looks/pending' : '', attention: needs > 0, note: `${glaze.looks.pending || 0} Looks · ${glaze.mods.pending || 0} mods` }),
        numberTile('Gallery', 'Review cost, 30 days', money(glaze.spent30), { note: 'What the review models charged for the last 30 days’ submissions.' }),
      ));
      const outcome = (kind) => {
        const totals = {};
        for (const day of Object.values(glaze.days)) for (const [s, n] of Object.entries(day[kind] || {})) totals[s] = (totals[s] || 0) + n;
        const most = Math.max(1, ...Object.values(totals));
        const all = sum(Object.values(totals));
        return el('div', { class: 'bars-h' }, ...(all ? STATES.filter(([s]) => totals[s]).map(([s, label, color]) => el('div', { class: 'row' }, el('span', { text: label }),
          el('span', { class: 'bar', role: 'img', 'aria-label': `${label}: ${totals[s]}` }, el('span', { style: { width: `${(totals[s] / most * 100).toFixed(1)}%`, background: color } })), el('span', { class: 'n', text: fmt(totals[s]) })))
          : [el('p', { class: 'empty', text: 'No submissions in the last 30 days.' })]));
      };
      const r = glaze.reviewsToday;
      const allowance = (label, used, limit) => el('div', { class: 'row' }, el('span', { text: label }),
        el('span', { class: 'bar', role: 'img', 'aria-label': `${used}${limit ? ` of ${limit}` : ''}` }, el('span', { style: { width: limit ? `${Math.min(100, used / limit * 100).toFixed(1)}%` : '0%', background: 'var(--people)' } })),
        el('span', { class: 'n', text: limit ? `${used}/${limit}` : String(used) }));
      parts.push(el('div', { class: 'grid' },
        card('Looks submitted, 30 days', 'How each submission ended. Declined ones are deleted after 30 days.', outcome('looks')),
        card('Mods submitted, 30 days', 'Every version counts once.', outcome('mods')),
        card('Today’s review allowance', glaze.limits ? 'Reviews the gallery may start today (UTC); the rest wait for tomorrow.' : 'Submit limits are off: nothing is capped.', el('div', { class: 'bars-h' }, allowance('Looks', r.looks, glaze.limits ? r.looksLimit : 0), allowance('Mods', r.mods, glaze.limits ? r.modsLimit : 0))),
      ));
    } else parts.push(missing('The gallery’s numbers', glaze));
    if (g) parts.push(el('p', { class: 'sub', text: `Signed in as ${g.email}. Review the queue under Mods and Looks.` }));
    parts.push(el('section', { class: 'notes' }, el('p', {}, el('strong', { text: 'What is not here, on purpose. ' }),
      'Glaze promises no product analytics and no invisible audience: nothing is counted from Glaze itself, its update checks, its gallery’s visitors or its pages on frostdev.io. These are the stores’ and GitHub’s public numbers and the gallery’s own records of submissions.')));
    host.replaceChildren(...parts);
  }

  // ---- Kiln: active users (active.json): game starts and real launcher checks, beside ShroudForge's counter -------------
  const mean = (list) => (list.length ? sum(list) / list.length : null);
  const peak7 = (rows, get) => (rows.length ? Math.max(...rows.slice(-7).map(get)) : null);
  const releaseOf = (m) => (m?.dev || 0) + (m?.stable || 0) + (m?.release || 0);
  const activeState = { range: 30 };
  let versus = null;
  async function activeView(host) {
    const [data, pub, kiln] = await Promise.all([get('active'), get('public'), get('kiln')]);
    // launchers from Nexus make no update check: the owner's estimate is half of the Nexus downloads so far, a check a day each
    const nexusTotals = ok(pub) ? (pub.history || []).map((p) => [p.day, p['nexus:kiln']?.downloads]).filter((p) => typeof p[1] === 'number') : null;
    host.replaceChildren(head('Kiln', 'Active users', 'How often Kiln is played and launched each day, beside ShroudForge’s update checks.',
      el('div', { class: 'links' }, el('a', { href: '#kiln', text: 'Downloads' }))));
    if (!ok(data)) { host.append(missing('Launcher checks', data)); return; }
    const first = data.days.findIndex((d) => d.launcher > 0 || d.starts > 0);
    const days = first < 0 ? [] : data.days.slice(first).slice(-90);
    const finals = days.filter((d) => d.final);
    const real = finals.filter((d) => !d.inflated && d.launcher > 0);           // days whose checks are the updater's alone
    const startDays = days.filter((d, i, all) => all.slice(0, i + 1).some((x) => x.starts > 0));
    const startsFinal = startDays.filter((d) => d.final);
    const normal = data.normal || null;
    const withEst = real.filter((d) => typeof d.estStarts === 'number');
    const before = (rows, get) => (rows.length >= 14 ? Math.max(...rows.slice(-14, -7).map(get)) : null);
    const delta = (now, then) => (now !== null && then ? `${now >= then ? '+' : ''}${Math.round((now / then - 1) * 100)} % on a week earlier` : '');
    // each finished day's 7-day peak: the most of that day and the six before it
    const startPeaks = new Map(startDays.map((d, i) => [d.day, d.final ? Math.max(...startDays.slice(Math.max(0, i - 6), i + 1).filter((x) => x.final).map((x) => x.starts)) : null]));
    // checks are only real up to the last day that is not inflated: say so when later days are
    const staleSince = real.length && finals.some((d) => d.inflated && d.day > real.at(-1).day) ? real.at(-1).day : '';
    const startsPeak = peak7(startsFinal, (d) => d.starts), checksPeak = peak7(real, (d) => d.launcher), estPeak = peak7(withEst, (d) => d.estStarts);
    // ShroudForge's number: its 7-day peak, or the average of its current release until it has daily numbers
    const other = data.other || null;
    const otherDays = (other?.days || []).filter((d) => d.checks !== null);
    const today = new Date().toISOString().slice(0, 10);
    const otherFull = otherDays.filter((d) => d.day < today);
    const otherAvg = otherFull.length ? Math.max(...otherFull.slice(-7).map((d) => d.checks)) : other?.average?.perDay ?? null;
    const otherHow = otherFull.length ? 'Its 7-day peak.' : other?.average ? `Average since ${other.average.tag.replace(/-build.*/, '')} came out (${other.average.since}); daily numbers start after two days of collecting.` : '';
    const paired = globalThis.HQVersus.pair(data);
    const yesterday = finals.at(-1);
    if (data.inflated) {
      const list = data.inflated.days, span = list.length > 2 ? `${dayLabel(list[0])} to ${dayLabel(list.at(-1))}` : list.map((d) => dayLabel(d)).join(' and ');
      host.append(el('p', { class: 'warn', text: `${list.length} ${list.length === 1 ? 'day is' : 'days are'} inflated (${span}): ${data.inflated.note}` }));
    }
    host.append(
      el('section', { class: 'tiles', 'aria-label': 'Active users' },
        numberTile('Kiln', 'Game starts a day', startsPeak, { values: startsFinal.slice(-30).map((d) => d.starts),
          note: startsPeak === null ? 'Counted from launchers of 0.2.0-dev.32.3 on' : `7-day peak · measured, every build (Nexus included)${delta(startsPeak, before(startsFinal, (d) => d.starts)) ? ` · ${delta(startsPeak, before(startsFinal, (d) => d.starts))}` : ''}` }),
        numberTile('ShroudForge', 'Update checks a day', otherAvg === null ? null : Math.round(otherAvg), { values: otherDays.slice(-30).map((d) => d.checks), note: other?.error ? `Not collected this hour: ${other.error}` : otherHow }),
        numberTile('Kiln vs ShroudForge', 'Kiln starts per ShroudForge check', paired.ratioNow === null ? null : `${paired.ratioNow >= 10 ? paired.ratioNow.toFixed(0) : paired.ratioNow.toFixed(1)}×`, { note: 'Game starts against update checks, both 7-day peaks: one count per game start on each side.' }),
        numberTile('Kiln', 'Launcher checks a day', checksPeak === null || staleSince ? null : Math.round(checksPeak), { values: real.slice(-30).map((d) => d.launcher),
          note: checksPeak === null ? 'Counted from the launcher’s own updater alone' : staleSince ? `Latest real day: ${dayLabel(staleSince)}. Later days are inflated until the next collection.` : `7-day peak · the updater alone, our own programs left out${delta(checksPeak, before(real, (d) => d.launcher)) ? ` · ${delta(checksPeak, before(real, (d) => d.launcher))}` : ''}` }),
        numberTile('Kiln', 'Game starts a day, estimated from checks', estPeak === null || staleSince ? null : Math.round(estPeak), { values: withEst.slice(-30).map((d) => d.estStarts),
          note: normal ? `Estimate, not a count: 7-day peak of launcher checks × ${normal.startsPerCheck.toFixed(2)} game starts per check (Nexus builds included)` : 'Estimate: appears once two clean days have both checks and game starts' }),
        numberTile('Kiln', 'Yesterday', yesterday && !yesterday.inflated ? yesterday.launcher : null, { note: yesterday ? `${dayLabel(yesterday.day)} · ${yesterday.inflated ? 'inflated, not real' : `${fmt(yesterday.launcher)} launcher checks`} · ${fmt(yesterday.starts)} game starts` : '' }),
      ),
    );
    versus?.destroy();
    const lead = el('div');
    host.append(lead);
    const stopLead = globalThis.HQVersus.lead(lead, data);

    // ---- the launcher's own numbers, over a range the reader picks -----------------------------------------------------
    const charts = el('div');
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Time range' });
    for (const [n, label] of [[14, '14 days'], [30, '30 days'], [0, 'All']]) {
      const button = el('button', { type: 'button', text: label, 'aria-pressed': String(activeState.range === n) });
      button.addEventListener('click', () => { activeState.range = n; for (const b of seg.children) b.setAttribute('aria-pressed', String(b === button)); drawCharts(); });
      seg.append(button);
    }
    host.append(el('h2', { text: 'Kiln launchers' }), el('div', { class: 'filters-row' }, seg), charts);
    const section = (title, sub, ...kids) => el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('div', {}, el('h2', { text: title }), sub ? el('p', { class: 'sub', text: sub }) : null)), ...kids);
    const inRange = (rows) => (activeState.range ? rows.slice(-activeState.range) : rows);
    const slot = () => el('div', { class: 'chart' });
    function drawCharts() {
      const view = inRange(days), starts = inRange(startDays), flags = (rows, inflated = false) => rows.map((d) => ({ day: d.day, final: d.final, inflated: inflated && d.inflated })); // only checks are ever inflated, game starts are not
      const parts = [];
      // 1 · real launcher checks, by channel, with game starts estimated from them as a line
      const checks = slot();
      const checksTable = C.seriesChart(checks, { days: flags(view, true), measure: 'Kiln launcher checks', stacked: true, inflatedNote: 'Includes our own build-status poller: not a real count (the bar is cut off).',
        bars: [{ name: 'Release channel checks', color: 'var(--bright)', values: view.map((d) => releaseOf(d.channels)) }, { name: 'Beta channel checks', color: 'var(--indigo-2)', values: view.map((d) => d.channels?.beta || 0) }],
        lines: normal ? [{ name: 'Game starts estimated from checks (estimate)', color: 'var(--auto)', dash: true, values: view.map((d) => (d.final && typeof d.estStarts === 'number' ? d.estStarts : null)), points: true }] : [],
        left: { title: 'Launcher checks per day' }, empty: 'No launcher checks counted yet.' });
      parts.push(section('Launcher checks per day', normal ? `Bars: checks from the launcher’s own updater. Dashed line: game starts estimated from the checks, checks × ${normal.startsPerCheck.toFixed(2)} (the median game starts per check of the last ${normal.basis.length} clean days). It is an estimate.` : 'Checks from the launcher’s own updater.', checks, C.folded(checksTable)));
      // 2 · game starts per day with the 7-day peak
      const startsChart = slot();
      const startsTable = C.seriesChart(startsChart, { days: flags(starts), measure: 'Kiln game starts',
        bars: [{ name: 'Game starts', color: 'var(--people)', values: starts.map((d) => d.starts) }],
        lines: [{ name: '7-day peak', color: 'var(--bright)', values: starts.map((d) => startPeaks.get(d.day) ?? null), points: true }],
        left: { title: 'Game starts per day' }, empty: 'Appears once launchers of 0.2.0-dev.32.3 or later start the game.' });
      parts.push(section('Game starts per day', 'One count each time the launcher starts the game, every build (the Nexus Mods build too). The line is the most of the last 7 finished days.', startsChart, C.folded(startsTable)));
      // 3 · game starts by channel
      const byChannel = slot();
      const channelTable = C.seriesChart(byChannel, { days: flags(starts), measure: 'Kiln game starts by channel', stacked: true,
        bars: [{ name: 'Release channel', color: 'var(--bright)', values: starts.map((d) => releaseOf(d.startChannels)) }, { name: 'Beta channel', color: 'var(--indigo-2)', values: starts.map((d) => d.startChannels?.beta || 0) }],
        left: { title: 'Game starts per day' }, empty: 'Appears once launchers of 0.2.0-dev.32.3 or later start the game.' });
      parts.push(section('Game starts by channel', 'Release: players on the release channel (the dev and stable feeds). Beta: players on the beta channel.', byChannel, C.folded(channelTable)));
      // 4 · systems
      const mix = globalThis.HQVersus.systemMix(ok(kiln) ? kiln : null);
      const mixView = inRange(mix);
      const mixChart = slot();
      const mixTable = C.seriesChart(mixChart, { days: mixView.map((d) => ({ day: d.day, final: d.final, missing: d.missing })), measure: 'Launcher self-updates by system', stacked: true,
        bars: [{ name: 'Windows', color: 'var(--people)', values: mixView.map((d) => d.values[0]) }, { name: 'Linux (the Steam Deck too)', color: 'var(--tool)', values: mixView.map((d) => d.values[1]) }],
        left: { title: 'Launcher self-updates per day' }, empty: ok(kiln) ? 'No launcher self-updates in this range.' : 'The download numbers are not available.' });
      const mixTotals = mixView.reduce((t, d) => [t[0] + d.values[0], t[1] + d.values[1]], [0, 0]);
      parts.push(section('Systems', `Neither the update check nor the game start says what system it runs on, so this counts launchers that updated themselves, by the file they downloaded (Windows installer, Linux packages)${mixTotals[0] + mixTotals[1] ? `: ${Math.round(mixTotals[0] / (mixTotals[0] + mixTotals[1]) * 100)} % Windows, ${Math.round(mixTotals[1] / (mixTotals[0] + mixTotals[1]) * 100)} % Linux in this range` : ''}. The Steam Deck runs the Linux build and cannot be told apart.`, mixChart, C.folded(mixTable)));
      // 5 · countries: the top ten of the range by game starts, and the rest
      const totals = new Map();
      for (const d of starts.filter((x) => x.final)) for (const [code, n] of Object.entries(d.startCountries || {})) totals.set(code, (totals.get(code) || 0) + n);
      const ranking = [...totals].sort((a, b) => b[1] - a[1]);
      const rows = ranking.slice(0, 10).map(([code, n]) => ({ name: code === '?' ? 'Unknown' : C.countryName(code), values: [n] }));
      if (ranking.length > 10) rows.push({ name: `${ranking.length - 10} other countries`, values: [sum(ranking.slice(10).map((r) => r[1]))] });
      const countries = el('div');
      C.ranked(countries, rows, { nameHead: 'Country', kinds: [{ name: 'Game starts', color: 'var(--bright)' }], shown: new Set([0]), measure: 'Game starts', sorted: true });
      parts.push(section('Countries', ranking.length ? `Where Cloudflare places the game starts of the finished days in this range: the top 10 of ${ranking.length}, and the rest.` : 'Appears after the next collection (game starts per country are new).', countries));
      // 6 · game starts per launcher check: a jump in either shows here
      const ratioDays = view.filter((d) => d.final && !d.inflated && d.launcher >= 50 && d.starts > 0);
      const ratioChart = slot();
      const ratioTable = C.seriesChart(ratioChart, { days: flags(view, true), measure: 'Game starts per launcher check', inflatedNote: 'Not a real count.',
        lines: [{ name: 'Game starts per launcher check', color: 'var(--bright)', values: view.map((d) => (d.final && !d.inflated && d.launcher >= 50 && d.starts > 0 ? d.starts / d.launcher : null)), points: true, format: (v) => v.toFixed(2) },
          ...(normal ? [{ name: `Median of the clean days (${normal.startsPerCheck.toFixed(2)})`, color: 'var(--auto)', dash: true, values: view.map(() => normal.startsPerCheck), format: (v) => v.toFixed(2) }] : [])],
        left: { title: 'Game starts per launcher check', integer: false }, empty: 'Appears once a finished day has both launcher checks and game starts.' });
      parts.push(section('Game starts per launcher check', ratioDays.length ? 'A steady line means checks and starts move together. A jump means one of them counted something else: when our own build-status poller was counted as launcher checks (2026-12-01 on) this fell to about a tenth.' : 'A jump here means checks or game starts counted something else.', ratioChart, C.folded(ratioTable)));
      charts.replaceChildren(...parts);
    }
    drawCharts();

    // ---- secondary: the older view, launcher checks with an estimate for the Nexus build ---------------------------------
    host.append(el('h2', { text: 'Secondary view: launcher checks and a Nexus estimate' }),
      el('p', { class: 'sub', text: 'The first view of Kiln against ShroudForge: Kiln’s launcher checks plus an estimate for the Nexus Mods build, which makes no check. Check for check, the two are not the same event; the game starts above are.' }));
    const kilnChart = el('div', { class: 'chart' }), kilnTable = el('div');
    const stopDraw = globalThis.HQVersus.draw(host, data, nexusTotals);
    versus = { destroy: () => { stopLead.destroy(); stopDraw.destroy(); } };
    const est = globalThis.HQVersus.nexusEstimate(nexusTotals, data.days.find((d) => d.launcher > 0 && !d.inflated)?.day);
    const nexusDays = days.filter((d) => !d.inflated).slice(-60).map((d) => ({ ...d, nexus: Math.round(est(d.day)) }));
    host.append(el('h2', { text: 'Kiln checks per day, with the Nexus estimate' }), kilnChart, kilnTable,
      el('div', { class: 'notes' },
        el('p', {}, el('strong', { text: 'Launcher checks. ' }), 'The launcher asks frostdev.io for its update manifest about 8 seconds after it starts and again every 6 hours while it stays open. One player who opens the launcher once and plays is one check; a launcher left open all day is up to four. Only the launcher’s own updater counts (its user agent is tauri-plugin-updater/2.x); our own programs that read the same file, such as the build page’s poller and the dev tool, are told apart and left out. Counted from Cloudflare’s request numbers once an hour: no IP address, no id and no User-Agent text, and the server keeps no log of these requests.'),
        el('p', {}, el('strong', { text: 'Game starts estimated from checks. ' }), 'Checks include the 6-hour re-checks and miss the Nexus Mods build, and launcher starts are not counted on their own, so checks cannot be turned into launcher starts. The estimate instead multiplies each day’s checks by the game starts per check of the last clean days (their median, ' + (normal ? `${normal.startsPerCheck.toFixed(2)}, from ${normal.basis.length} days` : 'not yet known') + '): a day is clean when it is over, its checks are the updater’s alone and it has at least 50 of both. It estimates game starts (the Nexus Mods build’s included), not launcher starts, so it is usually above the checks; it is drawn dashed and fills in days from before game starts were counted.'),
        el('p', {}, el('strong', { text: 'Game starts. ' }), 'From Kiln 0.2.0-dev.32.3 on, every launcher build (the Nexus Mods build too) asks frostdev.io for /kiln/game-start/<channel> once each time it starts the game, with the user agent “kiln-launcher” and nothing else. Counted the same way from Cloudflare’s request numbers; nginx answers it without a log. It is the same event as ShroudForge’s number and needs no estimate, but it only covers launchers that have updated to 0.2.0-dev.32.3 or later, and a game started from Steam without the launcher sends nothing.'),
        el('p', {}, el('strong', { text: 'Launchers from Nexus Mods are estimated (secondary view only). ' }), 'The launcher build on Kiln’s Nexus page never updates itself and makes no update check, so those players cannot be counted by checks. They are estimated instead (your rule of 2026-11-30): half of Kiln’s Nexus downloads so far count as one check a day each, from the totals collected daily since November 18 and spread evenly from launch before that. It is a guess, not a measurement, and it grows with every Nexus download, updates by the same player included.'),
        el('p', {}, el('strong', { text: 'ShroudForge. ' }), 'Its updater reads the small checksum file beside its release zip on GitHub when the game starts, so GitHub’s public download counter of that file grows by about one per game start. GitHub shows only a running total: the last total of each day is kept and a day is the difference to the day before, so the first day has no number. Players who run ShroudForge mods through Kiln are not in it (Kiln skips that check).'),
        el('p', {}, el('strong', { text: 'Smoothed to the 7-day peak. ' }), 'A player who skips a day is still a regular player, so the headline numbers and the lines use the most counted on any of the last 7 finished days, for Kiln and (once it has daily numbers) for ShroudForge alike. The bars are the plain daily counts; today is drawn pale because it is not over.'),
        el('p', {}, el('strong', { text: 'Neither is a count of people. ' }), 'A game start is one start of the game; someone who starts it three times in an evening is three of them on both sides. A launcher check is a launcher start (or 6 more hours open).'),
      ),
    );
    const KINDS = [{ name: 'Release channel', color: 'var(--bright)' }, { name: 'Beta channel', color: 'var(--indigo-2)' }, { name: 'Nexus (estimate)', color: 'var(--dim)' }];
    const nexusFolded = C.folded(C.dailyChart(kilnChart, nexusDays.map((d) => ({ day: d.day, final: d.final, values: [releaseOf(d.channels), d.channels?.beta || 0, d.nexus] })), KINDS, [0, 1, 2], { measure: 'Kiln checks' }));
    if (nexusFolded) kilnTable.replaceChildren(nexusFolded);
  }

  // ---- Crucible: crucible.js draws it ----------------------------------------------------------------------------
  const crucibleView = (host) => globalThis.HQCrucible.view(host, crucibleCtx());

  // ---- Kiln's request list: requests.js draws it -------------------------------------------------------------------
  const requestsView = (host) => globalThis.HQRequests.view(host, requestsCtx());

  // ---- frostdev.io/security's review requests: security.js draws them ------------------------------------------------
  const securityView = (host) => globalThis.HQSecurity.view(host, { csrf: () => csrf, toast, head, onCount: securityCount });

  // ---- Glaze's diagnostic reports: reports.js draws them ----------------------------------------------------------
  const reportsView = (host) => globalThis.HQReports.view(host, { csrf: () => csrf, toast, head, onCount: reportsCount }, route);

  // ---- the site ----------------------------------------------------------------------------------------------------
  const SECTIONS = [['', 'All pages'], ['home', 'Home'], ['kiln', 'Kiln (not the wiki)'], ['wiki', 'Kiln wiki and API reference'], ['guides', 'Guides'], ['products', 'Crosspane, Rimeward, Rimewire'], ['privacy', 'Privacy']];
  const sectionOf = (page) => (page === '/' ? 'home' : /^\/kiln\/(wiki|downloads)/.test(page) ? 'wiki' : page.startsWith('/kiln') ? 'kiln' : page.startsWith('/guides') ? 'guides'
    : /^\/(crosspane|rimeward|rimewire)/.test(page) ? 'products' : page.startsWith('/privacy') ? 'privacy' : 'other');
  const pageName = (page) => (page === '/' ? 'Home' : page === '/kiln/downloads/*/sdk/api/' ? 'Kiln SDK API reference' : page.split('/').filter(Boolean).map((p) => p.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())).join(' › '));

  async function siteView(host) {
    const site = await get('site');
    const explorer = el('div');
    explorers.site?.destroy();
    host.replaceChildren(head('frostdev.io', 'Page views', 'How often each page of the public site was opened, from Cloudflare’s request data.', el('div', { class: 'links' }, el('a', { href: '/', text: 'frostdev.io ↗' }))), explorer);
    if (!ok(site)) { explorer.append(missing('Page views', site)); return; }
    explorers.site = C.Explorer(explorer, {
      data: site, measure: 'Page views', kinds: SITE_KINDS, defaultKinds: ['people'],
      selects: [{ id: 'section', label: 'Pages', options: SECTIONS.filter(([id]) => !id || site.pages.some((p) => sectionOf(p) === id)), test: (row, v) => sectionOf(site.pages[row[1]]) === v }],
      item: { title: 'Pages', head: 'Page', of: (row) => ({ key: row[1], name: pageName(site.pages[row[1]]), detail: site.pages[row[1]] }), subOf: (state, n) => `${n} pages.` },
      tables: [
        { title: 'Came from', head: 'Site', sub: 'The site the link was on. People only: automated programs keep no referrer.', of: (row) => { const r = site.referrers[row[5]]; return { key: row[5], name: r === 'frostdev.io' ? 'frostdev.io (another page)' : r || 'Typed, bookmarked or not said' }; } },
        { title: 'Systems', head: 'System', sub: 'What the browser said it runs on.', of: (row) => ({ key: row[4], name: C.SYSTEMS[site.systems[row[4]]] ?? site.systems[row[4]] }) },
      ],
      notes: [
        el('p', {}, el('strong', { text: 'What counts. ' }), 'A page of the public site answered with HTML to a visitor, once an hour from Cloudflare’s request data. Rimeward’s signed-in app (sign-in, dashboards, share links) is not counted. People are current web browsers; the rest is estimated from what each program says it is.'),
        el('p', {}, el('strong', { text: 'Glaze’s pages are never counted. ' }), 'Glaze promises no analytics and no invisible audience, so its pages, its guides and its gallery are left out before anything is written — not even a total.'),
        el('p', {}, el('strong', { text: 'What is kept. ' }), 'Per day: page, country, kind of program, system, referring site and a count. No IP address and no User-Agent text. The last 120 days are shown.'),
      ],
    }, explorerState.site);
    if (explorers.site) explorerState.site = explorers.site.state;
  }

  // ---- routes ------------------------------------------------------------------------------------------------------
  // #overview · #kiln · #active · #crucible · #requests · #glaze · #site · #security · #activity · #glaze/mods/<filter>/<id>/<hash> · #glaze/looks/<filter>/<id>
  // · #glaze/reports/<filter>/<ref>
  // The old dashboard's #mods/... and #looks/... (emails already sent) still open their item.
  function readRoute() {
    let parts;
    try { parts = location.hash.slice(1).split('/').map(decodeURIComponent); } catch { return { view: 'overview' }; }
    if (parts[0] === 'mods' || parts[0] === 'looks') {
      const [section, a = '', b = '', c = ''] = parts;
      // the old mods links were #mods/<id>/<hash>, without a filter
      const old = section === 'mods' && /^[a-z2-7]{16}$/.test(a) ? ['all', a, b] : section === 'looks' && /^c-[0-9a-f]{10}$/.test(a) ? ['all', a] : [a, b, c];
      history.replaceState(null, '', `#${['glaze', section, ...old].filter(Boolean).join('/')}`);
      return readRoute();
    }
    if (parts[0] === 'glaze' && (parts[1] === 'mods' || parts[1] === 'looks')) {
      const [, section, filter = 'pending', id = '', hash = ''] = parts;
      const valid = section === 'looks' ? /^c-[0-9a-f]{10}$/.test(id) : /^[a-z2-7]{16}$/.test(id) && /^[\w-]{43}$/.test(hash);
      return { view: 'gallery', section, filter, id: valid ? id : '', hash: valid && section === 'mods' ? hash : '' };
    }
    if (parts[0] === 'glaze' && parts[1] === 'reports') return { view: 'reports', filter: parts[2] || 'open', ref: parts[3] || '' };
    if (parts[0] === 'activity') return { view: 'activity', section: 'activity' };
    // the design's address for Crucible
    if (parts[0] === 'kiln' && parts[1] === 'crucible') { history.replaceState(null, '', '#crucible'); return { view: 'crucible' }; }
    if (isExtra(parts[0])) return { view: parts[0] };
    return { view: VIEWS.includes(parts[0]) && !['gallery', 'reports'].includes(parts[0]) ? parts[0] : 'overview' };
  }
  const drawn = {};
  const views = { overview, kiln: kilnView, active: activeView, crucible: crucibleView, requests: requestsView, runner: (host) => globalThis.HQRunner.view(host, { csrf: () => csrf, toast, head }), notices: (host) => globalThis.HQNotices.view(host, { csrf: () => csrf, toast, head, onCount: noticesCount }), glaze: glazeView, site: siteView, security: securityView, reports: reportsView };
  const draws = (view) => Object.hasOwn(views, view) || isExtra(view);
  async function refreshView(view) {
    if (!draws(view) || !viewAllowed(view)) return;
    const host = $(`view-${view}`);
    if (!drawn[view]) host.replaceChildren(el('p', { class: 'muted', text: 'Loading…' }));
    try { await (isExtra(view) ? extra()[view].view(host, { csrf: () => csrf, toast, head }) : views[view](host)); drawn[view] = true; }
    catch (e) { host.replaceChildren(el('p', { class: 'warn', text: `Couldn’t draw this view: ${e.message}` })); }
  }
  // A bookmark or typed address to a view the account can't use: this, and nothing of that view is asked for or drawn.
  function denied() {
    $('view-denied').replaceChildren(el('div', { class: 'view-head' }, el('div', {}, el('h1', { text: 'Not available' }), el('p', { class: 'sub', text: 'This page is not available for your account.' }))),
      el('p', {}, el('a', { href: '#overview', text: 'Back to the overview' })));
  }
  async function show() {
    route = readRoute();
    const allowed = viewAllowed(route.view);
    if (route.view !== 'runner') globalThis.HQRunner?.hide();
    if (route.view !== 'notices') globalThis.HQNotices?.hide();
    if (route.view !== 'reports') globalThis.HQReports?.hide();
    for (const [name, v] of Object.entries(extra())) if (route.view !== name) v.hide?.();
    document.body.classList.remove('menu-open'); $('menu').setAttribute('aria-expanded', 'false');
    // a member's page has no node for a view they can't use
    for (const v of [...VIEWS, ...Object.keys(extra()), 'denied']) { const node = v === 'activity' ? $('activity') : $(`view-${v}`); if (node) node.hidden = (allowed ? route.view : 'denied') !== v; }
    const current = route.view === 'gallery' ? route.section : route.view;
    for (const [key, id] of [...Object.entries(NAV), ...Object.entries(extra()).map(([name, v]) => [name, v.nav])]) { const a = $(id); if (!a) continue; if (allowed && key === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    document.title = `${{ overview: 'Overview', kiln: 'Kiln downloads', active: 'Kiln active users', crucible: 'Crucible', requests: 'Kiln requests', runner: 'Runner', notices: 'Kiln notices', glaze: 'Glaze numbers', site: 'Page views', security: 'Security requests', reports: 'Glaze reports', activity: 'Activity', mods: 'Mods', looks: 'Looks' }[allowed ? current : 'denied'] || (allowed && extra()[current]?.title) || 'Not available'} · frostdev HQ`;
    gallery?.show(allowed && (route.view === 'gallery' || route.view === 'activity') ? route : null);
    if (!allowed) return denied();
    await refreshView(route.view);
  }

  $('menu').addEventListener('click', () => { const open = document.body.classList.toggle('menu-open'); $('menu').setAttribute('aria-expanded', String(open)); });
  document.querySelector('.skip').addEventListener('click', (event) => { event.preventDefault(); $('main').focus(); });
  $('logout').addEventListener('click', async () => {
    $('logout').disabled = true;
    try {
      await api('/logout', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': csrf }, body: '{}' });
      location.assign(`${ROOT}/login`);
    } catch (e) { $('logout').disabled = false; toast(e.message, true); }
  });
  window.addEventListener('hashchange', () => (ready ? show() : undefined));
  // Who is signed in and what they may use comes first: an admin goes on to the gallery's data and the whole page, a member
  // to the views of their sections (the server refuses everything else).
  async function boot() {
    const me = await api('/api/me');
    csrf = me.csrf; sections = new Set(me.sections); $('email').textContent = me.email; $('logout').disabled = false;
    gallery = can('admin') ? globalThis.HQGallery || null : null;
    const started = gallery ? gallery.start({
      toast,
      onData: (d) => {
        csrf = d.csrf; $('email').textContent = d.email;
        securityCount(d.securityNew);
        const reportsChanged = reportsNew !== (d.glazeReportsNew || 0);
        reportsCount(d.glazeReportsNew);
        // the overview's "Needs you" follows the gallery's own refreshes
        const needs = d.looks.filter((r) => r.status === 'pending').length + d.mods.filter((r) => r.status === 'pending').length;
        if (route.view === 'overview' && drawn.overview && (needs !== needsShown || reportsChanged)) overview($('view-overview')).catch(() => {});
      },
    }) : Promise.resolve();
    ready = true;
    // the gallery's data first: the overview counts what needs you
    started.finally(show);
    // the rail's count of waiting requests and active notices, whichever view opens first
    if (can('requests')) get('requests').catch(() => {});
    if (can('admin')) globalThis.HQNotices?.count({ onCount: noticesCount }).catch(() => {});
    // numbers are collected once an hour: look again every ten minutes while the tab is open
    setInterval(() => { if (!document.hidden && draws(route.view)) { for (const k of Object.keys(cache)) delete cache[k]; refreshView(route.view); } }, 600e3);
  }
  boot().catch((e) => { if (e.message !== 'Signed out.') { toast(e.message, true); $('view-overview').replaceChildren(el('p', { class: 'warn', text: `Couldn’t start HQ: ${e.message}` })); $('view-overview').hidden = false; } });
})();
