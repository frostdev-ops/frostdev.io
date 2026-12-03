/* frostdev HQ: Kiln's request list (REQUESTS.md on the owner's PC, synced by ops/requests-sync.sh, parsed by
   server/requests.mjs). Requests are added and edited in the file. A card waiting for a decision (or put off, or with no
   known status) has Approve, Decline and Later, and Custom… for a note in the owner's words: one click sends it (POST /hq/api/requests/decision), the card says so at
   once and offers Undo until the PC takes the decision and writes it into the file (server/request-decisions.mjs,
   ops/requests-apply.mjs); while any decision waits, the page looks again every 20 seconds.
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
  const DONE_WORDS = { approve: 'Approved', decline: 'Declined', later: 'Put off for later', custom: 'Note sent' };
  const UNDO_WORDS = { approve: 'Undo approval', decline: 'Undo decline', later: 'Undo later', custom: 'Undo note' };
  const NOTE_MAX = 500;
  const POLL = 20e3;
  let ctx = null, host = null, data = null, filter = 'waiting', query = '', viewLoad = 0, pollTimer = 0;
  const opened = new Set();
  // decisions sent and not answered yet: card id → approve|decline|later|undo
  const sending = new Map();
  // the decision buttons last drawn, by "<card id> <action>", and the one to focus once the list is drawn again: { id, act }
  const buttons = new Map();
  let refocus = null;
  // custom notes open for writing: card id → the text so far (drawing the list again, as a poll does, keeps it)
  const drafts = new Map();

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

  /** Requests still waiting for the owner: waiting in the file, with no decision made here on its way to it (a note isn't one). */
  const waitingLeft = (d) => d.counts.waiting - d.entries.filter((e) => e.status === 'waiting' && e.decision && e.decision.state !== 'failed' && e.decision.decision !== 'custom').length;
  // a decision on its way to the file: an entry's, or one whose card isn't in the list ({ card, decision, state })
  const pendingAny = (d) => !!d && !d.__error && [...d.entries, ...(d.unplaced || [])].some((e) => {
    const x = e.card ? e : e.decision;
    return x?.state === 'waiting' || x?.state === 'writing';
  });

  async function loadView({ quiet = false } = {}) {
    const id = ++viewLoad, c = ctx;
    const out = await load();
    if (id !== viewLoad) return;
    if (quiet && out.__error) return schedulePoll();
    data = out;
    if (!data.__error) c.onCount?.(waitingLeft(data));
    // the poll: the list and the counts again, the search box left alone and the focused button kept
    if (quiet && listHost?.isConnected) { drawFresh(); render(); } else draw();
    schedulePoll();
  }
  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!pendingAny(data)) return;
    pollTimer = setTimeout(() => {
      if (host?.hidden || document.hidden || !host?.isConnected) return schedulePoll();
      loadView({ quiet: true });
    }, POLL);
  }

  async function send(id, decision, note) {
    const r = await fetch(`${ROOT}/api/requests/decision`, { method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': ctx.csrf?.() || '' }, body: JSON.stringify(note ? { id, decision, note } : { id, decision }) });
    if (r.status === 401) { location.assign(`${ROOT}/login${location.hash}`); throw new Error('Signed out.'); }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(out.error || `Request failed (${r.status}).`); e.status = r.status; throw e; }
    return out;
  }
  /** A decision (or undo, or a custom note) on card `r` (an entry, or an unplaced decision { card, … }): shown at once, then sent. */
  async function act(r, decision, note) {
    const id = r.id || r.card;
    if (sending.has(id)) return;
    const before = r.decision;
    sending.set(id, decision);
    viewLoad++; // a poll already on its way would draw the list from before this decision
    if (decision !== 'undo') { r.decision = { decision, state: 'waiting', at: Date.now(), ...(note && { note }) }; refocus = { id, act: 'undo' }; }
    else refocus = { id, act: 'undo' };
    render();
    try {
      const out = await send(id, decision, note);
      sending.delete(id);
      if (decision === 'custom') drafts.delete(id);
      if (out.decision) r.decision = out.decision;
      else { delete r.decision; if (data.unplaced) data.unplaced = data.unplaced.filter((u) => u !== r); }
      if (decision === 'undo') refocus = { id, act: 'approve' };
      ctx.toast(decision === 'undo' ? `Undone: ${r.title}` : `${DONE_WORDS[decision]}: ${r.title}. Being added to the list.`);
    } catch (e) {
      sending.delete(id);
      if (before) r.decision = before; else delete r.decision;
      refocus = { id, act: decision === 'custom' ? 'note' : decision };
      ctx.toast(e.message, true);
      // the list or the decision changed under us: show it as it is now
      if (e.status === 404 || e.status === 409) { await loadView(); return; }
    }
    ctx.onCount?.(waitingLeft(data));
    render();
    schedulePoll();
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

  // A button stays focusable while its card's decision is on its way (aria-disabled, not disabled): focus doesn't jump.
  const button = (label, cls, id, actName, r, extra = {}) => {
    const b = el('button', { type: 'button', class: cls, text: label, 'data-rq-id': id, 'data-rq-act': actName, 'aria-disabled': sending.has(id) ? 'true' : null, ...extra });
    b.addEventListener('click', () => act(r, actName));
    buttons.set(`${id} ${actName}`, b);
    return b;
  };
  /** The decision row: Approve, Decline and Later, or what was decided with Undo while the PC hasn't taken it. r is an
   * entry, or a decision whose card isn't in the list ({ card, title, decision, state }). */
  function decisionRow(r, { titleId = null } = {}) {
    const id = r.id || r.card, d = r.card ? r : r.decision, busy = sending.get(id);
    const describe = titleId ? { 'aria-describedby': titleId } : {};
    if (d && d.state !== 'failed') {
      const words = busy === 'undo' ? 'Undoing…' : d.decision === 'custom'
        ? `Note sent: ${d.note || ''}${d.state === 'writing' ? ' (being written into the list now)' : busy ? ' (saving…)' : ''}`
        : `${DONE_WORDS[d.decision]}, ${d.state === 'writing' ? 'being written into the list now.' : busy ? 'saving…' : 'being added to the list.'}`;
      return el('div', { class: `rq-decided ${d.decision}` },
        el('span', { class: 'rq-decided-text', text: words }),
        d.state === 'waiting' ? button(UNDO_WORDS[d.decision], 'secondary rq-undo', id, 'undo', r, describe) : null);
    }
    if (!r.decidable) return null;
    const custom = el('button', { type: 'button', class: 'secondary rq-custom', text: 'Custom…', 'data-rq-id': id, 'data-rq-act': 'custom', 'aria-expanded': String(drafts.has(id)) });
    custom.addEventListener('click', () => { if (!drafts.has(id)) drafts.set(id, ''); refocus = { id, act: 'note' }; render(); });
    buttons.set(`${id} custom`, custom);
    return [el('div', { class: 'rq-decide', role: 'group', 'aria-label': 'Decide', ...describe },
      d?.state === 'failed' ? el('p', { class: 'rq-failed', text: d.failure }) : null,
      button('Approve', 'rq-approve', id, 'approve', r),
      button('Decline', 'danger rq-decline', id, 'decline', r),
      r.later ? null : button('Later', 'secondary rq-later', id, 'later', r),
      custom),
    drafts.has(id) ? noteForm(r, id, describe) : null];
  }
  /** Custom…: a note in the owner's own words ("approve but for 32.17", "ask X first"), written in front of the entry. */
  function noteForm(r, id, describe) {
    const box = el('textarea', { class: 'rq-note-text', rows: '3', maxlength: String(NOTE_MAX), 'aria-label': 'Note on this request', 'data-rq-id': id, 'data-rq-act': 'note', ...describe });
    box.value = drafts.get(id) || '';
    box.addEventListener('input', () => drafts.set(id, box.value));
    buttons.set(`${id} note`, box);
    const sendButton = el('button', { type: 'button', class: 'rq-note-send', text: 'Send', 'data-rq-id': id, 'data-rq-act': 'send' });
    sendButton.addEventListener('click', () => { const note = box.value.trim(); if (note) act(r, 'custom', note); else box.focus(); });
    const cancel = el('button', { type: 'button', class: 'secondary', text: 'Cancel', 'data-rq-id': id, 'data-rq-act': 'cancel' });
    cancel.addEventListener('click', () => { drafts.delete(id); refocus = { id, act: 'custom' }; render(); });
    return el('div', { class: 'rq-note' }, box, el('div', { class: 'rq-note-actions' }, sendButton, cancel));
  }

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
    const titleId = `rq-t-${r.id}`, d = r.decision && r.decision.state !== 'failed' ? r.decision : null;
    const label = r.later ? 'Later / not now' : r.statusLabel;
    return el('li', { class: `cr-item rq-item ${r.status}${d ? ` decided ${d.decision}` : ''}` },
      el('div', { class: 'rq-top' },
        el('span', { class: `badge ${BADGE[r.status] || ''}`, title: r.tags.join(' · ') || null, text: detail ? `${label} · ${detail}` : label }),
        el('h3', { class: 'rq-title', id: titleId, text: r.title })),
      el('p', { class: 'rq-meta' }, ...meta.flatMap((n, i) => (i ? [el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }), n] : [n])),
        ...(issues.length ? [el('span', { class: 'dot', 'aria-hidden': 'true', text: '·' }), ...issues.flatMap((a, i) => (i ? [' ', a] : [a]))] : [])),
      r.tags.length ? el('p', { class: 'rq-tags', text: r.tags.join(' · ') }) : null,
      decisionRow(r, { titleId }),
      details);
  }

  let listHost = null, seg = null, shownCount = null, unplacedHost = null, freshHost = null;
  const countSpans = {};
  function drawCards() {
    const list = data.entries.filter(matches);
    shownCount.textContent = query ? `${fmt(list.length)} match${list.length === 1 ? '' : 'es'}` : '';
    listHost.replaceChildren(list.length ? el('ul', { class: 'cr-list rq-list' }, ...list.map(item))
      : el('p', { class: 'empty', text: query ? 'Nothing matches that search here.' : filter === 'waiting' ? 'Nothing is waiting for you.' : 'Nothing here.' }));
    for (const b of seg.children) b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  }
  /** Remember the decision button that has focus, so drawing the list again puts focus back on its new self. */
  function keepFocus() {
    const a = document.activeElement, id = a?.getAttribute?.('data-rq-id');
    if (id && !refocus) refocus = { id, act: a.getAttribute('data-rq-act') };
  }
  /** Focus the button `refocus` names (Undo after a decision, Approve after an undo), else another of the card's buttons. */
  function focusAfter() {
    if (!refocus) return;
    const { id, act: want } = refocus;
    refocus = null;
    const target = [want, 'undo', 'approve', 'decline', 'later', 'custom'].map((a) => buttons.get(`${id} ${a}`)).find((b) => b && b.isConnected !== false);
    target?.focus();
  }
  function drawList() { keepFocus(); buttons.clear(); drawUnplaced(); drawCards(); focusAfter(); }
  /** Everything that changes with a decision: the counts, the decisions without a card and the cards. */
  function render() { drawCounts(); drawList(); }
  const counts = () => { const c = data.counts; return { ...c, all: Object.values(c).reduce((a, b) => a + b, 0) }; };
  function drawCounts() {
    const n = counts();
    for (const [id, span] of Object.entries(countSpans)) span.textContent = fmt(n[id] || 0);
  }
  function drawFresh() {
    const stale = Date.now() - Date.parse(data.synced) > 30 * 60e3;
    freshHost.className = stale ? 'warn' : 'sub rq-fresh';
    freshHost.replaceChildren(`Updated ${ago(data.synced)} (synced ${when(data.synced)}; file last edited ${when(data.modified)}).`,
      stale ? ' The PC syncs it on every change and every 10 minutes, so it may be off or unable to reach the server.' : '');
  }
  /** Decisions whose card is no longer in the list as synced: the PC couldn't place them, or the list changed since. */
  function drawUnplaced() {
    const u = data.unplaced || [];
    unplacedHost.hidden = !u.length;
    unplacedHost.replaceChildren(...(u.length ? [el('p', {}, el('strong', { text: 'Decisions without a card. ' }), 'Their request changed in REQUESTS.md since, or is gone.'),
      el('ul', { class: 'rq-unplaced' }, ...u.map((d) => el('li', {}, el('span', { class: 'rq-who', text: d.title }), ' ',
        d.state === 'failed' ? el('span', { text: d.failure }) : decisionRow(d))))] : []));
  }

  function draw() {
    const refresh = el('button', { type: 'button', class: 'secondary', text: 'Refresh' });
    refresh.addEventListener('click', async () => { refresh.disabled = true; await loadView(); ctx.toast('Request list refreshed.'); });
    const head = ctx.head('Kiln', 'Requests', 'The request list kept in REQUESTS.md. Approve, decline or put off a request here: the PC writes it into the file within a minute or two. Requests are added and edited in the file.', refresh);
    if (!data || data.__error) { host.replaceChildren(head, el('p', { class: 'warn', text: `Requests: ${data?.__error || 'not loaded'}` })); return; }
    const n = counts();
    seg = el('div', { class: 'seg rq-seg', role: 'group', 'aria-label': 'Show' }, ...FILTERS.map(([id, label]) => {
      const b = el('button', { type: 'button', 'data-filter': id }, label, ' ', countSpans[id] = el('span', { class: 'n', text: fmt(n[id] || 0) }));
      b.addEventListener('click', () => { filter = id; drawList(); });
      return b;
    }));
    const search = el('input', { type: 'search', placeholder: 'Search title, player, text or #issue', 'aria-label': 'Search requests', value: query, class: 'rq-search' });
    search.addEventListener('input', () => { query = search.value.trim(); drawList(); });
    shownCount = el('span', { class: 'sub', 'aria-live': 'polite' });
    listHost = el('div');
    freshHost = el('p');
    unplacedHost = el('div', { class: 'warn rq-unplaced-box' });
    drawFresh();
    host.replaceChildren(head, freshHost, unplacedHost,
      el('div', { class: 'filters-row' }, seg, search, shownCount),
      listHost,
      el('section', { class: 'notes' },
        data.intro ? el('p', {}, el('strong', { text: 'The list’s own rule. ' }), data.intro) : null,
        el('p', {}, el('strong', { text: 'How the status is read. ' }), 'From the [TAG] at the start of an entry or its heading (the earliest status word wins), else from clear phrases in its text, else from the section it sits in. Waiting: no decision yet (OWNER CALL, PROPOSED, owner picks). Owner OK / picked up: OWNER OK, GO, YES, PICK, PICKED UP, a lane. Done: DONE, FIXED, PUBLISHED, shipped. Declined: CLOSED, DROPPED, “later, maybe”. Other: notes, the owner’s decision logs and tags it doesn’t know, shown in full.'),
        el('p', {}, el('strong', { text: 'Deciding here. ' }), 'Approve, Decline and Later are on every request that waits, is put off, or has no known status. The PC checks for decisions every minute, writes [OWNER GO via HQ <time>], [DECLINED via HQ <time>] or [LATER via HQ <time>] in front of the entry (its waiting tag goes; one with notes is kept as [was: …]), tells the support session, and syncs the list back here. Custom… sends a note in your own words instead: it is written in front as [OWNER NOTE via HQ <time>: …], the request keeps its status, and the buttons come back once it is in the list. Undo works until the PC has taken the decision. One the PC can’t place (its entry was edited meanwhile) shows why, and the card can be decided again.'),
        el('p', {}, el('strong', { text: 'Private. ' }), 'The file names players and Discord messages; it is only served here, behind sign-in.')));
    drawList();
  }

  globalThis.HQRequests = {
    /** ctx: { csrf(), toast(text, error), head(eyebrow, title, sub, ...extra), onCount(waiting) } */
    async view(target, c) { ctx = c; host = target; await loadView(); },
    /** The waiting count for the rail (waiting, less those decided here), without changing the view's data or context. */
    async count(c) { const d = await load(); if (!d.__error) c.onCount?.(waitingLeft(d)); return d.__error ? null : waitingLeft(d); },
  };
})();
