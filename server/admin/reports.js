/* frostdev HQ: Glaze's diagnostic reports (server/glaze-reports.mjs). A report is untrusted data a student's Glaze sent:
   every part of it reaches the page as text (textContent), nothing in it is fetched, opened or made a link.
   Each filter is a list the server pages (newest first, GET /hq/api/glaze-reports?filter=&before=); the address
   #glaze/reports/<filter>/<ref> opens one report beside it. After an action, focus stays on the same report, or moves to
   the next one when it left the list. The shell (app.js) calls view(host, ctx, route). */
'use strict';
(() => {
  const ROOT = '/hq';
  const { el, fmt } = globalThis.HQCharts;
  const STATES = { new: 'New', investigating: 'Investigating', fixed: 'Fixed', closed: 'Closed' };
  const BADGE = { new: 'pending', investigating: 'accepted', fixed: 'published', closed: '' };
  const FILTERS = [['open', 'Open'], ['new', 'New'], ['investigating', 'Investigating'], ['fixed', 'Fixed'], ['closed', 'Closed'], ['all', 'All']];
  const SHOWS = { open: ['new', 'investigating'], new: ['new'], investigating: ['investigating'], fixed: ['fixed'], closed: ['closed'], all: Object.keys(STATES) };
  const REF = /^gr_[a-z2-7]{12}$/;
  const LEVELS = ['error', 'warn', 'info'];
  let ctx = null, host = null, data = null, filter = 'open', ref = '', open = null;
  let generation = 0, selection = 0, writing = null;
  // the open report's log filters
  let logs = { level: '', context: '', search: '' };
  // what draw() focuses afterwards: { ref } a report's first action, { filter: true }, { older: index }, { refresh: true },
  // { detail: true } the report's heading
  let refocus = null;

  async function call(path, { method = 'GET', body } = {}) {
    const r = await fetch(`${ROOT}${path}`, { method, credentials: 'same-origin',
      headers: method === 'GET' ? {} : { 'content-type': 'application/json', 'x-csrf-token': ctx.csrf() }, ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }) });
    if (r.status === 401) { location.assign(`${ROOT}/login${location.hash}`); throw new Error('Signed out.'); }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || `Request failed (${r.status}).`);
    return out;
  }
  const when = (t) => (t ? new Date(t).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const stamp = (t) => (Number.isFinite(t) ? new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
  const button = (label, cls, fn) => { const b = el('button', { type: 'button', class: cls, text: label }); b.addEventListener('click', () => fn(b)); return b; };
  const PREVIEW_ROWS = 200;
  const truncated = () => el('p', { class: 'sub', text: `Showing the first ${PREVIEW_ROWS}. Download includes the rest.` });
  // Bound indentation as well as the number of DOM nodes. Narrow, nested data can grow quadratically with indentation.
  const shallow = (v, depth = 0) => v === null || typeof v !== 'object' || (depth < 10 && Object.values(v).every(x => shallow(x, depth + 1)));
  const json = (v, indent) => {
    try {
      const compact = JSON.stringify(v) ?? 'null';
      return indent && compact.length < 16384 && shallow(v) ? JSON.stringify(v, null, indent) : compact;
    } catch { return 'Too deeply nested to show here; Download has it.'; }
  };
  const text = (v) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : json(v));
  /** Opens a filter (and a report): through the address, or at once when the address is already that. */
  const go = (f, r = '') => {
    const to = `#glaze/reports/${f}${r ? `/${r}` : ''}`;
    if (location.hash === to) globalThis.HQReports.view(host, ctx, { filter: f, ref: r });
    else location.hash = to;
  };
  const shown = (r) => SHOWS[filter].includes(r.status);

  // ---- a native modal dialog: focus stays inside, Esc cancels ----------------------------------------------------------
  /** → the note typed (with `note`), true (without), or null when cancelled */
  function ask({ title, body, confirm, danger = false, note = null }) {
    return new Promise((resolve) => {
      const d = el('dialog', { class: 'dialog', 'aria-labelledby': 'dialog-title', 'aria-describedby': 'dialog-text' });
      const area = note === null ? null : el('textarea', { name: 'note', rows: '3', maxlength: '500', autocomplete: 'off' });
      if (area) area.value = note;
      const no = button('Cancel', 'secondary', () => d.close());
      const form = el('form', { method: 'dialog' }, el('h2', { id: 'dialog-title', text: title }), el('p', { id: 'dialog-text', text: body }),
        area ? el('label', {}, 'Note', area) : null, el('div', { class: 'row' }, el('button', { type: 'submit', class: danger ? 'danger' : '', text: confirm }), no));
      d.append(form);
      let answer = null;
      form.addEventListener('submit', (event) => { event.preventDefault(); answer = area ? area.value.trim() : true; d.close(); });
      d.addEventListener('close', () => { d.remove(); resolve(answer); });
      document.body.append(d);
      d.showModal();
      (area || no).focus();
    });
  }

  // ---- data ------------------------------------------------------------------------------------------------------------
  const query = (before) => `/api/glaze-reports?filter=${encodeURIComponent(filter)}${before ? `&before=${encodeURIComponent(before)}` : ''}`;
  async function load() {
    const current = ++generation;
    if (writing) await writing.catch(() => {});
    if (current !== generation) return false;
    const read = path => call(path).catch(e => ({ __error: e.message }));
    const [page, selected] = await Promise.all([read(query()), ref ? read(`/api/glaze-reports/${ref}`) : null]);
    if (current !== generation) return false;
    data = page;
    open = selected;
    if (!data.__error) ctx.onCount?.(data.counts.new);
    draw();
    return true;
  }
  async function older(btn) {
    const current = generation;
    btn.disabled = true;
    try {
      const out = await call(query(data.next));
      if (current !== generation) return;
      const index = data.reports.length;
      data.reports.push(...out.reports.filter((r) => !data.reports.some((x) => x.id === r.id)));
      data.next = out.next; data.counts = out.counts;
      ctx.onCount?.(out.counts.new);
      refocus = { older: index };
      draw();
    } catch (e) { if (current === generation) { ctx.toast(e.message, true); btn.disabled = false; } }
  }
  /** A report changed or went: it stays while the filter still shows it (or wasn't in the list); else the next one in
   *  the list opens. */
  function settle(r, gone) {
    const i = data.reports.findIndex((x) => x.id === r.id);
    const stays = !gone && (i < 0 || shown(r));
    if (i >= 0) { if (stays) data.reports[i] = { ...data.reports[i], ...r, summary: data.reports[i].summary }; else data.reports.splice(i, 1); }
    if (stays) { refocus = { ref: r.id }; draw(); return; }
    const next = data.reports[Math.min(Math.max(i, 0), data.reports.length - 1)];
    open = null;
    refocus = next ? { ref: next.id } : { filter: true };
    go(filter, next?.id);
  }
  async function change(btn, r, body, done) {
    if (writing || ref !== r.id || open?.report?.id !== r.id) return;
    const current = ++generation;
    btn.disabled = true;
    try {
      writing = call(`/api/glaze-reports/${r.id}${body ? '' : '/delete'}`, { method: 'POST', body });
      const out = await writing;
      if (current !== generation) return;
      ctx.toast(done);
      data.counts = out.counts;
      ctx.onCount?.(out.counts.new);
      if (out.report && open?.report?.id === r.id) open.report = out.report;
      settle(out.report || r, !body);
    } catch (e) { if (current === generation) ctx.toast(e.message, true); }
    finally { writing = null; if (btn.isConnected) btn.disabled = false; }
  }
  async function editNote(btn, r) {
    const current = selection;
    const note = await ask({ title: 'Note', body: `Private, for ${r.id}. It is deleted with the report.`, confirm: 'Save', note: r.note || '' });
    if (current === selection && note !== null) await change(btn, r, { note }, 'Note saved.');
  }
  async function remove(btn, r) {
    const current = selection;
    if (!await ask({ title: 'Delete this report?', confirm: 'Delete', danger: true, body: `${r.id} and everything sent with it are deleted. It cannot be undone.` })) return;
    if (current === selection) await change(btn, r, null, 'Report deleted.');
  }

  // ---- the open report -------------------------------------------------------------------------------------------------
  const row = (label, value) => [el('dt', { text: label }), el('dd', {}, value)];
  const plain = (v) => (text(v) ? el('span', { text: text(v) }) : el('span', { class: 'dim', text: '—' }));

  function logTable(entries) {
    const list = entries.filter((e) => e && typeof e === 'object' && !Array.isArray(e));
    const distinct = new Set();
    for (const e of list) {
      distinct.add(text(e.c));
      if (distinct.size > PREVIEW_ROWS) break;
    }
    const contexts = [...distinct].slice(0, PREVIEW_ROWS).sort();
    const body = el('tbody');
    const count = el('span', { class: 'sub' });
    const fill = () => {
      const needle = logs.search.toLowerCase();
      const hits = list.filter((e) => (!logs.level || e.l === logs.level) && (!logs.context || text(e.c) === logs.context)
        && (!needle || `${text(e.m)}\n${text(e.s)}\n${text(e.c)}`.toLowerCase().includes(needle)));
      body.replaceChildren(...hits.slice(0, PREVIEW_ROWS).map((e) => el('tr', { class: `gr-${LEVELS.includes(e.l) ? e.l : 'other'}` },
        el('td', { class: 'gr-time', text: stamp(e.t) }), el('td', {}, el('span', { class: 'gr-level', text: text(e.l) })), el('td', { class: 'gr-ctx', text: text(e.c) }),
        el('td', { class: 'gr-msg' }, el('span', { text: text(e.m) }), e.s ? el('details', {}, el('summary', { text: 'Stack' }), el('pre', { text: text(e.s) })) : null),
        el('td', { class: 'gr-n', text: Number.isFinite(e.n) && e.n > 1 ? `×${fmt(e.n)}` : '' }))));
      count.textContent = hits.length > PREVIEW_ROWS ? `First ${PREVIEW_ROWS} of ${fmt(hits.length)} matches. Search or download for more.`
        : `${fmt(hits.length)} of ${fmt(list.length)}`;
    };
    const select = (label, key, options) => {
      const s = el('select', { 'aria-label': label }, el('option', { value: '', text: `Every ${label.toLowerCase()}` }), ...options.map((o) => el('option', { value: o, text: o })));
      s.value = logs[key];
      s.addEventListener('change', () => { logs[key] = s.value; fill(); });
      return s;
    };
    const search = el('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search the log' });
    search.value = logs.search;
    search.addEventListener('input', () => { logs.search = search.value; fill(); });
    fill();
    return el('section', { class: 'gr-section' }, el('h3', { text: 'Log' }),
      el('div', { class: 'gr-tools' }, select('Level', 'level', LEVELS), select('Context', 'context', contexts), search, count),
      distinct.size > PREVIEW_ROWS ? el('p', { class: 'sub', text: 'Search includes every context.' }) : null,
      el('div', { class: 'gr-scroll' }, el('table', { class: 'gr-table gr-logs' },
        el('thead', {}, el('tr', {}, ...['Time', 'Level', 'Context', 'Message', ''].map((h) => el('th', { scope: 'col', text: h })))), body)));
  }

  /** Settings as rows of a dotted key and its value. */
  function settingsTable(settings) {
    const rows = [];
    let more = false;
    const walk = (v, key, depth) => {
      if (rows.length >= PREVIEW_ROWS) { more = true; return; }
      if (v && typeof v === 'object' && !Array.isArray(v) && depth < 6 && Object.keys(v).length) {
        for (const [k, x] of Object.entries(v)) {
          walk(x, (key ? `${key}.${k}` : k).slice(0, 512), depth + 1);
          if (more) break;
        }
        return;
      }
      rows.push(el('tr', {}, el('th', { scope: 'row', text: key }), el('td', { text: text(v) })));
    };
    walk(settings, '', 0);
    return el('section', { class: 'gr-section' }, el('h3', { text: 'Settings' }),
      el('div', { class: 'gr-scroll' }, el('table', { class: 'gr-table gr-kv' }, el('tbody', {}, ...rows))), more ? truncated() : null);
  }

  function detail() {
    if (!ref) return el('section', { class: 'gr-detail gr-none' }, el('p', { class: 'empty', text: 'Choose a report.' }));
    if (!open || open.__error) return el('section', { class: 'gr-detail' }, el('p', { class: 'warn', text: `${ref}: ${open?.__error || 'not loaded'}` }));
    const r = open.report, body = open.body && typeof open.body === 'object' ? open.body : {};
    const glaze = body.glaze && typeof body.glaze === 'object' ? body.glaze : {};
    const sections = body.sections && typeof body.sections === 'object' && !Array.isArray(body.sections) ? body.sections : {};
    const actions = [];
    if (r.status === 'new') actions.push(button('Investigating', '', (b) => change(b, r, { status: 'investigating' }, 'Marked investigating.')));
    if (r.status === 'new' || r.status === 'investigating') actions.push(button('Fixed', 'secondary', (b) => change(b, r, { status: 'fixed' }, 'Marked fixed.')),
      button('Closed', 'secondary', (b) => change(b, r, { status: 'closed' }, 'Marked closed.')));
    else actions.push(button('Reopen', 'secondary', (b) => change(b, r, { status: 'investigating' }, 'Report reopened.')));
    actions.push(button('Note…', 'secondary', (b) => editNote(b, r)),
      el('a', { class: 'button secondary', href: `${ROOT}/api/glaze-reports/${r.id}/download`, download: `glaze-report-${r.id}.json`, text: 'Download' }),
      button('Delete…', 'danger', (b) => remove(b, r)));
    const title = el('h2', { tabindex: '-1', text: r.id });
    const rest = Object.entries(sections).filter(([k]) => k !== 'logs' && k !== 'settings');
    const node = el('section', { class: 'gr-detail', 'aria-label': `Report ${r.id}` },
      el('div', { class: 'cr-top' },
        el('div', {}, el('span', { class: `badge ${BADGE[r.status] || ''}`, text: STATES[r.status] || r.status }), ' ', title,
          el('p', { class: 'sub', text: `Sent ${when(r.created)}${r.updated !== r.created ? ` · changed ${when(r.updated)}` : ''}` })),
        el('div', { class: 'actions' }, ...actions)),
      el('dl', { class: 'sr-facts' },
        ...row('Glaze', plain(r.version)), ...row('Browser', plain([text(glaze.browser), text(glaze.engine)].filter(Boolean).join(' · '))),
        ...row('System', plain(r.os)), ...row('Channel', plain(r.channel)), ...row('Language', plain([text(glaze.language), text(glaze.timezone)].filter(Boolean).join(' · '))),
        ...row('LMS', plain(r.lms)), ...row('Size', plain(`${fmt(Math.ceil(r.size / 1024))} KB`)),
        ...row('Summary', el('p', { class: 'quote', text: r.summary })),
        ...row('Contact', r.contact ? el('span', { text: r.contact }) : el('span', { class: 'dim', text: 'None given' })),
        ...(r.note ? row('Note', el('p', { class: 'quote', text: r.note })) : [])),
      Array.isArray(sections.logs) ? logTable(sections.logs) : null,
      sections.settings && typeof sections.settings === 'object' ? settingsTable(sections.settings) : null,
      rest.length ? el('section', { class: 'gr-section' }, el('h3', { text: 'Sections' }),
        ...rest.slice(0, PREVIEW_ROWS).map(([k, v]) => el('details', { class: 'gr-json' }, el('summary', { text: k }), el('pre', { text: json(v, 2) }))),
        rest.length > PREVIEW_ROWS ? truncated() : null) : null);
    node.focusTarget = { first: actions[0], title };
    return node;
  }

  // ---- drawing ---------------------------------------------------------------------------------------------------------
  const rows = new Map(); // ref → its row's link, for refocus
  function item(r) {
    const a = el('a', { href: `#glaze/reports/${filter}/${r.id}`, 'aria-current': r.id === ref ? 'true' : null },
      el('span', { class: 'title' }, el('span', { text: r.id }), el('span', { class: `badge ${BADGE[r.status] || ''}`, text: STATES[r.status] || r.status })),
      el('span', { class: 'gr-line', text: r.summary }),
      el('span', { class: 'meta', text: [when(r.created), r.version, r.browser, r.os, r.lms].filter(Boolean).join(' · ') }));
    a.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      event.preventDefault();
      refocus = { detail: true };
      go(filter, r.id);
    });
    rows.set(r.id, a);
    return el('li', {}, a);
  }

  function draw() {
    if (!host) return;
    const refresh = button('Refresh', 'secondary', async (b) => { b.disabled = true; refocus = { refresh: true }; if (await load() && !data.__error && !open?.__error) ctx.toast('Reports refreshed.'); });
    const head = ctx.head('Glaze', 'Reports', 'Diagnostic reports students sent from Glaze. Changes here are written to Activity.', refresh);
    if (!data || data.__error) {
      host.replaceChildren(head, el('p', { class: 'warn', text: `Reports: ${data?.__error || 'not loaded'}` }));
      if (refocus) { refocus = null; refresh.focus(); }
      return;
    }
    const c = data.counts, lim = data.limits || {};
    const n = { open: (c.new || 0) + (c.investigating || 0), all: Object.values(c).reduce((a, b) => a + b, 0), ...c };
    let pressed = null;
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, ...FILTERS.map(([id, label]) => {
      const b = button('', '', () => { refocus = { filter: true }; go(id, ref); });
      b.setAttribute('aria-pressed', String(filter === id));
      b.append(label, ' ', el('span', { class: 'n', text: fmt(n[id] || 0) }));
      if (filter === id) pressed = b;
      return b;
    }));
    rows.clear();
    const list = data.reports;
    const more = data.next ? el('div', { class: 'sr-more' }, button('Show older', 'secondary', (b) => older(b)), el('span', { class: 'sub', text: `${fmt(list.length)} shown` })) : null;
    const opened = detail();
    host.replaceChildren(head,
      el('div', { class: 'filters-row' }, seg),
      el('div', { class: 'gr-workspace' },
        el('div', { class: 'gr-list-wrap' },
          list.length ? el('ul', { class: 'list gr-list' }, ...list.map(item)) : el('p', { class: 'empty', text: filter === 'open' ? 'Nothing is open.' : 'No reports here.' }),
          more),
        opened),
      el('section', { class: 'notes' },
        el('p', {}, el('strong', { text: 'What is kept. ' }), 'The report as Glaze sent it, its status and your note. No address or cookie. Fixed and closed reports are deleted 30 days after that status; every report 180 days after it was sent. A student can delete theirs from Glaze.'),
        el('p', {}, el('strong', { text: 'Limits. ' }), `${fmt(lim.perNetwork ?? 0)} reports a day (UTC) from one network, ${fmt(lim.perDay ?? 0)} a day in all, at most ${fmt(lim.stored ?? 0)} kept.`)));
    // Focus where the action left off, never on the page body.
    const to = refocus;
    refocus = null;
    if (!to) return;
    const at = (i) => (list.length ? rows.get(list[Math.min(i, list.length - 1)].id) : null);
    const target = to.refresh ? refresh : to.filter ? pressed
      : to.older !== undefined ? at(to.older) || more?.children[0] || pressed
      : to.detail ? opened.focusTarget?.title || pressed
      : (to.ref === ref && opened.focusTarget?.first) || rows.get(to.ref) || pressed;
    target?.focus();
  }

  globalThis.HQReports = {
    hide() {
      ++generation; ++selection;
      host?.replaceChildren();
      host = null; data = null; open = null; refocus = null; ref = '';
      logs = { level: '', context: '', search: '' };
      rows.clear();
    },
    /** ctx: { csrf(), toast(text, error), head(eyebrow, title, sub, ...extra), onCount(newReports) }; route: { filter, ref } */
    async view(target, c, route = {}) {
      ctx = c; host = target;
      const nextRef = REF.test(route.ref || '') ? route.ref : '';
      const nextFilter = Object.hasOwn(SHOWS, route.filter) ? route.filter : 'open';
      if (ref !== nextRef) logs = { level: '', context: '', search: '' };
      if (ref !== nextRef || filter !== nextFilter) {
        ++selection;
        host.replaceChildren(el('p', { text: 'Loading…' }));
      }
      filter = nextFilter; ref = nextRef;
      await load();
    },
  };
})();
