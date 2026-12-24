// A small picture of a preset that moves: a spark that goes the preset's way, grows, turns and fades as its keys say. One clock moves all of them,
// and only those one sees. For those who asked for less motion the spark stands still on its way.
import { valueAt } from '../model/keys.ts';
import type { LayerKeys, Spot } from '../types.ts';
import { h } from './dom.ts';
import { presetKeys, type Preset } from './presets.ts';

const W = 64, H = 44, ROUND = 1700, REST = 350;
interface Film {
  /** x, y, size, turn, light at moments from 0 to 1 */
  at(t: number): [number, number, number, number, number];
  best: number;
}
const films = new Map<string, Film>();
function film(preset: Preset): Film {
  const keys: LayerKeys = presetKeys(preset, 'layer');
  const flat = (t: number): [number, number] => {
    const [side, up, ahead] = (valueAt(keys.place, t, keys.curved) ?? [0, 0, 0]) as Spot;
    // a little from the right and from above
    return [side * 0.94 + ahead * 0.5, up - ahead * 0.16 + side * 0.06];
  };
  const way = Array.from({ length: 61 }, (_, i) => flat(i / 60)), xs = way.map((p) => p[0]), ys = way.map((p) => p[1]);
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((W - 22) / Math.max(right - left, 0.9), (H - 20) / Math.max(high - low, 0.9));
  const made: Film = {
    at(t) {
      const [x, y] = flat(t);
      return [W / 2 + (x - (left + right) / 2) * scale, H / 2 - (y - (low + high) / 2) * scale, valueAt(keys.size, t) ?? 1, ((valueAt(keys.roll, t) ?? 0) * Math.PI) / 180, valueAt(keys.alpha, t) ?? 1];
    },
    best: 0,
  };
  made.best = ({ slam: 0.3, throw: 0.7, spiral: 0.62, orbit: 0.86, shake: 0.18, pulse: 0.12, swing: 0.4 } as Record<string, number>)[preset.id] ?? 0.5;
  return made;
}

function paint(canvas: HTMLCanvasElement, { at }: Film, t: number): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  c.clearRect(0, 0, W, H);
  c.lineCap = 'round';
  // the whole way, faint, then what lies just behind
  c.strokeStyle = '#ffffff2b';
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i <= 60; i++) c[i ? 'lineTo' : 'moveTo'](at(i / 60)[0], at(i / 60)[1]);
  c.stroke();
  for (let i = 9; i > 0; i--) {
    const a = at(Math.max(0, t - i * 0.018)), b = at(Math.max(0, t - (i - 1) * 0.018));
    c.strokeStyle = `rgba(255, 150, 88, ${0.42 * (1 - i / 10) * b[4]})`;
    c.lineWidth = 4.5 * (1 - i / 12);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  }
  const [x, y, size, turn, light] = at(t), r = 6.2 * size;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.globalAlpha = Math.max(light, 0.06);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.7);
  glow.addColorStop(0, '#ff8745aa');
  glow.addColorStop(1, '#ff874500');
  c.fillStyle = glow;
  c.fillRect(-r * 1.7, -r * 1.7, r * 3.4, r * 3.4);
  // a star with one long arm, so that one sees it turn
  c.fillStyle = '#fff4ec';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const long = i === 0 ? r * 1.25 : i % 2 ? r * 0.3 : r * 0.82, a = (i / 8) * 2 * Math.PI - Math.PI / 2;
    c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * long, Math.sin(a) * long);
  }
  c.fill();
  c.restore();
}

const seen = new Map<HTMLCanvasElement, Film>();
let running = 0, last = 0;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function next(now: number): void {
  for (const canvas of seen.keys()) if (!canvas.isConnected) seen.delete(canvas);
  running = seen.size ? requestAnimationFrame(next) : 0;
  // small things need no more than thirty pictures a second
  if (now - last < 30) return;
  last = now;
  const t = Math.min(1, (now % (ROUND + REST)) / ROUND);
  for (const [canvas, it] of seen) paint(canvas, it, t);
}
const watch = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const canvas = target as HTMLCanvasElement, it = films.get(canvas.dataset.preset!)!;
    if (!isIntersecting) seen.delete(canvas);
    else if (still()) paint(canvas, it, it.best);
    else seen.set(canvas, it);
  }
  if (seen.size) running ||= requestAnimationFrame(next);
});

export function presetPicture(preset: Preset): HTMLCanvasElement {
  if (!films.has(preset.id)) films.set(preset.id, film(preset));
  const canvas = h('canvas', { width: W * 2, height: H * 2, 'data-preset': preset.id, 'aria-hidden': 'true' });
  watch?.observe(canvas);
  return canvas;
}
