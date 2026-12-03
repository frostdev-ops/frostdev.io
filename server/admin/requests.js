/* frostdev HQ: Kiln's request list (REQUESTS.md on the owner's PC, synced by ops/requests-sync.sh, parsed by
   server/requests.mjs). Read-only: the file stays the place where requests are added and decided.
   The list holds players' words: every string reaches the page as text (textContent and text nodes). The only markup made
   from it is bold, code, https links and kiln#NNN / GH #NNN issue links, each built as an element, never as HTML.
   The shell (app.js) calls view(host, ctx). */
'use strict';
(() => {
  const ROOT = '/hq';
  const ISSUES = 'https://github.com/frostdev-ops/kiln/issues/';
  const { el, fmt } = globalThis.HQCharts;
  const FILTERS = [['waiting', 'Waiting for the owner'], ['picked', 'Owner OK / picked up'], ['done', 'Done / shipped'], ['declined', 'Declined / not now'], ['other', 'Other'], ['all', 'All']];
  const BADGE = { waiting: 'pending', picked: 'rq-picked', done: 'published', declined: 'removed', other: '' };
  let ctx = null, host = null, data = null, filter = 'waiting', query = '', viewLoad = 0;
  const opened = new Set();

  async function load() {
    let out;
    try {
      const r = await fetch(`${ROOT}/api/requests`, { credentials: 'same-origin' });
      if (r.status === 401) { location.assign(`${ROOT}/login${location.hash}`); throw new Error('Signed out.'); }
      out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || `Request failed (${r.status}).`);
    } catch (e) { out = { __error: e.message }; }
    return out;
  }

  async function loadView() {
    const id = ++viewLoad, c = ctx;
    const out = await load();
    if (id !== viewLoad) return;
    data = out;
    if (!data.__error) c.onCount?.(data.counts.waiting);
    draw();
  }

  const ago = (iso) => {
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (!Number.isFinite(s)) return '';
    if (s < 90) return 'just now';
    if (s < 5400) return `${Math.round(s / 60)} min ago`;
    if (s < 172800) return `${Math.round(s / 3600)} h ago`;
    return `${Math.round(s / 86400)} days ago`;
  };
  const day = (d) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : 'No date');
  const when = (iso) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const issueLink = (n, label = `kiln#${n}`) => el('a', { href: `${ISSUES}${n}`, rel: 'noopener noreferrer', target: '_blank', text: label });

  // Bold, `code`, [text](https://…) and issue numbers; everything else is a text node.
  const TOKEN = /\*\*([^*\n]+)\*\*|`([^`\n]+)`|\[([^\[\]\n]+)\]\((https:\/\/[^)\s\[\]]+)\)|\b(kiln#|GH #|kiln PR #)(\d{1,5})\b/g;
  function rich(text) {
    const out = [];
    let last = 0;
    for (const m of text.matchAll(TOKEN)) {
      if (m.index > last) out.push(document.createTextNode(text.slice(last, m.index)));
      if (m[1] !== undefined) out.push(el('strong', {}, ...rich(m[1])));
      else if (m[2] !== undefined) out.push(el('code', { text: m[2] }));
      else if (m[3] !== undefined) out.push(el('a', { href: m[4], rel: 'noopener noreferrer', target: '_blank', text: m[3] }));
      else out.push(issueLink(Number(m[6]), m[0]));
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push(document.createTextNode(text.slice(last)));
    return out;
  }

  const matches = (r) => {
    if (filter !== 'all' && r.status !== filter) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return [r.title, r.who, r.where.label, r.text, r.lane || '', r.version || '', ...r.issues.map((n) => `#${n}`)].some((v) => String(v).toLowerCase().includes(q));
  };

  function item(r) {
    const detail = [r.lane ? `lane ${r.lane}` : '', r.version || ''].filter(Boolean).join(' · ');
    const meta = [];
    if (r.who) meta.push(el('span', { class: 'rq-who', text: r.who }));
    // "GitHub #142" links to its issue; other issues the text names follow the date
    const whereIssue = r.where.kind === 'github' ? Number(/#(\d+)$/.exec(r.where.label)?.[1]) || 0 : 0;
    if (whereIssue) { const a = issueLink(whereIssue, r.where.label); a.className = 'rq-where github'; meta.push(a); }
    else if (r.where.label) meta.push(el('span', { class: `rq-where ${r.where.kind}`, text: r.where.label }));
    meta.push(el('span', { text: day(r.date) }));
    const issues = r.issues.filter((n) => n !== whereIssue).slice(0, 6).map((n) => issueLink(n));
    const details = el('details', { class: 'rq-full' }, el('summary', { text: 'Full text' }),
      el('div', { class: 'rq-text' }, ...rich(r.text)),
      el('p', { class: 'sub', text: `REQUESTS.md line ${r.line}${r.section && (r.kind === 'bullet' || r.kind === 'note') ? ` · under “${r.section}”` : ''}` }));
    if (opened.has(r.id)) details.open = true;
    details.addEventListener('toggle', () => { if (details.open) opened.add(r.id); else opened.delete(r.id); });
    return el('li', { class: `cr-item rq-item ${r.status}` },
      el('div', { class: 'rq-top' },
        el('span', { class: `badge ${BADGE[r.status] || ''}`, title: r.tags.join(' · ') || null, text: detail ? `${r.statusLabel} · ${detail}` : r.statusLabel }),
        el('h3', { class: 'rq-title', text: r.title })),
      el('p', { class: 'rq-meta' }, ...meta.flatMap((n, i) => (i ? [el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }), n] : [n])),
        ...(issues.length ? [el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }), ...issues.flatMap((a, i) => (i ? [' ', a] : [a]))] : [])),
      r.tags.length ? el('p', { class: 'rq-tags', text: r.tags.join(' · ') }) : null,
      details);
  }

  let listHost = null, seg = null, shownCount = null;
  function drawList() {
    const list = data.entries.filter(matches);
    shownCount.textContent = query ? `${fmt(list.length)} match${list.length === 1 ? '' : 'es'}` : '';
    listHost.replaceChildren(list.length ? el('ul', { class: 'cr-list rq-list' }, ...list.map(item))
      : el('p', { class: 'empty', text: query ? 'Nothing matches that search here.' : filter === 'waiting' ? 'Nothing is waiting for you.' : 'Nothing here.' }));
    for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  }

  function draw() {
    const refresh = el('button', { type: 'button', class: 'secondary', text: 'Refresh' });
    refresh.addEventListener('click', async () => { refresh.disabled = true; await loadView(); ctx.toast('Request list refreshed.'); });
    const head = ctx.head('Kiln', 'Requests', 'The request list kept in REQUESTS.md. Read-only: add and decide requests in the file.', refresh);
    if (!data || data.__error) { host.replaceChildren(head, el('p', { class: 'warn', text: `Requests: ${data?.__error || 'not loaded'}` })); return; }
    const c = data.counts;
    const n = { ...c, all: Object.values(c).reduce((a, b) => a + b, 0) };
    seg = el('div', { class: 'seg rq-seg', role: 'group', 'aria-label': 'Show' }, ...FILTERS.map(([id, label]) => {
      const b = el('button', { type: 'button', 'data-filter': id }, label, ' ', el('span', { class: 'n', text: fmt(n[id] || 0) }));
      b.addEventListener('click', () => { filter = id; drawList(); });
      return b;
    }));
    const search = el('input', { type: 'search', placeholder: 'Search title, player, text or #issue', 'aria-label': 'Search requests', value: query, class: 'rq-search' });
    search.addEventListener('input', () => { query = search.value.trim(); drawList(); });
    shownCount = el('span', { class: 'sub', 'aria-live': 'polite' });
    const stale = Date.now() - Date.parse(data.synced) > 30 * 60e3;
    listHost = el('div');
    host.replaceChildren(head,
      el('p', { class: stale ? 'warn' : 'sub rq-fresh' },
        `Updated ${ago(data.synced)} (synced ${when(data.synced)}; file last edited ${when(data.modified)}).`,
        stale ? ' The PC syncs it on every change and every 10 minutes, so it may be off or unable to reach the server.' : ''),
      el('div', { class: 'filters-row' }, seg, search, shownCount),
      listHost,
      el('section', { class: 'notes' },
        data.intro ? el('p', {}, el('strong', { text: 'The list’s own rule. ' }), data.intro) : null,
        el('p', {}, el('strong', { text: 'How the status is read. ' }), 'From the [TAG] at the start of an entry or its heading (the earliest status word wins), else from clear phrases in its text, else from the section it sits in. Waiting: no decision yet (OWNER CALL, PROPOSED, owner picks). Owner OK / picked up: OWNER OK, GO, YES, PICK, PICKED UP, a lane. Done: DONE, FIXED, PUBLISHED, shipped. Declined: CLOSED, DROPPED, “later, maybe”. Other: notes, the owner’s decision logs and tags it doesn’t know, shown in full.'),
        el('p', {}, el('strong', { text: 'Private. ' }), 'The file names players and Discord messages; it is only served here, behind sign-in.')));
    drawList();
  }

  globalThis.HQRequests = {
    /** ctx: { toast(text, error), head(eyebrow, title, sub, ...extra), onCount(waiting) } */
    async view(target, c) { ctx = c; host = target; await loadView(); },
    /** The waiting count for the rail, without changing the view's data or context. */
    async count(c) { const d = await load(); if (!d.__error) c.onCount?.(d.counts.waiting); return d.__error ? null : d.counts.waiting; },
  };
})();
