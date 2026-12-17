// Shared wiki-grade WAAPI motion library for Kiln pages (matches src/scripts/kiln/wiki-paths.ts).
// Strictly respects prefers-reduced-motion: creates ZERO Web Animations when reduced motion is enabled.

const EASE = 'cubic-bezier(.22, 1, .36, 1)';
const CLOSE_EASE = 'cubic-bezier(.4, 0, .2, 1)';
const reduceQuery = typeof window !== 'undefined' && typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : null;

const activeAnimations = new Set<Animation>();
const glimmerBound = new WeakSet<Element>();
const revealedContainers = new WeakSet<Element>();
const initializedRoots = new WeakSet<ParentNode>();
const slidingTabsBound = new WeakSet<HTMLElement>();

interface DetailsAnimState {
  anim: Animation | null;
  closing: boolean;
  prevOverflow: string;
}
const detailsStates = new WeakMap<HTMLDetailsElement, DetailsAnimState>();

let hoverPrefetchBound = false;
const prefetchedUrls = new Set<string>();
const MAX_PREFETCHES = 24;
const NO_PREFETCH_PREFIX = /^\/kiln\/(downloads|updates|status|api|ai|signin|relay|link|uploads)(\/|$)/;

export function prefersReducedMotion(): boolean {
  return Boolean(reduceQuery?.matches);
}

function track(animation: Animation): Animation {
  activeAnimations.add(animation);
  const clear = () => activeAnimations.delete(animation);
  animation.addEventListener('finish', clear, { once: true });
  animation.addEventListener('cancel', clear, { once: true });
  return animation;
}

if (reduceQuery) {
  reduceQuery.addEventListener('change', () => {
    if (!reduceQuery.matches) return;
    for (const animation of activeAnimations) animation.cancel();
    activeAnimations.clear();
  });
}

/**
 * True when the page arrived from an in-site navigation, View Transition, Speculation Rules prerender,
 * or back/forward navigation. In these cases we never re-animate above-the-fold hero content after paint
 * so page switches feel like one crisp, uninterrupted transition with zero double-blink.
 */
function isSmoothArrival(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const nav = typeof performance !== 'undefined'
    ? (performance.getEntriesByType?.('navigation')?.[0] as (PerformanceNavigationTiming & { activationStart?: number }) | undefined)
    : undefined;
  if ((document as Document & { prerendering?: boolean }).prerendering) return true;
  if (nav && typeof nav.activationStart === 'number' && nav.activationStart > 0) return true;
  if (nav?.type === 'back_forward') return true;
  try {
    if (document.referrer && new URL(document.referrer).origin === location.origin) return true;
  } catch {
    /* ignore malformed referrer */
  }
  return false;
}

/** Exact wiki WAAPI helper with smooth deceleration and fill: 'backwards'. */
export function move(el: Element | null, from: Keyframe, duration: number, delay = 0): Animation | null {
  if (!el || prefersReducedMotion() || typeof el.animate !== 'function') return null;
  return track(
    el.animate([from, { opacity: 1, transform: 'none' }], {
      duration,
      delay,
      fill: 'backwards',
      easing: EASE,
    }),
  );
}

/** Exact 6-spark ember drift from wiki-paths.ts (330ms, 15ms stagger). */
export function sparks(target: Element | null): void {
  if (!target || prefersReducedMotion() || typeof Element.prototype.animate !== 'function') return;
  const glow = document.createElement('i');
  glow.className = 'glimmer';
  glow.setAttribute('aria-hidden', 'true');
  target.append(glow);
  for (let i = 0; i < 6; i++) {
    const spark = glow.appendChild(document.createElement('i'));
    track(
      spark.animate(
        [
          { opacity: 0, transform: 'translate(0,0)' },
          { opacity: 1, offset: 0.28 },
          { opacity: 0, transform: `translate(${(i - 2.7) * 10}px, ${-24 - (i % 3) * 13}px) scale(.45)` },
        ],
        { duration: 330, delay: i * 15 },
      ),
    );
  }
  window.setTimeout(() => glow.remove(), 425);
}

export interface RevealOptions {
  duration?: number;
  stagger?: number;
  delay?: number;
  y?: number;
  x?: number;
  maxStaggerIndex?: number;
  immediate?: boolean;
}

/**
 * Staggered scroll entrance without ever hiding already-visible content after paint.
 * - On in-site navigations / prerender activations, above-the-fold content settles via the page View Transition alone.
 * - On cold direct visits, `immediate` groups do a subtle non-blinking glide (`opacity: 0.9 -> 1`), never `opacity: 0`.
 * - Non-immediate groups that are already in the viewport stay untouched; only below-the-fold sections animate on scroll.
 */
export function revealChildren(container: Element | null, selector: string, opts: RevealOptions = {}): void {
  if (!container || prefersReducedMotion() || revealedContainers.has(container)) return;
  const {
    duration = 230,
    stagger = 22,
    delay = 0,
    y = 12,
    x = 0,
    maxStaggerIndex = 10,
    immediate = false,
  } = opts;

  const animateItems = (startOpacity: number, travelY: number) => {
    if (revealedContainers.has(container) || prefersReducedMotion()) return;
    revealedContainers.add(container);
    const items = Array.from(container.querySelectorAll(selector));
    const transform = x && travelY ? `translate(${x}px, ${travelY}px)` : x ? `translateX(${x}px)` : `translateY(${travelY}px)`;
    items.forEach((el, i) => {
      move(el, { opacity: startOpacity, transform }, duration, delay + Math.min(i, maxStaggerIndex) * stagger);
    });
  };

  if (immediate) {
    if (isSmoothArrival()) {
      revealedContainers.add(container);
      return;
    }
    // Cold direct hit: subtle non-blinking settle so above-the-fold text never flashes invisible.
    animateItems(0.9, Math.min(y, 7));
    return;
  }

  if (typeof IntersectionObserver === 'undefined') {
    revealedContainers.add(container);
    return;
  }

  const rect = container.getBoundingClientRect();
  // Already visible on initial paint — do not flash it to opacity 0.
  if (rect.top < window.innerHeight * 0.96) {
    revealedContainers.add(container);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        animateItems(0, Math.min(y, 14));
      }
    },
    { rootMargin: '0px 0px -3% 0px', threshold: 0.01 },
  );
  observer.observe(container);
}

export interface SwitchOptions {
  duration?: number;
  stagger?: number;
  distance?: number;
  maxStaggerIndex?: number;
}

/**
 * Crisp directional staggered transition for tab/filter/view switches.
 * direction: -1 (left), 1 (right), or 0 (vertical settle).
 */
export function animateSwitch(
  elements: Iterable<Element> | ArrayLike<Element>,
  direction: -1 | 0 | 1 = 1,
  opts: SwitchOptions = {},
): void {
  if (prefersReducedMotion()) return;
  const { duration = 185, stagger = 14, distance = 16, maxStaggerIndex = 8 } = opts;
  const list = Array.from(elements);
  const transform = direction === 0 ? 'translateY(10px)' : `translateX(${direction * distance}px)`;
  list.forEach((el, i) => {
    if (typeof el.getAnimations === 'function') {
      el.getAnimations().forEach((animation) => animation.cancel());
    }
    move(el, { opacity: 0, transform }, duration, Math.min(i, maxStaggerIndex) * stagger);
  });
}

/**
 * Smooth WAAPI height + opacity + slide for BOTH opening AND closing a <details> card.
 * Caps animated height so very tall cards glide smoothly instead of racing thousands of pixels.
 * Respects `data-bulk-open` so programmatic expand/collapse-all stays instant.
 */
export function animateDetailsToggle(
  detailsEl: HTMLDetailsElement,
  bodySelector = ':scope > :not(summary)',
): () => void {
  let state = detailsStates.get(detailsEl);
  if (!state) {
    state = { anim: null, closing: false, prevOverflow: '' };
    detailsStates.set(detailsEl, state);
  }
  const summary = detailsEl.querySelector<HTMLElement>(':scope > summary');

  const finishCleanup = (body: HTMLElement | null) => {
    if (body) body.style.overflow = state!.prevOverflow;
    state!.anim = null;
    state!.closing = false;
    delete detailsEl.dataset.animClosing;
  };

  const animateOpen = (body: HTMLElement, fromHeight = 0, fromOpacity = 0) => {
    const fullHeight = body.scrollHeight;
    if (fullHeight <= 0) return;
    const targetHeight = Math.min(fullHeight, 620);
    const duration = Math.min(230, Math.max(165, Math.round(targetHeight * 0.42)));

    state!.prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const anim = track(
      body.animate(
        [
          { opacity: fromOpacity, maxHeight: `${fromHeight}px`, transform: 'translateY(-4px)' },
          { opacity: 1, maxHeight: `${targetHeight}px`, transform: 'none' },
        ],
        { duration, easing: EASE },
      ),
    );
    state!.anim = anim;
    const done = () => {
      if (state!.anim === anim) finishCleanup(body);
    };
    anim.addEventListener('finish', done, { once: true });
    anim.addEventListener('cancel', done, { once: true });
  };

  const onSummaryClick = (event: MouseEvent) => {
    if (event.defaultPrevented || prefersReducedMotion() || detailsEl.hasAttribute('data-bulk-open')) return;
    const target = event.target as Element | null;
    if (target?.closest('a, button, input, select, textarea')) return;

    const body = detailsEl.querySelector<HTMLElement>(bodySelector);
    if (!body || typeof body.animate !== 'function') return;

    // Clicking mid-close reverses cleanly back into the open state.
    if (state!.closing) {
      event.preventDefault();
      const currentH = body.getBoundingClientRect().height;
      state!.anim?.cancel();
      finishCleanup(body);
      animateOpen(body, currentH, 0.55);
      return;
    }

    if (!detailsEl.open) return;

    // Intercept native snap-close so the body glides shut smoothly before removing [open].
    event.preventDefault();
    if (state!.anim) {
      state!.anim.cancel();
      state!.anim = null;
    }

    const startHeight = Math.min(body.scrollHeight, 560);
    if (startHeight <= 0) {
      detailsEl.open = false;
      return;
    }

    state!.closing = true;
    state!.prevOverflow = body.style.overflow;
    detailsEl.dataset.animClosing = 'true';
    body.style.overflow = 'hidden';

    const duration = Math.min(185, Math.max(135, Math.round(startHeight * 0.34)));
    const anim = track(
      body.animate(
        [
          { opacity: 1, maxHeight: `${startHeight}px`, transform: 'none' },
          { opacity: 0, maxHeight: '0px', transform: 'translateY(-4px)' },
        ],
        { duration, easing: CLOSE_EASE, fill: 'forwards' },
      ),
    );
    state!.anim = anim;

    anim.addEventListener(
      'finish',
      () => {
        if (state!.anim !== anim) return;
        anim.cancel();
        finishCleanup(body);
        detailsEl.open = false;
      },
      { once: true },
    );
    anim.addEventListener(
      'cancel',
      () => {
        if (state!.anim === anim) finishCleanup(body);
      },
      { once: true },
    );
  };

  const onToggle = () => {
    if (!detailsEl.open || prefersReducedMotion() || detailsEl.hasAttribute('data-bulk-open')) return;
    const body = detailsEl.querySelector<HTMLElement>(bodySelector);
    if (!body || typeof body.animate !== 'function') return;
    if (state!.anim) {
      state!.anim.cancel();
      finishCleanup(body);
    }
    animateOpen(body, 0, 0);
  };

  summary?.addEventListener('click', onSummaryClick);
  detailsEl.addEventListener('toggle', onToggle);
  return () => {
    summary?.removeEventListener('click', onSummaryClick);
    detailsEl.removeEventListener('toggle', onToggle);
  };
}

export interface SlidingTabsHandle {
  sync(instant?: boolean): void;
  destroy(): void;
}

/**
 * Adds a GPU-composited sliding active highlight pill behind segmented controls & tab bars.
 * Automatically tracks aria-pressed / aria-selected mutations and container resizes.
 * Zero DOM overhead or animations under prefers-reduced-motion: reduce.
 */
export function bindSlidingTabs(
  container: HTMLElement | null,
  activeSelector = '[aria-pressed="true"], [aria-selected="true"]',
): SlidingTabsHandle {
  const noop: SlidingTabsHandle = { sync() {}, destroy() {} };
  if (!container || prefersReducedMotion() || slidingTabsBound.has(container)) return noop;
  slidingTabsBound.add(container);

  container.classList.add('kh-tabs-tracked');
  const pill = document.createElement('span');
  pill.className = 'kh-tab-pill';
  pill.setAttribute('aria-hidden', 'true');
  pill.style.opacity = '0';
  container.prepend(pill);

  let ready = false;
  let rafId = 0;

  const position = (instant = false) => {
    if (prefersReducedMotion()) {
      pill.style.opacity = '0';
      container.removeAttribute('data-pill-ready');
      return;
    }
    const active = container.querySelector<HTMLElement>(activeSelector);
    if (!active || active.hidden || active.offsetWidth === 0 || active.offsetHeight === 0) {
      pill.style.opacity = '0';
      return;
    }
    const radius = getComputedStyle(active).borderRadius;
    if (radius && radius !== '0px') pill.style.setProperty('--pill-radius', radius);

    if (instant || !ready) {
      pill.style.transition = 'none';
    }
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    pill.style.opacity = '1';

    if (instant || !ready) {
      void pill.offsetWidth;
      pill.style.transition = '';
      if (!ready) {
        ready = true;
        container.setAttribute('data-pill-ready', '');
      }
    }
  };

  const scheduleSync = (instant = false) => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      position(instant);
    });
  };

  const mo = new MutationObserver(() => scheduleSync(false));
  mo.observe(container, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] });

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => scheduleSync(true)) : null;
  ro?.observe(container);

  const onReduceChange = () => {
    if (reduceQuery?.matches) {
      pill.style.opacity = '0';
      container.removeAttribute('data-pill-ready');
    } else {
      scheduleSync(true);
    }
  };
  reduceQuery?.addEventListener('change', onReduceChange);

  position(true);

  return {
    sync(instant = false) {
      position(instant);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      mo.disconnect();
      ro?.disconnect();
      reduceQuery?.removeEventListener('change', onReduceChange);
      container.removeAttribute('data-pill-ready');
      container.classList.remove('kh-tabs-tracked');
      pill.remove();
      slidingTabsBound.delete(container);
    },
  };
}

/**
 * Lightweight hover/focus document prefetch fallback for Safari & Firefox (browsers without Speculation Rules).
 * Chromium already runs native Speculation Rules prerendering from <head>.
 */
export function initHoverPrefetch(): void {
  if (hoverPrefetchBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  hoverPrefetchBound = true;

  const supportsSpeculation =
    typeof HTMLScriptElement !== 'undefined' &&
    typeof (HTMLScriptElement as typeof HTMLScriptElement & { supports?: (t: string) => boolean }).supports === 'function' &&
    (HTMLScriptElement as typeof HTMLScriptElement & { supports: (t: string) => boolean }).supports('speculationrules');
  if (supportsSpeculation) return;

  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return;

  const maybePrefetch = (target: EventTarget | null) => {
    if (prefetchedUrls.size >= MAX_PREFETCHES || !(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || link.hasAttribute('data-no-prefetch')) return;
    if (link.target && link.target !== '_self') return;

    let url: URL;
    try {
      url = new URL(link.href, location.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && !url.search) return;
    if (url.pathname !== '/kiln' && !url.pathname.startsWith('/kiln/')) return;
    if (NO_PREFETCH_PREFIX.test(url.pathname)) return;

    url.hash = '';
    const key = url.href;
    if (prefetchedUrls.has(key)) return;
    prefetchedUrls.add(key);

    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.as = 'document';
    hint.href = key;
    document.head.append(hint);
  };

  document.addEventListener(
    'pointerover',
    (event) => {
      if (event.pointerType === 'touch') return;
      maybePrefetch(event.target);
    },
    { passive: true },
  );
  document.addEventListener('focusin', (event) => maybePrefetch(event.target), { passive: true });
}

/** Automatically bind ember sparks on pointerenter and keyboard :focus-visible for [data-glimmer] elements. */
export function bindGlimmer(root: ParentNode = document): void {
  root.querySelectorAll('[data-glimmer]').forEach((el) => {
    if (glimmerBound.has(el)) return;
    glimmerBound.add(el);
    el.addEventListener('pointerenter', () => sparks(el));
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) sparks(el);
    });
  });
}

/**
 * Initialize Kiln's twilight-hearth motion primitives on a page:
 * - Hover/focus prefetch fallback (Safari/Firefox)
 * - [data-glimmer] ember sparks on hover / keyboard focus
 * - [data-reveal-group] scroll entrances (zero double-flash on page switches)
 * - [data-animate-details] smooth <details> open + close animations
 * - .kh-valley subtle atmospheric hero settle (cold direct load only)
 */
export function initKilnMotion(root: ParentNode = document): void {
  if (initializedRoots.has(root)) return;
  initializedRoots.add(root);

  initHoverPrefetch();
  bindGlimmer(root);

  if (prefersReducedMotion()) return;

  const smoothArrival = isSmoothArrival();

  root.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
    const selector = group.dataset.revealSelector || ':scope > *';
    const stagger = group.dataset.revealStagger ? Number(group.dataset.revealStagger) : 22;
    const y = group.dataset.revealY ? Number(group.dataset.revealY) : 12;
    const delay = group.dataset.revealDelay ? Number(group.dataset.revealDelay) : 0;
    const duration = group.dataset.revealDuration ? Number(group.dataset.revealDuration) : 230;
    const immediate = group.hasAttribute('data-reveal-immediate');
    revealChildren(group, selector, { stagger, y, delay, duration, immediate });
  });

  root.querySelectorAll<HTMLDetailsElement>('details[data-animate-details]').forEach((details) => {
    animateDetailsToggle(details, details.dataset.animateDetails || ':scope > :not(summary)');
  });

  if (!smoothArrival) {
    root.querySelectorAll('.kh-valley').forEach((valley) => {
      move(valley, { opacity: 0.85, transform: 'scale(1.015)' }, 300);
    });
  }
}
