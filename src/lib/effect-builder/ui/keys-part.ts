// The part of the panel about keyframes: motions to start from, what holds for all keys together, and the way to the keys themselves.
import type { LayerKeys, Step, StepKeys } from '../types.ts';
import { slider } from './controls/slider.ts';
import { part, toggle } from './controls/small.ts';
import { h } from './dom.ts';
import { presetTiles } from './key-bar.ts';
import type { Binder } from './panel.ts';
import type { Studio } from './state.ts';
import { countKeys, listOf } from './tracks.ts';

export function keysPart(studio: Studio, { bind, also }: Binder, unfolded: () => void): HTMLElement {
  const { keying } = studio;
  const it = () => keying.subject, kind = it()?.kind ?? 'step', layer = kind === 'layer';
  const show = h('button', { type: 'button', on: { click: () => {
    const now = it();
    if (!now) return;
    const on = !keying.isOpen(now.row);
    keying.open(now.row, on);
    if (on) unfolded();
  } } }, 'Show the keys');
  const say = (change: Record<string, boolean | number | undefined>, key?: string) => {
    const now = it();
    if (now) keying.say(now, change, key);
  };
  const curved = bind(toggle({ label: 'A curved way', tip: 'It goes through its places in a curve, not in straight lines', change: (on) => say({ curved: on }) }), () => it()?.keys?.curved ?? false);
  const again = layer ? null : bind(toggle({ label: 'Repeat the keys', tip: 'After the last key it begins again with the first', change: (on) => say({ loop: on }) }), () => (it()?.keys as StepKeys | undefined)?.loop ?? false);
  const around = layer ? bind(toggle({ label: 'In all directions', tip: 'Sprites that start together go the same way, but each to another side, like a star', change: (on) => say({ around: on }) }), () => (it()?.keys as LayerKeys | undefined)?.around ?? false) : null;
  const vary = layer ? bind(slider({ label: 'Variety', tip: 'How much one sprite differs from the next in its way, size and roll', min: 0, max: 100, step: 1, unit: '%', change: (v) => say({ vary: v / 100 }, 'vary'), done: () => studio.settle() }), () => ((it()?.keys as LayerKeys | undefined)?.vary ?? 0) * 100) : null;
  const off = h('button', { type: 'button', class: 'eb-keys-off', on: { click: () => keying.removeAll() } }, 'Remove all keys');
  const hint = h('p', { class: 'eb-why' });
  also(() => {
    const now = it();
    if (!now) return;
    const count = countKeys(kind, now.keys), ways = listOf(now.keys, 'place').length;
    show.textContent = keying.isOpen(now.row) ? 'Hide the keys' : count ? `Show ${count === 1 ? 'the key' : `the ${count} keys`}` : 'Set keys';
    curved.hidden = ways < 3 && !now.keys?.curved;
    if (again) again.hidden = !count;
    if (around) around.hidden = !ways;
    if (vary) vary.hidden = !now.keys;
    off.hidden = !count;
    hint.hidden = count > 0;
    hint.textContent = now.layer?.shader
      ? 'This layer has a motion of the library. A layer has one or the other: your keyframes would take its place.'
      : layer
        ? 'What every sprite does from its birth to its end. Click a motion to start from, or press Record and change something.'
        : 'Where it goes and how it changes. Click a motion to start from. Or press Record, set the marker to another time and move something.';
  });
  const node = part(['Keyframes', show], presetTiles(studio, true), hint, h('div', { class: 'eb-keys-say' }, curved, again, around, vary, off));
  node.classList.add('eb-keys-part');
  return node;
}
/** Says over the panel that a change becomes a key, and at which moment. */
export function recordingLine(studio: Studio, { also }: Binder): HTMLElement {
  const text = h('span'), node = h('p', { class: 'eb-at-marker' }, h('b', {}, 'Recording. '), text);
  also(() => {
    const { keying } = studio, it = keying.subject;
    node.hidden = !keying.recording || !it;
    if (it) text.textContent = it.kind === 'step' ? 'What you change becomes a key at the marker.' : 'Size, opacity, roll, color and way become keys at the marker.';
  });
  return node;
}
/** Marks a setting that has keys. */
export function marksOf(studio: Studio, { also }: Binder, step: () => Step) {
  return <T extends HTMLElement>(node: T, id: Parameters<Studio['keying']['keyed']>[1]): T => {
    also(() => node.classList.toggle('eb-has-key', studio.keying.keyed(step(), id)));
    return node;
  };
}
