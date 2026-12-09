/* frostdev HQ: Kiln Notices (server/kiln-status.mjs). Manages launcher announcement banners and poll cadence in
   /kiln/status/feed.json while displaying latest channel releases and pack index metadata read-only. Everything from
   feed.json enters the DOM as text only; no inline styles or HTML sinks (strict CSP). The shell (app.js) calls view(host, ctx). */
'use strict';
(() => {
  const ROOT = '/hq';
  const { el } = globalThis.HQCharts;
  const CHANNELS = ['stable', 'dev', 'beta'];
  const DISTRIBUTIONS = ['direct', 'nexus'];
  const SEVERITIES = [
    ['info', 'Info'],
    ['warning', 'Warning'],
    ['critical', 'Critical'],
  ];
  const FILTERS = [
    ['all', 'All'],
    ['active', 'Active'],
    ['scheduled', 'Scheduled'],
    ['expired', 'Expired'],
  ];
  const ID_RE = /^[a-z0-9][a-z0-9._-]{1,63}$/;
  const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
  const TITLE_MAX = 120;
  const BODY_MAX = 320;
  const ACTION_LABEL_MAX = 40;
  const ACTION_URL_MAX = 500;

  let generation = 0;
  let activeDialog = null;

  const hide = () => {
    if (activeDialog) { activeDialog.cancel(); activeDialog = null; }
    generation++;
  };

  const compareVersions = (aRaw, bRaw) => {
    const parse = (raw) => {
      const [withoutBuild, build = ''] = String(raw).trim().split('+', 2);
      const dash = withoutBuild.indexOf('-');
      const core = dash >= 0 ? withoutBuild.slice(0, dash) : withoutBuild;
      const preStr = dash >= 0 ? withoutBuild.slice(dash + 1) : '';
      const nums = core.split('.');
      if (nums.length !== 3 || nums.some((n) => !/^\d+$/.test(n))) return null;
      const pre = preStr ? preStr.split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [];
      let beta = null;
      if (build.startsWith('beta.')) {
        const numStr = build.slice(5);
        if (/^\d+$/.test(numStr)) beta = Number(numStr);
      }
      return { major: Number(nums[0]), minor: Number(nums[1]), patch: Number(nums[2]), pre, beta };
    };
    const a = parse(aRaw), b = parse(bRaw);
    if (!a || !b) return String(aRaw).localeCompare(String(bRaw));
    if (a.major !== b.major) return a.major - b.major;
    if (a.minor !== b.minor) return a.minor - b.minor;
    if (a.patch !== b.patch) return a.patch - b.patch;
    if (!a.pre.length && b.pre.length) return 1;
    if (a.pre.length && !b.pre.length) return -1;
    const len = Math.max(a.pre.length, b.pre.length);
    for (let i = 0; i < len; i++) {
      if (i >= a.pre.length) return -1;
      if (i >= b.pre.length) return 1;
      const x = a.pre[i], y = b.pre[i];
      if (x === y) continue;
      if (typeof x === 'number' && typeof y === 'number') return x - y;
      if (typeof x === 'number') return -1;
      if (typeof y === 'number') return 1;
      return x < y ? -1 : 1;
    }
    if (a.beta === null && b.beta !== null) return 1;
    if (a.beta !== null && b.beta === null) return -1;
    if (a.beta !== null && b.beta !== null) return a.beta - b.beta;
    return 0;
  };

  const statusOf = (item, nowMs = Date.now()) => {
    const startMs = item?.startsAt ? Date.parse(item.startsAt) : null;
    const endMs = item?.expiresAt ? Date.parse(item.expiresAt) : null;
    if (endMs !== null && Number.isFinite(endMs) && endMs <= nowMs) return 'expired';
    if (startMs !== null && Number.isFinite(startMs) && startMs > nowMs) return 'scheduled';
    return 'active';
  };

  const countActive = (feed) => (Array.isArray(feed?.announcements) ? feed.announcements : [])
    .filter((a) => statusOf(a) === 'active').length;

  const codeLen = (s) => [...String(s || '')].length;

  const safeHttps = (raw) => {
    if (typeof raw !== 'string' || /[\p{Cc}\p{Cf}]/u.test(raw)) return '';
    const trimmed = raw.trim();
    if (!trimmed || /\s/.test(trimmed) || !trimmed.toLowerCase().startsWith('https://')) return '';
    const authority = trimmed.slice('https://'.length).split(/[/?#]/, 1)[0];
    if (!authority || authority.includes('@')) return '';
    let u;
    try { u = new URL(trimmed); } catch { return ''; }
    if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return '';
    const host = u.hostname.toLowerCase();
    if (host.startsWith('[') || host === 'localhost' || host.endsWith('.localhost')
      || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) return '';
    return codeLen(u.href) <= ACTION_URL_MAX ? u.href : '';
  };

  const fmtWhen = (iso) => {
    if (!iso) return 'None';
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return String(iso);
    try { return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }); }
    catch { return new Date(ms).toISOString(); }
  };

  const fmtRelative = (iso) => {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return '';
    const diffSec = Math.round((ms - Date.now()) / 1000);
    const abs = Math.abs(diffSec);
    if (abs < 90) return diffSec >= 0 ? 'in <1 min' : 'just now';
    if (abs < 5400) return `${diffSec >= 0 ? 'in ' : ''}${Math.round(abs / 60)} min${diffSec < 0 ? ' ago' : ''}`;
    if (abs < 172800) return `${diffSec >= 0 ? 'in ' : ''}${Math.round(abs / 3600)} h${diffSec < 0 ? ' ago' : ''}`;
    return `${diffSec >= 0 ? 'in ' : ''}${Math.round(abs / 86400)} days${diffSec < 0 ? ' ago' : ''}`;
  };

  const toLocalInput = (iso) => {
    if (!iso) return '';
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return '';
    const d = new Date(ms);
    const pad = (n) => String(n).padStart(2, '0');
    const sec = d.getSeconds();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}${sec ? `:${pad(sec)}` : ''}`;
  };

  const fromLocalInput = (val) => {
    const v = String(val || '').trim();
    if (!v) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(v);
    if (!m) return undefined;
    const y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    const h = Number(m[4]), mi = Number(m[5]), s = Number(m[6] || 0);
    const d = new Date(y, mo - 1, da, h, mi, s, 0);
    if (!Number.isFinite(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da
      || d.getHours() !== h || d.getMinutes() !== mi || d.getSeconds() !== s) {
      return undefined;
    }
    return d.toISOString().replace(/\.000Z$/, 'Z');
  };

  const slugify = (title) => {
    const clean = String(title || '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^[^a-z0-9]+|[-_.]+$/g, '')
      .slice(0, 48);
    if (!clean) return '';
    return clean.length === 1 ? `notice-${clean}` : clean;
  };

  async function api(path, { method = 'GET', body, csrf } = {}) {
    const r = await fetch(`${ROOT}${path}`, {
      method,
      credentials: 'same-origin',
      headers: method === 'GET' ? {} : { 'content-type': 'application/json', 'x-csrf-token': csrf?.() || '' },
      ...(method !== 'GET' && { body: JSON.stringify(body || {}) }),
    });
    if (r.status === 401) { location.assign(`${ROOT}/login#notices`); throw new Error('Signed out.'); }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(out.error || `Request failed (${r.status}).`);
    return out;
  }

  async function count(ctx) {
    try {
      const out = await api('/api/kiln-status');
      const n = countActive(out.feed);
      ctx.onCount?.(n);
      return n;
    } catch { return null; }
  }

  async function view(host, ctx) {
    hide();
    const loadId = generation;

    const confirmDialog = ({ title, text, confirmLabel = 'Delete', danger = true }) => new Promise((resolve) => {
      if (activeDialog) activeDialog.cancel();
      const d = el('dialog', { class: 'dialog', 'aria-labelledby': 'kn-dialog-title', 'aria-describedby': 'kn-dialog-text' });
      const yes = el('button', { type: 'submit', class: danger ? 'danger' : '', text: confirmLabel });
      const no = el('button', { type: 'button', class: 'secondary', text: 'Cancel' });
      const form = el('form', { method: 'dialog' },
        el('h2', { id: 'kn-dialog-title', text: title }),
        el('p', { id: 'kn-dialog-text', text }),
        el('div', { class: 'row' }, yes, no));
      d.append(form);
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (activeDialog?.node === d) activeDialog = null;
        if (d.open && typeof d.close === 'function') d.close();
        d.remove?.();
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

    let state = await api('/api/kiln-status');
    if (loadId !== generation) return;
    ctx.onCount?.(countActive(state.feed));

    let filter = 'all';
    let editingId = '';
    let idManual = false;
    let savingNotice = false;
    let savingPoll = false;
    let busyId = '';

    const draft = () => ({
      id: '',
      severity: 'info',
      title: '',
      body: '',
      actionLabel: '',
      actionUrl: '',
      channels: [...CHANNELS],
      distributions: [...DISTRIBUTIONS],
      minVersion: '',
      maxVersion: '',
      dismissible: true,
      notify: false,
      startsAt: '',
      expiresAt: '',
    });
    let formState = draft();

    // ---- Persistent page structure -------------------------------------------------------------------------------
    const refreshBtn = el('button', { type: 'button', class: 'secondary', text: 'Refresh' });
    const header = ctx.head(
      'Kiln',
      'Notices',
      'Static status feed (/kiln/status/feed.json) for launcher banners and polling cadence. Releases and pack index info are read-only.',
      refreshBtn,
    );
    const statusLine = el('div');
    const overviewGrid = el('div', { class: 'grid two kn-overview' });
    const latestHost = el('div');
    const pollHost = el('div');
    const editorHost = el('div');
    const listHost = el('div');

    // ---- Read-only feed summary card (latest + packs) ------------------------------------------------------------
    const renderLatestCard = () => {
      const feed = state.feed || {};
      const latest = feed.latest && typeof feed.latest === 'object' ? feed.latest : {};
      const packs = feed.packs && typeof feed.packs === 'object' ? feed.packs : null;

      const rows = CHANNELS.map((ch) => {
        const entry = latest[ch];
        if (!entry || typeof entry !== 'object') {
          return el('li', { class: 'kn-ch-row' },
            el('span', { class: 'badge', text: ch }),
            el('div', { class: 'kn-ch-meta' }, el('span', { class: 'dim', text: 'No release entry' })));
        }
        const notesHref = safeHttps(entry.notesUrl);
        return el('li', { class: 'kn-ch-row' },
          el('span', { class: 'badge published', text: ch }),
          el('div', { class: 'kn-ch-meta' },
            el('div', { class: 'kn-ch-top' },
              el('strong', { text: entry.version || 'Unknown version' }),
              entry.publishedAt ? el('span', { class: 'sub', text: fmtWhen(entry.publishedAt) }) : null),
            entry.summary ? el('p', { class: 'kn-ch-summary', text: entry.summary }) : null,
            notesHref
              ? el('a', { href: notesHref, target: '_blank', rel: 'noopener noreferrer', class: 'kn-ch-link', text: 'Release notes' })
              : entry.notesUrl ? el('code', { class: 'sub', text: entry.notesUrl }) : null));
      });

      const packsRows = packs
        ? el('dl', { class: 'kn-packs-dl' },
            el('div', {}, el('dt', { text: 'Updated' }), el('dd', { text: packs.updatedAt ? fmtWhen(packs.updatedAt) : 'Not set' })),
            packs.latestBuild ? el('div', {}, el('dt', { text: 'Latest build' }), el('dd', {}, el('code', { text: packs.latestBuild }))) : null,
            packs.indexSha256 ? el('div', {}, el('dt', { text: 'Index SHA-256' }), el('dd', {}, el('code', { text: packs.indexSha256 }))) : null)
        : el('p', { class: 'dim kn-packs-empty', text: 'No pack index metadata published yet.' });

      latestHost.replaceChildren(
        el('section', { class: 'card' },
          el('div', { class: 'card-head' },
            el('div', {},
              el('h2', { text: 'Latest releases & packs' }),
              el('p', { class: 'sub', text: 'Written by release and pack publish scripts; preserved untouched on every edit.' }))),
          el('h3', { class: 'kn-subhead', text: 'Channels' }),
          el('ul', { class: 'kn-ch-list' }, ...rows),
          el('h3', { class: 'kn-subhead', text: 'Build packs' }),
          packsRows));
    };

    // ---- Poll cadence card ---------------------------------------------------------------------------------------
    const pollMinInput = el('input', { type: 'number', min: '60', max: '3600', step: '1', 'aria-label': 'Minimum poll seconds' });
    const pollMaxInput = el('input', { type: 'number', min: '60', max: '3600', step: '1', 'aria-label': 'Maximum poll seconds' });
    const pollSaveBtn = el('button', { type: 'submit', class: 'secondary', text: 'Save poll' });
    const pollErr = el('p', { class: 'kn-form-error', role: 'alert', 'aria-live': 'polite' });

    const syncPollInputs = () => {
      const p = state.feed?.pollSeconds || { min: 60, max: 180 };
      pollMinInput.value = String(p.min ?? 60);
      pollMaxInput.value = String(p.max ?? 180);
      pollSaveBtn.disabled = !state.configured || savingPoll;
    };

    const pollForm = el('form', { class: 'kn-poll-form' },
      el('div', { class: 'kn-poll-fields' },
        el('label', {}, 'Min seconds (60-3600)', pollMinInput),
        el('label', {}, 'Max seconds (60-3600)', pollMaxInput)),
      el('div', { class: 'kn-presets', role: 'group', 'aria-label': 'Poll presets' },
        ...[
          [60, 180, '1-3 min (default)'],
          [120, 300, '2-5 min'],
          [300, 900, '5-15 min'],
        ].map(([lo, hi, label]) => {
          const btn = el('button', { type: 'button', class: 'quiet kn-chip-btn', text: label });
          btn.addEventListener('click', () => {
            pollMinInput.value = String(lo);
            pollMaxInput.value = String(hi);
            pollErr.textContent = '';
          });
          return btn;
        })),
      pollErr,
      el('div', { class: 'kn-card-actions' }, pollSaveBtn));

    pollForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!state.configured || savingPoll) return;
      const min = Number(pollMinInput.value);
      const max = Number(pollMaxInput.value);
      if (!Number.isInteger(min) || !Number.isInteger(max) || min < 60 || min > 3600 || max < 60 || max > 3600) {
        pollErr.textContent = 'Enter whole numbers between 60 and 3600.';
        return;
      }
      if (min > max) {
        pollErr.textContent = 'Minimum seconds must be less than or equal to maximum.';
        return;
      }
      pollErr.textContent = '';
      savingPoll = true;
      pollSaveBtn.disabled = true;
      pollSaveBtn.textContent = 'Saving...';
      try {
        const res = await api('/api/kiln-status/poll', { method: 'POST', body: { min, max }, csrf: ctx.csrf });
        if (loadId !== generation) return;
        state = { ...state, exists: true, feed: res.feed };
        ctx.toast(`Poll cadence updated to ${res.pollSeconds.min}-${res.pollSeconds.max}s.`);
        renderTop();
      } catch (e) {
        if (loadId === generation) {
          pollErr.textContent = e.message;
          ctx.toast(e.message, true);
        }
      } finally {
        savingPoll = false;
        if (loadId === generation) {
          pollSaveBtn.textContent = 'Save poll';
          syncPollInputs();
        }
      }
    });

    const renderPollCard = () => {
      syncPollInputs();
      pollHost.replaceChildren(
        el('section', { class: 'card' },
          el('div', { class: 'card-head' },
            el('div', {},
              el('h2', { text: 'Polling cadence' }),
              el('p', { class: 'sub', text: 'Launchers jitter background checks between min and max (60-3600s), plus startup and window focus.' }))),
          pollForm));
    };

    const renderStatusLine = () => {
      if (!state.configured) {
        statusLine.replaceChildren(el('p', { class: 'warn', text: 'KILN_STATUS_DIR is not configured on this server. Preview mode only; edits cannot be saved.' }));
        return;
      }
      const feed = state.feed || {};
      const poll = feed.pollSeconds || { min: 60, max: 180 };
      if (!state.exists) {
        statusLine.replaceChildren(el('p', { class: 'sub kn-status-line', text: `feed.json is not on disk yet. Saving a notice or poll interval (${poll.min}-${poll.max}s) creates it cleanly.` }));
        return;
      }
      statusLine.replaceChildren(el('p', { class: 'sub kn-status-line', text: `Feed updated ${fmtWhen(feed.updatedAt)} (${fmtRelative(feed.updatedAt)}) · Poll ${poll.min}-${poll.max}s.` }));
    };

    const renderTop = () => {
      renderStatusLine();
      renderLatestCard();
      renderPollCard();
    };

    // ---- Editor + Live Strip Preview -----------------------------------------------------------------------------
    const editorHeading = el('h2', { text: 'New announcement' });
    const editorSub = el('p', { class: 'sub', text: 'Shown as a banner strip inside matching Kiln launchers.' });
    const cancelEditBtn = el('button', { type: 'button', class: 'secondary kn-btn-sm', text: 'Cancel edit', hidden: '' });

    const previewBox = el('div', { class: 'kn-preview info', 'aria-label': 'Live launcher banner preview' });
    const previewMeta = el('p', { class: 'sub kn-preview-meta' });

    const sevButtons = new Map();
    const sevGroup = el('div', { class: 'seg kn-sev-seg', role: 'group', 'aria-label': 'Severity' },
      ...SEVERITIES.map(([value, label]) => {
        const b = el('button', { type: 'button', text: label, 'aria-pressed': String(value === 'info'), 'data-sev': value });
        b.addEventListener('click', () => {
          formState.severity = value;
          syncSeverityButtons();
          updatePreview();
        });
        sevButtons.set(value, b);
        return b;
      }));

    const titleInput = el('input', { type: 'text', maxlength: String(TITLE_MAX), required: '', placeholder: 'Short headline (up to 120 chars)' });
    const titleCount = el('span', { class: 'kn-counter' });
    const idInput = el('input', { type: 'text', maxlength: '64', required: '', placeholder: 'e.g. enshrouded-patch-maintenance', autocomplete: 'off', spellcheck: 'false' });
    const idNote = el('span', { class: 'sub kn-field-hint' });
    const bodyInput = el('textarea', { rows: '2', maxlength: String(BODY_MAX), placeholder: 'Optional short detail shown beneath or beside the headline (up to 320 chars)' });
    const bodyCount = el('span', { class: 'kn-counter' });
    const actionLabelInput = el('input', { type: 'text', maxlength: String(ACTION_LABEL_MAX), placeholder: 'e.g. Read guide' });
    const actionUrlInput = el('input', { type: 'url', maxlength: '500', placeholder: 'https://frostdev.io/kiln/...', autocomplete: 'off', spellcheck: 'false' });
    const minVerInput = el('input', { type: 'text', maxlength: '64', placeholder: 'e.g. 0.2.0-dev.32.0', autocomplete: 'off', spellcheck: 'false' });
    const maxVerInput = el('input', { type: 'text', maxlength: '64', placeholder: 'optional upper bound', autocomplete: 'off', spellcheck: 'false' });
    const startsInput = el('input', { type: 'datetime-local', step: '1', 'aria-label': 'Starts at (optional)' });
    const startsClearBtn = el('button', { type: 'button', class: 'quiet kn-btn-xs', text: 'Now' });
    const expiresInput = el('input', { type: 'datetime-local', step: '1', 'aria-label': 'Expires at (optional)' });

    const channelBoxes = new Map();
    const channelRow = el('div', { class: 'kn-check-group', role: 'group', 'aria-label': 'Channels' },
      ...CHANNELS.map((ch) => {
        const box = el('input', { type: 'checkbox' });
        box.checked = true;
        box.addEventListener('change', () => {
          formState.channels = CHANNELS.filter((c) => channelBoxes.get(c).checked);
          updatePreview();
        });
        channelBoxes.set(ch, box);
        return el('label', { class: 'check kn-pill-check' }, box, el('span', { text: ch }));
      }));

    const distBoxes = new Map();
    const distRow = el('div', { class: 'kn-check-group', role: 'group', 'aria-label': 'Distributions' },
      ...DISTRIBUTIONS.map((d) => {
        const box = el('input', { type: 'checkbox' });
        box.checked = true;
        box.addEventListener('change', () => {
          formState.distributions = DISTRIBUTIONS.filter((k) => distBoxes.get(k).checked);
          updatePreview();
        });
        distBoxes.set(d, box);
        return el('label', { class: 'check kn-pill-check' }, box, el('span', { text: d }));
      }));

    const dismissibleBox = el('input', { type: 'checkbox' });
    dismissibleBox.checked = true;
    dismissibleBox.addEventListener('change', () => { formState.dismissible = Boolean(dismissibleBox.checked); updatePreview(); });

    const notifyBox = el('input', { type: 'checkbox' });
    notifyBox.checked = false;
    notifyBox.addEventListener('change', () => { formState.notify = Boolean(notifyBox.checked); updatePreview(); });

    const formErr = el('p', { class: 'kn-form-error', role: 'alert', 'aria-live': 'polite' });
    const submitBtn = el('button', { type: 'submit', text: 'Publish notice' });
    const resetBtn = el('button', { type: 'button', class: 'secondary', text: 'Clear form' });

    const syncSeverityButtons = () => {
      for (const [val, btn] of sevButtons) {
        btn.setAttribute('aria-pressed', String(formState.severity === val));
      }
    };

    const updatePreview = () => {
      titleCount.textContent = `${codeLen(formState.title)} / ${TITLE_MAX}`;
      bodyCount.textContent = `${codeLen(formState.body)} / ${BODY_MAX}`;
      const sev = formState.severity;
      previewBox.className = `kn-preview ${sev}`;
      const headline = formState.title.trim() || 'Notice headline preview';
      const detail = formState.body.trim();
      const labelText = formState.actionLabel.trim();
      const urlText = formState.actionUrl.trim();
      const validUrl = Boolean(safeHttps(urlText));
      const ctaInvalid = (Boolean(labelText) && !validUrl) || (Boolean(urlText) && (!validUrl || !labelText));
      const ctaText = labelText || (urlText ? 'Action label needed' : '');

      previewBox.replaceChildren(...[
        el('span', { class: `badge kn-sev-${sev}`, text: sev.toUpperCase() }),
        el('div', { class: 'kn-preview-copy' },
          el('strong', { text: headline }),
          detail ? el('p', { text: detail }) : null),
        ctaText ? el('span', { class: `kn-preview-cta${ctaInvalid ? ' invalid' : ''}`, text: ctaText }) : null,
        formState.dismissible ? el('span', { class: 'kn-preview-close', 'aria-hidden': 'true', text: '×' }) : null,
      ].filter(Boolean));

      const parts = [
        `Channels: ${formState.channels.length ? formState.channels.join(', ') : 'none'}`,
        `Builds: ${formState.distributions.length ? formState.distributions.join(', ') : 'none'}`,
        formState.dismissible ? 'Dismissible' : 'Pinned (not dismissible)',
        formState.notify ? 'Notify on' : 'Banner only',
      ];
      if (formState.minVersion.trim() || formState.maxVersion.trim()) {
        parts.push(`Versions: ${formState.minVersion.trim() || '*'} to ${formState.maxVersion.trim() || '*'}`);
      }
      if (formState.startsAt) {
        const sIso = fromLocalInput(formState.startsAt);
        if (sIso) parts.push(`Starts ${fmtWhen(sIso)}`);
      }
      if (formState.expiresAt) {
        const eIso = fromLocalInput(formState.expiresAt);
        if (eIso) parts.push(`Expires ${fmtWhen(eIso)}`);
      } else {
        parts.push('No expiry');
      }
      previewMeta.textContent = parts.join(' · ');
    };

    const syncEditorInputs = () => {
      const isEdit = Boolean(editingId);
      editorHeading.textContent = isEdit ? `Edit notice: ${editingId}` : 'New announcement';
      cancelEditBtn.hidden = !isEdit;
      submitBtn.textContent = savingNotice ? 'Saving...' : isEdit ? 'Save changes' : 'Publish notice';
      submitBtn.disabled = !state.configured || savingNotice;
      idInput.disabled = isEdit;
      idNote.textContent = isEdit
        ? 'ID is locked while editing an existing notice.'
        : '2 to 64 lowercase letters, digits, ".", "_", or "-".';

      syncSeverityButtons();
      titleInput.value = formState.title;
      idInput.value = formState.id;
      bodyInput.value = formState.body;
      actionLabelInput.value = formState.actionLabel;
      actionUrlInput.value = formState.actionUrl;
      minVerInput.value = formState.minVersion;
      maxVerInput.value = formState.maxVersion;
      startsInput.value = formState.startsAt;
      expiresInput.value = formState.expiresAt;
      for (const ch of CHANNELS) channelBoxes.get(ch).checked = formState.channels.includes(ch);
      for (const d of DISTRIBUTIONS) distBoxes.get(d).checked = formState.distributions.includes(d);
      dismissibleBox.checked = Boolean(formState.dismissible);
      notifyBox.checked = Boolean(formState.notify);
      formErr.textContent = '';
      updatePreview();
    };

    const resetEditor = () => {
      editingId = '';
      idManual = false;
      formState = draft();
      syncEditorInputs();
    };

    cancelEditBtn.addEventListener('click', resetEditor);
    resetBtn.addEventListener('click', resetEditor);

    titleInput.addEventListener('input', () => {
      formState.title = titleInput.value;
      if (!editingId && !idManual) {
        const slug = slugify(formState.title);
        formState.id = slug;
        idInput.value = slug;
      }
      formErr.textContent = '';
      updatePreview();
    });
    idInput.addEventListener('input', () => {
      idManual = true;
      formState.id = idInput.value;
      formErr.textContent = '';
    });
    bodyInput.addEventListener('input', () => { formState.body = bodyInput.value; formErr.textContent = ''; updatePreview(); });
    actionLabelInput.addEventListener('input', () => { formState.actionLabel = actionLabelInput.value; formErr.textContent = ''; updatePreview(); });
    actionUrlInput.addEventListener('input', () => { formState.actionUrl = actionUrlInput.value; formErr.textContent = ''; updatePreview(); });
    minVerInput.addEventListener('input', () => { formState.minVersion = minVerInput.value; formErr.textContent = ''; updatePreview(); });
    maxVerInput.addEventListener('input', () => { formState.maxVersion = maxVerInput.value; formErr.textContent = ''; updatePreview(); });
    startsInput.addEventListener('input', () => { formState.startsAt = startsInput.value; formErr.textContent = ''; updatePreview(); });
    startsClearBtn.addEventListener('click', () => { formState.startsAt = ''; startsInput.value = ''; formErr.textContent = ''; updatePreview(); });
    expiresInput.addEventListener('input', () => { formState.expiresAt = expiresInput.value; formErr.textContent = ''; updatePreview(); });

    const expiryPresets = el('div', { class: 'kn-presets', role: 'group', 'aria-label': 'Expiry presets' },
      el('button', { type: 'button', class: 'quiet kn-chip-btn', text: 'No expiry' }),
      ...[
        [3600e3, '+1h'],
        [6 * 3600e3, '+6h'],
        [24 * 3600e3, '+24h'],
        [3 * 86400e3, '+3d'],
        [7 * 86400e3, '+7d'],
      ].map(([delta, label]) => {
        const b = el('button', { type: 'button', class: 'quiet kn-chip-btn', text: label });
        b.addEventListener('click', () => {
          const startIso = fromLocalInput(formState.startsAt);
          const baseMs = startIso ? Math.max(Date.now(), Date.parse(startIso)) : Date.now();
          formState.expiresAt = toLocalInput(new Date(baseMs + delta).toISOString());
          expiresInput.value = formState.expiresAt;
          formErr.textContent = '';
          updatePreview();
        });
        return b;
      }));
    expiryPresets.children[0].addEventListener('click', () => {
      formState.expiresAt = '';
      expiresInput.value = '';
      formErr.textContent = '';
      updatePreview();
    });

    const noticeForm = el('form', { class: 'kn-form' },
      el('div', { class: 'kn-preview-wrap' },
        el('div', { class: 'kn-preview-head' }, el('span', { class: 'eyebrow', text: 'Live strip preview' }), previewMeta),
        previewBox),
      el('div', { class: 'kn-form-row' },
        el('div', { class: 'kn-field' }, el('span', { class: 'kn-label', text: 'Severity' }), sevGroup),
        el('label', { class: 'kn-field kn-grow' },
          el('span', { class: 'kn-label-row' }, el('span', { text: 'ID slug' }), idNote),
          idInput)),
      el('label', { class: 'kn-field' },
        el('span', { class: 'kn-label-row' }, el('span', { text: 'Headline' }), titleCount),
        titleInput),
      el('label', { class: 'kn-field' },
        el('span', { class: 'kn-label-row' }, el('span', { text: 'Detail (optional)' }), bodyCount),
        bodyInput),
      el('div', { class: 'kn-form-grid' },
        el('label', {}, 'Action label (optional)', actionLabelInput),
        el('label', {}, 'Action URL (https:// only)', actionUrlInput)),
      el('div', { class: 'kn-form-grid' },
        el('div', { class: 'kn-field' }, el('span', { class: 'kn-label', text: 'Channels' }), channelRow),
        el('div', { class: 'kn-field' }, el('span', { class: 'kn-label', text: 'Distributions' }), distRow)),
      el('div', { class: 'kn-form-grid' },
        el('label', {}, 'Min version (optional)', minVerInput),
        el('label', {}, 'Max version (optional)', maxVerInput)),
      el('div', { class: 'kn-form-grid' },
        el('div', { class: 'kn-field' },
          el('span', { class: 'kn-label-row' }, el('span', { text: 'Starts at (optional)' }), startsClearBtn),
          startsInput),
        el('div', { class: 'kn-field' },
          el('span', { class: 'kn-label', text: 'Expires at (optional)' }),
          expiresInput,
          expiryPresets)),
      el('div', { class: 'kn-toggles' },
        el('label', { class: 'check' }, dismissibleBox, el('span', { text: 'Dismissible by user' })),
        el('label', { class: 'check' }, notifyBox, el('span', { text: 'Trigger desktop/tray notification' }))),
      formErr,
      el('div', { class: 'kn-card-actions' }, submitBtn, resetBtn));

    noticeForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!state.configured || savingNotice) return;

      const id = (editingId || formState.id).trim();
      const title = formState.title.trim();
      const body = formState.body.trim();
      const actionLabel = formState.actionLabel.trim();
      const actionUrl = formState.actionUrl.trim();
      const minVersion = formState.minVersion.trim();
      const maxVersion = formState.maxVersion.trim();

      if (!ID_RE.test(id)) {
        formErr.textContent = 'ID must be 2 to 64 lowercase letters, digits, ".", "_", or "-", starting with a letter or digit.';
        idInput.focus?.();
        return;
      }
      if (!title || codeLen(title) > TITLE_MAX) {
        formErr.textContent = `Headline is required and must be at most ${TITLE_MAX} characters.`;
        titleInput.focus?.();
        return;
      }
      if (codeLen(body) > BODY_MAX) {
        formErr.textContent = `Body must be at most ${BODY_MAX} characters.`;
        bodyInput.focus?.();
        return;
      }
      if (codeLen(actionLabel) > ACTION_LABEL_MAX) {
        formErr.textContent = `Action label must be at most ${ACTION_LABEL_MAX} characters.`;
        actionLabelInput.focus?.();
        return;
      }
      if (actionUrl && !safeHttps(actionUrl)) {
        formErr.textContent = 'Action URL must be a valid public https:// URL.';
        actionUrlInput.focus?.();
        return;
      }
      if (actionLabel && !actionUrl) {
        formErr.textContent = 'Provide an https:// Action URL when setting an Action label.';
        actionUrlInput.focus?.();
        return;
      }
      if (actionUrl && !actionLabel) {
        formErr.textContent = 'Provide an Action label when setting an Action URL.';
        actionLabelInput.focus?.();
        return;
      }
      if (!formState.channels.length) {
        formErr.textContent = 'Select at least one channel.';
        return;
      }
      if (!formState.distributions.length) {
        formErr.textContent = 'Select at least one distribution.';
        return;
      }
      if (minVersion && !VERSION_RE.test(minVersion)) {
        formErr.textContent = 'Min version must look like 0.2.0-dev.32.32.';
        minVerInput.focus?.();
        return;
      }
      if (maxVersion && !VERSION_RE.test(maxVersion)) {
        formErr.textContent = 'Max version must look like 0.2.0-dev.32.32.';
        maxVerInput.focus?.();
        return;
      }
      if (minVersion && maxVersion && compareVersions(minVersion, maxVersion) > 0) {
        formErr.textContent = 'Max version must be greater than or equal to Min version.';
        maxVerInput.focus?.();
        return;
      }
      const startsAt = fromLocalInput(formState.startsAt);
      if (startsAt === undefined) {
        formErr.textContent = 'Starts at is not a valid date/time.';
        startsInput.focus?.();
        return;
      }
      const expiresAt = fromLocalInput(formState.expiresAt);
      if (expiresAt === undefined) {
        formErr.textContent = 'Expires at is not a valid date/time.';
        expiresInput.focus?.();
        return;
      }
      if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
        formErr.textContent = 'Expiry time must be after start time.';
        expiresInput.focus?.();
        return;
      }

      const payload = {
        id,
        severity: formState.severity,
        title,
        body: body || null,
        actionLabel: actionLabel || null,
        actionUrl: actionUrl ? safeHttps(actionUrl) : null,
        channels: [...formState.channels],
        distributions: [...formState.distributions],
        minVersion: minVersion || null,
        maxVersion: maxVersion || null,
        dismissible: Boolean(formState.dismissible),
        notify: Boolean(formState.notify),
        startsAt,
        expiresAt,
      };

      savingNotice = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
      formErr.textContent = '';
      try {
        const res = await api('/api/kiln-status/announcement', { method: 'POST', body: payload, csrf: ctx.csrf });
        if (loadId !== generation) return;
        state = { ...state, exists: true, feed: res.feed };
        ctx.onCount?.(countActive(state.feed));
        ctx.toast(res.created ? `Published "${res.announcement.id}".` : `Updated "${res.announcement.id}".`);
        resetEditor();
        renderTop();
        renderList();
      } catch (e) {
        if (loadId === generation) {
          formErr.textContent = e.message;
          ctx.toast(e.message, true);
        }
      } finally {
        savingNotice = false;
        if (loadId === generation) {
          submitBtn.disabled = !state.configured;
          submitBtn.textContent = editingId ? 'Save changes' : 'Publish notice';
        }
      }
    });

    const editorCard = el('section', { class: 'card' },
      el('div', { class: 'card-head' },
        el('div', {}, editorHeading, editorSub),
        cancelEditBtn),
      noticeForm);

    // ---- Announcements list card ---------------------------------------------------------------------------------
    const startEdit = (item) => {
      editingId = item.id;
      idManual = true;
      formState = {
        id: item.id || '',
        severity: ['info', 'warning', 'critical'].includes(item.severity) ? item.severity : 'info',
        title: item.title || '',
        body: item.body || '',
        actionLabel: item.actionLabel || '',
        actionUrl: item.actionUrl || '',
        channels: Array.isArray(item.channels) && item.channels.length ? [...item.channels] : [...CHANNELS],
        distributions: Array.isArray(item.distributions) && item.distributions.length ? [...item.distributions] : [...DISTRIBUTIONS],
        minVersion: item.minVersion || '',
        maxVersion: item.maxVersion || '',
        dismissible: item.dismissible !== false,
        notify: item.notify === true,
        startsAt: toLocalInput(item.startsAt),
        expiresAt: toLocalInput(item.expiresAt),
      };
      syncEditorInputs();
      titleInput.focus?.();
    };

    const expireNow = async (item) => {
      if (!state.configured || busyId) return;
      busyId = item.id;
      renderList();
      try {
        const nowMs = Date.now();
        const startMs = item.startsAt ? Date.parse(item.startsAt) : null;
        const cleanLabel = typeof item.actionLabel === 'string' ? item.actionLabel.trim() : '';
        const pairedUrl = cleanLabel && safeHttps(item.actionUrl) ? safeHttps(item.actionUrl) : null;
        const payload = {
          id: item.id,
          severity: item.severity,
          title: item.title,
          body: item.body ?? null,
          actionLabel: pairedUrl ? cleanLabel : null,
          actionUrl: pairedUrl,
          channels: Array.isArray(item.channels) && item.channels.length ? item.channels : [...CHANNELS],
          distributions: Array.isArray(item.distributions) && item.distributions.length ? item.distributions : [...DISTRIBUTIONS],
          minVersion: item.minVersion ?? null,
          maxVersion: item.maxVersion ?? null,
          dismissible: item.dismissible !== false,
          notify: item.notify === true,
          // If the announcement was scheduled for the future, clear startsAt so expiresAt > startsAt stays valid.
          startsAt: startMs !== null && Number.isFinite(startMs) && startMs >= nowMs ? null : (item.startsAt ?? null),
          expiresAt: new Date(nowMs).toISOString().replace(/\.000Z$/, 'Z'),
        };
        const res = await api('/api/kiln-status/announcement', { method: 'POST', body: payload, csrf: ctx.csrf });
        if (loadId !== generation) return;
        state = { ...state, exists: true, feed: res.feed };
        ctx.onCount?.(countActive(state.feed));
        ctx.toast(`Expired "${item.id}".`);
        if (editingId === item.id) startEdit(res.announcement);
        renderTop();
      } catch (e) {
        if (loadId === generation) ctx.toast(e.message, true);
      } finally {
        busyId = '';
        if (loadId === generation) renderList();
      }
    };

    const deleteItem = async (item) => {
      if (!state.configured || busyId) return;
      const ok = await confirmDialog({
        title: `Delete "${item.id}"?`,
        text: `This removes "${item.title}" from /kiln/status/feed.json immediately.`,
        confirmLabel: 'Delete notice',
        danger: true,
      });
      if (!ok || loadId !== generation) return;
      busyId = item.id;
      renderList();
      try {
        const res = await api('/api/kiln-status/announcement/delete', { method: 'POST', body: { id: item.id }, csrf: ctx.csrf });
        if (loadId !== generation) return;
        state = { ...state, exists: true, feed: res.feed };
        ctx.onCount?.(countActive(state.feed));
        ctx.toast(`Deleted "${item.id}".`);
        if (editingId === item.id) resetEditor();
        renderTop();
      } catch (e) {
        if (loadId === generation) ctx.toast(e.message, true);
      } finally {
        busyId = '';
        if (loadId === generation) renderList();
      }
    };

    const renderList = () => {
      const items = Array.isArray(state.feed?.announcements) ? state.feed.announcements : [];
      const nowMs = Date.now();
      const counts = { all: items.length, active: 0, scheduled: 0, expired: 0 };
      const tagged = items.map((item) => {
        const life = statusOf(item, nowMs);
        counts[life]++;
        return { item, life };
      });
      const shown = filter === 'all' ? tagged : tagged.filter((entry) => entry.life === filter);

      const seg = el('div', { class: 'seg kn-seg', role: 'group', 'aria-label': 'Filter notices' },
        ...FILTERS.map(([key, label]) => {
          const btn = el('button', { type: 'button', 'aria-pressed': String(filter === key) },
            label, ' ', el('span', { class: 'n', text: String(counts[key]) }));
          btn.addEventListener('click', () => { filter = key; renderList(); });
          return btn;
        }));

      const cards = shown.map(({ item, life }) => {
        const lifeBadgeCls = life === 'active' ? 'published' : life === 'scheduled' ? 'reviewing' : 'removed';
        const lifeLabel = life[0].toUpperCase() + life.slice(1);
        const sev = ['info', 'warning', 'critical'].includes(item.severity) ? item.severity : 'info';
        const href = safeHttps(item.actionUrl);
        const isBusy = busyId === item.id;

        const editBtn = el('button', { type: 'button', class: 'secondary kn-btn-xs', text: 'Edit', disabled: isBusy });
        editBtn.addEventListener('click', () => startEdit(item));

        const expireBtn = life !== 'expired'
          ? el('button', { type: 'button', class: 'secondary kn-btn-xs', text: 'Expire now', disabled: !state.configured || isBusy })
          : null;
        if (expireBtn) expireBtn.addEventListener('click', () => expireNow(item));

        const delBtn = el('button', { type: 'button', class: 'danger kn-btn-xs', text: 'Delete', disabled: !state.configured || isBusy });
        delBtn.addEventListener('click', () => deleteItem(item));

        const chips = [
          `Channels: ${(item.channels || []).join(', ') || 'all'}`,
          `Builds: ${(item.distributions || []).join(', ') || 'all'}`,
          item.dismissible === false ? 'Pinned' : 'Dismissible',
          item.notify ? 'Notify' : null,
          item.minVersion || item.maxVersion ? `Version ${item.minVersion || '*'}..${item.maxVersion || '*'}` : null,
          item.startsAt ? `Starts ${fmtWhen(item.startsAt)}` : null,
          item.expiresAt ? `Expires ${fmtWhen(item.expiresAt)}` : 'No expiry',
        ].filter(Boolean);

        return el('li', { class: `cr-item kn-item kn-sev-${sev}${life === 'expired' ? ' is-expired' : ''}` },
          el('div', { class: 'cr-top' },
            el('div', {},
              el('div', { class: 'kn-item-badges' },
                el('span', { class: `badge ${lifeBadgeCls}`, text: lifeLabel }),
                el('span', { class: `badge kn-sev-${sev}`, text: sev.toUpperCase() }),
                el('code', { class: 'kn-item-id', text: item.id })),
              el('h3', { class: 'kn-item-title', text: item.title }),
              item.body ? el('p', { class: 'kn-item-body', text: item.body }) : null,
              href && item.actionLabel
                ? el('p', { class: 'kn-item-cta' },
                    el('a', { href, target: '_blank', rel: 'noopener noreferrer', text: item.actionLabel }))
                : item.actionLabel || item.actionUrl
                  ? el('p', { class: 'kn-item-cta dim', text: `${[item.actionLabel, item.actionUrl].filter(Boolean).join(': ')} (incomplete CTA: hidden in launcher)` })
                  : null,
              el('p', { class: 'kn-item-meta', text: chips.join(' · ') })),
            el('div', { class: 'actions' }, editBtn, expireBtn, delBtn)));
      });

      listHost.replaceChildren(
        el('section', { class: 'card' },
          el('div', { class: 'card-head' },
            el('div', {},
              el('h2', { text: 'Announcements' }),
              el('p', { class: 'sub', text: 'Active, scheduled, and expired notices currently in feed.json.' })),
            seg),
          shown.length
            ? el('ul', { class: 'cr-list kn-list' }, ...cards)
            : el('p', { class: 'empty', text: items.length ? `No ${filter} announcements.` : 'No announcements published yet.' })));
    };

    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      try {
        const fresh = await api('/api/kiln-status');
        if (loadId !== generation) return;
        state = fresh;
        ctx.onCount?.(countActive(state.feed));
        renderTop();
        renderList();
        ctx.toast('Status feed refreshed.');
      } catch (e) {
        if (loadId === generation) ctx.toast(e.message, true);
      } finally {
        if (loadId === generation) refreshBtn.disabled = false;
      }
    });

    overviewGrid.append(latestHost, pollHost);
    host.replaceChildren(
      header,
      statusLine,
      el('div', { class: 'kn-shell' }, overviewGrid, editorCard, listHost));
    renderTop();
    syncEditorInputs();
    renderList();
  }

  globalThis.HQNotices = { view, hide, count };
})();
