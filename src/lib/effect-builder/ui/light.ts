// How bright an effect is at each moment, from its own numbers, for the rows of the time line. An estimate to look at: the stage does the real thing.
import type { Curve, Effect, Layer, Library, Light, OwnEffect, Project, Range, Step } from '../types.ts';
import { effectNamed } from '../model/library.ts';
import { flight, lengthOf } from '../model/prepare.ts';
import { effectOf, type Used } from '../model/project.ts';

export const mean = (r: Range | undefined, usual = 1): number => (r === undefined ? usual : Array.isArray(r) ? (r[0] + r[1]) / 2 : r);
export const most = (r: Range | undefined, usual = 1): number => (r === undefined ? usual : Array.isArray(r) ? Math.max(r[0], r[1]) : r);

/** The points of a curve, [time 0..1, value]. */
export function pointsOf(curve: Curve | undefined, usual = 1): [number, number][] {
  if (curve === undefined) return [[0, usual], [1, usual]];
  if (typeof curve === 'number') return [[0, curve], [1, curve]];
  // an array has a "keys" of its own, so arrays come first
  if (Array.isArray(curve)) return curve.length < 2 ? [[0, curve[0] ?? usual], [1, curve[0] ?? usual]] : curve.map((v, i) => [i / (curve.length - 1), v]);
  if ('linear' in curve) return [[0, curve.linear[0]], [1, curve.linear[1]]];
  return curve.keys.map(([t, v]) => [t, v]);
}
export function valueAt(points: readonly [number, number][], t: number): number {
  const next = points.findIndex((p) => p[0] >= t);
  if (next < 0) return points.at(-1)![1];
  if (next === 0) return points[0][1];
  const [a, b] = [points[next - 1], points[next]];
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / Math.max(b[0] - a[0], 1e-6);
}

type Glow = (t: number, end: number) => number;
function layerGlow(layer: Layer): Glow {
  const life = Math.max(mean(layer.lifetime), 0.02);
  const delay = layer.delay ?? 0;
  const sizes = pointsOf(layer.size, 0.25), alphas = pointsOf(layer.alpha, 1);
  const N = 32;
  const table = Array.from({ length: N + 1 }, (_, i) => Math.max(valueAt(alphas, i / N), 0) * Math.min(Math.max(valueAt(sizes, i / N), 0), 6) ** 1.2 * (layer.intensity ?? 1));
  const one = (age: number): number => (age < 0 || age >= life ? 0 : table[Math.round((age / life) * N)]);
  const round = Math.max(layer.duration ?? 1, 0.05);
  return (t, end) => {
    const until = Math.min(layer.duration !== undefined && !layer.loop ? delay + layer.duration : Infinity, end);
    let sum = 0;
    if (layer.burst) {
      if (!layer.loop) sum += layer.burst * one(t - delay);
      else for (let at = delay + Math.max(0, Math.floor((t - delay - life) / round)) * round; at <= Math.min(t, until); at += round) sum += layer.burst * one(t - at);
    }
    if (layer.rate)
      for (let i = 0; i < 16; i++) {
        const age = (life * (i + 0.5)) / 16, born = t - age;
        if (born >= delay && born <= until) sum += ((layer.rate * life) / 16) * one(age);
      }
    return Math.sqrt(sum);
  };
}
const lightGlow = (light: Light): Glow => {
  const life = light.lifetime || Infinity;
  return (t, end) => (t < 0 || t > Math.min(life, end + (light.fadeOut ?? 0)) ? 0 : Math.min(1, t / Math.max(light.fadeIn ?? 0, 0.03), (Math.min(life, end + (light.fadeOut ?? 0)) - t) / Math.max(light.fadeOut ?? 0, 0.03)));
};

/** Seconds a layer lasts from its own start, Infinity when it never ends. */
export const layerLength = (layer: Layer): number => (layer.loop || (layer.rate && !layer.duration) ? Infinity : (layer.rate ? (layer.duration ?? 0) : 0) + most(layer.lifetime));

export interface Span {
  /** seconds after the beginning of everything */
  from: number;
  /** when it is over by itself or because of its "for"; Infinity when it runs until it is stopped */
  ends: number;
  /** seconds without a "for", or the time of its flight */
  natural: number;
}
export function lengthOfUsed(library: Library, used: Used): number {
  const info = used.from === null || used.own ? undefined : effectNamed(library, used.from);
  if (info) return info.seconds || Infinity;
  const particles = (used.block.particles ?? []).filter((_, i) => !used.off.includes(i));
  return lengthOf({ ...used.block, particles });
}
/** Seconds until something that flies arrives, null for what stays where it is. That is its end, whatever else is said about its time. */
export const flightOf = (step: Step): number | null => (step.fly ? flight(step) : null);
export function spanOf(library: Library, project: Project, step: Step): Span {
  const used = effectOf(project, library, step.use);
  const flies = flightOf(step), natural = flies ?? (used ? lengthOfUsed(library, used) / Math.max(step.speed, 0.05) : 1);
  const from = step.at / 1000;
  return { from, natural, ends: from + (step.for === null || flies !== null ? natural : Math.min(natural, step.for / 1000)) };
}
export const layerSpan = (layer: Layer): Span => ({ from: layer.delay ?? 0, natural: layerLength(layer), ends: (layer.delay ?? 0) + layerLength(layer) });

const POINTS = 96;
function shape(parts: Glow[], seconds: number, speed: number, end: number): Float32Array {
  const values = new Float32Array(POINTS + 1);
  let top = 1e-6;
  for (let i = 0; i <= POINTS; i++) {
    const t = ((seconds * i) / POINTS) * speed;
    values[i] = parts.reduce((sum, part) => sum + part(t, end * speed), 0);
    top = Math.max(top, values[i]);
  }
  for (let i = 0; i <= POINTS; i++) values[i] = (values[i] / top) ** 0.8;
  return values;
}

const known = new WeakMap<object, Map<string, Float32Array>>();
function remembered(key: object, say: string, make: () => Float32Array): Float32Array {
  let map = known.get(key);
  if (!map) known.set(key, (map = new Map()));
  let found = map.get(say);
  if (!found) {
    if (map.size > 40) map.clear();
    map.set(say, (found = make()));
  }
  return found;
}
/** Brightness, 0..1, at 97 moments over "seconds". The fades of the step are worked in. */
export function stepGlow(used: { block: Effect; off: number[] }, step: Step, seconds: number): Float32Array {
  const end = flightOf(step) ?? (step.for === null ? Infinity : step.for / 1000);
  return remembered(used.block, [used.off, step.speed, end, step.in, step.out, seconds.toFixed(3)].join('|'), () => {
    const parts = (used.block.particles ?? []).filter((_, i) => !used.off.includes(i)).map(layerGlow);
    if (!parts.length && used.block.light) parts.push(lightGlow(used.block.light));
    const values = shape(parts, seconds, step.speed, end);
    return values.map((v, i) => {
      const t = (seconds * i) / POINTS;
      return v * Math.min(1, step.in ? t / (step.in / 1000) : 1, step.out ? Math.max(0, (seconds - t) / (step.out / 1000)) : 1);
    });
  });
}
export const layerRowGlow = (layer: Layer, seconds: number): Float32Array => remembered(layer, seconds.toFixed(3), () => shape([layerGlow({ ...layer, delay: 0 })], seconds, 1, Infinity));
export const lightRowGlow = (light: Light, seconds: number): Float32Array => remembered(light, seconds.toFixed(3), () => shape([lightGlow(light)], seconds, 1, Infinity).map((v) => v * 0.9));

/** About how many sprites an effect has at once, for the words on the page. */
export const spritesOf = (own: Pick<OwnEffect, 'block'>): number => (own.block.particles ?? []).reduce((n, l) => n + (l.burst ?? 0) + (l.rate ?? 0) * Math.min(most(l.lifetime), l.duration ?? 99), 0);
