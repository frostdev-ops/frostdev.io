// A step's tint, size, speed, brightness and count, written into a copy of its effect, so that the copy looks the same without
// them. What Kiln's fields cannot hold stays a parameter of the play. What Kiln's sprite does with them:
// color = color * intensity * tint * brightness, size = size * size of the play, start speed = speed * speed of the play.
// A layer with a motion of the library's shaders also reads the play: its flags say how much of the tint it takes.
import type { Curve, Effect, Gradient, Layer, Range } from '../types.ts';
import { spawns } from './block.ts';
import { clone, hexFromLinear, linear, round, type Rgb } from './values.ts';

export interface Play {
  /** the color it is seen in; white for none */
  tint: string;
  size: number;
  speed: number;
  brightness: number;
  count: number;
}
export interface Baked {
  block: Effect;
  /** what the play still has to say */
  parameters: { color?: string; size?: number; speed?: number; brightness?: number; count?: number };
  /** layers that would never show in this color and are gone */
  unused: number;
  /** for each layer of the block, which layer of the effect it was */
  from: number[];
}

/** The flags of a shader: the number after the comma of constants[0], times "unit", holds these bits. */
export interface Flags {
  unit: number;
  pale: number;
  dust: number;
  /** how much of the tint "dust" takes */
  dustShare: number;
  /** shows only with a warm tint, which shifts its color */
  real?: number;
  /** shows only without one */
  cold?: number;
  /** takes no tint at all */
  keep?: number;
  /** has a color of its own, which a tint replaces */
  own?: number;
}
const full = { unit: 32, pale: 16, dust: 8, dustShare: 0.2, real: 2, cold: 1 };
export const SHADERS: Record<string, Flags> = {
  'shaders/build/motion.spv': full,
  'shaders/build/motion-bodies.spv': full,
  'shaders/build/motion-flow.spv': full,
  'shaders/build/motion-fields.spv': { unit: 8, pale: 4, dust: 2, dustShare: 0.4 },
  'shaders/build/motion-lines.spv': { unit: 8, pale: 4, dust: 2, dustShare: 0.2, own: 1 },
  'shaders/build/motion-shapes.spv': { unit: 8, pale: 4, dust: 2, dustShare: 0.2, keep: 1 },
  'shaders/build/motion-steps.spv': { unit: 16, pale: 8, dust: 4, dustShare: 0.2 },
  'shaders/build/motion-zones.spv': { unit: 4, pale: 2, dust: 1, dustShare: 0.2 },
};
/** The one motion that takes another share of the tint as dust: the arms of a storm. */
const STORM = { shader: 'shaders/build/motion.spv', mode: 14, share: 0.33 };
/** Motions that draw fewer, longer links when the play's count is below 1: they need the number itself. */
const LINKED = { shader: 'shaders/build/motion-lines.spv', modes: [3, 7] };
/** The color of real fire in the pictures of it, linear. */
const FIRE: Rgb = [1, 0.195, 0.027];

const warm = ([r, g, b]: Rgb): boolean => r > g && g > b && r > 2.5 * b;

interface Read {
  flags: Flags;
  mode: number;
  has: (bit: number | undefined) => boolean;
}
function read(layer: Layer): Read | null {
  const file = layer.shader?.file;
  const flags = file && Object.hasOwn(SHADERS, file) ? SHADERS[file] : undefined;
  if (!flags) return null;
  const number = layer.shader!.constants[0] ?? 0;
  const mode = Math.floor(number);
  const bits = Math.floor((number - mode) * flags.unit + 0.1);
  return { flags, mode, has: (bit) => bit !== undefined && (bits & bit) !== 0 };
}

const scaleRange = (value: Range, by: number): Range => (Array.isArray(value) ? [round(value[0] * by), round(value[1] * by)] : round(value * by));
function scaleCurve(curve: Curve, by: number): Curve {
  if (typeof curve === 'number') return round(curve * by);
  if (Array.isArray(curve)) return curve.map((v) => round(v * by));
  if ('linear' in curve) return { linear: [round(curve.linear[0] * by), round(curve.linear[1] * by)] };
  return { keys: curve.keys.map(([t, v]) => [t, round(v * by)]) };
}

/** Puts a change of linear color on a layer. Color above 1 goes into the intensity, which takes it. */
function recolor(layer: Layer, change: (c: Rgb) => Rgb): void {
  const color: Gradient = layer.color ?? '#ffffff';
  const texts = typeof color === 'string' ? [color] : Array.isArray(color) ? color : color.keys.map((k) => k[1]);
  const changed = texts.map((t) => change(linear(t)));
  const most = Math.max(1, ...changed.flat());
  const out = changed.map((c) => hexFromLinear(c.map((v) => v / most) as Rgb));
  layer.color = typeof color === 'string' ? out[0] : Array.isArray(color) ? out : { keys: color.keys.map(([t], i) => [t, out[i]]) };
  if (most > 1) layer.intensity = round((layer.intensity ?? 1) * most);
}

/** Takes a flag off the shader's number. */
function drop(layer: Layer, flags: Flags, bit: number): void {
  const [first, ...rest] = layer.shader!.constants;
  layer.shader = { file: layer.shader!.file, constants: [round(first - bit / flags.unit, 6), ...rest] };
}

/** Writes the tint into a layer. False: the layer never shows in this color. */
function tintLayer(layer: Layer, tint: Rgb): boolean {
  const shader = read(layer);
  if (shader) {
    if ((shader.has(shader.flags.real) && !warm(tint)) || (shader.has(shader.flags.cold) && warm(tint))) return false;
    if (shader.has(shader.flags.cold)) drop(layer, shader.flags, shader.flags.cold!);
  }
  const white = tint.every((c) => c === 1);
  if (white || shader?.has(shader.flags.keep)) return true;
  const real = shader?.has(shader.flags.real) ?? false;
  const dust = shader?.has(shader.flags.dust) ?? false;
  const pale = shader?.has(shader.flags.pale) ?? false;
  const share = dust ? (layer.shader!.file === STORM.shader && shader!.mode === STORM.mode ? STORM.share : shader!.flags.dustShare) : 0.5;
  const own = shader?.has(shader.flags.own) ?? false;
  if (!dust && !pale && !real && !own) {
    recolor(layer, (c) => c.map((v, i) => v * tint[i]) as Rgb);
    return true;
  }
  recolor(layer, (c) => {
    let out = c.map((v, i) => v * tint[i]) as Rgb;
    if (dust || pale) out = out.map((v, i) => (v * (1 + (Math.max(tint[i], 0.02) - 1) * share)) / Math.max(tint[i], 0.02)) as Rgb;
    // a real layer keeps its picture's colors in the color of fire and shifts them for another warm one
    if (real) out = out.map((v, i) => (v * (Math.max(tint[i], 0.002) / FIRE[i]) ** 0.6) / Math.max(tint[i], 0.002)) as Rgb;
    if (own) {
      const t = tint.map((v) => Math.max(v, 0.02)) as Rgb;
      const lum = (v: Rgb) => 0.35 * v[0] + 0.55 * v[1] + 0.1 * v[2];
      const most = Math.max(...t);
      const whole = Math.min(1, Math.max(0, 3 * (1 - Math.min(...t) / most)));
      const self = out.map((v, i) => v / t[i]) as Rgb;
      // blue and violet are dark for the eye, so a layer in such a color gets more of it
      const lift = Math.min(1, Math.max(0.08, lum(t) / most)) ** -0.38;
      const other = lum(self) * 1.3 * lift;
      out = self.map((v, i) => v + ((other * t[i]) / most - v) * whole) as Rgb;
    }
    return out;
  });
  if (real) drop(layer, shader!.flags, shader!.flags.real!);
  return true;
}

/** keepColor: the color stays a parameter of the play, because the play changes it while it runs (tint keys). */
export function bake(effect: Effect, play: Play, options: { keepColor?: boolean } = {}): Baked {
  const block = clone(effect);
  const parameters: Baked['parameters'] = {};
  let layers = block.particles ?? [];
  const all = [...layers];
  const before = layers.length;
  const tint = linear(play.tint);
  const white = tint.every((c) => c === 1);
  const shaded = layers.some((l) => l.shader);
  const known = layers.every((l) => !l.shader || read(l));

  if (known && !options.keepColor) {
    layers = layers.filter((l) => tintLayer(l, tint));
    if (block.light && !white) block.light.color = hexFromLinear(linear(block.light.color ?? '#ffffff').map((v, i) => v * tint[i]) as Rgb);
  } else if (!white) parameters.color = play.tint;

  if (play.brightness !== 1) {
    for (const l of layers) l.intensity = round((l.intensity ?? 1) * play.brightness);
    if (block.light) block.light.brightness = round((block.light.brightness ?? 1) * play.brightness);
  }

  if (play.count !== 1) {
    const linked = layers.some((l) => {
      const shader = l.shader?.file === LINKED.shader ? read(l) : null;
      return shader !== null && play.count < 1 && LINKED.modes.includes(shader.mode);
    });
    if (linked || !known) parameters.count = round(play.count);
    else {
      for (const l of layers) {
        // no more than the layer has room for: maxCount stops the rest in a play, too
        if (l.burst !== undefined) l.burst = Math.min(l.maxCount ?? 65535, Math.floor(l.burst * play.count + 0.5));
        if (l.rate !== undefined) l.rate = round(l.rate * play.count);
      }
      layers = layers.filter(spawns);
    }
  }

  for (const word of ['size', 'speed'] as const) {
    if (play[word] === 1) continue;
    if (shaded) parameters[word] = round(play[word]);
    else
      for (const l of layers) {
        if (word === 'size') l.size = scaleCurve(l.size ?? 0.25, play.size);
        else l.speed = scaleRange(l.speed ?? 1, play.speed);
      }
  }

  if (block.particles) block.particles = layers;
  return { block, parameters, unused: before - layers.length, from: layers.map((l) => all.indexOf(l)) };
}
