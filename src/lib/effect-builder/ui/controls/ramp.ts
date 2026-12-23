// The colors of a sprite from its birth to its end. A press on a dot picks its color, pulling moves it, a double click on the band adds one.
import type { Gradient } from '../../types.ts';
import { attributes, drag, h, vars } from '../dom.ts';
import { clamp, parseHex, round, toHex, type Rgb } from '../../model/values.ts';
import { colorField } from './color.ts';
import type { Control } from './slider.ts';

type Stop = [number, string];
export function stopsOf(color: Gradient | undefined): Stop[] {
  if (color === undefined) return [[0, '#ffffff'], [1, '#ffffff']];
  if (typeof color === 'string') return [[0, color], [1, color]];
  if (Array.isArray(color)) return color.length < 2 ? [[0, color[0] ?? '#ffffff'], [1, color[0] ?? '#ffffff']] : color.map((c, i) => [i / (color.length - 1), c]);
  return color.keys.map(([t, c]) => [t, c]);
}
export function gradientOf(stops: readonly Stop[]): Gradient | undefined {
  const p = stops.map(([t, c]): Stop => [round(t, 3), c.toLowerCase()]);
  if (p.every((x) => x[1] === p[0][1])) return p[0][1] === '#ffffff' ? undefined : p[0][1];
  return p.every((x, i) => Math.abs(x[0] - i / (p.length - 1)) < 0.004) ? p.map((x) => x[1]) : { keys: p };
}
const between = (stops: readonly Stop[], t: number): string => {
  const at = stops.findIndex((x) => x[0] >= t);
  if (at <= 0) return (at < 0 ? stops.at(-1)! : stops[0])[1];
  const [a, b] = [stops[at - 1], stops[at]], u = (t - a[0]) / Math.max(b[0] - a[0], 1e-6);
  const [x, y] = [parseHex(a[1]) ?? [1, 1, 1], parseHex(b[1]) ?? [1, 1, 1]];
  return toHex(x.map((v, i) => v + (y[i] - v) * u) as Rgb);
};
/** A color with the play's tint over it, as one sees it. */
export function tinted(color: string, tint: string): string {
  const [a, b] = [parseHex(color) ?? [1, 1, 1], parseHex(tint) ?? [1, 1, 1]];
  return toHex(a.map((v, i) => v * b[i]) as Rgb);
}

export function colorRamp(o: { change(color: Gradient | undefined): void; done(): void }): Control<Gradient | undefined> & { tint(hex: string): void } {
  let stops: Stop[] = stopsOf(undefined);
  let tint = '#ffffff';
  let chosen = 0;
  const band = h('div', { class: 'eb-ramp-band' });
  const dots = h('div', { class: 'eb-ramp-dots' });
  const send = () => {
    paint();
    o.change(gradientOf(stops));
  };
  const field = colorField({ label: 'Color of this point', done: o.done, change: (hex) => ((stops = stops.with(chosen, [stops[chosen][0], hex])), send()) });
  const hint = h('span', { class: 'eb-faint' });
  const paint = () => {
    vars(band, { background: `linear-gradient(90deg, ${stops.map(([t, c]) => `${tinted(c, tint)} ${round(t * 100, 1)}%`).join(', ')})` });
    if (dots.childElementCount !== stops.length) dots.replaceChildren(...stops.map((_, i) => dot(i)));
    stops.forEach(([t, c], i) => {
      const node = dots.children[i] as HTMLElement;
      vars(node, { left: `${t * 100}%`, '--c': tinted(c, tint) });
      attributes(node, { 'aria-pressed': String(i === chosen), 'aria-label': `Color at ${Math.round(t * 100)} percent of its life: ${c}` });
    });
    field.set(stops[chosen][1]);
    hint.textContent = stops.every((x) => x[1].toLowerCase() === '#ffffff') ? 'takes the effect’s color' : 'times the effect’s color';
  };
  const place = (e: MouseEvent) => clamp((e.clientX - band.getBoundingClientRect().left) / band.getBoundingClientRect().width, 0, 1);
  const drop = (i: number) => {
    if (stops.length < 3) return;
    stops = stops.toSpliced(i, 1);
    if (i === 0) stops = stops.with(0, [0, stops[0][1]]);
    if (i === stops.length) stops = stops.with(i - 1, [1, stops[i - 1][1]]);
    chosen = clamp(chosen, 0, stops.length - 1);
    send();
    o.done();
  };
  const move = (i: number, t: number) => {
    if (i === 0 || i === stops.length - 1) return;
    stops = stops.with(i, [clamp(t, stops[i - 1][0] + 0.01, stops[i + 1][0] - 0.01), stops[i][1]]);
    send();
  };
  const choose = (i: number) => {
    chosen = i;
    paint();
  };
  function dot(i: number): HTMLElement {
    const node = h('button', { type: 'button', on: { click: () => choose(i) } });
    drag(node, () => {
      choose(i);
      return { move: (e) => move(i, place(e)), end: () => o.done() };
    });
    node.addEventListener('keydown', (e) => {
      const way = { ArrowLeft: -0.02, ArrowRight: 0.02 }[e.key];
      if (way) move(i, stops[i][0] + way);
      else if (e.key === 'Delete' || e.key === 'Backspace') drop(i);
      else if (e.key === '+' || e.key === 'Insert') add(i < stops.length - 1 ? (stops[i][0] + stops[i + 1][0]) / 2 : (stops[i][0] + stops[i - 1][0]) / 2);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    return node;
  }
  const add = (t: number) => {
    if (stops.length >= 8) return;
    const at = stops.findIndex((x) => x[0] > t);
    if (at < 1) return;
    stops = stops.toSpliced(at, 0, [t, between(stops, t)]);
    chosen = at;
    send();
    o.done();
  };
  band.addEventListener('dblclick', (e) => add(place(e)));
  return {
    node: h('div', { class: 'eb-ramp', 'data-tip': undefined }, h('div', { class: 'eb-ramp-line' }, band, dots), h('div', { class: 'eb-ramp-foot' }, h('span', {}, 'Color'), hint, field.node)),
    tint(hex) {
      tint = hex;
      paint();
    },
    set(color) {
      stops = stopsOf(color);
      chosen = clamp(chosen, 0, stops.length - 1);
      paint();
    },
  };
}
