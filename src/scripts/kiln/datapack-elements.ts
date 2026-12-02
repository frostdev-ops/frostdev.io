import type { Entry } from '../../lib/datapack/catalog';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function icon(name: string, size = 16): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#dp-icon-' + name);
  svg.append(use);
  return svg;
}

export function iconButton(label: string, glyph: string): HTMLButtonElement {
  const button = element('button', 'dp-icon-button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.append(icon(glyph, 15));
  return button;
}

export function entryIcon(entry: Entry | undefined, glyph: string): HTMLElement {
  const container = element('span', 'dp-entry-icon');
  container.append(icon(glyph, 18));
  if (entry?.art) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('load', () => { container.classList.add('has-art'); }, { once: true });
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = entry.art;
    container.append(image);
  }
  return container;
}

export function highlightJson(code: HTMLElement, text: string): void {
  if (text.length > 36000) {
    code.textContent = text;
    return;
  }
  const tokens = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  const output = document.createDocumentFragment();
  let at = 0;
  for (const match of text.matchAll(tokens)) {
    const index = match.index!;
    output.append(text.slice(at, index));
    const kind = match[2] ? 'key' : match[1] ? 'string' : match[3] ? 'literal' : 'number';
    output.append(element('span', 'dp-token-' + kind, match[1] ?? match[0]));
    if (match[2]) output.append(match[2]);
    at = index + match[0].length;
  }
  output.append(text.slice(at));
  code.replaceChildren(output);
}
