// Where an effect stands: two small maps, one from above and one from the side, on which it can be pulled about.
import { attributes, drag, h, s, vars } from '../dom.ts';
import { clamp, round } from '../../model/values.ts';

export interface Spot {
  side: number;
  ahead: number;
  up: number;
  yaw: number;
}
export interface PlaceState extends Spot {
  /** half of how wide it is, and how high it stands while nobody says a height, in meters */
  radius: number;
  base: number;
  flat: boolean;
  /** it has a direction worth showing */
  points: boolean;
  color: string;
}
const W = 140, H = 124, CX = W / 2, CY = 62, FLOOR = 104;
const snap = (v: number): number => (Math.abs(v) < 0.06 ? 0 : round(Math.round(v * 20) / 20, 2));

export function placeMaps(o: { change(spot: Partial<Spot>): void; done(): void }): { node: HTMLElement; set(state: PlaceState): void } {
  let now: PlaceState = { side: 0, ahead: 0, up: 0, yaw: 0, radius: 1, base: 0, flat: true, points: false, color: '#fff' };
  let scale = 20;
  let held = false;
  let dropped = 0;

  const map = (label: string) => s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'eb-map', role: 'group', 'aria-label': label });
  const grid = () => s('g', { class: 'eb-map-grid' });
  const area = () => s('ellipse', { class: 'eb-map-area' });
  const knob = (label: string) => s('g', { class: 'eb-map-knob', tabindex: 0, role: 'slider', 'aria-label': label }, s('circle', { r: 13, class: 'eb-hit' }), s('circle', { r: 6.5, class: 'eb-map-dot' }));

  const above = map('From above'), aboveGrid = grid(), aboveArea = area(), aboveKnob = knob('Place from above. Arrow keys move it');
  const arrow = s('g', { class: 'eb-map-arrow', tabindex: 0, role: 'slider', 'aria-label': 'Direction. Arrow keys turn it', 'aria-valuemin': -180, 'aria-valuemax': 180 }, s('circle', { r: 11, class: 'eb-hit' }), s('path', { d: 'M0-6 5 3H-5Z' }));
  const body = s('ellipse', { class: 'eb-map-body' });
  above.append(aboveGrid, aboveArea, body, arrow, aboveKnob, s('text', { x: 8, y: H - 7 }, 'from above'));

  const side = map('From the side'), sideGrid = grid(), sideArea = area(), sideKnob = knob('Height. Arrow keys up and down move it');
  const person = s('path', { class: 'eb-map-body', d: 'M0-45a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 0 0 0-6.8ZM-4-36.5h8v18H2.5V0H.5V-17.5h-1V0h-2V-18.5H-4Z' });
  const pole = s('path', { class: 'eb-map-pole' });
  side.append(sideGrid, person, sideArea, pole, sideKnob, s('text', { x: 8, y: 16 }, 'from the side'));

  const height = () => (now.up !== 0 ? now.up : now.base);
  const at = (node: Element, x: number, y: number, more = '') => node.setAttribute('transform', `translate(${round(x, 1)} ${round(y, 1)})${more}`);
  const paint = () => {
    if (!held) scale = Math.min(26, 44 / Math.max(now.radius, 0.8), 52 / Math.max(Math.hypot(now.side, now.ahead), 0.1), 92 / Math.max(height() + 0.4, 1));
    const lines = Math.min(12, Math.floor(80 / scale));
    const every = scale < 9 ? 5 : 1;
    aboveGrid.replaceChildren(
      ...Array.from({ length: Math.floor(lines / every) }, (_, i) => s('circle', { cx: CX, cy: CY, r: (i + 1) * every * scale })),
      s('path', { d: `M${CX} 0V${H}M0 ${CY}H${W}` }),
    );
    sideGrid.replaceChildren(
      s('path', { d: `M0 ${FLOOR}H${W}`, class: 'eb-floor' }),
      ...Array.from({ length: Math.floor(96 / scale / every) }, (_, i) => (i + 1) * every).flatMap((m) => [s('path', { d: `M0 ${FLOOR - m * scale}H${W}` }), s('text', { x: W - 5, y: FLOOR - m * scale + 11, 'text-anchor': 'end' }, String(m))]),
    );
    const r = now.radius * scale, x = CX + now.side * scale, y = CY - now.ahead * scale, high = FLOOR - Math.max(-0.6, height()) * scale, z = CX + now.ahead * scale;
    attributes(aboveArea, { cx: x, cy: y, rx: r, ry: r });
    attributes(body, { cx: CX, cy: CY, rx: 0.32 * scale, ry: 0.17 * scale });
    at(person, CX, FLOOR, ` scale(${round(scale / 25, 3)})`);
    attributes(sideArea, { cx: z, cy: high, rx: r, ry: now.flat ? 3 : r });
    attributes(pole, { d: `M${z} ${FLOOR}V${high}` });
    at(aboveKnob, x, y);
    at(sideKnob, z, high);
    const reach = Math.min(Math.max(r + 8, 18), 54), turn = (now.yaw * Math.PI) / 180;
    at(arrow, clamp(x + Math.sin(turn) * reach, 7, W - 7), clamp(y - Math.cos(turn) * reach, 7, H - 7), ` rotate(${round(now.yaw, 1)})`);
    attributes(aboveKnob, { 'aria-valuenow': now.side, 'aria-valuetext': `${now.side} meters to the right, ${now.ahead} meters ahead` });
    attributes(sideKnob, { 'aria-valuenow': now.up, 'aria-valuetext': `${round(height(), 2)} meters over the feet` });
    attributes(arrow, { 'aria-valuenow': now.yaw, 'aria-valuetext': `turned ${now.yaw} degrees` });
    vars(node, { '--c': now.color });
  };
  const send = (spot: Partial<Spot>) => {
    now = { ...now, ...spot };
    paint();
    o.change(spot);
  };
  const point = (svg: SVGSVGElement, e: PointerEvent): [number, number] => {
    const box = svg.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
  };
  const pull = (target: Element, svg: SVGSVGElement, move: (x: number, y: number, e: PointerEvent) => void) =>
    drag(target, (e) => {
      held = true;
      e.preventDefault();
      (target as SVGElement).focus({ preventScroll: true });
      return {
        move: (e) => move(...point(svg, e), e),
        end() {
          dropped = performance.now();
          held = false;
          paint();
          o.done();
        },
      };
    });
  pull(aboveKnob, above, (x, y) => send({ side: snap((x - CX) / scale), ahead: snap((CY - y) / scale) }));
  pull(sideKnob, side, (x, y, e) => send({ up: snap((FLOOR - y) / scale) || (now.base ? 0.01 : 0), ...(e.shiftKey ? {} : Math.abs(x - CX - now.ahead * scale) > 9 || now.ahead ? { ahead: snap((x - CX) / scale) } : {}) }));
  pull(arrow, above, (x, y, e) => {
    const degrees = (Math.atan2(x - CX - now.side * scale, CY - now.ahead * scale - y) * 180) / Math.PI;
    send({ yaw: e.shiftKey ? Math.round(degrees) : Math.round(degrees / 5) * 5 });
  });

  // a press on an empty place of a map brings it there
  const press = (svg: SVGSVGElement, act: (x: number, y: number) => Partial<Spot>) =>
    svg.addEventListener('click', (e) => {
      // the click at the end of a pull is none
      if ((e.target as Element).closest('[role=slider]') || performance.now() - dropped < 60) return;
      send(act(...point(svg, e as PointerEvent)));
      o.done();
    });
  press(above, (x, y) => ({ side: snap((x - CX) / scale), ahead: snap((CY - y) / scale) }));
  press(side, (_, y) => ({ up: snap((FLOOR - y) / scale) || (now.base ? 0.01 : 0) }));

  const keys = (target: Element, act: (way: [number, number], much: number) => Partial<Spot>) =>
    target.addEventListener('keydown', (e) => {
      const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[(e as KeyboardEvent).key];
      if (!way) return;
      e.preventDefault();
      e.stopPropagation();
      send(act(way, (e as KeyboardEvent).shiftKey ? 1 : 0.1));
    });
  keys(aboveKnob, ([x, y], much) => ({ side: round(now.side + x * much, 2), ahead: round(now.ahead + y * much, 2) }));
  keys(sideKnob, ([x, y], much) => ({ up: y ? round(height() + y * much, 2) : now.up, ahead: round(now.ahead + x * much, 2) }));
  keys(arrow, ([x, y], much) => ({ yaw: clamp(now.yaw + (x || y) * (much === 1 ? 45 : 5), -180, 180) }));

  const node = h('div', { class: 'eb-maps' }, h('figure', {}, above), h('figure', {}, side));
  return {
    node,
    set(state) {
      now = state;
      arrow.classList.toggle('eb-quiet', !state.points && !state.yaw);
      paint();
    },
  };
}
