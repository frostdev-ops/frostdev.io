import {
  animateDetailsToggle,
  animateSwitch,
  bindGlimmer,
  bindSlidingTabs,
  prefersReducedMotion,
  sparks,
} from './kiln-motion';
import type {
  ReleaseBlock,
  ReleaseDetail,
  ReleaseListItem,
  ReleaseSection,
  ReleaseSeriesBundle,
} from '../../lib/kilnReleaseNotes';

const seriesCache = new Map<string, Promise<ReleaseSeriesBundle>>();

function loadSeries(seriesId: string): Promise<ReleaseSeriesBundle> {
  let pending = seriesCache.get(seriesId);
  if (!pending) {
    pending = fetch(`/kiln/announcements/archive/${encodeURIComponent(seriesId)}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ReleaseSeriesBundle>;
      })
      .catch((err) => {
        seriesCache.delete(seriesId);
        throw err;
      });
    seriesCache.set(seriesId, pending);
  }
  return pending;
}

/** Safe DOM builder for inline Markdown (`code`, [label](href), **bold**, *italic*) — never parses raw HTML. */
function appendInline(parent: Node, text: string): void {
  const tokenRe = /`([^`]+)`|\[([^\]]+)\]\(((?:\/|#|https:\/\/)[^)\s]+)\)|\*\*([^*]+)\*\*|(?<=^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g;
  let last = 0;
  for (const match of text.matchAll(tokenRe)) {
    const idx = match.index ?? 0;
    if (idx > last) parent.appendChild(document.createTextNode(text.slice(last, idx)));
    if (match[1] !== undefined) {
      const code = document.createElement('code');
      code.textContent = match[1];
      parent.appendChild(code);
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const a = document.createElement('a');
      a.href = match[3];
      a.textContent = match[2];
      if (match[3].startsWith('https://')) a.rel = 'noopener noreferrer';
      parent.appendChild(a);
    } else if (match[4] !== undefined) {
      const strong = document.createElement('strong');
      appendInline(strong, match[4]);
      parent.appendChild(strong);
    } else if (match[5] !== undefined) {
      const em = document.createElement('em');
      em.textContent = match[5];
      parent.appendChild(em);
    }
    last = idx + match[0].length;
  }
  if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}

function createTagNode(tag: { label: string; href?: string }): HTMLElement {
  if (tag.href && tag.href.startsWith('https://')) {
    const a = document.createElement('a');
    a.className = 'ann-tag';
    a.href = tag.href;
    a.rel = 'noopener noreferrer';
    a.textContent = tag.label;
    return a;
  }
  const span = document.createElement('span');
  span.className = 'ann-tag';
  span.textContent = tag.label;
  return span;
}

function buildSublist(children: ReleaseListItem[]): HTMLUListElement {
  const ul = document.createElement('ul');
  ul.className = 'ann-sublist';
  for (const child of children) {
    const li = document.createElement('li');
    if (child.lead) {
      const strong = document.createElement('strong');
      appendInline(strong, child.lead);
      li.appendChild(strong);
      if (child.body) li.appendChild(document.createTextNode('. '));
    }
    if (child.body) appendInline(li, child.body);
    ul.appendChild(li);
  }
  return ul;
}

function buildBlock(block: ReleaseBlock, numbered: boolean, counter: { n: number }): HTMLElement {
  if (block.type === 'paragraph') {
    const p = document.createElement('p');
    p.className = 'ann-section-lead';
    appendInline(p, block.text);
    return p;
  }
  if (block.type === 'subheading') {
    const h4 = document.createElement('h4');
    h4.className = 'ann-subhead';
    appendInline(h4, block.text);
    return h4;
  }
  if (block.type === 'code') {
    const pre = document.createElement('pre');
    pre.className = 'ann-code';
    const code = document.createElement('code');
    code.textContent = block.code;
    pre.appendChild(code);
    return pre;
  }
  if (numbered) {
    const ol = document.createElement('ol');
    ol.className = 'ann-changes ann-changes-compact';
    for (const item of block.items) {
      counter.n += 1;
      const li = document.createElement('li');
      li.className = 'ann-change';
      const num = document.createElement('span');
      num.className = 'ann-num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = String(counter.n).padStart(2, '0');
      const wrap = document.createElement('div');
      wrap.className = 'ann-change-body';
      if (item.lead) {
        const head = document.createElement('div');
        head.className = 'ann-change-head';
        const h4 = document.createElement('h4');
        appendInline(h4, item.lead);
        head.appendChild(h4);
        if (item.tags) for (const tag of item.tags) head.appendChild(createTagNode(tag));
        wrap.appendChild(head);
      }
      if (item.body) {
        const p = document.createElement('p');
        appendInline(p, item.body);
        wrap.appendChild(p);
      }
      if (item.children?.length) wrap.appendChild(buildSublist(item.children));
      li.append(num, wrap);
      ol.appendChild(li);
    }
    return ol;
  }
  const list = document.createElement('div');
  list.className = 'ann-tips';
  for (const item of block.items) {
    const tip = document.createElement('div');
    tip.className = 'ann-tip';
    if (item.lead) {
      const head = document.createElement('div');
      head.className = 'ann-tip-head';
      const title = document.createElement('span');
      title.className = 'ann-tip-title';
      appendInline(title, item.lead);
      head.appendChild(title);
      if (item.tags) for (const tag of item.tags) head.appendChild(createTagNode(tag));
      tip.appendChild(head);
    }
    if (item.body) {
      const p = document.createElement('p');
      appendInline(p, item.body);
      tip.appendChild(p);
    }
    if (item.children?.length) tip.appendChild(buildSublist(item.children));
    list.appendChild(tip);
  }
  return list;
}

function buildSection(section: ReleaseSection): HTMLElement {
  const sec = document.createElement('section');
  const isCallout = section.kind === 'pending' || section.kind === 'known';
  sec.className = section.kind === 'pending' ? 'ann-timing ann-timing-inline' : 'ann-section ann-section-inline';
  const h3 = document.createElement('h3');
  h3.textContent = section.title;
  sec.appendChild(h3);
  const numbered = !isCallout && (section.kind === 'players' || section.kind === 'servers' || section.kind === 'fixed');
  const counter = { n: 0 };
  for (const block of section.blocks) {
    sec.appendChild(buildBlock(block, numbered, counter));
  }
  return sec;
}

function renderReleaseDetailInto(container: HTMLElement, detail: ReleaseDetail): void {
  const frag = document.createDocumentFragment();
  if (detail.lead.length > 0) {
    const intro = document.createElement('div');
    intro.className = 'ann-intro ann-intro-inline';
    for (const para of detail.lead) {
      const p = document.createElement('p');
      appendInline(p, para);
      intro.appendChild(p);
    }
    frag.appendChild(intro);
  }
  if (detail.apiVersion) {
    const compat = document.createElement('div');
    compat.className = 'ann-compat';
    const badge = document.createElement('span');
    badge.className = 'ann-compat-badge';
    badge.textContent = `Mod API ${detail.apiVersion}${detail.apiUnchanged ? ' · unchanged' : ''}`;
    const p = document.createElement('p');
    p.textContent = detail.apiUnchanged
      ? `Mod API ${detail.apiVersion} is unchanged in Kiln ${detail.short}.`
      : `Kiln ${detail.short} ships Mod API ${detail.apiVersion}.`;
    compat.append(badge, p);
    frag.appendChild(compat);
  }
  for (const section of detail.sections) {
    frag.appendChild(buildSection(section));
  }
  const foot = document.createElement('div');
  foot.className = 'ann-inline-foot';
  const permalink = document.createElement('a');
  permalink.href = `/kiln/announcements/${detail.id}`;
  permalink.textContent = `Open full Kiln ${detail.short} page →`;
  const roadmapLink = document.createElement('a');
  roadmapLink.href = `/kiln/roadmap#${detail.id}`;
  roadmapLink.textContent = 'On the roadmap';
  const gh = document.createElement('a');
  gh.href = detail.githubUrl;
  gh.rel = 'noopener noreferrer';
  gh.textContent = 'GitHub release ↗';
  foot.append(permalink, roadmapLink, gh);
  frag.appendChild(foot);

  container.replaceChildren(frag);
  container.dataset.hydrated = 'true';
}

function bindCopyButtons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLButtonElement>('[data-copy-link]').forEach((btn) => {
    let timer: number | undefined;
    btn.addEventListener('click', async () => {
      const url = btn.dataset.copyLink;
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        return;
      }
      const label = btn.querySelector('span');
      if (label) label.textContent = 'Copied';
      btn.dataset.copied = 'true';
      sparks(btn);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (label) label.textContent = 'Copy link';
        delete btn.dataset.copied;
      }, 1800);
    });
  });
}

export function initReleaseNotesPage(): void {
  bindCopyButtons();

  const historyRoot = document.querySelector<HTMLElement>('[data-rn-history]');
  if (!historyRoot) return;

  const searchInput = historyRoot.querySelector<HTMLInputElement>('[data-rn-search]');
  const seriesButtons = Array.from(historyRoot.querySelectorAll<HTMLButtonElement>('[data-rn-series]'));
  const majorToggle = historyRoot.querySelector<HTMLInputElement>('[data-rn-major]');
  const countEl = historyRoot.querySelector<HTMLElement>('[data-rn-count]');
  const clearBtn = historyRoot.querySelector<HTMLButtonElement>('[data-rn-clear]');
  const emptyEl = historyRoot.querySelector<HTMLElement>('[data-rn-empty]');
  const emptyClearBtn = historyRoot.querySelector<HTMLButtonElement>('[data-rn-empty-clear]');
  const seriesGroups = Array.from(historyRoot.querySelectorAll<HTMLElement>('[data-rn-group]'));
  const cards = Array.from(historyRoot.querySelectorAll<HTMLDetailsElement>('details[data-rn-card]'));

  // Smooth WAAPI toggle + lazy hydration for archive series cards.
  const hydrateCard = async (details: HTMLDetailsElement) => {
    const body = details.querySelector<HTMLElement>('[data-rn-body]');
    if (!body || body.dataset.hydrated === 'true' || body.dataset.loading === 'true') return;
    const seriesId = details.dataset.series;
    const releaseId = details.dataset.releaseId;
    if (!seriesId || !releaseId) return;
    body.dataset.loading = 'true';
    try {
      const bundle = await loadSeries(seriesId);
      const detail = bundle.releases[releaseId];
      if (detail) {
        renderReleaseDetailInto(body, detail);
        bindGlimmer(body);
        if (details.open && !prefersReducedMotion()) {
          body.animate(
            [
              { opacity: 0, transform: 'translateY(-6px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 210, easing: 'cubic-bezier(.2, .78, .2, 1)' },
          );
        }
      }
    } catch {
      const fallback = document.createElement('p');
      fallback.className = 'ann-load-error';
      fallback.textContent = 'Could not load the inline notes right now. ';
      const link = document.createElement('a');
      link.href = `/kiln/announcements/${releaseId}`;
      link.textContent = 'Open the dedicated release page instead →';
      fallback.appendChild(link);
      body.replaceChildren(fallback);
    } finally {
      delete body.dataset.loading;
    }
  };

  const seriesBar = historyRoot.querySelector<HTMLElement>('.ann-series-pills');
  const seriesTabsHandle = bindSlidingTabs(seriesBar, '[aria-pressed="true"]');

  for (const details of cards) {
    animateDetailsToggle(details, '[data-rn-body]');
    const summary = details.querySelector<HTMLElement>(':scope > summary');
    const warmSeries = () => {
      const body = details.querySelector<HTMLElement>('[data-rn-body]');
      const seriesId = details.dataset.series;
      if (seriesId && body && body.dataset.hydrated !== 'true') {
        void loadSeries(seriesId).catch(() => {});
      }
    };
    summary?.addEventListener('pointerenter', warmSeries, { once: true, passive: true });
    summary?.addEventListener('focus', warmSeries, { once: true, passive: true });
    details.addEventListener('toggle', () => {
      if (details.open) void hydrateCard(details);
    });
  }

  let activeSeries = 'all';
  let majorOnly = false;
  let query = '';
  let lastSeriesIdx = 0;

  const applyFilters = (animateDirection: -1 | 0 | 1 | null = null) => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    const visibleCards: HTMLElement[] = [];

    for (const card of cards) {
      const seriesOk = activeSeries === 'all' || card.dataset.series === activeSeries;
      const majorOk = !majorOnly || card.dataset.patch !== 'true';
      const haystack = card.dataset.search || '';
      const queryOk = terms.length === 0 || terms.every((t) => haystack.includes(t));
      const match = seriesOk && majorOk && queryOk;
      card.hidden = !match;
      if (match) {
        shown += 1;
        visibleCards.push(card);
      }
    }

    for (const group of seriesGroups) {
      const groupCards = Array.from(group.querySelectorAll<HTMLElement>('details[data-rn-card]'));
      const visibleInGroup = groupCards.filter((c) => !c.hidden).length;
      group.hidden = visibleInGroup === 0;
      const badge = group.querySelector<HTMLElement>('[data-rn-group-count]');
      if (badge) badge.textContent = `${visibleInGroup} ${visibleInGroup === 1 ? 'release' : 'releases'}`;
    }

    const filtered = activeSeries !== 'all' || majorOnly || terms.length > 0;
    if (countEl) {
      countEl.textContent = filtered
        ? `Showing ${shown} of ${cards.length} earlier releases`
        : `${cards.length} earlier releases`;
    }
    if (clearBtn) clearBtn.hidden = !filtered;
    if (emptyEl) emptyEl.hidden = shown > 0;

    if (animateDirection !== null && visibleCards.length > 0) {
      animateSwitch(visibleCards.slice(0, 8), animateDirection, { duration: 185, stagger: 12, distance: 14, maxStaggerIndex: 8 });
    }
  };

  seriesButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const nextSeries = btn.dataset.rnSeries || 'all';
      if (nextSeries === activeSeries) return;
      const dir: -1 | 1 = idx >= lastSeriesIdx ? 1 : -1;
      lastSeriesIdx = idx;
      activeSeries = nextSeries;
      for (const b of seriesButtons) b.setAttribute('aria-pressed', String(b === btn));
      applyFilters(dir);
    });
  });

  // Also wire right-rail quick series jump buttons so clicking them filters & scrolls cleanly.
  document.querySelectorAll<HTMLAnchorElement>('[data-rn-jump-series]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.rnJumpSeries;
      if (!target) return;
      const matchingBtn = seriesButtons.find((b) => b.dataset.rnSeries === target);
      if (matchingBtn && activeSeries !== target) {
        activeSeries = target;
        for (const b of seriesButtons) b.setAttribute('aria-pressed', String(b === matchingBtn));
        applyFilters(0);
      }
    });
  });

  if (majorToggle) {
    majorToggle.addEventListener('change', () => {
      majorOnly = majorToggle.checked;
      applyFilters(0);
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      query = searchInput.value;
      applyFilters(null);
  seriesTabsHandle.sync(true);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      // Only focus if the docs palette isn't open.
      if (document.querySelector('[data-kp-open]')) return;
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    });
  }

  const resetAll = () => {
    activeSeries = 'all';
    majorOnly = false;
    query = '';
    if (searchInput) searchInput.value = '';
    if (majorToggle) majorToggle.checked = false;
    for (const b of seriesButtons) b.setAttribute('aria-pressed', String(b.dataset.rnSeries === 'all'));
    applyFilters(0);
  };
  clearBtn?.addEventListener('click', resetAll);
  emptyClearBtn?.addEventListener('click', resetAll);

  applyFilters(null);
  seriesTabsHandle.sync(true);

  // Deep-link hash support (#dev-32-37, #v0.2.0-dev.32.37, #0.2.0-dev.32.37).
  const openHashTarget = () => {
    const raw = window.location.hash.replace(/^#/, '').trim();
    if (!raw) return;
    const normalized = raw
      .replace(/^v/i, '')
      .replace(/^\d+\.\d+\.\d+-/, '')
      .replaceAll('.', '-');
    const el = document.getElementById(raw) || document.getElementById(normalized);
    if (!el) return;
    if (el instanceof HTMLDetailsElement && el.hasAttribute('data-rn-card')) {
      if (el.hidden) resetAll();
      el.open = true;
      void hydrateCard(el);
    }
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };
  openHashTarget();
  window.addEventListener('hashchange', openHashTarget);
}
