// A sheet over the page: the browser's own dialog, which keeps the focus inside and closes with Escape.
import { fill, h, icon, signButton, type Child } from './dom.ts';

export interface Sheet {
  node: HTMLDialogElement;
  open(): void;
  close(): void;
}
export function sheet(root: HTMLElement, title: string, kind: string, body: HTMLElement): Sheet {
  const node = h('dialog', { class: `eb-sheet ${kind}`, 'aria-label': title }, h('header', {}, h('h2', {}, title), signButton('close', 'Close', () => node.close())), body);
  // a press beside the sheet closes it
  node.addEventListener('pointerdown', (e) => {
    if (e.target !== node) return;
    const box = node.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) node.close();
  });
  node.addEventListener('keydown', (e) => e.stopPropagation());
  root.append(node);
  return { node, open: () => node.open || node.showModal(), close: () => node.close() };
}

/** Tabs that go with the arrow keys. */
export function tabs(label: string, list: readonly { name: string; make: () => Child }[], start = 0, turned: (to: number) => void = () => {}): HTMLElement {
  const page = h('div', { class: 'eb-tab-page', role: 'tabpanel', tabindex: 0 });
  const buttons = list.map((t, i) => h('button', { type: 'button', role: 'tab', on: { click: () => show(i) } }, t.name));
  const show = (at: number) => {
    buttons.forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === at));
      b.tabIndex = i === at ? 0 : -1;
    });
    turned(at);
    page.setAttribute('aria-label', list[at].name);
    fill(page, list[at].make());
  };
  const bar = h('div', { class: 'eb-tabs', role: 'tablist', 'aria-label': label }, buttons);
  bar.addEventListener('keydown', (e) => {
    const now = buttons.findIndex((b) => b.tabIndex === 0), to = e.key === 'ArrowRight' ? now + 1 : e.key === 'ArrowLeft' ? now - 1 : -1;
    if (!buttons[to]) return;
    show(to);
    buttons[to].focus();
  });
  show(Math.min(start, list.length - 1));
  return h('div', { class: 'eb-tabbed' }, bar, page);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { class: 'eb-off-screen', 'aria-hidden': 'true' }, text);
    (document.querySelector('dialog[open]') ?? document.body).append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}
export function copyButton(text: () => string, label = 'Copy'): HTMLButtonElement {
  const word = h('span', { 'aria-live': 'polite' }, label);
  const node = h('button', { type: 'button', class: 'eb-btn eb-box', on: { click: () => void copyText(text()).then((ok) => {
    word.textContent = ok ? 'Copied' : 'Select it and copy';
    setTimeout(() => (word.textContent = label), 1800);
  }) } }, icon('copy'), word);
  return node;
}

const COLOR = /#[0-9a-f]{6}\b/i;
/** Code with its strings, words and colors told apart. A color has a dot of itself. */
export function codeBlock(title: string, code: string, wrap = false): HTMLElement {
  const parts = code.split(/(\/\/[^\n]*|"(?:[^"\\\n]|\\.)*")/g).map((part): Child => {
    if (part.startsWith('//')) return h('span', { class: 'eb-c-note' }, part);
    if (!part.startsWith('"')) return part;
    return h('span', { class: 'eb-c-text' }, part.split(/([\w]+=[^\s";]+|#[0-9a-f]{6}\b)/gi).map((bit): Child => {
      const pair = /^(\w+)=(.+)$/.exec(bit), color = COLOR.exec(bit)?.[0];
      const dot = color ? h('i', { class: 'eb-c-dot', 'aria-hidden': 'true', vars: { '--c': color } }) : null;
      if (pair) return [h('span', { class: 'eb-c-word' }, pair[1]), '=', dot, h('span', { class: 'eb-c-value' }, pair[2])];
      return color === bit ? [dot, h('span', { class: 'eb-c-value' }, bit)] : bit;
    }));
  });
  return h('div', { class: 'eb-code' }, h('div', { class: 'eb-code-cap' }, h('span', {}, title), copyButton(() => code)), h('pre', { class: wrap ? 'eb-wrap' : undefined, tabindex: 0, 'aria-label': title }, h('code', {}, parts)));
}

export function download(name: string, data: Blob | Uint8Array | string, type = 'application/octet-stream'): void {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type });
  const address = URL.createObjectURL(blob);
  const link = h('a', { href: address, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), 20_000);
}
/** "6.7 MB" */
export const bigness = (bytes: number): string => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`);
