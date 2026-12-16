// Shared wiki-grade WAAPI motion library for Kiln pages (matches src/scripts/kiln/wiki-paths.ts).
// Strictly respects prefers-reduced-motion: creates ZERO Web Animations when reduced motion is enabled.

const EASE = 'cubic-bezier(.2, .78, .2, 1)';
const reduceQuery = typeof window !== 'undefined' && typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : null;

const activeAnimations = new Set<Animation>();
const glimmerBound = new WeakSet<Element>();
const revealedContainers = new WeakSet<Element>();
const initializedRoots = new WeakSet<ParentNode>();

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

/** Exact wiki WAAPI helper: cubic-bezier(.2, .78, .2, 1) with fill: 'backwards'. */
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
 * Staggered entrance on load or scroll intersection.
 * Never sets static opacity: 0, so content stays visible if JS is disabled or IntersectionObserver fires late.
 */
export function revealChildren(container: Element | null, selector: string, opts: RevealOptions = {}): void {
  if (!container || prefersReducedMotion() || revealedContainers.has(container)) return;
  const {
    duration = 260,
    stagger = 28,
    delay = 0,
    y = 16,
    x = 0,
    maxStaggerIndex = 12,
    immediate = false,
  } = opts;

  const run = () => {
    if (revealedContainers.has(container) || prefersReducedMotion()) return;
    revealedContainers.add(container);
    const items = Array.from(container.querySelectorAll(selector));
    const transform = x && y ? `translate(${x}px, ${y}px)` : x ? `translateX(${x}px)` : `translateY(${y}px)`;
    items.forEach((el, i) => {
      move(el, { opacity: 0, transform }, duration, delay + Math.min(i, maxStaggerIndex) * stagger);
    });
  };

  if (immediate || typeof IntersectionObserver === 'undefined') {
    run();
    return;
  }

  const rect = container.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
    run();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        run();
      }
    },
    { rootMargin: '0px 0px -4% 0px', threshold: 0.01 },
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
 * Smooth directional staggered transition for tab/filter/view switches.
 * direction: -1 (left), 1 (right), or 0 (vertical settle).
 */
export function animateSwitch(
  elements: Iterable<Element> | ArrayLike<Element>,
  direction: -1 | 0 | 1 = 1,
  opts: SwitchOptions = {},
): void {
  if (prefersReducedMotion()) return;
  const { duration = 225, stagger = 20, distance = 44, maxStaggerIndex = 12 } = opts;
  const list = Array.from(elements);
  const transform = direction === 0 ? 'translateY(16px)' : `translateX(${direction * distance}px)`;
  list.forEach((el, i) => {
    if (typeof el.getAnimations === 'function') {
      el.getAnimations().forEach((animation) => animation.cancel());
    }
    move(el, { opacity: 0, transform }, duration, Math.min(i, maxStaggerIndex) * stagger);
  });
}

/**
 * Smooth WAAPI height + opacity + upward slide when expanding a <details> card.
 * Returns a cleanup function that removes the toggle listener.
 */
export function animateDetailsToggle(
  detailsEl: HTMLDetailsElement,
  bodySelector = ':scope > :not(summary)',
): () => void {
  const onToggle = () => {
    if (!detailsEl.open || prefersReducedMotion()) return;
    const body = detailsEl.querySelector<HTMLElement>(bodySelector);
    if (!body || typeof body.animate !== 'function') return;
    const fullHeight = body.scrollHeight;
    if (fullHeight <= 0) return;

    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const animation = track(
      body.animate(
        [
          { opacity: 0, maxHeight: '0px', transform: 'translateY(-6px)' },
          { opacity: 1, maxHeight: `${fullHeight}px`, transform: 'none' },
        ],
        { duration: 240, easing: EASE },
      ),
    );
    const cleanup = () => {
      body.style.overflow = prevOverflow;
    };
    animation.addEventListener('finish', cleanup, { once: true });
    animation.addEventListener('cancel', cleanup, { once: true });
  };

  detailsEl.addEventListener('toggle', onToggle);
  return () => detailsEl.removeEventListener('toggle', onToggle);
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
 * - [data-glimmer] ember sparks on hover / keyboard focus
 * - [data-reveal-group] staggered entrances (optional data-reveal-selector, data-reveal-stagger, data-reveal-y, data-reveal-delay)
 * - [data-animate-details] smooth <details> expand animations
 * - .kh-valley subtle atmospheric hero settle
 */
export function initKilnMotion(root: ParentNode = document): void {
  if (initializedRoots.has(root)) return;
  initializedRoots.add(root);

  bindGlimmer(root);

  if (prefersReducedMotion()) return;

  root.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
    const selector = group.dataset.revealSelector || ':scope > *';
    const stagger = group.dataset.revealStagger ? Number(group.dataset.revealStagger) : 28;
    const y = group.dataset.revealY ? Number(group.dataset.revealY) : 16;
    const delay = group.dataset.revealDelay ? Number(group.dataset.revealDelay) : 0;
    const duration = group.dataset.revealDuration ? Number(group.dataset.revealDuration) : 260;
    const immediate = group.hasAttribute('data-reveal-immediate');
    revealChildren(group, selector, { stagger, y, delay, duration, immediate });
  });

  root.querySelectorAll<HTMLDetailsElement>('details[data-animate-details]').forEach((details) => {
    animateDetailsToggle(details, details.dataset.animateDetails || ':scope > :not(summary)');
  });

  root.querySelectorAll('.kh-valley').forEach((valley) => {
    move(valley, { opacity: 0.45, transform: 'scale(1.035)' }, 425);
  });
}
