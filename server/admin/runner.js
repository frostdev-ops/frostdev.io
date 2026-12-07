/* HQ's personal runner page. No credentials in URLs or storage. The one-time token is removed on refresh/navigation. */
'use strict';
(() => {
  const { el } = globalThis.HQCharts;
  let timer = null, generation = 0;
  const hide = () => { clearTimeout(timer); generation++; document.getElementById('runner-secret')?.remove(); };
  async function view(host, ctx) {
    hide(); const load = generation;
    const api = async (path, method = 'GET', body) => {
      const response = await fetch(`/hq/api/runner${path}`, { method, credentials: 'same-origin',
        headers: { 'x-csrf-token': ctx.csrf(), ...(body !== undefined && { 'content-type': 'application/json' }) },
        ...(body !== undefined && { body: JSON.stringify(body) }) });
      if (response.status === 401) { location.assign('/hq/login#runner'); throw new Error('Signed out.'); }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Runner request failed.');
      return data;
    };
    const button = (label, fn, kind = 'secondary') => {
      const b = el('button', { type: 'button', class: kind, text: label });
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { await fn(); } catch (e) { ctx.toast(e.message, true); }
        finally { b.disabled = false; }
      }); return b;
    };
    const panel = (title, ...children) => el('section', { class: 'card' }, el('h2', { text: title }), ...children);
    // Key and tokens remain editable even while the cloud provider is unavailable.
    const [status, key, tokens] = await Promise.all([
      api('/status').catch((e) => ({ error: e.message })), api('/key'), api('/tokens'),
    ]);
    if (load !== generation) return;
    const state = el('div');
    const showStatus = (s) => {
      if (s.error) { state.replaceChildren(el('p', { class: 'warn', text: s.error })); return; }
      state.replaceChildren(...[el('p', { text: `${(s.secondsLeftToday / 3600).toFixed(2)} hours left today (UTC). This month's compute: €${s.monthSpendEur.toFixed(2)}, reserved through lease ends: €${s.monthReservedEur.toFixed(2)} / €${s.monthlyCapEur.toFixed(2)}.` }),
        el('p', { class: 'muted', text: `Budget settings id: ${s.member}` }),
        ...s.servers.map((vm) => el('p', {}, el('strong', { text: `${vm.state} · server ${vm.id}` }),
          el('br'), el('code', { text: vm.ip ? `ssh runner@${vm.ip}` : 'IP is being assigned' }),
          el('br'), el('span', { text: `Lease ends ${new Date(vm.leaseUntil * 1000).toLocaleString()}. Join ${vm.ip || 'the VM IP'}:15637 in the server browser.` }))),
        !s.servers.length ? el('p', { text: s.pending ? 'A create is awaiting reconciliation. Do not retry; check status.' : 'No runner. Create one when you need it.' }) : null,
        s.warning ? el('p', { class: 'warn', text: s.warning }) : null].filter(Boolean));
    };
    showStatus(status);
    const refreshStatus = async () => { const s = await api('/status'); if (load === generation) showStatus(s); };
    const mode = el('select', { 'aria-label': 'Source kind' }, el('option', { value: 'branch', text: 'Branch' }), el('option', { value: 'pr', text: 'Pull request' }));
    const source = el('input', { type: 'text', value: 'main', 'aria-label': 'Branch name or pull request number' });
    mode.addEventListener('change', () => { source.value = mode.value === 'pr' ? '' : 'main'; });
    const publicKey = el('textarea', { rows: '3', 'aria-label': 'SSH public key', spellcheck: 'false' }); publicKey.value = key.publicKey;
    const oneTime = el('div', { id: 'runner-secret', role: 'status' });
    const tokenRows = el('div', {}, ...tokens.tokens.map((t) => el('p', {}, el('code', { text: t.id }),
      el('span', { text: ` · ${new Date(t.created).toLocaleString()} ` }),
      button('Revoke', async () => { await api(`/tokens/${t.id}`, 'DELETE'); await view(host, ctx); }))));
    host.replaceChildren(ctx.head('Kiln · personal lab', 'Runner', 'Disposable x86 Linux build/test box and Enshrouded lab. Back up your work before deleting: nothing on the VM survives.'),
      panel('Your VM', state, button('Refresh status', refreshStatus), mode, source,
        button('Create runner', async () => { await api('/server', 'POST', mode.value === 'pr' ? { pr: Number(source.value) } : { branch: source.value }); await refreshStatus(); }, ''),
        button('Delete runner', async () => { if (!confirm('Delete your runner and all its files?')) return; await api('/server', 'DELETE'); await refreshStatus(); }),
        el('p', { class: 'muted', text: 'SSH uses your key, as user runner (sudo allowed). Game UDP 15636–15637. See ~/runner-help on the VM. Idle shutdown after about 30 minutes; a failed player query keeps it awake.' })),
      panel('SSH public key', el('p', { text: 'Ed25519, RSA (2048+ bits) or P-256. Public key only, never the private key. Changes apply to the next VM.' }), publicKey,
        button('Save key', async () => { await api('/key', 'PUT', { publicKey: publicKey.value }); ctx.toast('Key saved for your next runner.'); })),
      panel('Personal API tokens', el('p', { text: 'Runner-only credentials. Shown once; copy privately. Revocation and your HQ runner permission are checked on every call.' }), tokenRows, oneTime,
        button('Create API token', async () => {
          const t = await api('/tokens', 'POST');
          if (load !== generation) return;
          oneTime.replaceChildren(el('p', { text: `Copy now. Token id ${t.id}. It will not be shown again.` }),
            el('code', { text: t.token }), button('Hide token', () => oneTime.replaceChildren()));
          tokenRows.append(el('p', {}, el('code', { text: t.id }), button('Revoke', async () => { await api(`/tokens/${t.id}`, 'DELETE'); await view(host, ctx); })));
        })));
    const poll = async () => {
      if (load !== generation) return;
      try { await refreshStatus(); } catch { /* keep the last status; explicit refresh reports an error */ }
      if (load === generation) timer = setTimeout(poll, 30000);
    };
    timer = setTimeout(poll, 30000);
  }
  globalThis.HQRunner = { view, hide };
})();
