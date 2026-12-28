// What a number, two of them or a color says of itself to the menu of a right click, which copies it, pastes into it and brings its usual value back.
import { parseHex, toHex } from '../../model/values.ts';

export interface Value {
  label: string;
  kind: 'number' | 'range' | 'color';
  /** as one would write it; empty: there is none yet */
  now(): string;
  usual?: string;
  /** The color of a whole effect can also be as the effect was made. */
  made?: { is(): boolean; again(): void };
  /** What somebody typed or copied. false: it is nothing of this kind. */
  read(text: string): boolean;
}
const all = new WeakMap<Element, Value>();
export const speaks = (node: Element, value: Value): void => void all.set(node, value);
/** The control an element is a part of. */
export function spoken(target: Element | null): { node: Element; value: Value } | null {
  for (let node = target; node; node = node.parentElement) {
    const value = all.get(node);
    if (value) return { node, value };
  }
  return null;
}

/** "0.85", "0,85", "2 m" */
export function numberIn(text: string): number | null {
  const found = /^([+-]?(?:\d+[.,]?\d*|[.,]\d+))\s*(?:[^\d\s.,]{1,3})?$/.exec(text.trim());
  return found ? Number(found[1].replace(',', '.')) : null;
}
/** "0.2–0.4", or one number for both */
export function numbersIn(text: string): [number, number] | null {
  const parts = text.trim().split(/(?<=\d)\s*[–-]\s*(?=[+-]?[\d.,])/).map(numberIn);
  return parts.length > 2 || parts.some((n) => n === null) ? null : [parts[0]!, (parts[1] ?? parts[0])!];
}
export function colorIn(text: string): string | null {
  const rgb = /^#?[0-9a-f]+$/i.test(text.trim()) ? parseHex(text.trim()) : null;
  return rgb && toHex(rgb);
}
