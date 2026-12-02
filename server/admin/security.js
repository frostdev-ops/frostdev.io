/* frostdev HQ: review requests from frostdev.io/security (server/security-requests.mjs). Each request's link is untrusted
   data: it is shown as text with its host beside it, never as a link, and is copied or opened in a new tab only when you
   choose to, after a warning. Nothing here or on the server fetches it. Requester text reaches the page as text only.
   The shell (app.js) calls view(host, ctx). */
'use strict';
(() => {
  const ROOT = '/hq';
  const { el, fmt } = globalThis.HQCharts;
  const STATES = { new: 'New', accepted: 'Accepted', declined: 'Declined', done: 'Done' };
  const BADGE = { new: 'pending', accepted: 'accepted', declined: 'removed', done: 'published' };
  const FILTERS = [['waiting', 'Waiting'], ['new', 'New'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['done', 'Done'], ['all', 'All']];
  const REPORT = /^\/security\/reports\/[a-z0-9][a-z0-9-]{0,79}$/;
  let ctx = null, host = null, data = null, filter = 'waiting';

  async function call(path, { method = 'GET', body } = {}) {
    const r = await fetch(`${ROOT}${path}`, { method, credentials: 'same-origin',
      headers: method === 'GET' ? {} : { 'content-type': 'application/json', 'x-csrf-token': ctx.csrf() }, ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }) });
    if (r.status === 401) { location.assign(`${ROOT}/login${location.hash}`); throw new Error('Signed out.'); }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || `Request failed (${r.status}).`);
    return out;
  }
  const when = (t) => (t ? new Date(t).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const button = (label, cls, fn) => { const b = el('button', { type: 'button', class: cls, text: label }); b.addEventListener('click', () => fn(b)); return b; };
  /** The link's address when it is http(s), else null. Parsing it never fetches it. */
  const parsed = (link) => { try { const u = new URL(link); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };

  // ---- a native modal dialog: focus stays inside, Esc cancels ----------------------------------------------------------
  /** opts: { title, text, confirm, danger, fields: [{ name, label, value, max, required, pattern, hint, area }] } → values or null */
  function ask({ title, text, confirm = 'Confirm', danger = false, fields = [] }) {
    return new Promise((resolve) => {
      const d = el('dialog', { class: 'dialog', 'aria-labelledby': 'dialog-title', 'aria-describedby': 'dialog-text' });
      const inputs = fields.map((f) => [f, el(f.area ? 'textarea' : 'input', { name: f.name, rows: f.area ? '3' : null, maxlength: String(f.max || 500),
        autocomplete: 'off', spellcheck: f.area ? null : 'false', placeholder: f.hint || null, value: f.area ? null : f.value || '' })]);
      for (const [f, input] of inputs) if (f.area) input.value = f.value || '';
      const problem = el('p', { class: 'problem', role: 'alert' });
      const no = button('Cancel', 'secondary', () => d.close());
      const form = el('form', { method: 'dialog' },
        el('h2', { id: 'dialog-title', text: title }), el('p', { id: 'dialog-text', text }),
        ...inputs.map(([f, input]) => el('label', {}, f.label, input)),
        problem, el('div', { class: 'row' }, el('button', { type: 'submit', class: danger ? 'danger' : '', text: confirm }), no));
      d.append(form);
      let answer = null;
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const values = {};
        for (const [f, input] of inputs) {
          const v = input.value.trim();
          if (f.required && !v) { problem.textContent = `${f.label} is required.`; input.focus(); return; }
          if (v && f.pattern && !f.pattern.test(v)) { problem.textContent = f.patternText || `${f.label} isn’t valid.`; input.focus(); return; }
          values[f.name] = v;
        }
        answer = values;
        d.close();
      });
      d.addEventListener('close', () => { d.remove(); resolve(answer); });
      document.body.append(d);
      d.showModal();
      (inputs[0]?.[1] || no).focus();
    });
  }

  // ---- data ------------------------------------------------------------------------------------------------------------
  async function load() {
    try { data = await call('/api/security'); } catch (e) { data = { __error: e.message }; }
    if (!data.__error) ctx.onCount?.(data.counts.new);
    draw();
  }

  async function change(btn, r, body, done) {
    if (btn) btn.disabled = true;
    try {
      const out = await call(`/api/security/${r.id}`, { method: 'POST', body });
      ctx.toast(done);
      const i = data.requests.findIndex((x) => x.id === r.id);
      if (i >= 0) data.requests[i] = out.request;
      data.counts = out.counts;
      ctx.onCount?.(out.counts.new);
      draw();
    } catch (e) { ctx.toast(e.message, true); }
    finally { if (btn?.isConnected) btn.disabled = false; }
  }

  const reportField = (r) => ({ name: 'report', label: 'Report page', value: r.report || '/security/reports/', hint: '/security/reports/<slug>', max: 100,
    pattern: REPORT, patternText: 'A report page is /security/reports/<slug> on frostdev.io.' });
  const noteField = (r, label) => ({ name: 'note', label, value: r.note, max: 500, area: true });

  async function decline(btn, r) {
    const x = await ask({ title: `Decline “${r.name}”?`, confirm: 'Decline', danger: true,
      text: 'Nobody is told automatically. A declined request is deleted 30 days after this decision.', fields: [noteField(r, 'Note (private, for you)')] });
    if (x) await change(btn, r, { status: 'declined', note: x.note }, 'Request declined.');
  }
  async function done(btn, r) {
    const x = await ask({ title: `Mark “${r.name}” done?`, confirm: 'Mark done',
      text: 'Link the published report. The requester’s contact details are deleted 30 days after this.', fields: [{ ...reportField(r), required: true }, noteField(r, 'Note (private, for you)')] });
    if (x) await change(btn, r, { status: 'done', report: x.report, note: x.note }, 'Request marked done.');
  }
  async function edit(btn, r) {
    const x = await ask({ title: 'Report and note', confirm: 'Save', text: `For “${r.name}”. Leave the report empty when there is none yet.`,
      fields: [{ ...reportField(r), value: r.report }, noteField(r, 'Note (private, for you)')] });
    if (x) await change(btn, r, { report: x.report, note: x.note }, 'Saved.');
  }
  async function remove(btn, r) {
    const x = await ask({ title: 'Delete this request for good?', confirm: 'Delete', danger: true,
      text: `“${r.name}” and everything sent with it, including any contact details, are deleted. Use this for a deletion request. It cannot be undone.` });
    if (!x) return;
    btn.disabled = true;
    try {
      await call(`/api/security/${r.id}/delete`, { method: 'POST' });
      ctx.toast('Request deleted.');
      await load();
    } catch (e) { ctx.toast(e.message, true); btn.disabled = false; }
  }
  async function copy(r) {
    try { await navigator.clipboard.writeText(r.link); ctx.toast('Link copied as text.'); } catch { ctx.toast('Couldn’t copy; select the link and copy it.', true); }
  }
  async function open(r) {
    const u = parsed(r.link);
    if (!u) { ctx.toast('That isn’t an http(s) address; it won’t be opened.', true); return; }
    const x = await ask({ title: `Open ${u.host}?`, confirm: 'Open in a new tab',
      text: `This opens ${u.href} in a new tab, without a referrer. It is what the requester sent and nobody has checked it. Get files from the official page, and never run or open a download outside a sandbox.` });
    if (x) window.open(u.href, '_blank', 'noopener,noreferrer');
  }

  // ---- drawing ---------------------------------------------------------------------------------------------------------
  const shown = (r) => (filter === 'all' ? true : filter === 'waiting' ? r.status === 'new' || r.status === 'accepted' : r.status === filter);

  function item(r) {
    const u = parsed(r.link);
    const actions = [];
    if (r.status === 'new') actions.push(button('Accept', '', (b) => change(b, r, { status: 'accepted' }, 'Request accepted.')));
    if (r.status === 'new' || r.status === 'accepted') actions.push(button('Done…', 'secondary', (b) => done(b, r)), button('Decline…', 'danger', (b) => decline(b, r)));
    if (r.status === 'declined' || r.status === 'done') actions.push(button('Reopen', 'secondary', (b) => change(b, r, { status: 'accepted' }, 'Request reopened.')));
    actions.push(button('Report and note…', 'secondary', (b) => edit(b, r)), button('Delete…', 'danger', (b) => remove(b, r)));
    const contact = r.contactKind === 'email' ? `Email: ${r.contact}` : r.contactKind === 'discord' ? `Discord: ${r.contact}` : r.status === 'done' ? 'None kept' : 'None given';
    const row = (label, ...value) => [el('dt', { text: label }), el('dd', {}, ...value)];
    return el('li', { class: 'cr-item sr-item' },
      el('div', { class: 'cr-top' },
        el('div', {},
          el('span', { class: `badge ${BADGE[r.status] || ''}`, text: STATES[r.status] || r.status }), ' ',
          el('strong', { text: r.name }), r.version ? el('span', { class: 'sr-version', text: ` ${r.version}` }) : null,
          el('p', { class: 'sub', text: `Requested ${when(r.created)}${r.updated !== r.created ? ` · changed ${when(r.updated)}` : ''} · ${r.id}` })),
        el('div', { class: 'actions' }, ...actions)),
      el('dl', { class: 'sr-facts' },
        ...row('Link', el('code', { class: 'sr-link', text: r.link }),
          el('span', { class: 'sr-link-tools' },
            el('span', { class: 'sub', text: u ? `Site: ${u.host} · not opened, shown as text` : 'Not an http(s) address' }),
            button('Copy', 'link', () => copy(r)), u ? button('Open…', 'link', () => open(r)) : null)),
        ...row('Why', r.why ? el('p', { class: 'quote', text: r.why }) : el('span', { class: 'dim', text: 'Not given' })),
        ...row('Contact', el('span', { class: r.contactKind ? '' : 'dim', text: contact })),
        ...row('Report', r.report && REPORT.test(r.report) ? el('a', { href: r.report, text: `frostdev.io${r.report}` }) : el('span', { class: 'dim', text: 'None yet' })),
        ...(r.note ? row('Note', el('p', { class: 'quote', text: r.note })) : [])));
  }

  function draw() {
    if (!host) return;
    const refresh = button('Refresh', 'secondary', async (b) => { b.disabled = true; await load(); b.disabled = false; ctx.toast('Requests refreshed.'); });
    const head = ctx.head('frostdev.io', 'Security requests', 'Review requests sent from frostdev.io/security. Changes here are written to Activity.',
      el('div', { class: 'links' }, el('a', { href: '/security', text: 'Security page ↗' }), el('a', { href: '/security#request', text: 'The form ↗' })), refresh);
    if (!data || data.__error) { host.replaceChildren(head, el('p', { class: 'warn', text: `Requests: ${data?.__error || 'not loaded'}` })); return; }
    const c = data.counts, lim = data.limits || {};
    const n = { waiting: (c.new || 0) + (c.accepted || 0), all: data.requests.length, ...c };
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Show' }, ...FILTERS.map(([id, label]) => {
      const b = button('', '', () => { filter = id; draw(); });
      b.setAttribute('aria-pressed', String(filter === id));
      b.append(label, ' ', el('span', { class: 'n', text: fmt(n[id] || 0) }));
      return b;
    }));
    const list = data.requests.filter(shown);
    host.replaceChildren(head,
      el('div', { class: 'note sr-warning' }, el('strong', { text: 'Links are untrusted. ' }),
        'They are shown as text and never fetched by HQ or the server. Get a file from its official page, check its SHA-256, and only take it apart in a sandbox.'),
      el('div', { class: 'filters-row' }, seg),
      list.length ? el('ul', { class: 'cr-list' }, ...list.map(item))
        : el('p', { class: 'empty', text: filter === 'waiting' ? 'Nothing is waiting. New requests appear here.' : 'No requests here.' }),
      el('section', { class: 'notes' },
        el('p', {}, el('strong', { text: 'What is kept. ' }), 'What the form asked for: name, link, version, why, and a Discord name or email if given. No address or cookie. Declined requests are deleted 30 days after the decision; done ones lose their contact details 30 days after. Delete a request at once for a deletion request.'),
        el('p', {}, el('strong', { text: 'Limits. ' }), `${fmt(lim.perNetwork ?? 0)} requests a day (UTC) from one network, ${fmt(lim.perDay ?? 0)} a day in all, and at most ${fmt(lim.open ?? 0)} waiting at once.`)));
  }

  globalThis.HQSecurity = {
    /** ctx: { csrf(), toast(text, error), head(eyebrow, title, sub, ...extra), onCount(newRequests) } */
    async view(target, c) { ctx = c; host = target; await load(); },
  };
})();
