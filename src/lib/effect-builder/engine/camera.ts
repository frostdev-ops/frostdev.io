// The camera: it goes round a point. Drag turns, the wheel goes nearer, right drag (or Shift) moves; two fingers do both; arrows, + and - too.
import { clamp, cross, dot, long, minus, plus, times, towards, type V3 } from './turn.ts';
import type { View as Looking } from '../types.ts';
import type { View } from './picture.ts';

interface Pose { target: V3; az: number; el: number; distance: number; fov: number }
const RAD = Math.PI / 180, FLOOR = 0.35, FOV = 40;
const back = (az: number, el: number): V3 => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];

export class Camera {
  private goal: Pose = { target: [0, 1, 0], az: 205, el: 10, distance: 6, fov: FOV };
  private now: Pose = { ...this.goal };
  private fingers = new Map<number, [number, number]>();
  private readonly canvas: HTMLCanvasElement;
  private readonly changed: () => void;
  private readonly off = new AbortController();
  /** goes there at once */
  still = false;
  /** somebody turned it themselves since it was last put somewhere */
  touched = false;
  /** how it stood last, for the picture */
  aspect = 16 / 9;

  constructor(canvas: HTMLCanvasElement, changed: () => void) {
    this.canvas = canvas;
    this.changed = changed;
    const on = <K extends keyof HTMLElementEventMap>(type: K, f: (e: HTMLElementEventMap[K]) => void): void => canvas.addEventListener(type, f, { signal: this.off.signal, passive: false });
    canvas.style.touchAction = 'none';
    if (canvas.tabIndex < 0) canvas.tabIndex = 0;
    // the right button moves it. With Shift the browser shows its own menu, as everywhere
    on('contextmenu', (e) => e.shiftKey || e.preventDefault());
    on('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const gone = (e: PointerEvent): void => { this.fingers.delete(e.pointerId); };
    on('pointerup', gone);
    on('pointercancel', gone);
    on('pointermove', (e) => {
      const had = this.fingers.get(e.pointerId);
      // (a browser may put in a move without a button when the picture under the pointer changes: nobody pulls then)
      if (!had || !e.buttons) return;
      const [dx, dy] = [e.clientX - had[0], e.clientY - had[1]], other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
      this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (other) {
        const before = Math.hypot(had[0] - other[0], had[1] - other[1]), after = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
        this.zoom(before / Math.max(after, 1));
        this.move(dx / 2, dy / 2);
      } else if (e.buttons & 6 || e.shiftKey) this.move(dx, dy);
      else this.turn(-dx * 0.3, dy * 0.3);
    });
    on('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1), -240, 240) * (e.ctrlKey ? 0.01 : 0.0015)));
    });
    on('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const way = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (way) e.shiftKey ? this.move(way[0] * 30, way[1] * 30) : this.turn(-way[0] * 8, way[1] * 5);
      else if (e.key === '+' || e.key === '=') this.zoom(0.85);
      else if (e.key === '-') this.zoom(1 / 0.85);
      else return;
      e.preventDefault();
    });
  }
  private put(change: Partial<Pose>): void {
    Object.assign(this.goal, change);
    this.touched = true;
    this.changed();
  }
  turn(az: number, el: number): void {
    this.put({ az: this.goal.az + az, el: clamp(this.goal.el + el, -20, 89) });
  }
  zoom(by: number): void {
    this.put({ distance: clamp(this.goal.distance * by, 0.5, 160) });
  }
  private move(dx: number, dy: number): void {
    const b = back(this.goal.az, this.goal.el), r0 = cross(b, [0, 1, 0]), r = times(r0, 1 / long(r0)), u = cross(r, b);
    const k = (2 * this.goal.distance * Math.tan((this.goal.fov * RAD) / 2)) / Math.max(this.canvas.clientHeight, 1);
    const t = plus(plus(this.goal.target, times(r, -dx * k)), times(u, dy * k));
    this.put({ target: [clamp(t[0], -40, 40), clamp(t[1], 0, 40), clamp(t[2], -40, 40)] });
  }
  /** From which side it looks. */
  get side(): { az: number; el: number } {
    return this.goal;
  }
  /** Where it looks from or is going, in the words of a project: its yaw counts the other way round. */
  looking(): Looking {
    const { target, az, el, distance, fov } = this.goal, r = (v: number): number => Math.round(v * 1000) / 1000 + 0;
    return { at: [r(target[0]), r(target[1]), r(target[2])], yaw: r(-az - Math.round(-az / 360) * 360), pitch: r(el), distance: r(distance), fov: r(fov) };
  }
  look({ at, yaw, pitch, distance, fov }: Looking): void {
    this.goal = { target: [clamp(at[0], -40, 40), clamp(at[1], 0, 40), clamp(at[2], -40, 40)], az: -yaw, el: clamp(pitch, -20, 89), distance: clamp(distance, 0.5, 160), fov: clamp(fov, 5, 120) };
    this.now = { ...this.goal };
    this.touched = true;
    this.changed();
  }
  /** Round by itself, degrees. */
  round(by: number): void {
    this.goal.az += by;
    this.now.az += by;
  }

  /** Keep up even with a fast swing. Turning and zooming are still the viewer's. */
  follow(at: V3): void {
    this.now.target = this.goal.target = at;
  }

  /** To where all these points are in the picture, seen from this side. */
  frame(points: V3[], az: number, el: number, now: boolean): void {
    const b = back(az, el), f = times(b, -1), r0 = cross([0, 1, 0], f), r = times(r0, 1 / long(r0)), u = cross(f, r), side = (v: V3): [number, number] => {
      const all = points.map((p) => dot(p, v));
      return [Math.min(...all), Math.max(...all)];
    };
    const [[a0, a1], [b0, b1], [c0, c1]] = [side(r), side(u), side(f)], target = plus(plus(times(r, (a0 + a1) / 2), times(u, (b0 + b1) / 2)), times(f, (c0 + c1) / 2));
    const ty = Math.tan((FOV * RAD) / 2) * 0.9, tx = ty * this.aspect;
    let distance = 2.4;
    for (const p of points) {
      const q = minus(p, target);
      distance = Math.max(distance, Math.abs(dot(q, r)) / tx - dot(q, f), Math.abs(dot(q, u)) / ty - dot(q, f));
    }
    const turns = Math.round((this.goal.az - az) / 360) * 360;
    this.goal = { target, az: az + turns, el, distance: Math.min(distance, 160), fov: FOV };
    if (now || this.still) this.now = { ...this.goal };
    this.touched = false;
    this.changed();
  }
  /** A step toward where it is going. true: it is not there yet. */
  step(seconds: number): boolean {
    const { goal, now } = this, k = this.still ? 1 : 1 - Math.exp(-seconds / 0.07);
    const far = Math.abs(goal.az - now.az) + Math.abs(goal.el - now.el) + (100 * (Math.abs(goal.distance - now.distance) + long(minus(goal.target, now.target)))) / now.distance;
    if (far < 0.02 || k === 1) {
      this.now = { ...goal };
      return false;
    }
    this.now = { target: plus(now.target, times(minus(goal.target, now.target), k)), az: now.az + (goal.az - now.az) * k, el: now.el + (goal.el - now.el) * k, distance: now.distance + (goal.distance - now.distance) * k, fov: now.fov + (goal.fov - now.fov) * k };
    return true;
  }
  view(): View {
    const { target, az, el, distance, fov } = this.now, eye = plus(target, times(back(az, el), distance));
    eye[1] = Math.max(eye[1], FLOOR);
    return { eye, turn: towards(minus(target, eye)), fov, distance };
  }
  dispose(): void {
    this.off.abort();
  }
}
