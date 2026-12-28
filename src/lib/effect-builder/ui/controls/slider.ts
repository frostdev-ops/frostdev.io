// A slider with a name and a field for the exact number. The range that was seen to look right is drawn as a thicker part; going past it is allowed.
import { attributes, h, vars } from '../dom.ts';
import { clamp, round } from '../../model/values.ts';
import { numberField, numberSpeaks, shown } from './number.ts';
import { numbersIn, speaks } from './value.ts';

export interface Control<T> {
  node: HTMLElement;
  set(value: T): void;
}
export type Scale = 'double' | 'even' | 'fine';
export interface SliderOptions {
  label: string;
  tip?: string;
  /** ends of the slider; the field goes further when "least" and "most" do */
  min: number;
  max: number;
  least?: number;
  most?: number;
  step: number;
  unit?: string;
  /** double: every same way doubles. fine: more room for what is small. */
  scale?: Scale;
  good?: readonly [number, number] | null;
  /** the only values that work */
  only?: readonly number[];
  /** a mark at the usual value; a double click goes there */
  usual?: number;
  /** why it does not do all */
  why?: string;
  change(value: number): void;
  done(): void;
}

const STEPS = 1000;
/** Places on the slider, 0..1, for values and back. */
export function scaleOf(o: Pick<SliderOptions, 'min' | 'max' | 'scale'>): { to(value: number): number; from(place: number): number } {
  const { min, max } = o;
  if (o.scale === 'double') {
    const low = Math.log2(min), wide = Math.log2(max) - low;
    return { to: (v) => (Math.log2(Math.max(v, min)) - low) / wide, from: (p) => 2 ** (low + p * wide) };
  }
  const bend = o.scale === 'fine' ? 2.2 : 1;
  return { to: (v) => clamp((v - min) / (max - min), 0, 1) ** (1 / bend), from: (p) => min + p ** bend * (max - min) };
}

export function slider(o: SliderOptions): Control<number> {
  const scale = scaleOf(o);
  const place = (v: number) => clamp(scale.to(v), 0, 1);
  const input = h('input', { type: 'range', min: 0, max: STEPS, step: 1, 'aria-label': o.label, 'aria-description': o.tip });
  const good = o.good ? h('i', { class: 'eb-good', vars: { left: `${place(o.good[0]) * 100}%`, right: `${100 - place(o.good[1]) * 100}%` } }) : null;
  const dots = o.only?.map((v) => h('i', { class: 'eb-dot', vars: { left: `${place(v) * 100}%` } }));
  const usual = o.usual === undefined ? null : h('i', { class: 'eb-usual', vars: { left: `${place(o.usual) * 100}%` } });
  const track = h('span', { class: 'eb-track' }, good, dots, usual, input);
  const field = numberField({ label: `${o.label}, exact`, min: o.least ?? o.min, max: o.most ?? o.max, step: o.step, unit: o.unit, change: (v) => (paint(v), o.change(v)), done: o.done });
  const node = h('div', { class: 'eb-knob' }, h('span', { class: 'eb-knob-name', 'data-tip': o.tip }, o.label), track, field.node, o.why ? h('p', { class: 'eb-why' }, o.why) : null);
  numberSpeaks(node, field, o.label, o.usual === undefined ? undefined : shown(o.usual, o.step));
  const paint = (value: number) => {
    input.value = String(Math.round(place(value) * STEPS));
    vars(track, { '--p': String(place(value)) });
    const out = o.good && (value < o.good[0] - 1e-6 || value > o.good[1] + 1e-6);
    attributes(input, { 'aria-valuetext': `${shown(value, o.step)}${o.unit ? ` ${o.unit}` : ''}${out ? ', outside of what was seen to look right' : ''}` });
    node.classList.toggle('eb-out', Boolean(out));
  };
  const pick = (p: number): number => {
    const raw = scale.from(p);
    if (o.only) return o.only.reduce((best, v) => (Math.abs(place(v) - p) < Math.abs(place(best) - p) ? v : best));
    if (o.usual !== undefined && Math.abs(place(o.usual) - p) < 0.012) return o.usual;
    const step = o.scale === 'even' || !o.scale ? o.step : Math.max(o.step, 10 ** (Math.floor(Math.log10(Math.max(raw, 1e-3))) - 1));
    return clamp(round(Math.round(raw / step) * step, 4), o.min, o.max);
  };
  const send = (value: number) => {
    paint(value);
    field.set(value);
    now = value;
    o.change(value);
  };
  let now = o.min;
  input.addEventListener('input', () => send(pick(Number(input.value) / STEPS)));
  input.addEventListener('change', o.done);
  input.addEventListener('dblclick', () => o.usual !== undefined && (send(o.usual), o.done()));
  // arrow keys go by steps one can hear, not by thousandths of the way
  input.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (!way) return;
    e.preventDefault();
    if (o.only) {
      const list = [...o.only].sort((a, b) => a - b);
      const at = list.findIndex((v) => v >= now - 1e-6);
      send(list[clamp((at < 0 ? list.length - 1 : at) + Math.sign(way), 0, list.length - 1)]);
    } else if (o.scale === 'even' || !o.scale) send(clamp(round(now + way * Math.max(o.step, (o.max - o.min) / 100), 4), o.min, o.max));
    else {
      let next = pick(clamp(place(now) + way / 50, 0, 1));
      if (next === now) next = clamp(round(now + Math.sign(way) * o.step, 4), o.min, o.max);
      send(next);
    }
  });
  return {
    node,
    set(value) {
      now = value;
      paint(value);
      field.set(value);
    },
  };
}

/** Two ends on one track: something between them, a little different for each sprite. */
export function rangeSlider(o: Omit<SliderOptions, 'change' | 'good' | 'only' | 'usual'> & { change(low: number, high: number): void }): Control<[number, number]> {
  const scale = scaleOf(o);
  let now: [number, number] = [o.min, o.min];
  const place = (v: number) => clamp(scale.to(v), 0, 1);
  const inputs = ['from', 'to'].map((end) => h('input', { type: 'range', min: 0, max: STEPS, step: 1, 'aria-label': `${o.label}, ${end}`, 'aria-description': o.tip }));
  const track = h('span', { class: 'eb-track eb-two' }, h('i', { class: 'eb-between' }), inputs);
  const text = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': `${o.label}, exact. One number, or two with a dash between them` });
  const node = h('div', { class: 'eb-knob eb-knob-ends' }, h('span', { class: 'eb-knob-name', 'data-tip': o.tip }, o.label), track, h('span', { class: 'eb-val' }, text, o.unit ? h('small', { 'aria-hidden': 'true' }, o.unit) : null));
  const paint = () => {
    inputs.forEach((input, i) => {
      input.value = String(Math.round(place(now[i]) * STEPS));
      attributes(input, { 'aria-valuetext': `${shown(now[i], o.step)}${o.unit ? ` ${o.unit}` : ''}` });
    });
    vars(track, { '--a': String(place(now[0])), '--b': String(place(now[1])) });
    if (document.activeElement !== text) text.value = now[0] === now[1] ? shown(now[0], o.step) : `${shown(now[0], o.step)}–${shown(now[1], o.step)}`;
  };
  const send = (low: number, high: number) => {
    now = [Math.min(low, high), Math.max(low, high)];
    paint();
    o.change(...now);
  };
  const pick = (p: number) => {
    const raw = scale.from(p), step = Math.max(o.step, 10 ** (Math.floor(Math.log10(Math.max(Math.abs(raw), 1e-3))) - 1));
    return clamp(round(Math.round(raw / step) * step, 4), o.min, o.max);
  };
  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      const value = pick(Number(input.value) / STEPS);
      if (i === 0) send(Math.min(value, now[1]), now[1]);
      else send(now[0], Math.max(value, now[0]));
    });
    input.addEventListener('change', o.done);
  });
  const hold = (v: number) => clamp(v, o.least ?? o.min, o.most ?? o.max);
  text.addEventListener('change', () => {
    const found = text.value.replaceAll(',', '.').match(/(?:^|(?<=[\s–]))-?\d*\.?\d+|\d*\.?\d+/g)?.map(Number).filter(Number.isFinite) ?? [];
    text.blur();
    if (found.length) send(hold(found[0]), hold(found[1] ?? found[0]));
    else paint();
    o.done();
  });
  text.addEventListener('keydown', (e) => e.key === 'Enter' && text.blur());
  speaks(node, { label: o.label, kind: 'range', now: () => text.value, read(words) {
    const found = numbersIn(words);
    if (found) (send(hold(found[0]), hold(found[1])), o.done());
    return !!found;
  } });
  return {
    node,
    set(value) {
      now = value;
      paint();
    },
  };
}
