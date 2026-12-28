// Color: the library's own tints as lights one can press, and any other one.
import { h, pressed, vars } from '../dom.ts';
import { parseHex, toHex } from '../../model/values.ts';
import type { Control } from './slider.ts';
import { colorIn, speaks, type Value } from './value.ts';

/** From red round the circle and to the pale ones, so that neighbors look alike. */
const ORDER = ['blood', 'red', 'ember', 'fire', 'orange', 'gold', 'holy', 'light', 'earth', 'bone', 'poison', 'nature', 'green', 'life', 'teal', 'wind', 'water', 'frost', 'blue', 'lightning', 'metal', 'force', 'moon', 'thunder', 'arcane', 'shadow', 'violet', 'rose', 'pink', 'smoke', 'white'];
export function inOrder(tints: Record<string, string>): [string, string][] {
  const place = (name: string) => (ORDER.includes(name) ? ORDER.indexOf(name) : ORDER.length);
  return Object.entries(tints).sort((a, b) => place(a[0]) - place(b[0]));
}

/** A dot that opens the browser's color picker, and the color as text beside it. */
export function colorField(o: { label: string; /** for the color of a whole effect */ made?: Value['made']; change(hex: string): void; done(): void }): Control<string> {
  let now = '#ffffff';
  const well = h('input', { type: 'color', 'aria-label': `${o.label}, pick any` });
  const text = h('input', { type: 'text', class: 'eb-hex', maxlength: 7, size: 7, autocomplete: 'off', spellcheck: 'false', 'aria-label': `${o.label}, as #rrggbb` });
  const node = h('span', { class: 'eb-chip' }, h('span', { class: 'eb-well' }, well), text);
  const paint = () => {
    vars(node, { '--c': now });
    well.value = now;
    if (document.activeElement !== text) text.value = now;
  };
  well.addEventListener('input', () => {
    now = well.value;
    paint();
    o.change(now);
  });
  well.addEventListener('change', o.done);
  text.addEventListener('focus', () => text.select());
  text.addEventListener('change', () => {
    const typed = parseHex(text.value.trim());
    if (typed) {
      now = toHex(typed);
      o.change(now);
      o.done();
    }
    text.value = now;
  });
  text.addEventListener('keydown', (e) => e.key === 'Enter' && text.blur());
  speaks(node, { label: o.label, kind: 'color', now: () => now, made: o.made, read(words) {
    const found = colorIn(words);
    if (found) (o.change(found), o.done());
    return !!found;
  } });
  return {
    node,
    set(hex) {
      now = toHex(parseHex(hex) ?? [1, 1, 1]);
      paint();
    },
  };
}

export function tintSwatches(o: { tints: Record<string, string>; bare: string; change(hex: string | null): void }): Control<string | null> {
  const made = h('button', { type: 'button', class: 'eb-made', 'aria-label': 'As it was made', 'data-tip': 'As it was made', on: { click: () => o.change(null) } });
  const list = inOrder(o.tints).map(([name, hex]) => ({ hex: hex.toLowerCase(), button: h('button', { type: 'button', 'aria-label': name, 'data-tip': name, vars: { '--c': hex }, on: { click: () => o.change(hex.toLowerCase()) } }) }));
  return {
    node: h('div', { class: 'eb-tints', role: 'group', 'aria-label': 'Colors of the library' }, made, list.map((t) => t.button)),
    set(hex) {
      pressed(made, hex === null);
      const wanted = hex?.toLowerCase();
      let found = false;
      // two names can share a color: only the first of them is marked
      for (const t of list) {
        const on: boolean = !found && t.hex === wanted;
        found ||= on;
        pressed(t.button, on);
      }
    },
  };
}
