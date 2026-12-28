// The menu of a right click: a list of what one can do with the thing under the pointer. It knows nothing of the thing (menus.ts does).
import type { Ease } from '../types.ts';
import { attributes, fill, h, icon, isMac, vars } from './dom.ts';
import { easePicture } from './key-bar.ts';

export interface Entry {
  text: string;
  run(): void;
  /** the key that does the same, as "Ctrl+C" */
  key?: string;
  /** it can't be used now, because */
  why?: string | false;
  /** a line stands above it */
  gap?: boolean;
  /** how a key goes on: its picture, and whether it is so now */
  ease?: Ease;
  on?: boolean;
}
export interface Asked {
  /** what the menu is about, for those who hear the page */
  label: string;
  entries: Entry[];
  x: number;
  y: number;
  /** opened with a key: its first line has the focus */
  key: boolean;
  /** false: the thing is gone, and nothing else may be hit in its place */
  there(): boolean;
}
export interface Menu {
  readonly isOpen: boolean;
  open(what: Asked): void;
  close(): void;
  /** Something changed: a menu whose thing is gone closes. */
  look(): void;
}

const EDGE = 6;
/** Beside the pointer, and on its other side where the window ends. */
export const beside = (at: number, long: number, room: number): number => (at + 1 + long <= room - EDGE ? at + 1 : Math.max(EDGE, at - 1 - long));
/** The next line that begins with this letter, round and round. */
export function byLetter(texts: readonly string[], from: number, letter: string): number {
  for (let i = 1; i <= texts.length; i++) {
    const at = (from + i) % texts.length;
    if (texts[at].toLowerCase().startsWith(letter.toLowerCase())) return at;
  }
  return -1;
}

export function menu(root: HTMLElement): Menu {
  const node = h('div', { class: 'eb-menu', role: 'menu', tabindex: -1, hidden: true });
  root.append(node);
  let now: Asked | null = null, lines: HTMLElement[] = [], back: Element | null = null, wide = 0;
  /** the press that opened it is not over: letting go right there picks nothing */
  let fresh = false;
  /** where the pointer rests since it opened or a key was pressed, and whether it has moved: until then the line is the one the keys chose */
  let rests: { x: number; y: number } | null = null, points = false;

  const lineOf = (e: Entry): (Node | null)[] => {
    const id = `eb-menu-why-${lines.length}`;
    const line = h('div', { class: 'eb-menu-line', role: e.ease ? 'menuitemradio' : 'menuitem', tabindex: -1, 'aria-checked': e.ease ? String(!!e.on) : null, 'aria-disabled': e.why ? 'true' : null, 'aria-describedby': e.why ? id : null, 'data-tip': e.why || null,
      'aria-keyshortcuts': e.key?.replace('Ctrl', isMac() ? 'Meta' : 'Control').replace('Del', 'Delete').replace('Esc', 'Escape') },
    e.ease ? easePicture(e.ease) : null, h('span', { class: 'eb-menu-text' }, e.text), e.on ? icon('check') : null, e.key ? h('span', { class: 'eb-menu-key', 'aria-hidden': 'true' }, isMac() ? e.key.replace('Ctrl+', '⌘') : e.key) : null,
    e.why ? h('span', { id, class: 'eb-off-screen' }, e.why) : null);
    lines.push(line);
    return [e.gap && lines.length > 1 ? h('div', { class: 'eb-menu-gap', role: 'separator' }) : null, line];
  };
  /** return: whoever had the focus gets it again */
  const close = (giveBack = false): void => {
    if (!now) return;
    now = null;
    node.hidden = true;
    fill(node);
    lines = [];
    if (giveBack && back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true });
    back = null;
  };
  const pick = (at: number): void => {
    const what = now, entry = what?.entries[at];
    if (!what || !entry || entry.why) return;
    const there = what.there();
    close(true);
    if (there) entry.run();
  };
  const lineAt = (target: EventTarget | null): number => lines.findIndex((l) => l.contains(target as Node));

  node.addEventListener('click', (e) => pick(lineAt(e.target)));
  // the right button picks as well: pressed here, or held since it opened and let go over a line
  node.addEventListener('pointerdown', () => (fresh = false));
  node.addEventListener('pointerup', (e) => e.button === 2 && !fresh && pick(lineAt(e.target)));
  node.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  // (when it comes over a line, too: the tip of a gray one begins to wait then, and a later change of the focus would end that)
  for (const type of ['pointerover', 'pointermove'] as const) node.addEventListener(type, (e) => {
    rests ??= { x: e.clientX, y: e.clientY };
    if (!now || (e.clientX === rests.x && e.clientY === rests.y)) return;
    points = true;
    if (Math.hypot(e.clientX - now.x, e.clientY - now.y) > 5) fresh = false;
    const line = lines[lineAt(e.target)] ?? node;
    if (document.activeElement !== line) line.focus({ preventScroll: true });
  });
  node.addEventListener('pointerleave', () => now && points && node.focus({ preventScroll: true }));
  // every key is its own while it is open
  node.addEventListener('keydown', (e) => {
    e.stopPropagation();
    rests = null;
    points = false;
    const at = lines.indexOf(document.activeElement as HTMLElement), n = lines.length;
    const to = { ArrowDown: (at + 1) % n, ArrowUp: at < 0 ? n - 1 : (at + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) lines[to].focus({ preventScroll: false });
    else if (e.key === 'Enter' || e.key === ' ') pick(at);
    else if (['Escape', 'Tab', 'F10', 'ContextMenu'].includes(e.key)) close(true);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) lines[byLetter(now!.entries.map((x) => x.text), at, e.key)]?.focus();
    else if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
  });
  // a press beside it closes it, and still does what it is for
  document.addEventListener('pointerdown', (e) => node.contains(e.target as Node) || close(), true);
  document.addEventListener('wheel', (e) => node.contains(e.target as Node) || close(), { capture: true, passive: true });
  document.addEventListener('scroll', (e) => e.target === document && close(), true);
  node.addEventListener('focusout', (e) => now && !node.contains(e.relatedTarget as Node | null) && close());
  // (on a phone the keyboard that goes away makes the window higher)
  addEventListener('resize', () => innerWidth !== wide && close());
  addEventListener('blur', () => close());

  return {
    get isOpen() { return now !== null; },
    close,
    look: () => void (now && !now.there() && close(true)),
    open(what) {
      close();
      back = document.activeElement;
      now = what;
      fresh = true;
      rests = what.key ? null : { x: what.x, y: what.y };
      points = false;
      wide = innerWidth;
      attributes(node, { 'aria-label': what.label });
      fill(node, what.entries.map(lineOf));
      node.hidden = false;
      const { width, height } = node.getBoundingClientRect();
      vars(node, { left: `${Math.round(beside(what.x, width, innerWidth))}px`, top: `${Math.round(beside(what.y, height, innerHeight))}px` });
      (what.key ? lines[0] : node).focus({ preventScroll: true });
    },
  };
}
