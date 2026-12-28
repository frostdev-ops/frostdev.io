// A small field for a number: typing, arrow keys, and dragging sideways over its name.
import { drag, h } from '../dom.ts';
import { clamp, round } from '../../model/values.ts';
import { numberIn, speaks } from './value.ts';

export interface NumberField {
  node: HTMLElement;
  input: HTMLInputElement;
  set(value: number | null): void;
}
export interface NumberOptions {
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** what stands in the field when there is no number */
  empty?: string;
  change(value: number, dragging: boolean): void;
  done(): void;
}
const places = (step: number): number => Math.max(0, Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)));
/** As many places as the step has, without zeros at the end. */
export const shown = (value: number, step: number): string => String(round(value, Math.max(places(step), value !== 0 && Math.abs(value) < 0.1 ? 3 : 0)));

export function numberField(o: NumberOptions): NumberField {
  let now: number | null = null;
  const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', 'aria-label': o.unit ? `${o.label}, ${WORDS[o.unit] ?? o.unit}` : o.label });
  const node = h('span', { class: 'eb-val' }, input, o.unit ? h('small', { 'aria-hidden': 'true' }, o.unit) : null);
  const write = () => {
    input.value = now === null ? (o.empty ?? '') : shown(now, o.step);
    input.size = Math.max(1, Math.min(7, input.value.length));
  };
  const say = (value: number, dragging = false) => {
    now = clamp(round(value, 4), o.min, o.max);
    write();
    o.change(now, dragging);
  };
  const read = () => {
    const typed = Number(input.value.trim().replace(',', '.').replace(/[^0-9.+-]+$/, ''));
    if (input.value.trim() && Number.isFinite(typed) && typed !== now) say(typed);
    else write();
    o.done();
  };
  input.addEventListener('change', read);
  input.addEventListener('focus', () => input.select());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
    else if (e.key === 'Escape') {
      write();
      input.blur();
      e.stopPropagation();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      say((now ?? 0) + (e.key === 'ArrowUp' ? 1 : -1) * o.step * (e.shiftKey ? 10 : 1));
    }
  });
  return {
    node,
    input,
    set(value) {
      if (value === now && input.value) return;
      now = value;
      if (document.activeElement !== input || value === null) write();
      else if (Number(input.value) !== value) write();
    },
  };
}
/** The menu of a right click on a node is about the number in this field. What it brings goes in as if somebody typed it. */
export function numberSpeaks(node: Element, field: NumberField, label: string, usual?: string, empty?: string): void {
  const { input } = field;
  speaks(node, { label, kind: 'number', usual, now: () => (input.value === empty ? '' : input.value), read(text) {
    const found = numberIn(text);
    if (found === null) return false;
    input.value = String(found);
    input.dispatchEvent(new Event('change'));
    return true;
  } });
}
const WORDS: Record<string, string> = { m: 'meters', s: 'seconds', '°': 'degrees', 'm/s': 'meters a second', '%': 'percent' };

/** A field with its name above it. Dragging the name changes the number. */
export function namedNumber(o: NumberOptions & { tip?: string; /** what it is without anybody's doing */ usual?: number }): NumberField {
  const field = numberField(o);
  if (o.tip) field.input.setAttribute('aria-description', o.tip);
  const name = h('span', { class: 'eb-named-label', 'data-tip': o.tip }, o.label);
  const node = h('label', { class: 'eb-named' }, name, field.node);
  numberSpeaks(node, field, o.label, o.usual === undefined ? undefined : shown(o.usual, o.step), o.empty);
  drag(name, (start) => {
    const from = Number(field.input.value) || 0;
    start.preventDefault();
    return {
      move(e) {
        const value = clamp(round(from + Math.round((e.clientX - start.clientX) / 3) * o.step, 4), o.min, o.max);
        field.set(value);
        o.change(value, true);
      },
      end: () => o.done(),
    };
  });
  return { ...field, node };
}
