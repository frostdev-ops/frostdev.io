// A curve over the life of a sprite. Points can be pulled, a double click adds one, Delete takes one away.
import type { Curve } from '../../types.ts';
import { attributes, drag, h, newId, s, vars } from '../dom.ts';
import { pointsOf, valueAt } from '../light.ts';
import { clamp, round } from '../../model/values.ts';
import { numberField } from './number.ts';
import type { Control } from './slider.ts';

const W = 140, H = 84, PAD = 9;
type Point = [number, number];
const X = (t: number): number => PAD + t * (W - 2 * PAD);

/** What a file holds for these points: one number, a plain list where they stand evenly, or places with values. */
export function curveOf(points: readonly Point[]): Curve {
  const p = points.map(([t, v]): Point => [round(t, 3), round(v, 4)]);
  if (p.every((x) => x[1] === p[0][1])) return p[0][1];
  return p.every((x, i) => Math.abs(x[0] - i / (p.length - 1)) < 0.004) ? p.map((x) => x[1]) : { keys: p };
}

export function curveEditor(o: { label: string; tip: string; unit: 'm' | '%'; most: number; change(curve: Curve): void; done(): void }): Control<Curve | undefined> & { color(hex: string): void } {
  let points: Point[] = [[0, 1], [1, 1]];
  let top = 1;
  let held = false;
  let chosen = -1;
  const id = newId('curve');
  const Y = (v: number) => H - 10 - clamp(v / top, 0, 1.06) * (H - 22);
  const area = s('path', { fill: `url(#${id})` }), line = s('path', { class: 'eb-curve-line' }), dots = s('g');
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'eb-curve', role: 'group', 'aria-label': `${o.label} over its life` },
    s('defs', {}, s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { 'stop-color': 'currentColor', 'stop-opacity': 0.6 }), s('stop', { offset: 1, 'stop-color': 'currentColor', 'stop-opacity': 0.05 }))),
    s('path', { class: 'eb-map-grid', d: `M${PAD} ${H - 10 - (H - 22)}H${W - PAD}M${PAD} ${H - 10 - (H - 22) / 2}H${W - PAD}` }), area, line, dots);

  const factor = o.unit === '%' ? 100 : 1;
  const peak = numberField({ label: `${o.label}, the most`, min: 0, max: o.most * factor, step: o.unit === '%' ? 1 : 0.01, unit: o.unit, done: o.done,
    change(value) {
      const was = Math.max(...points.map((p) => p[1]));
      points = points.map(([t, v]) => [t, was > 0 ? (v * value) / factor / was : value / factor]);
      send();
    } });
  const word = (p: Point) => `${round(p[1] * factor, 2)} ${o.unit === '%' ? 'percent' : 'meters'} at ${Math.round(p[0] * 100)} percent of its life`;
  const paint = () => {
    const high = Math.max(...points.map((p) => p[1]));
    if (!held) top = o.unit === '%' ? Math.max(1, high) : Math.max(high, 0.02);
    const d = points.map(([t, v], i) => `${i ? 'L' : 'M'}${round(X(t), 1)} ${round(Y(v), 1)}`).join('');
    attributes(line, { d });
    attributes(area, { d: `${d}L${X(1)} ${Y(0)}L${X(0)} ${Y(0)}Z` });
    if (dots.childElementCount !== points.length) dots.replaceChildren(...points.map((_, i) => dot(i)));
    points.forEach((p, i) => attributes(dots.children[i], { transform: `translate(${round(X(p[0]), 1)} ${round(Y(p[1]), 1)})`, 'aria-valuenow': round(p[1] * factor, 2), 'aria-valuetext': word(p) }));
    peak.set(round(high * factor, 3));
  };
  const send = () => {
    paint();
    o.change(curveOf(points));
  };
  const move = (i: number, t: number, v: number) => {
    const low = i ? points[i - 1][0] + 0.01 : 0, high = i < points.length - 1 ? points[i + 1][0] - 0.01 : 1;
    points = points.with(i, [i === 0 ? 0 : i === points.length - 1 ? 1 : clamp(t, low, high), clamp(v, 0, o.most)]);
    send();
  };
  const drop = (i: number) => {
    if (points.length < 3 || i === 0 || i === points.length - 1) return;
    points = points.toSpliced(i, 1);
    send();
    o.done();
    (dots.children[Math.min(i, points.length - 1)] as SVGElement | undefined)?.focus();
  };
  const place = (e: MouseEvent): Point => {
    const box = svg.getBoundingClientRect();
    return [clamp((((e.clientX - box.left) / box.width) * W - PAD) / (W - 2 * PAD), 0, 1), (Math.max(0, H - 10 - ((e.clientY - box.top) / box.height) * H) / (H - 22)) * top];
  };
  function dot(i: number): SVGGElement {
    const node = s('g', { class: 'eb-curve-dot', tabindex: 0, role: 'slider', 'aria-label': `${o.label}, point ${i + 1}`, 'aria-valuemin': 0 }, s('circle', { r: 11, class: 'eb-hit' }), s('circle', { r: 4.2 }));
    drag(node, (e) => {
      e.preventDefault();
      node.focus({ preventScroll: true });
      held = true;
      chosen = i;
      return {
        move: (e) => move(chosen, ...place(e)),
        end() {
          held = false;
          paint();
          o.done();
        },
      };
    });
    node.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      drop(i);
    });
    node.addEventListener('keydown', (e) => {
      const [t, v] = points[i];
      const much = (e.shiftKey ? 0.1 : 0.02) * (e.key.endsWith('Up') || e.key.endsWith('Down') ? top : 1);
      if (e.key === 'ArrowUp') move(i, t, v + much);
      else if (e.key === 'ArrowDown') move(i, t, v - much);
      else if (e.key === 'ArrowLeft') move(i, t - much, v);
      else if (e.key === 'ArrowRight') move(i, t + much, v);
      else if (e.key === 'Delete' || e.key === 'Backspace') drop(i);
      else if (e.key === '+' || e.key === 'Insert') add([(t + (points[i + 1] ?? points[i - 1])[0]) / 2, 0], true);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    return node;
  }
  const add = ([t, v]: Point, onLine = false) => {
    if (points.length >= 16) return;
    const at = points.findIndex((p) => p[0] > t);
    if (at < 1) return;
    points = points.toSpliced(at, 0, [t, onLine ? valueAt(points, t) : v]);
    send();
    o.done();
    (dots.children[at] as SVGElement).focus();
  };
  svg.addEventListener('dblclick', (e) => add(place(e)));

  const node = h('figure', { class: 'eb-curve-box' }, h('figcaption', {}, h('span', { 'data-tip': o.tip }, o.label), peak.node), svg);
  return {
    node,
    color: (hex) => vars(svg, { color: hex }),
    set(curve) {
      if (held) return;
      points = pointsOf(curve, o.unit === '%' ? 1 : 0.25);
      paint();
    },
  };
}
