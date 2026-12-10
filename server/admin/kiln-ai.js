/* frostdev HQ: Kiln AI (server/docs-chat.mjs), the owner's section. The server sends this script, its rail entry and its view
   only to HQ_OWNER_EMAILS' signed-in owner (server/hq-access.mjs, OWNER); everyone else gets neither it nor its API.
   It shows the model that answers public Kiln AI questions now, today's counts and spend, and changes the model: pick a
   provider, then one of its models (the pinned list first, then the provider's live catalog), and save. The change is
   at once and needs no redeploy; "Reset to the env default" goes back to DOCS_CHAT_PROVIDER/DOCS_CHAT_MODEL.
   Text from the catalogs goes in as text only. The shell (app.js) finds it in HQExtraViews and calls view(host, ctx). */
'use strict';
(() => {
  const ROOT = '/hq';
  const { el } = globalThis.HQCharts;
  const PROVIDERS = [['openrouter', 'OpenRouter'], ['cloudflare', 'Cloudflare Workers AI']];
  const SHOWN_MAX = 400;
  let ctx = null, host = null, data = null, provider = '', catalog = null, filter = '', generation = 0, busy = false;

  const money = (usd) => (usd >= 1 ? `$${usd.toFixed(2)}` : `$${usd.toFixed(usd >= 0.01 ? 3 : 4)}`);
  const priceText = (m) => (m.priced === 'estimate' ? 'price unknown: reserved as a dear model'
    : `${money(m.price.input)} in · ${money(m.price.output)} out per M tokens${m.priced === 'table' ? ' (price table)' : ''}`);
  const optionText = (m) => `${m.name}${m.maker ? ` — ${m.maker}` : ''} · ${m.priced === 'estimate' ? 'price unknown' : `${money(m.price.input)}/${money(m.price.output)} per M`}`;

  const api = async (path, init = {}) => {
    const r = await fetch(`${ROOT}${path}`, { credentials: 'same-origin', ...init });
    if (r.status === 401) { location.assign(`${ROOT}/login#kiln-ai`); throw new Error('Signed out.'); }
    const body = await r.json().catch(() => null);
    if (!r.ok) throw new Error(body?.error || `Request failed (${r.status}).`);
    return body;
  };
  const post = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf-token': data?.csrf || ctx.csrf() }, body: JSON.stringify(body) });

  async function loadCatalog(fresh = false) {
    const mine = ++generation, which = provider;
    catalog = { provider: which, loading: true, models: [] };
    draw();
    try {
      const c = await api(`/api/kiln-ai/catalog?provider=${encodeURIComponent(which)}${fresh ? '&fresh=1' : ''}`);
      if (mine === generation) catalog = c;
    } catch (e) {
      if (mine === generation) catalog = { provider: which, models: [], error: e.message };
    }
    if (mine === generation) draw();
  }

  function modelPicker() {
    const pinned = data.pinned.filter((m) => m.provider === provider);
    const pinnedIds = new Set(pinned.map((m) => m.id));
    const words = filter.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (m) => words.every((w) => `${m.id} ${m.name} ${m.maker}`.toLowerCase().includes(w));
    const rest = (catalog?.provider === provider ? catalog.models : []).filter((m) => !pinnedIds.has(m.id) && matches(m));
    const select = el('select', { id: 'kai-model', 'aria-label': 'Model' },
      pinned.length ? el('optgroup', { label: 'Pinned (DOCS_CHAT_MODELS)' }, pinned.map((m) => el('option', { value: m.model, text: optionText(m) }))) : null,
      rest.length ? el('optgroup', { label: `${PROVIDERS.find(([p]) => p === provider)[1]} catalog${rest.length > SHOWN_MAX ? ` (first ${SHOWN_MAX} of ${rest.length}; filter to narrow)` : ''}` },
        rest.slice(0, SHOWN_MAX).map((m) => el('option', { value: m.model, text: optionText(m) }))) : null);
    const current = data.current?.provider === provider ? data.current.model : '';
    if (current && [...select.options].some((o) => o.value === current)) select.value = current;
    return select;
  }

  function draw() {
    if (!host || !data) return;
    const cur = data.current;
    const t = data.today;
    const providerSelect = el('select', { id: 'kai-provider', 'aria-label': 'Provider' },
      PROVIDERS.map(([id, name]) => el('option', { value: id, text: data.providers[id]?.available ? name : `${name} (not configured)`, disabled: !data.providers[id]?.available })));
    providerSelect.value = provider;
    providerSelect.addEventListener('change', () => { provider = providerSelect.value; filter = ''; loadCatalog(); });
    let picker = modelPicker();
    const search = el('input', { type: 'search', id: 'kai-filter', placeholder: 'Filter the catalog (name, maker or id)', 'aria-label': 'Filter the catalog', value: filter });
    // only the model list is drawn again, so the filter box keeps its focus and caret
    search.addEventListener('input', () => {
      filter = search.value;
      const fresh = modelPicker();
      picker.replaceWith(fresh);
      picker = fresh;
    });
    const save = el('button', { type: 'button', text: 'Make this the public model', disabled: busy || !data.providers[provider]?.available });
    save.addEventListener('click', async () => {
      const model = document.getElementById('kai-model')?.value;
      if (!model) return ctx.toast('Pick a model first.', true);
      if (!confirm(`Answer every public Kiln AI question with ${provider}:${model} from now on?`)) return;
      busy = true; draw();
      try { data = { ...(await post('/api/kiln-ai/model', { provider, model })), csrf: data.csrf }; ctx.toast('Saved. Public questions use it now.'); }
      catch (e) { ctx.toast(e.message, true); }
      busy = false; draw();
    });
    const reset = el('button', { type: 'button', class: 'secondary', text: 'Reset to the env default', disabled: busy || cur?.source !== 'hq' });
    reset.addEventListener('click', async () => {
      if (!confirm('Go back to the model the server\'s env file sets?')) return;
      busy = true; draw();
      try { data = { ...(await post('/api/kiln-ai/reset', {})), csrf: data.csrf }; ctx.toast('Back to the env default.'); }
      catch (e) { ctx.toast(e.message, true); }
      busy = false; draw();
    });
    const refresh = el('button', { type: 'button', class: 'secondary', text: 'Reload the catalog', disabled: !!catalog?.loading });
    refresh.addEventListener('click', () => loadCatalog(true));
    const spend = (p) => `${money(t.usdByProvider[p] || 0)} of ${money(data.providers[p].dailyUsd)}`;
    const answers = Object.entries(t.answersByModel);

    host.replaceChildren(
      ctx.head('Kiln · owner', 'Kiln AI', 'The model that answers public questions in the wiki and API reference palette, and changing it. Only your account sees this page.'),
      data.on ? null : el('p', { class: 'warn', text: 'DOCS_CHAT is off on the server: nobody gets answers until it is switched on.' }),
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('div', {}, el('h2', { text: 'Answering now' }),
          el('p', { class: 'sub', text: cur ? (cur.source === 'hq' ? `Chosen here on ${new Date(cur.at).toLocaleString()}.` : 'The env default (DOCS_CHAT_PROVIDER, DOCS_CHAT_MODEL).') : '' }))),
        cur ? el('p', {}, el('strong', { text: cur.name }), ` from ${cur.maker} via ${cur.via} `, el('code', { text: cur.id })) : el('p', { class: 'warn', text: 'No model can answer: its provider is not configured.' }),
        cur ? el('p', { class: 'muted', text: priceText(cur) }) : null,
        data.envDefault && cur?.source === 'hq' ? el('p', { class: 'muted', text: `Env default: ${data.envDefault.id}` }) : null,
        el('p', { class: 'actions' }, reset)),
      el('div', { class: 'tiles' },
        el('div', { class: 'tile' }, el('span', { class: 'label', text: 'Questions today' }), el('span', { class: 'value', text: String(t.questions) })),
        el('div', { class: 'tile' }, el('span', { class: 'label', text: 'Spent today (all)' }), el('span', { class: 'value', text: `${money(t.usd)} of ${money(data.dailyUsd)}` })),
        PROVIDERS.map(([p, name]) => el('div', { class: 'tile' }, el('span', { class: 'label', text: name }), el('span', { class: 'value', text: spend(p) })))),
      answers.length ? el('section', { class: 'card' }, el('div', { class: 'card-head' }, el('div', {}, el('h2', { text: 'Answers today, by model' }))),
        el('table', {}, el('tbody', {}, answers.map(([id, n]) => el('tr', {}, el('td', {}, el('code', { text: id })), el('td', { text: String(n) })))))) : null,
      el('section', { class: 'card' },
        el('div', { class: 'card-head' }, el('div', {}, el('h2', { text: 'Change the public model' }),
          el('p', { class: 'sub', text: 'Pick a provider, then a model. The pinned list comes first, then the provider\'s own catalog. A model the catalog gives no price for is reserved as a dear one against the daily caps; OpenRouter still bills what it reports.' }))),
        el('p', {}, el('label', { for: 'kai-provider', text: 'Provider ' }), providerSelect),
        el('p', {}, search),
        el('p', {}, el('label', { for: 'kai-model', text: 'Model ' }), picker),
        catalog?.loading ? el('p', { class: 'muted', text: 'Loading the catalog…' }) : null,
        catalog?.error ? el('p', { class: 'warn', text: catalog.error }) : null,
        el('p', { class: 'actions' }, save, refresh),
        el('p', { class: 'muted', text: 'The palette names the model that answers, and /kiln/privacy#kiln-ai describes both providers. Your own test questions can use any pinned model from the picker in the palette\'s chat.' })),
    );
  }

  async function view(node, context) {
    ctx = context; host = node;
    data = await api('/api/kiln-ai');
    if (!provider) provider = data.current?.provider || 'openrouter';
    draw();
    if (catalog?.provider !== provider) loadCatalog();
  }

  // A hint for the docs palette (src/palette/chat.ts, OWNER_HINT): ask HQ for the model picker only in a browser where the
  // owner has opened HQ, so no other visitor's chat makes that request. Only a hint: HQ checks the session every time.
  try { localStorage.setItem('kiln-palette:owner', '1'); } catch { /* storage off: the palette shows no picker */ }

  globalThis.HQExtraViews = { ...(globalThis.HQExtraViews || {}), 'kiln-ai': { title: 'Kiln AI', nav: 'nav-kiln-ai', view, hide: () => { generation++; } } };
})();
