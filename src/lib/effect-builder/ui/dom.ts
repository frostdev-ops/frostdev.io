// Making elements. Styles never come in as text: the page's content rules refuse a style attribute, "vars" sets them one by one.
import { ICONS, type IconName } from './icons.ts';

export type Child = Node | string | number | null | undefined | false | readonly Child[];
type Handlers = { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void };
export interface Props {
  class?: string;
  on?: Handlers;
  /** custom properties and styles, set from script */
  vars?: Record<string, string | null>;
  [attribute: string]: unknown;
}

export function put(node: Element, ...children: Child[]): void {
  for (const child of children) {
    if (Array.isArray(child)) put(node, ...child);
    else if (child !== null && child !== undefined && child !== false) node.append(child as Node | string);
  }
}
/** Takes everything out of an element and puts these in. */
export function fill<T extends Element>(node: T, ...children: Child[]): T {
  node.replaceChildren();
  put(node, ...children);
  return node;
}

export function attributes(node: Element, values: Record<string, unknown>): void {
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === false) node.removeAttribute(name);
    else node.setAttribute(name, value === true ? '' : String(value));
  }
}
export function vars(node: HTMLElement | SVGElement, values: Record<string, string | null>): void {
  for (const [name, value] of Object.entries(values)) node.style.setProperty(name, value);
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { class: name, on, vars: styles, ...rest } = props;
  if (name) node.className = name;
  attributes(node, rest);
  if (styles) vars(node, styles);
  for (const [type, handler] of Object.entries(on ?? {})) node.addEventListener(type, handler as EventListener);
  put(node, ...children);
  return node;
}

const SVG = 'http://www.w3.org/2000/svg';
export function s<K extends keyof SVGElementTagNameMap>(tag: K, values: Record<string, unknown> = {}, ...children: Child[]): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  attributes(node, values);
  put(node, ...children);
  return node;
}

export const drawing = (path: string, name = 'eb-i'): SVGSVGElement => s('svg', { class: name, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: path }));
export const icon = (name: IconName): SVGSVGElement => drawing(ICONS[name], name === 'play' || name === 'pause' ? 'eb-i eb-i-solid' : 'eb-i');

/** A button that is only a sign: its words are for the tooltip (tips.ts) and the screen reader. */
export function signButton(name: IconName, label: string, click: (event: MouseEvent) => void, props: Props = {}): HTMLButtonElement {
  return h('button', { type: 'button', 'aria-label': label, 'data-tip': label, ...props, on: { click, ...props.on } }, icon(name));
}
/** Gives a sign button other words. */
export function relabel(button: Element, label: string): void {
  if (button.getAttribute('aria-label') === label) return;
  attributes(button, { 'aria-label': label, 'data-tip': label });
}
export const pressed = (button: Element, on: boolean): void => button.setAttribute('aria-pressed', String(on));

let last = 0;
export const newId = (name: string): string => `eb-${name}-${++last}`;

/** True while somebody writes in a field, so that keys belong to it. */
export const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches('textarea, select, input:not([type=range], [type=checkbox], [type=color])'));

/** Follows the pointer from a press until it is let go, also outside of the element. */
export function drag(node: Element, start: (event: PointerEvent) => null | { move(event: PointerEvent): void; end?(event: PointerEvent, cancelled: boolean): void }): void {
  node.addEventListener('pointerdown', (e) => {
    const event = e as PointerEvent;
    if (event.button !== 0) return;
    const held = start(event);
    if (!held) return;
    event.stopPropagation();
    try {
      node.setPointerCapture(event.pointerId);
    } catch {
      // the pointer is gone already
    }
    const move = (e: Event) => (e as PointerEvent).pointerId === event.pointerId && held.move(e as PointerEvent);
    const stop = (e: Event) => {
      if ((e as PointerEvent).pointerId !== event.pointerId) return;
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', stop);
      node.removeEventListener('pointercancel', stop);
      held.end?.(e as PointerEvent, e.type === 'pointercancel');
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', stop);
    node.addEventListener('pointercancel', stop);
  });
}

/** Calls once per picture on the screen, however often it is asked. */
export function perFrame(work: () => void): () => void {
  let asked = 0;
  return () => {
    asked ||= requestAnimationFrame(() => {
      asked = 0;
      work();
    });
  };
}
