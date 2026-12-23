// Small controls: a choice of a few, a switch, a part that folds.
import { h, icon, newId, pressed, type Child } from '../dom.ts';
import type { IconName } from '../icons.ts';
import type { Control } from './slider.ts';

export interface Choice<T> {
  value: T;
  label: string;
  icon?: IconName;
  /** what stands on the button when it is not the label */
  text?: string;
  tip?: string;
}
/** Buttons side by side, one of them on. A button that is only a sign shows its word while it is on. */
export function segments<T>(o: { label: string; choices: readonly Choice<T>[]; change(value: T): void }): Control<T> {
  const buttons = o.choices.map((c) =>
    h('button', { type: 'button', 'aria-label': c.label, 'data-tip': c.tip ?? (c.icon || c.text ? c.label : undefined), on: { click: () => o.change(c.value) } }, c.icon ? icon(c.icon) : null, c.icon ? h('span', { class: 'eb-word', 'aria-hidden': 'true' }, c.label) : (c.text ?? c.label)),
  );
  return {
    node: h('div', { class: 'eb-seg', role: 'group', 'aria-label': o.label }, buttons),
    set: (value) => buttons.forEach((b, i) => pressed(b, o.choices[i].value === value)),
  };
}

/** A few names in a list that opens: the browser's own, which works everywhere. */
export function pick(o: { label: string; tip?: string; choices: readonly { value: string; label: string }[]; change(value: string): void; bare?: boolean }): Control<string> {
  const select = h('select', { 'aria-label': o.label, 'aria-description': o.tip, on: { change: () => o.change(select.value) } }, o.choices.map((c) => h('option', { value: c.value }, c.label)));
  const box = h('span', { class: 'eb-pick' }, select, icon('down'));
  const node = o.bare ? box : h('div', { class: 'eb-knob eb-knob-pick' }, h('span', { class: 'eb-knob-name', 'data-tip': o.tip }, o.label), box);
  return { node, set: (value) => void (select.value = value) };
}

export function toggle(o: { label: string; tip?: string; change(on: boolean): void }): Control<boolean> {
  const input = h('input', { type: 'checkbox', role: 'switch', 'aria-description': o.tip, on: { change: () => o.change(input.checked) } });
  return { node: h('label', { class: 'eb-switch', 'data-tip': o.tip }, input, h('i', { 'aria-hidden': 'true' }), h('span', {}, o.label)), set: (on) => void (input.checked = on) };
}

const unfolded = new Set<string>();
/** A part that is closed until one wants it, and stays the way one left it. */
export function fold(name: string, hint: string, ...children: Child[]): HTMLElement {
  const id = newId('fold');
  const body = h('div', { class: 'eb-fold-body', id }, ...children);
  const button = h('button', { type: 'button', class: 'eb-fold', 'aria-controls': id, on: { click: () => show(!unfolded.has(name)) } }, h('b', {}, name), h('span', {}, hint), icon('down'));
  const show = (open: boolean) => {
    if (open) unfolded.add(name);
    else unfolded.delete(name);
    button.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
  };
  show(unfolded.has(name));
  return h('section', { class: 'eb-part eb-folds' }, button, body);
}

export const part = (title: Child, ...children: Child[]): HTMLElement => h('section', { class: 'eb-part' }, title ? h('h3', {}, title) : null, ...children);
