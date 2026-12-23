// A small picture of a motion: its real sprites as dots with a trail, from the simulator itself. It moves while the pointer is over it.
import type { Layer, Motion } from '../types.ts';
import { effectNumbers } from '../engine/numbers.ts';
import { DRAWN, Play, Sprites, type Hooks } from '../engine/sim.ts';
import { SHADERS } from '../shaders/index.ts';
import { exampleOf } from './borrow.ts';
import { h } from './dom.ts';
import type { Data } from './state.ts';
import { alwaysSeen } from './switches.ts';

const WIDE = 116, HIGH = 88, STEP = 3, MOST = 60, TRAIL = 7, DOTS = 90;
interface Film {
  /** for each moment: x, y, size and brightness of every dot, on the picture */
  frames: Float32Array[];
  best: number;
}
const films = new Map<string, Promise<Film | null>>();
/** Seen from the front, a little from the right and from above. */
const LOOK = [Math.sin(0.12), Math.sin(0.25), 0, 1] as const;

async function film(data: Data, motion: Motion | null): Promise<Film | null> {
  const plain: Layer = { rate: 30, lifetime: 0.9, speed: [1.5, 2.5], spread: { cone: 35 }, gravity: 5, drag: 0.5, size: 0.1 };
  const example = motion ? exampleOf(data.library, motion) : plain;
  if (!example) return null;
  const layer = alwaysSeen(data.switches, example);
  let hooks: Hooks | null = null;
  if (motion) {
    const load = SHADERS[motion.shader];
    if (!load) return null;
    hooks = (await load()).motions[motion.mode] ?? null;
  }
  // what is left behind, or shows only on the move, needs something that carries it
  return follow(layer, hooks, 0) ?? follow(layer, hooks, 5);
}
/** The sprites of a layer while what carries it goes sideways, meters a second. null: nothing is seen. */
function follow(layer: Layer, hooks: Hooks | null, pace: number): Film | null {
  const play = new Play(effectNumbers({ particles: [{ ...layer, delay: 0 }] }), [hooks], [7919, 104729]);
  const sprites = new Sprites();
  const raw: number[][] = [];
  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < MOST * STEP; i++) {
    if (pace) play.place({ position: [(i / 60) * pace, 0, 0], rotation: [0, 0, 0, 1], scale: 1 });
    play.tick();
    if (i % STEP) continue;
    sprites.count = 0;
    play.draw(sprites, LOOK);
    const dots: number[] = [], every = Math.max(1, Math.ceil(sprites.count / DOTS));
    for (let k = 0; k < sprites.count; k += every) {
      const at = k * DRAWN, D = sprites.data;
      const x = (D[at] - (i / 60) * pace) * 0.86 + D[at + 2] * 0.5, y = D[at + 1] + (D[at + 2] * 0.86 - (D[at] - (i / 60) * pace) * 0.5) * 0.3;
      if (!Number.isFinite(x + y) || Math.abs(x) > 60 || Math.abs(y) > 60) continue;
      dots.push(x, y, Math.min(D[at + 7], D[at + 8]), D[at + 12]);
      left = Math.min(left, x);
      right = Math.max(right, x);
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    raw.push(dots);
    if (play.over) break;
  }
  if (!Number.isFinite(left)) return null;
  const scale = Math.min((WIDE - 22) / Math.max(right - left, 0.4), (HIGH - 22) / Math.max(high - low, 0.4), 60);
  const [mx, my] = [(left + right) / 2, (low + high) / 2];
  const frames = raw.map((dots) => Float32Array.from(dots, (v, i) => (i % 4 === 0 ? WIDE / 2 + (v - mx) * scale : i % 4 === 1 ? HIGH / 2 - (v - my) * scale : i % 4 === 2 ? Math.min(3.4, Math.max(1, v * scale * 0.16)) : v)));
  // the fullest moment, but not the very first
  const light = frames.map((x, i) => (i < 3 ? 0 : x.reduce((sum, v, k) => sum + (k % 4 === 3 ? v : 0), 0)));
  const top = Math.max(...light);
  return top > 0.3 ? { frames, best: light.indexOf(top) } : null;
}

function paint(canvas: HTMLCanvasElement, { frames }: Film, at: number): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  c.setTransform(canvas.width / WIDE, 0, 0, canvas.height / HIGH, 0, 0);
  c.clearRect(0, 0, WIDE, HIGH);
  c.fillStyle = '#fff';
  for (let back = TRAIL; back >= 0; back--) {
    const dots = frames[at - back];
    if (!dots) continue;
    for (let i = 0; i < dots.length; i += 4) {
      c.globalAlpha = Math.min(1, 0.15 + dots[i + 3]) * (back ? 0.32 * (1 - back / (TRAIL + 1)) : 0.95);
      c.beginPath();
      c.arc(dots[i], dots[i + 1], dots[i + 2] * (back ? 0.62 : 1), 0, 6.3);
      c.fill();
    }
  }
}

const queue: (() => Promise<void>)[] = [];
let working = false;
async function work(): Promise<void> {
  if (working) return;
  working = true;
  for (let next = queue.shift(); next; next = queue.shift()) {
    await next();
    await new Promise((r) => setTimeout(r));
  }
  working = false;
}
const waiting = new WeakMap<Element, () => void>();
const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) {
    seen!.unobserve(e.target);
    waiting.get(e.target)?.();
  }
}, { rootMargin: '80px' });

export function motionPicture(data: Data, motion: Motion | null): HTMLElement {
  const canvas = h('canvas', { width: WIDE * 2, height: HIGH * 2, 'aria-hidden': 'true' });
  const holder = h('span', { class: 'eb-shot eb-motion' }, canvas);
  const key = motion?.id ?? 'plain';
  let made: Film | null = null;
  waiting.set(holder, () => {
    queue.push(async () => {
      let it = films.get(key);
      if (!it) films.set(key, (it = film(data, motion).catch(() => null)));
      made = await it;
      holder.classList.add(made ? 'eb-there' : 'eb-missing');
      if (made) paint(canvas, made, made.best);
    });
    void work();
  });
  seen?.observe(holder);
  let running = 0;
  const run = () => {
    if (!made || running) return;
    const from = performance.now(), { frames } = made;
    const next = (now: number) => {
      if (!holder.isConnected || !running) return;
      paint(canvas, made!, Math.floor((now - from) / (1000 / 60) / STEP) % frames.length);
      running = requestAnimationFrame(next);
    };
    running = requestAnimationFrame(next);
  };
  const rest = () => {
    cancelAnimationFrame(running);
    running = 0;
    if (made) paint(canvas, made, made.best);
  };
  holder.addEventListener('pointerenter', run);
  holder.addEventListener('pointerleave', rest);
  return holder;
}
