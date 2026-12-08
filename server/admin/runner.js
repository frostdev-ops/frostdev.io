/* HQ's personal runner page. No credentials in URLs or storage; no inline styles (strict CSP).
   The one-time API token callout (#runner-secret), open dialogs and all timers are cleared on hide/navigation. */
'use strict';
(() => {
  const { el, svg } = globalThis.HQCharts;
  const FAST_POLL_MS = 3000;
  const STEADY_POLL_MS = 30000;
  const TICK_MS = 1000;
  const DEFAULT_DAILY_SECONDS = 8 * 3600;
  const LEASE_WARN_SECONDS = 600;
  const MAX_TOKENS = 20;
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  let pollTimer = null;
  let tickTimer = null;
  let generation = 0;
  let activeDialog = null;
  let visibilityHandler = null;
  let secretNode = null;
  const uiTimers = new Set();

  const clearUiTimers = () => {
    for (const id of uiTimers) clearTimeout(id);
    uiTimers.clear();
  };

  const scheduleUi = (fn, ms) => {
    const id = setTimeout(() => { uiTimers.delete(id); fn(); }, ms);
    uiTimers.add(id);
    return id;
  };

  const removeSecret = () => {
    secretNode?.remove();
    secretNode = null;
    document.getElementById('runner-secret')?.remove();
  };

  const hide = () => {
    clearTimeout(pollTimer); pollTimer = null;
    clearInterval(tickTimer); tickTimer = null;
    clearUiTimers();
    if (visibilityHandler && typeof document.removeEventListener === 'function') {
      document.removeEventListener('visibilitychange', visibilityHandler);
    }
    visibilityHandler = null;
    if (activeDialog) { activeDialog.cancel(); activeDialog = null; }
    removeSecret();
    generation++;
  };

  // Pure-JS base64 decoder (works identically in browsers and minimal VM test contexts without atob/Buffer).
  function decodeBase64(input) {
    if (!input || input.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(input)) return null;
    const pad = input.endsWith('==') ? 2 : input.endsWith('=') ? 1 : 0;
    const out = new Uint8Array((input.length / 4) * 3 - pad);
    let p = 0;
    for (let i = 0; i < input.length; i += 4) {
      const a = B64.indexOf(input[i]);
      const b = B64.indexOf(input[i + 1]);
      const c = input[i + 2] === '=' ? 0 : B64.indexOf(input[i + 2]);
      const d = input[i + 3] === '=' ? 0 : B64.indexOf(input[i + 3]);
      if (a < 0 || b < 0 || c < 0 || d < 0) return null;
      const n = (a << 18) | (b << 12) | (c << 6) | d;
      out[p++] = (n >> 16) & 255;
      if (input[i + 2] !== '=') out[p++] = (n >> 8) & 255;
      if (input[i + 3] !== '=') out[p++] = n & 255;
    }
    // Check canonical trailing bits for padded base64 (matching server's round-trip check).
    if ((pad === 1 && (B64.indexOf(input[input.length - 2]) & 3) !== 0)
      || (pad === 2 && (B64.indexOf(input[input.length - 3]) & 15) !== 0)) return null;
    return out;
  }

  function bytesToAscii(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  /** Client-side SSH public key check mirroring server/hq-runner.mjs validateKey(). */
  function inspectKey(raw) {
    const text = String(raw || '');
    if (!text.trim()) {
      return { state: 'empty', badge: 'Not set', badgeCls: '', normalized: '', hasComment: false,
        hint: 'Paste the contents of ~/.ssh/id_ed25519.pub. Required before creating a runner.', hintCls: '' };
    }
    if (/BEGIN [A-Z0-9 ]*PRIVATE KEY/i.test(text)) {
      return { state: 'invalid', badge: 'Private key', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'That looks like a private key. Never paste private keys here — use the .pub file only.', hintCls: 'danger' };
    }
    if (/[\r\n\0]/.test(text)) {
      return { state: 'invalid', badge: 'One key only', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'Paste a single-line SSH public key.', hintCls: 'danger' };
    }
    if (text.length > 12000) {
      return { state: 'invalid', badge: 'Too long', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'Public key exceeds maximum allowed length.', hintCls: 'danger' };
    }
    const match = /^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp256) ([A-Za-z0-9+/]+={0,2})(?: ([^\r\n]*))?$/.exec(text.trim());
    if (!match) {
      return { state: 'invalid', badge: 'Invalid format', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'Use an Ed25519, RSA (2048+ bits), or ECDSA P-256 SSH public key.', hintCls: 'danger' };
    }
    const bytes = decodeBase64(match[2]);
    if (!bytes) {
      return { state: 'invalid', badge: 'Malformed key', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'The base64 key payload is malformed or truncated.', hintCls: 'danger' };
    }
    let at = 0;
    const part = () => {
      if (at + 4 > bytes.length) return null;
      const size = ((bytes[at] << 24) >>> 0) + (bytes[at + 1] << 16) + (bytes[at + 2] << 8) + bytes[at + 3];
      at += 4;
      if (!size || at + size > bytes.length) return null;
      const slice = bytes.subarray(at, at + size);
      at += size;
      return slice;
    };
    const kind = part();
    if (!kind || bytesToAscii(kind) !== match[1]) {
      return { state: 'invalid', badge: 'Malformed key', badgeCls: 'removed', normalized: '', hasComment: false,
        hint: 'Key wire header does not match its declared algorithm.', hintCls: 'danger' };
    }
    let label = '';
    if (match[1] === 'ssh-ed25519') {
      const pub = part();
      if (!pub || pub.length !== 32 || at !== bytes.length) {
        return { state: 'invalid', badge: 'Malformed Ed25519', badgeCls: 'removed', normalized: '', hasComment: false,
          hint: 'Ed25519 public key payload is malformed.', hintCls: 'danger' };
      }
      label = 'Ed25519';
    } else if (match[1] === 'ssh-rsa') {
      const exp = part(), mod = part();
      if (!exp || !mod || at !== bytes.length) {
        return { state: 'invalid', badge: 'Malformed RSA', badgeCls: 'removed', normalized: '', hasComment: false,
          hint: 'RSA public key payload is malformed.', hintCls: 'danger' };
      }
      if (mod.length < 256) {
        return { state: 'invalid', badge: 'RSA < 2048-bit', badgeCls: 'removed', normalized: '', hasComment: false,
          hint: 'RSA keys must be at least 2048 bits.', hintCls: 'danger' };
      }
      const bits = (mod[0] === 0 ? mod.length - 1 : mod.length) * 8;
      label = bits >= 2048 ? `RSA ${bits}-bit` : 'RSA';
    } else {
      const curve = part(), point = part();
      if (!curve || !point || bytesToAscii(curve) !== 'nistp256' || point.length !== 65 || at !== bytes.length) {
        return { state: 'invalid', badge: 'Malformed P-256', badgeCls: 'removed', normalized: '', hasComment: false,
          hint: 'ECDSA P-256 public key payload is malformed.', hintCls: 'danger' };
      }
      label = 'P-256';
    }
    const hasComment = Boolean(match[3] && match[3].trim());
    return { state: 'valid', badge: label, badgeCls: 'published', normalized: `${match[1]} ${match[2]}`, hasComment };
  }

  /** Client-side checkout ref check mirroring server/hq-runner.mjs branchRef(). */
  function validateRef(mode, raw) {
    const v = String(raw || '').trim();
    if (mode === 'pr') {
      if (!/^[1-9]\d{0,6}$/.test(v)) return { ok: false, error: 'Enter a positive pull request number (e.g. 123).' };
      const pr = Number(v);
      return { ok: true, payload: { pr }, ref: `refs/pull/${pr}/head` };
    }
    if (!v) return { ok: false, error: 'Enter a branch name (e.g. main).' };
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/.test(v) || v.includes('..') || v.includes('//')
      || v.endsWith('/') || v.endsWith('.') || v.split('/').some((s) => s.startsWith('.') || s.endsWith('.lock'))) {
      return { ok: false, error: 'Use a valid Git branch name.' };
    }
    return { ok: true, payload: { branch: v }, ref: `refs/heads/${v}` };
  }

  const fmtDuration = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    if (s === 0) return '0m';
    if (s < 60) return `${s}s`;
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
  };

  const fmtCountdown = (sec) => {
    const s = Math.floor(Number(sec) || 0);
    if (s <= 0) return 'Expired';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}h ${String(m).padStart(2, '0')}m ${String(r).padStart(2, '0')}s`
      : `${String(m).padStart(2, '0')}m ${String(r).padStart(2, '0')}s`;
  };

  const fmtEur = (n) => `€${(Number(n) || 0).toFixed(2)}`;

  const fmtAgo = (ms) => {
    const s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 3) return 'Updated just now';
    if (s < 60) return `Updated ${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `Updated ${m}m ago`;
    return `Updated ${Math.floor(m / 60)}h ago`;
  };

  const fmtWhen = (ms) => {
    try { return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
    catch { return new Date(ms).toLocaleString(); }
  };

  const vmStateInfo = (state) => {
    const s = String(state || '').toLowerCase();
    if (s === 'running') return { label: 'Running', dot: 'live', badge: 'published', tone: '' };
    if (s === 'initializing') return { label: 'Initializing', dot: 'busy', badge: 'reviewing', tone: 'busy' };
    if (s === 'starting') return { label: 'Starting', dot: 'busy', badge: 'reviewing', tone: 'busy' };
    if (s === 'stopping') return { label: 'Stopping', dot: 'warn', badge: 'pending', tone: 'warn' };
    if (s === 'deleting') return { label: 'Deleting', dot: 'warn', badge: 'pending', tone: 'warn' };
    if (s === 'off') return { label: 'Powered off', dot: 'warn', badge: 'pending', tone: 'warn' };
    if (s === 'migrating' || s === 'rebuilding') {
      return { label: s[0].toUpperCase() + s.slice(1), dot: 'busy', badge: 'reviewing', tone: 'busy' };
    }
    return { label: state || 'Unknown', dot: '', badge: '', tone: '' };
  };

  const makeIcon = (paths, extraClass = '') => {
    if (typeof document.createElementNS !== 'function') return null;
    const node = svg('svg', { viewBox: '0 0 24 24', class: `rn-icon${extraClass ? ` ${extraClass}` : ''}`, 'aria-hidden': 'true' });
    for (const d of paths) node.append(svg('path', { d }));
    return node;
  };

  const refreshIcon = () => makeIcon(['M21 12a9 9 0 1 1-2.64-6.36', 'M21 3v6h-6'], 'rn-spin');

  const setBusy = (btn, busy, busyLabel, idleLabel) => {
    btn.disabled = busy;
    if (btn.classList) btn.classList.toggle('is-busy', busy);
    if (busyLabel && idleLabel) {
      const labelNode = btn.querySelector?.('.rn-btn-label');
      if (labelNode) labelNode.textContent = busy ? busyLabel : idleLabel;
      else btn.textContent = busy ? busyLabel : idleLabel;
    }
  };

  async function view(host, ctx) {
    hide();
    const load = generation;

    const api = async (path, method = 'GET', body) => {
      const response = await fetch(`/hq/api/runner${path}`, {
        method,
        credentials: 'same-origin',
        headers: {
          'x-csrf-token': ctx.csrf(),
          ...(body !== undefined && { 'content-type': 'application/json' }),
        },
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
      if (response.status === 401) { location.assign('/hq/login#runner'); throw new Error('Signed out.'); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Runner request failed.');
      return data;
    };

    const confirmDialog = ({ title, text, confirmLabel = 'Confirm', danger = true }) => new Promise((resolve) => {
      if (activeDialog) activeDialog.cancel();
      const d = el('dialog', { class: 'dialog', 'aria-labelledby': 'rn-dialog-title', 'aria-describedby': 'rn-dialog-text' });
      const yes = el('button', { type: 'submit', class: danger ? 'danger' : '', text: confirmLabel });
      const no = el('button', { type: 'button', class: 'secondary', text: 'Cancel' });
      const form = el('form', { method: 'dialog' },
        el('h2', { id: 'rn-dialog-title', text: title }),
        el('p', { id: 'rn-dialog-text', text }),
        el('div', { class: 'row' }, yes, no));
      d.append(form);
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (activeDialog?.node === d) activeDialog = null;
        if (d.open && typeof d.close === 'function') d.close();
        d.remove();
        resolve(ok);
      };
      activeDialog = { node: d, cancel: () => finish(false) };
      form.addEventListener('submit', (event) => { event.preventDefault(); finish(true); });
      no.addEventListener('click', () => finish(false));
      d.addEventListener('close', () => finish(false));
      (document.body || host).append(d);
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      no.focus?.();
    });

    const makeCopyButton = (getText, toastOk, idleLabel = 'Copy', extraClass = 'secondary rn-btn-xs') => {
      const btn = el('button', { type: 'button', class: extraClass, text: idleLabel });
      let resetTimer = null;
      btn.addEventListener('click', async () => {
        const text = getText();
        if (!text) return;
        try {
          if (!navigator?.clipboard?.writeText) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(text);
          if (load !== generation) return;
          btn.textContent = 'Copied';
          btn.classList?.add('rn-copied');
          ctx.toast(toastOk);
          if (resetTimer) { clearTimeout(resetTimer); uiTimers.delete(resetTimer); }
          resetTimer = scheduleUi(() => {
            if (load !== generation) return;
            btn.textContent = idleLabel;
            btn.classList?.remove('rn-copied');
            resetTimer = null;
          }, 1800);
        } catch {
          ctx.toast('Couldn’t copy automatically — select the text and copy it.', true);
        }
      });
      return btn;
    };

    // Fetch initial state; SSH key and tokens remain editable even if Hetzner status fails.
    const [initialStatus, keyData, tokensData] = await Promise.all([
      api('/status').catch((e) => ({ error: e.message })),
      api('/key'),
      api('/tokens'),
    ]);
    if (load !== generation) return;

    // ---- live view state ---------------------------------------------------------------------------------------------
    let status = initialStatus;
    let statusFetchedAt = Date.now();
    let maxDailySeen = DEFAULT_DAILY_SECONDS;
    let savedKey = String(keyData.publicKey || '');
    let tokenList = Array.isArray(tokensData.tokens)
      ? [...tokensData.tokens].sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0))
      : [];
    let secretTokenId = '';
    let settleMode = ''; // '' | 'creating' | 'deleting'
    let creating = false;
    let deleting = false;
    let creatingToken = false;
    let refreshing = false;
    let statusSeq = 0;
    let launchMode = 'branch';
    const refDrafts = { branch: 'main', pr: '' };
    let refError = '';
    let vmBodyMode = ''; // '' | 'launch' | 'active'
    let activeSnapshotKey = '';
    let liveLeaseNodes = []; // [{ vm, box, timeEl, card, lastSeverity }]
    let activeDeleteBtns = [];

    const effectiveSecondsLeft = () => {
      if (!status || status.error) return 0;
      const base = Math.max(0, Number(status.secondsLeftToday) || 0);
      const active = Array.isArray(status.servers) && status.servers.length > 0;
      if (!active) return base;
      const elapsed = Math.max(0, Math.floor((Date.now() - statusFetchedAt) / 1000));
      return Math.max(0, base - elapsed);
    };

    const dailyCeiling = () => {
      const left = status && !status.error ? Math.max(0, Number(status.secondsLeftToday) || 0) : 0;
      if (left > maxDailySeen) maxDailySeen = Math.min(12 * 3600, Math.ceil(left / 3600) * 3600);
      return maxDailySeen;
    };

    const needsFastPoll = () => {
      if (!status || status.error) return false;
      const servers = status.servers || [];
      if (status.pending) return true;
      if (settleMode === 'creating' && !servers.some((vm) => vm.state === 'running' && vm.ip)) return true;
      if (settleMode === 'deleting' && servers.length > 0) return true;
      return servers.some((vm) => vm.state !== 'running' || !vm.ip);
    };

    const updateSettleMode = () => {
      if (!status || status.error) return;
      const servers = status.servers || [];
      if (settleMode === 'creating' && servers.some((vm) => vm.state === 'running' && vm.ip)) settleMode = '';
      if (settleMode === 'deleting' && servers.length === 0) settleMode = '';
    };

    // ---- Overview Metric Strip (4 tiles) -----------------------------------------------------------------------------
    const statusDot = el('span', { class: 'rn-dot', 'aria-hidden': 'true' });
    const statusText = el('span');
    const statusNote = el('div', { class: 'note' });
    const tileStatus = el('div', { class: 'card tile' },
      el('div', { class: 'label', text: 'VM status' }),
      el('div', { class: 'value rn-tile-status' }, statusDot, statusText),
      statusNote);

    const dailyValue = el('div', { class: 'value' });
    const dailyMeter = el('progress', { class: 'rn-meter', value: '0', max: String(DEFAULT_DAILY_SECONDS), 'aria-label': 'Daily budget remaining' });
    const dailyNote = el('div', { class: 'note' });
    const tileDaily = el('div', { class: 'card tile' },
      el('div', { class: 'label', text: 'Daily budget left' }),
      dailyValue,
      dailyMeter,
      dailyNote);

    const spendSpent = el('span');
    const spendCap = el('small');
    const spendMeter = el('progress', { class: 'rn-meter', value: '0', max: '1', 'aria-label': 'Monthly compute spend against cap' });
    const spendNote = el('div', { class: 'note' });
    const tileSpend = el('div', { class: 'card tile' },
      el('div', { class: 'label', text: 'Monthly compute' }),
      el('div', { class: 'value' }, spendSpent, spendCap),
      spendMeter,
      spendNote);

    const idCode = el('code', { class: 'rn-id-code', text: '—' });
    const idCopyBtn = makeCopyButton(() => (status && !status.error ? status.member : ''), 'Budget settings ID copied.');
    const tileId = el('div', { class: 'card tile' },
      el('div', { class: 'label', text: 'Budget settings ID' }),
      el('div', { class: 'rn-id-row' }, idCode, idCopyBtn),
      el('div', { class: 'note', text: 'Stable ID for per-member daily hour limits.' }));

    const tilesSection = el('section', { class: 'tiles rn-tiles', 'aria-label': 'Runner overview' },
      tileStatus, tileDaily, tileSpend, tileId);

    // ---- Your VM Card ------------------------------------------------------------------------------------------------
    const vmHeadBadge = el('span', { class: 'badge' });
    const vmFresh = el('p', { class: 'sub rn-fresh' });
    const refreshLabel = el('span', { class: 'rn-btn-label', text: 'Refresh' });
    const refreshBtn = el('button', { type: 'button', class: 'secondary rn-btn-sm' }, refreshIcon(), refreshLabel);
    const vmBanners = el('div', { class: 'rn-banners', 'aria-live': 'polite' });
    const vmBody = el('div', { class: 'rn-vm-body' });

    // Persistent launch form elements (kept mounted across background polls so typing is never disrupted)
    const branchModeBtn = el('button', { type: 'button', text: 'Branch', 'aria-pressed': 'true' });
    const prModeBtn = el('button', { type: 'button', text: 'Pull request', 'aria-pressed': 'false' });
    const modeSeg = el('div', { class: 'seg rn-mode-seg', role: 'group', 'aria-label': 'Checkout source' }, branchModeBtn, prModeBtn);
    const refInput = el('input', {
      type: 'text', class: 'rn-ref-input', value: 'main', placeholder: 'e.g. main or dev/my-feature',
      'aria-label': 'Branch name', autocomplete: 'off', spellcheck: 'false',
    });
    const refNote = el('span', { class: 'rn-ref-note', text: 'Checks out refs/heads/main into ~/kiln (detached HEAD).' });
    const createBtn = el('button', { type: 'submit', class: 'rn-launch-submit', text: 'Create runner' });
    const launchHint = el('div', { class: 'rn-launch-hint', role: 'status', 'aria-live': 'polite' });
    const launchTitle = el('h3', { text: 'No runner active' });
    const launchSub = el('p', { text: 'Launch an x86 Ubuntu lab box from any public Kiln branch or pull request.' });
    const launchForm = el('form', { class: 'rn-launch-form' },
      modeSeg,
      el('div', { class: 'rn-ref-wrap' }, refInput, refNote),
      createBtn);
    const launchPanel = el('div', { class: 'rn-launch' },
      el('div', { class: 'rn-launch-lead' }, launchTitle, launchSub),
      launchForm,
      launchHint);

    const updateRefPreview = () => {
      const checked = validateRef(launchMode, refInput.value);
      if (checked.ok) {
        refNote.textContent = `Checks out ${checked.ref} into ~/kiln (detached HEAD).`;
      } else {
        refNote.textContent = launchMode === 'pr'
          ? 'Enter a GitHub pull request number to check out refs/pull/<n>/head.'
          : 'Enter a public Kiln branch name to check out refs/heads/<branch>.';
      }
    };

    const setLaunchMode = (nextMode, focusInput = false) => {
      if (nextMode === launchMode) return;
      refDrafts[launchMode] = refInput.value;
      launchMode = nextMode;
      refError = '';
      branchModeBtn.setAttribute('aria-pressed', String(launchMode === 'branch'));
      prModeBtn.setAttribute('aria-pressed', String(launchMode === 'pr'));
      refInput.value = refDrafts[launchMode];
      if (launchMode === 'pr') {
        refInput.setAttribute('placeholder', 'e.g. 123');
        refInput.setAttribute('aria-label', 'Pull request number');
        refInput.setAttribute('inputmode', 'numeric');
      } else {
        refInput.setAttribute('placeholder', 'e.g. main or dev/my-feature');
        refInput.setAttribute('aria-label', 'Branch name');
        refInput.removeAttribute?.('inputmode');
      }
      updateRefPreview();
      syncLaunchControls();
      if (focusInput) refInput.focus?.();
    };

    branchModeBtn.addEventListener('click', () => setLaunchMode('branch', true));
    prModeBtn.addEventListener('click', () => setLaunchMode('pr', true));
    refInput.addEventListener('input', () => {
      refDrafts[launchMode] = refInput.value;
      if (refError) { refError = ''; syncLaunchControls(); }
      updateRefPreview();
    });

    const infoStrip = el('dl', { class: 'rn-info-strip' },
      el('div', {}, el('dt', { text: 'SSH access' }), el('dd', {}, el('code', { text: 'runner' }), ' (key-only, sudo)')),
      el('div', {}, el('dt', { text: 'Game ports' }), el('dd', {}, el('code', { text: 'UDP 15636–15637' }))),
      el('div', {}, el('dt', { text: 'VM guide' }), el('dd', {}, el('code', { text: '~/runner-help' }))),
      el('div', {}, el('dt', { text: 'Idle auto-stop' }), el('dd', { text: '~30m quiet (failed query keeps awake)' })));

    const vmCard = el('section', { class: 'card rn-vm' },
      el('div', { class: 'card-head rn-card-head' },
        el('div', {},
          el('div', { class: 'rn-head-title' }, el('h2', { text: 'Your VM' }), vmHeadBadge),
          vmFresh),
        el('div', { class: 'rn-head-actions' }, refreshBtn)),
      vmBanners,
      vmBody,
      infoStrip);

    // ---- SSH Public Key Card -----------------------------------------------------------------------------------------
    const keyFormatBadge = el('span', { class: 'badge' });
    const keyDirtyBadge = el('span', { class: 'badge pending', text: 'Unsaved', hidden: '' });
    const keyInput = el('textarea', {
      class: 'rn-key-input', rows: '4', 'aria-label': 'SSH public key', spellcheck: 'false', autocomplete: 'off',
      placeholder: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI...',
    });
    keyInput.value = savedKey;
    const keyHint = el('p', { class: 'rn-key-hint', 'aria-live': 'polite' });
    const saveKeyBtn = el('button', { type: 'button', class: 'secondary', text: 'Save key' });
    const revertKeyBtn = el('button', { type: 'button', class: 'quiet', text: 'Revert', hidden: '' });
    let savingKey = false;

    const syncKeyUi = () => {
      const info = inspectKey(keyInput.value);
      const dirty = keyInput.value.trim() !== savedKey.trim() && (info.state !== 'valid' || info.normalized !== savedKey);
      keyFormatBadge.className = `badge${info.badgeCls ? ` ${info.badgeCls}` : ''}`;
      keyFormatBadge.textContent = info.badge;
      keyDirtyBadge.hidden = !dirty;
      revertKeyBtn.hidden = !dirty;
      if (keyInput.classList) keyInput.classList.toggle('invalid', info.state === 'invalid');

      if (info.state === 'valid') {
        if (dirty) {
          keyHint.className = 'rn-key-hint';
          keyHint.textContent = info.hasComment
            ? `Valid ${info.badge} key — trailing comment will be discarded on save.`
            : `Valid ${info.badge} key — save to apply to your next runner.`;
        } else {
          keyHint.className = 'rn-key-hint good';
          keyHint.textContent = `Saved (${info.badge}) and ready for your next runner.`;
        }
      } else {
        keyHint.className = `rn-key-hint${info.hintCls ? ` ${info.hintCls}` : ''}`;
        keyHint.textContent = info.hint;
      }

      if (!savingKey) {
        saveKeyBtn.className = dirty && info.state === 'valid' ? '' : 'secondary';
      }
    };

    keyInput.addEventListener('input', syncKeyUi);
    revertKeyBtn.addEventListener('click', () => {
      keyInput.value = savedKey;
      syncKeyUi();
      keyInput.focus?.();
    });
    saveKeyBtn.addEventListener('click', async () => {
      savingKey = true;
      setBusy(saveKeyBtn, true, 'Saving…', 'Save key');
      try {
        const raw = keyInput.value;
        await api('/key', 'PUT', { publicKey: raw });
        if (load !== generation) return;
        const parsed = inspectKey(raw);
        savedKey = parsed.state === 'valid' ? parsed.normalized : raw.trim();
        keyInput.value = savedKey;
        ctx.toast('SSH key saved for your next runner.');
        syncKeyUi();
        syncLaunchControls();
      } catch (e) {
        if (load === generation) ctx.toast(e.message, true);
      } finally {
        savingKey = false;
        if (load === generation) {
          setBusy(saveKeyBtn, false, 'Saving…', 'Save key');
          syncKeyUi();
        }
      }
    });

    const keyCard = el('section', { class: 'card rn-key-card' },
      el('div', { class: 'card-head' },
        el('div', {},
          el('h2', { text: 'SSH public key' }),
          el('p', { class: 'sub', text: 'Ed25519, RSA (2048+ bits) or P-256. Public key only; comments stripped on save. Applies to your next VM.' })),
        el('div', { class: 'rn-key-badges' }, keyFormatBadge, keyDirtyBadge)),
      keyInput,
      keyHint,
      el('div', { class: 'rn-card-actions' }, saveKeyBtn, revertKeyBtn));

    // ---- Personal API Tokens Card ------------------------------------------------------------------------------------
    const tokenCountBadge = el('span', { class: 'badge' });
    const createTokenBtn = el('button', { type: 'button', class: 'secondary rn-btn-sm', text: 'Create API token' });
    const secretSlot = el('div', { class: 'rn-secret-slot' });
    const tokenListHost = el('div');

    const showSecretCallout = (id, token) => {
      removeSecret();
      secretTokenId = id;
      const dismissBtn = el('button', { type: 'button', class: 'quiet rn-btn-xs', text: 'Dismiss' });
      dismissBtn.addEventListener('click', () => {
        removeSecret();
        secretTokenId = '';
      });
      const copyBtn = makeCopyButton(() => token, 'API token copied. Store it privately.', 'Copy token', 'rn-btn-sm');
      const box = el('div', { id: 'runner-secret', class: 'rn-secret', role: 'status', 'aria-live': 'polite' },
        el('div', { class: 'rn-secret-head' },
          el('span', { class: 'rn-secret-title', text: 'One-time API token — copy now' }),
          dismissBtn),
        el('div', { class: 'rn-secret-row' },
          el('code', { class: 'rn-secret-val', text: token }),
          copyBtn),
        el('p', { class: 'rn-secret-hint' },
          'Token ID ', el('code', { text: id }),
          ' · Shown once and cleared when you leave this page. Use with ',
          el('code', { text: 'hz1 auth' }), ' or ', el('code', { text: 'Authorization: Bearer <token>' }), '.'));
      secretNode = box;
      secretSlot.replaceChildren(box);
    };

    const renderTokens = () => {
      const n = tokenList.length;
      tokenCountBadge.textContent = `${n} / ${MAX_TOKENS}`;
      tokenCountBadge.className = `badge${n >= MAX_TOKENS ? ' removed' : n >= 18 ? ' pending' : ''}`;
      if (!creatingToken) {
        createTokenBtn.disabled = n >= MAX_TOKENS;
      }
      if (!n) {
        tokenListHost.replaceChildren(el('p', { class: 'rn-empty-box', text: 'No personal API tokens yet. Create one to control your runner from hz1 or scripts.' }));
        return;
      }
      const list = el('ul', { class: 'rn-token-list' }, ...tokenList.map((t) => {
        const revokeBtn = el('button', { type: 'button', class: 'danger rn-btn-xs', text: 'Revoke' });
        revokeBtn.addEventListener('click', async () => {
          const confirmed = await confirmDialog({
            title: 'Revoke API token?',
            text: `Token ${t.id} will stop working immediately for any CLI or script using it. This cannot be undone.`,
            confirmLabel: 'Revoke token',
            danger: true,
          });
          if (!confirmed || load !== generation) return;
          setBusy(revokeBtn, true, 'Revoking…', 'Revoke');
          try {
            await api(`/tokens/${t.id}`, 'DELETE');
            if (load !== generation) return;
            tokenList = tokenList.filter((item) => item.id !== t.id);
            if (secretTokenId === t.id) { removeSecret(); secretTokenId = ''; }
            renderTokens();
            ctx.toast('API token revoked.');
          } catch (e) {
            if (load === generation) {
              setBusy(revokeBtn, false, 'Revoking…', 'Revoke');
              ctx.toast(e.message, true);
            }
          }
        });
        return el('li', { class: 'rn-token-row' },
          el('div', { class: 'rn-token-meta' },
            el('code', { class: 'rn-token-id', text: t.id }),
            el('span', { class: 'sub', text: `Created ${fmtWhen(t.created)}` })),
          revokeBtn);
      }));
      tokenListHost.replaceChildren(list);
    };

    createTokenBtn.addEventListener('click', async () => {
      creatingToken = true;
      setBusy(createTokenBtn, true, 'Creating…', 'Create API token');
      try {
        const created = await api('/tokens', 'POST');
        if (load !== generation) return;
        tokenList = [{ id: created.id, created: Date.now() }, ...tokenList];
        showSecretCallout(created.id, created.token);
        renderTokens();
        ctx.toast('API token created. Copy it now — it will not be shown again.');
      } catch (e) {
        if (load === generation) ctx.toast(e.message, true);
      } finally {
        creatingToken = false;
        if (load === generation) {
          setBusy(createTokenBtn, false, 'Creating…', 'Create API token');
          createTokenBtn.disabled = tokenList.length >= MAX_TOKENS;
        }
      }
    });

    const tokensCard = el('section', { class: 'card rn-tokens-card' },
      el('div', { class: 'card-head rn-card-head' },
        el('div', {},
          el('div', { class: 'rn-head-title' }, el('h2', { text: 'Personal API tokens' }), tokenCountBadge),
          el('p', { class: 'sub', text: 'Runner-only credentials. Shown once; revocation and your HQ runner grant are checked on every call.' })),
        el('div', { class: 'rn-head-actions' }, createTokenBtn)),
      secretSlot,
      tokenListHost);

    // ---- Syncing Status, Tiles, Launch Controls & Active VMs ---------------------------------------------------------
    function syncLaunchControls() {
      const noStatus = !status || Boolean(status.error);
      const isPending = Boolean(status && !status.error && status.pending);
      const hasKey = savedKey.trim().length > 0;
      const noDaily = Boolean(status && !status.error && effectiveSecondsLeft() <= 0);
      const noMonthly = Boolean(status && !status.error && status.monthlyCapEur > 0 && status.monthReservedEur >= status.monthlyCapEur);

      launchTitle.textContent = isPending ? 'Create awaiting reconciliation' : 'No runner active';
      launchSub.textContent = isPending
        ? 'Checking every 3 seconds until Hetzner confirms the VM or the 30-minute hold releases cleanly.'
        : 'Launch an x86 Ubuntu lab box from any public Kiln branch or pull request.';

      if (!creating) {
        createBtn.disabled = noStatus || isPending || !hasKey || noDaily || noMonthly;
      }

      if (refError) {
        launchHint.className = 'rn-launch-hint error';
        launchHint.replaceChildren(refError);
      } else if (isPending) {
        launchHint.className = 'rn-launch-hint pending';
        launchHint.replaceChildren('A create is awaiting reconciliation. Do not retry — status refreshes automatically.');
      } else if (noStatus) {
        launchHint.className = 'rn-launch-hint';
        launchHint.replaceChildren('Runner status is unavailable right now. Use Refresh above to retry.');
      } else if (!hasKey) {
        const jump = el('button', { type: 'button', class: 'link', text: 'Add SSH key below' });
        jump.addEventListener('click', () => keyInput.focus?.());
        launchHint.className = 'rn-launch-hint';
        launchHint.replaceChildren('Save an SSH public key before creating a runner.', ' ', jump);
      } else if (noDaily) {
        launchHint.className = 'rn-launch-hint';
        launchHint.replaceChildren('No runner time remains today (UTC). Budget resets at 00:00 UTC.');
      } else if (noMonthly) {
        launchHint.className = 'rn-launch-hint';
        launchHint.replaceChildren('The shared monthly runner budget cap has been reached.');
      } else {
        launchHint.className = 'rn-launch-hint';
        launchHint.replaceChildren();
      }
    }

    function updateFreshness() {
      const mode = needsFastPoll() ? 'auto-refreshing every 3s' : 'auto-refreshing every 30s';
      vmFresh.textContent = `${fmtAgo(statusFetchedAt)} · ${mode}`;
    }

    function updateDailyTile() {
      if (!status || status.error) {
        dailyValue.textContent = '—';
        dailyMeter.setAttribute('value', '0');
        dailyMeter.setAttribute('max', String(DEFAULT_DAILY_SECONDS));
        dailyMeter.className = 'rn-meter';
        dailyNote.textContent = 'Provider status unavailable.';
        tileDaily.classList?.remove('attention');
        return;
      }
      const left = effectiveSecondsLeft();
      const max = dailyCeiling();
      const active = (status.servers || []).length > 0;
      dailyValue.textContent = fmtDuration(left);
      dailyMeter.setAttribute('value', String(Math.min(left, max)));
      dailyMeter.setAttribute('max', String(max));
      dailyMeter.className = `rn-meter${left <= 0 ? ' danger' : left <= 3600 ? ' warn' : ' good'}`;
      dailyNote.textContent = left <= 0
        ? 'Daily limit reached · resets 00:00 UTC'
        : active ? 'Live while running · resets 00:00 UTC' : 'Resets at 00:00 UTC';
      if (tileDaily.classList) tileDaily.classList.toggle('attention', left <= 600);
    }

    function updateBanners() {
      const items = [];
      if (status?.error) {
        items.push(el('p', { class: 'warn', text: `${status.error} SSH key and API tokens remain editable below.` }));
      } else if (status) {
        const nowSec = Math.floor(Date.now() / 1000);
        const leases = (status.servers || []).map((vm) => vm.leaseUntil).filter((v) => v > 0);
        const soonest = leases.length ? Math.min(...leases) - nowSec : null;
        if (soonest !== null && soonest <= 0) {
          items.push(el('p', { class: 'warn danger', text: 'Your lease has ended. Save any remaining work — the reaper deletes expired VMs automatically.' }));
        } else if (status.warning || (soonest !== null && soonest <= LEASE_WARN_SECONDS)) {
          items.push(el('p', { class: 'warn', text: status.warning || 'Your lease ends in less than ten minutes. Save your work.' }));
        }
      }
      vmBanners.replaceChildren(...items);
    }

    function updateLiveTickers() {
      updateFreshness();
      if (!status || status.error) return;
      updateDailyTile();
      let warnCrossed = false;
      const nowSec = Math.floor(Date.now() / 1000);
      for (const entry of liveLeaseNodes) {
        const { vm, box, timeEl, card } = entry;
        if (!vm.leaseUntil) {
          timeEl.textContent = 'Unknown';
          box.className = 'rn-lease-box';
          continue;
        }
        const left = vm.leaseUntil - nowSec;
        timeEl.textContent = fmtCountdown(left);
        const severity = left <= 0 ? 'danger' : left <= LEASE_WARN_SECONDS ? 'warn' : '';
        box.className = `rn-lease-box${severity ? ` ${severity}` : ''}`;
        if (entry.lastSeverity !== null && severity !== entry.lastSeverity) warnCrossed = true;
        entry.lastSeverity = severity;
        const info = vmStateInfo(vm.state);
        const cardTone = severity || info.tone;
        card.className = `rn-vm-live${cardTone ? ` ${cardTone}` : ''}`;
      }
      if (warnCrossed) updateBanners();
    }

    function buildActiveVmPanel(vm) {
      const info = vmStateInfo(vm.state);
      const sshCmd = vm.ip ? `ssh runner@${vm.ip}` : '';
      const gameAddr = vm.ip ? (vm.ip.includes(':') ? `[${vm.ip}]:15637` : `${vm.ip}:15637`) : '';
      const sshCopy = makeCopyButton(() => sshCmd, 'SSH command copied.');
      const gameCopy = makeCopyButton(() => gameAddr, 'Game server address copied.');
      sshCopy.disabled = !vm.ip;
      gameCopy.disabled = !vm.ip;

      const bootText = settleMode === 'deleting'
        ? 'Deletion requested — waiting for Hetzner to confirm VM removal… checking every 3 seconds.'
        : !vm.ip
          ? 'Waiting for Hetzner to assign a public IP address… checking every 3 seconds.'
          : (vm.state === 'initializing' || vm.state === 'starting')
            ? 'VM is booting and checking out your ref… SSH usually opens within 30–60s.'
            : '';

      const leaseTime = el('span', { class: 'rn-lease-time', text: '—' });
      const leaseBox = el('div', { class: 'rn-lease-box' },
        el('span', { class: 'rn-lease-label', text: 'Lease remaining' }),
        leaseTime,
        el('span', { class: 'rn-lease-until', text: vm.leaseUntil ? `Ends ${fmtWhen(vm.leaseUntil * 1000)}` : 'No lease timestamp' }));

      const deleteBtn = el('button', { type: 'button', class: 'danger rn-btn-sm', text: 'Delete runner' });
      deleteBtn.disabled = deleting;
      deleteBtn.addEventListener('click', async () => {
        const confirmed = await confirmDialog({
          title: 'Delete your runner?',
          text: `Server #${vm.id} and every file on it will be permanently destroyed. Copy patches, logs, and saves off first.`,
          confirmLabel: 'Delete runner',
          danger: true,
        });
        if (!confirmed || load !== generation) return;
        deleting = true;
        setBusy(deleteBtn, true, 'Deleting…', 'Delete runner');
        try {
          settleMode = 'deleting';
          await api('/server', 'DELETE');
          if (load !== generation) return;
          await refreshStatus({ quiet: true });
          if (load !== generation) return;
          ctx.toast((status?.servers || []).length ? 'Delete requested — waiting for VM removal.' : 'Runner deleted.');
        } catch (e) {
          if (load === generation) {
            settleMode = '';
            ctx.toast(e.message, true);
          }
        } finally {
          deleting = false;
          if (load === generation) {
            if (deleteBtn.isConnected !== false) setBusy(deleteBtn, false, 'Deleting…', 'Delete runner');
            for (const btn of activeDeleteBtns) setBusy(btn, false, 'Deleting…', 'Delete runner');
          }
        }
      });
      activeDeleteBtns.push(deleteBtn);

      const card = el('div', { class: `rn-vm-live${info.tone ? ` ${info.tone}` : ''}` },
        el('div', { class: 'rn-vm-top' },
          el('div', { class: 'rn-vm-id' },
            el('div', { class: 'rn-vm-id-row' },
              el('span', { class: `rn-dot${info.dot ? ` ${info.dot}` : ''}`, 'aria-hidden': 'true' }),
              el('strong', { text: info.label }),
              el('code', { class: 'rn-server-tag', text: `server #${vm.id}` })),
            bootText ? el('p', { class: 'rn-boot-note', text: bootText }) : null),
          leaseBox),
        el('div', { class: 'rn-connect-grid' },
          el('div', { class: 'rn-copy-box' },
            el('span', { class: 'rn-copy-label', text: 'SSH command' }),
            el('div', { class: 'rn-copy-row' },
              el('code', { class: `rn-copy-code${vm.ip ? '' : ' muted'}`, text: sshCmd || 'IP is being assigned…' }),
              sshCopy)),
          el('div', { class: 'rn-copy-box' },
            el('span', { class: 'rn-copy-label', text: 'Enshrouded server browser' }),
            el('div', { class: 'rn-copy-row' },
              el('code', { class: `rn-copy-code${vm.ip ? '' : ' muted'}`, text: gameAddr || 'Waiting for IP…' }),
              gameCopy))),
        el('div', { class: 'rn-vm-foot' },
          el('p', { text: 'Disposable VM — nothing on disk survives deletion.' }),
          deleteBtn));

      liveLeaseNodes.push({ vm, box: leaseBox, timeEl: leaseTime, card, lastSeverity: null });
      return card;
    }

    function renderStatus() {
      updateSettleMode();
      updateFreshness();
      updateBanners();

      if (!status || status.error) {
        statusDot.className = 'rn-dot bad';
        statusText.textContent = 'Unavailable';
        statusNote.textContent = 'Could not reach runner status.';
        tileStatus.classList?.add('attention');

        vmHeadBadge.className = 'badge removed';
        vmHeadBadge.textContent = 'Unavailable';

        spendSpent.textContent = '—';
        spendCap.textContent = '';
        spendMeter.setAttribute('value', '0');
        spendMeter.setAttribute('max', '1');
        spendMeter.className = 'rn-meter';
        spendNote.textContent = 'Provider status unavailable.';
        tileSpend.classList?.remove('attention');

        idCode.textContent = '—';
        idCode.removeAttribute?.('title');
        idCopyBtn.disabled = true;

        updateDailyTile();
        if (vmBodyMode !== 'launch') {
          liveLeaseNodes = [];
          activeDeleteBtns = [];
          activeSnapshotKey = '';
          vmBodyMode = 'launch';
          vmBody.replaceChildren(launchPanel);
        }
        syncLaunchControls();
        return;
      }

      const servers = status.servers || [];
      tileStatus.classList?.remove('attention');

      if (servers.length) {
        const primary = servers[0];
        const info = vmStateInfo(primary.state);
        statusDot.className = `rn-dot${info.dot ? ` ${info.dot}` : ''}`;
        statusText.textContent = info.label;
        statusNote.textContent = primary.ip
          ? `Server #${primary.id} · ${primary.ip}`
          : `Server #${primary.id} · Assigning IP…`;
        vmHeadBadge.className = `badge${info.badge ? ` ${info.badge}` : ''}`;
        vmHeadBadge.textContent = servers.length > 1 ? `${info.label} (${servers.length})` : info.label;
      } else if (status.pending) {
        statusDot.className = 'rn-dot busy';
        statusText.textContent = 'Pending';
        statusNote.textContent = 'Create awaiting reconciliation…';
        vmHeadBadge.className = 'badge reviewing';
        vmHeadBadge.textContent = 'Reconciling';
      } else {
        statusDot.className = 'rn-dot';
        statusText.textContent = 'Idle';
        statusNote.textContent = 'No VM running · zero compute billed';
        vmHeadBadge.className = 'badge';
        vmHeadBadge.textContent = 'No runner';
      }

      // Monthly compute tile
      const spent = Number(status.monthSpendEur) || 0;
      const reserved = Number(status.monthReservedEur) || 0;
      const cap = Number(status.monthlyCapEur) || 0;
      const committed = Math.max(spent, reserved);
      const ratio = cap > 0 ? committed / cap : 0;
      spendSpent.textContent = fmtEur(spent);
      spendCap.textContent = cap > 0 ? ` / ${fmtEur(cap)}` : '';
      spendMeter.setAttribute('value', String(cap > 0 ? Math.min(committed, cap) : 0));
      spendMeter.setAttribute('max', String(cap > 0 ? cap : 1));
      spendMeter.className = `rn-meter${ratio >= 0.95 ? ' danger' : ratio >= 0.75 ? ' warn' : ''}`;
      spendNote.textContent = reserved > spent + 0.004
        ? `Reserved through lease: ${fmtEur(reserved)} (shared cap)`
        : 'Shared monthly cap across runners.';
      if (tileSpend.classList) tileSpend.classList.toggle('attention', ratio >= 0.9);

      // Account / Budget ID tile
      idCode.textContent = status.member || '—';
      if (status.member) idCode.setAttribute('title', status.member);
      idCopyBtn.disabled = !status.member;

      updateDailyTile();

      // VM body: preserve launch form while idle; preserve active VM nodes if server snapshot unchanged
      if (!servers.length) {
        if (vmBodyMode !== 'launch') {
          liveLeaseNodes = [];
          activeDeleteBtns = [];
          activeSnapshotKey = '';
          vmBodyMode = 'launch';
          vmBody.replaceChildren(launchPanel);
        }
        syncLaunchControls();
      } else {
        const snapshot = JSON.stringify({ settleMode, servers: servers.map((s) => [s.id, s.state, s.ip, s.leaseUntil]) });
        if (vmBodyMode !== 'active' || snapshot !== activeSnapshotKey) {
          liveLeaseNodes = [];
          activeDeleteBtns = [];
          vmBodyMode = 'active';
          activeSnapshotKey = snapshot;
          vmBody.replaceChildren(...servers.map(buildActiveVmPanel));
        }
        updateLiveTickers();
      }
    }

    const schedulePoll = () => {
      clearTimeout(pollTimer);
      if (load !== generation) return;
      const delay = needsFastPoll() ? FAST_POLL_MS : STEADY_POLL_MS;
      pollTimer = setTimeout(async () => {
        if (load !== generation) return;
        if (!document.hidden) await refreshStatus({ quiet: true });
        if (load === generation) schedulePoll();
      }, delay);
    };

    const refreshStatus = async ({ quiet = false } = {}) => {
      if (refreshing && quiet) return;
      const seq = ++statusSeq;
      refreshing = true;
      if (!quiet) {
        refreshBtn.disabled = true;
        refreshBtn.classList?.add('is-busy');
        refreshLabel.textContent = 'Refreshing…';
      }
      try {
        const fresh = await api('/status');
        if (load !== generation || seq !== statusSeq) return;
        status = fresh;
        statusFetchedAt = Date.now();
        renderStatus();
      } catch (e) {
        if (load !== generation || seq !== statusSeq) return;
        if (!quiet) {
          ctx.toast(e.message, true);
          if (status?.error) {
            status = { error: e.message };
            statusFetchedAt = Date.now();
            renderStatus();
          }
        }
      } finally {
        if (seq === statusSeq) refreshing = false;
        if (!quiet && load === generation) {
          refreshBtn.disabled = false;
          refreshBtn.classList?.remove('is-busy');
          refreshLabel.textContent = 'Refresh';
        }
        if (load === generation) schedulePoll();
      }
    };

    refreshBtn.addEventListener('click', () => refreshStatus({ quiet: false }));

    launchForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (creating || createBtn.disabled) return;
      const checked = validateRef(launchMode, refInput.value);
      if (!checked.ok) {
        refError = checked.error;
        syncLaunchControls();
        refInput.focus?.();
        return;
      }
      refError = '';
      creating = true;
      setBusy(createBtn, true, 'Creating runner…', 'Create runner');
      try {
        settleMode = 'creating';
        const created = await api('/server', 'POST', checked.payload);
        if (load !== generation) return;
        if (created?.server && status && !status.error) {
          statusSeq++;
          status = {
            ...status,
            pending: false,
            servers: [created.server],
            ...(typeof created.secondsLeftToday === 'number' && { secondsLeftToday: created.secondsLeftToday }),
          };
          statusFetchedAt = Date.now();
          renderStatus();
        }
        await refreshStatus({ quiet: true });
        if (load !== generation) return;
        ctx.toast('Runner created. Booting VM…');
      } catch (e) {
        if (load === generation) {
          settleMode = '';
          ctx.toast(e.message, true);
        }
      } finally {
        creating = false;
        if (load === generation) {
          setBusy(createBtn, false, 'Creating runner…', 'Create runner');
          syncLaunchControls();
        }
      }
    });

    // ---- Mount the view ----------------------------------------------------------------------------------------------
    syncKeyUi();
    renderTokens();
    renderStatus();

    const shell = el('div', { class: 'rn-shell' },
      tilesSection,
      vmCard,
      el('div', { class: 'grid two rn-lower' }, keyCard, tokensCard));

    host.replaceChildren(
      ctx.head('Kiln · personal lab', 'Runner',
        'Disposable x86 Linux build/test box and Enshrouded lab. Back up your work before deleting: nothing on the VM survives.'),
      shell);

    // ---- Reactive timers & tab visibility refresh --------------------------------------------------------------------
    tickTimer = setInterval(() => {
      if (load !== generation) return;
      updateLiveTickers();
    }, TICK_MS);

    visibilityHandler = () => {
      if (load !== generation || document.hidden) return;
      if (Date.now() - statusFetchedAt > 10000) refreshStatus({ quiet: true });
    };
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', visibilityHandler);
    }

    schedulePoll();
  }

  globalThis.HQRunner = { view, hide };
})();
