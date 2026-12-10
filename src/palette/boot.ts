// frostdev.io/kiln/palette/palette.js: the search and command palette with Kiln AI on the Kiln wiki and the Kiln API
// reference (Kiln's tools/docs-site template loads this same file). This entry stays tiny: it listens for Ctrl/⌘+K,
// "/" and clicks on [data-kiln-palette] buttons, and loads the palette itself (ui.ts) on first use, or earlier when the
// browser is idle. Nothing else runs before that. window.kilnPalette lets a page open it (the API reference's own
// search box hands its query over this way); a "kiln-palette:ready" event on document says it is there.
type Ui = typeof import('./ui.ts');
interface OpenOptions { query?: string; chat?: boolean | string; returnFocus?: Element | null }

let ui: Promise<Ui> | null = null;
let mod: Ui | null = null;
// a failed load (offline, a deploy swapping the chunk) is forgotten, so the next key or click tries again
const load = () => (ui ??= import('./ui.ts').then((m) => (mod = m), (e) => { ui = null; throw e; }));
const quiet = () => {};

const api = {
  version: 1,
  open(o?: OpenOptions) { load().then((m) => m.open(o), quiet); },
  close() { mod?.close(); },
  toggle(o?: OpenOptions) { if (mod?.isOpen()) mod.close(); else api.open(o); },
  isOpen: () => !!mod?.isOpen(),
  prefetch(intent = false) { load().then((m) => m.prefetch(intent), quiet); },
};
declare global { interface Window { kilnPalette?: typeof api } }

if (!window.kilnPalette) {
  window.kilnPalette = api;
  const typing = (t: EventTarget | null) => {
    const el = t as HTMLElement | null;
    return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.tagName === 'KILN-PALETTE');
  };
  // on window, so a page's own "/" (the roadmap's filter) and anything that already handled the key go first
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.isComposing || e.repeat) return;
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      api.toggle();
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.composedPath()[0] ?? e.target) && !api.isOpen()) {
      e.preventDefault();
      api.open();
    }
  });
  document.addEventListener('click', (e) => {
    const trigger = (e.target as Element | null)?.closest?.('[data-kiln-palette]');
    if (!trigger) return;
    e.preventDefault();
    api.open({ returnFocus: trigger, ...((trigger as HTMLElement).dataset.kilnPalette === 'chat' && { chat: true }) });
  });
  // the intent to open: fetch what the first search needs
  const intent = (e: Event) => { if ((e.target as Element | null)?.closest?.('[data-kiln-palette]')) api.prefetch(true); };
  document.addEventListener('pointerover', intent, { passive: true });
  document.addEventListener('focusin', intent);
  // the keys on the buttons: ⌘K on Apple devices
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    for (const k of document.querySelectorAll('[data-kiln-palette] [data-kp-mod]')) k.textContent = '⌘';
  }
  // the idle prefetch: the palette's code and the wiki's index (and on the API reference, its own), unless data is scarce
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!conn?.saveData && !/2g/.test(conn?.effectiveType ?? '')) {
    const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 5000 }) : setTimeout(f, 2500));
    const start = () => idle(() => api.prefetch());
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, { once: true });
  }
  document.documentElement.classList.add('kp-ready');
  document.dispatchEvent(new Event('kiln-palette:ready'));
}

export {};
