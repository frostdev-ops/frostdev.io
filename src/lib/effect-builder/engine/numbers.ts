// A block's fields as the numbers Kiln's modules read: what native/services/vfx/cook/define.cpp and build.cpp make of a "vfx" entry, field by field
// and rounding by rounding. tools/effect-builder/parity checks that the bytes are the cooker's own.
import type { Curve, Effect, Gradient, Layer, Light, Range } from '../types.ts';

const f = Math.fround;
const RADIANS = f(f(3.14159265358979) / 180);
const SAMPLES = 8;

// places in the two blocks, in words (kiln_vfx_params.h has them in bytes)
export const KE = { version: 0, flags: 1, duration: 2, delay: 3, rate: 4, burst: 5, childState: 6, size: 8 } as const;
export const KS = {
  version: 0, drawFlags: 1, flags: 2, lifeMin: 7, lifeMax: 8, speedMin: 9, speedMax: 10, spreadKind: 11, spreadAngle: 12, spawnRadius: 13,
  accel: 14, drag: 17, spinMin: 18, spinMax: 19, rollMin: 20, rollMax: 21, depthFade: 22, flipbook: 23, fps: 24, roughness: 25, emissive: 26,
  size: 28, alpha: 36, color: 44, shape: 68, shapeA: 69, shapeB: 70, shapeC: 71, stretch: 72, user: 74, words: 82,
} as const;
export const KL = { version: 0, flags: 1, lifetime: 2, fadeIn: 3, fadeOut: 4, radius: 5, brightness: 6, color: 7, flicker: 10, offset: 11, words: 14 } as const;
export const DRAW = { additive: 1, lit: 2 } as const;
export const FLAG = { faceCamera: 1, alignVelocity: 2 } as const;
export const SHAPE = { point: 0, sphere: 1, hemisphere: 2, box: 3, disc: 4, line: 5 } as const;
export const SPREAD = { up: 0, cone: 1, sphere: 2, outward: 3 } as const;
export const LIMIT = { perTick: 64, owed: 256, scale: 64, world: 16000, sprites: 4096, factor: 16 } as const;

export class Words {
  readonly f32: Float32Array;
  readonly u32: Uint32Array;
  constructor(n: number) {
    this.f32 = new Float32Array(n);
    this.u32 = new Uint32Array(this.f32.buffer);
  }
}
export interface LayerNumbers {
  emitter: Words;
  sprite: Words;
  maxCount: number;
  /** "vfx/glow.png", GLOW for the soft round glow Kiln draws when a layer names nothing, or null: plain white */
  texture: string | null;
  sampler: 'wrap' | 'mirror' | 'clamp' | 'clampToZero';
  flat: boolean;
  shader: string | null;
  /** its keyframes as the module carries them (model/keys.ts); then the shader is that module */
  keys?: Float32Array;
}
export interface EffectNumbers {
  layers: LayerNumbers[];
  light: Words | null;
  /** seconds after which Kiln ends it. null: it runs until it is stopped */
  stopAfter: number | null;
}
export const GLOW = '(glow)';

/** One 8 bit channel of a colour in linear light. */
export const toLinear = (byte: number): number => {
  const c = f(byte / 255);
  return c <= f(0.04045) ? f(c / f(12.92)) : f(Math.pow(f(f(c + f(0.055)) / f(1.055)), f(2.4)));
};
export function colour(text: string): [number, number, number] {
  let s = text.replace(/^#/, '');
  if (s.length === 3) s = [...s].map((c) => c + c).join('');
  const n = /^[0-9a-f]{6}$/i.test(s) ? parseInt(s, 16) : 0xffffff;
  return [toLinear(n >> 16), toLinear((n >> 8) & 255), toLinear(n & 255)];
}

function sample(keys: [number, number][]): number[] {
  const out: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = f(i / (SAMPLES - 1));
    let x = keys[keys.length - 1][1];
    if (t <= keys[0][0]) x = keys[0][1];
    else
      for (let k = 0; k + 1 < keys.length; k++)
        if (t <= keys[k + 1][0]) {
          const u = f(f(t - keys[k][0]) / f(keys[k + 1][0] - keys[k][0]));
          x = f(keys[k][1] + f(f(keys[k + 1][1] - keys[k][1]) * u));
          break;
        }
    out.push(x);
  }
  return out;
}
const even = <T>(list: T[]): [number, T][] => list.map((v, i) => [list.length > 1 ? f(i / (list.length - 1)) : 0, v]);
function curve(v: Curve): number[] {
  const keys: [number, number][] = typeof v === 'number' ? [[0, v]] : Array.isArray(v) ? even(v) : 'linear' in v ? [[0, v.linear[0]], [1, v.linear[1]]] : v.keys;
  return sample(keys.map(([t, x]) => [f(t), f(x)]));
}
function gradient(v: Gradient): number[][] {
  const keys: [number, string][] = typeof v === 'string' ? [[0, v]] : Array.isArray(v) ? even(v) : v.keys;
  const colours = keys.map(([t, c]) => [f(t), colour(c)] as const);
  return [0, 1, 2].map((c) => sample(colours.map(([t, rgb]) => [t, rgb[c]])));
}
const range = (v: Range): [number, number] => (typeof v === 'number' ? [f(v), f(v)] : [f(v[0]), f(v[1])]);

export function layerNumbers(p: Layer): LayerNumbers {
  const emitter = new Words(KE.size), sprite = new Words(KS.words), e = emitter.f32, s = sprite.f32;
  const burst = p.burst ?? 0, rate = f(p.rate ?? 0), life = range(p.lifetime ?? 1);
  let duration = f(p.duration ?? 0);
  const loop = !!p.loop;
  if (rate <= 0 && duration <= 0) duration = f(0.001);
  let maxCount = p.maxCount;
  if (maxCount === undefined) {
    const loops = loop && duration > 0 ? Math.ceil(life[1] / duration) + 1 : 1;
    const need = burst * loops * LIMIT.factor + Math.ceil(rate * LIMIT.factor * life[1]) + (rate > 0 ? 1 : 0);
    maxCount = Math.trunc(Math.min(Math.max(need, 1), LIMIT.sprites));
  }
  emitter.u32[KE.version] = 2;
  emitter.u32[KE.flags] = loop ? 1 : 0;
  e[KE.duration] = duration;
  e[KE.delay] = p.delay ?? 0;
  e[KE.rate] = rate;
  emitter.u32[KE.burst] = burst;
  emitter.u32[KE.childState] = 64;

  const flat = p.mesh === 'quad-xz', velocity = p.align === 'velocity';
  sprite.u32[KS.version] = 2;
  sprite.u32[KS.drawFlags] = (p.blend === 'additive' ? DRAW.additive : 0) | (p.lit ? DRAW.lit : 0);
  sprite.u32[KS.flags] = (p.faceCamera ?? !flat ? FLAG.faceCamera : 0) | (velocity ? FLAG.alignVelocity : 0);
  [s[KS.lifeMin], s[KS.lifeMax]] = life;
  [s[KS.speedMin], s[KS.speedMax]] = range(p.speed ?? 1);
  if (typeof p.spread === 'object') {
    sprite.u32[KS.spreadKind] = SPREAD.cone;
    s[KS.spreadAngle] = f(f(f(p.spread.cone) * f(3.14159265358979)) / 180);
  } else sprite.u32[KS.spreadKind] = SPREAD[p.spread ?? 'up'];
  let shape: number = SHAPE.point, a = 0, b = 0, c = 0;
  if (p.spawnRadius) [shape, a] = [SHAPE.sphere, f(p.spawnRadius)];
  const v = p.shape;
  if (typeof v === 'object') {
    if ('box' in v) [shape, a, b, c] = [SHAPE.box, f(f(v.box[0]) * 0.5), f(f(v.box[1]) * 0.5), f(f(v.box[2]) * 0.5)];
    else if ('sphere' in v) [shape, a, b] = [SHAPE.sphere, v.sphere, v.inner ?? 0];
    else if ('shell' in v) [shape, a, b] = [SHAPE.sphere, v.shell, v.shell];
    else if ('hemisphere' in v) [shape, a, b] = [SHAPE.hemisphere, v.hemisphere, v.inner ?? 0];
    else if ('disc' in v) [shape, a, b] = [SHAPE.disc, v.disc, (v as { inner?: number }).inner ?? 0];
    else if ('ring' in v) [shape, a, b] = [SHAPE.disc, v.ring, v.ring];
    else if ('line' in v) [shape, a] = [SHAPE.line, v.line];
  }
  sprite.u32[KS.shape] = shape;
  s[KS.shapeA] = a;
  s[KS.shapeB] = b;
  s[KS.shapeC] = c;
  s[KS.spawnRadius] = shape === SHAPE.sphere ? a : 0;
  const accel = p.acceleration ?? [0, 0, 0];
  s[KS.accel] = accel[0];
  s[KS.accel + 1] = f(accel[1]) + f(p.gravity ?? 0);
  s[KS.accel + 2] = accel[2];
  s[KS.drag] = p.drag ?? 0;
  const spin = range(p.spin ?? 0), roll = range(p.roll ?? 0);
  s[KS.spinMin] = spin[0] * RADIANS;
  s[KS.spinMax] = spin[1] * RADIANS;
  s[KS.rollMin] = roll[0] * RADIANS;
  s[KS.rollMax] = roll[1] * RADIANS;
  s[KS.depthFade] = p.depthFade ?? 0;
  sprite.u32[KS.flipbook] = p.flipbook ? (p.flipbook.columns ?? 1) | ((p.flipbook.rows ?? 1) << 16) : 0;
  s[KS.fps] = p.flipbook?.fps ?? 0;
  s[KS.roughness] = 1;
  s[KS.emissive] = p.emissive ?? 0;
  s[KS.stretch] = p.stretch ?? 0;
  const size = curve(p.size ?? 0.25), alpha = curve(p.alpha ?? 1), color = gradient(p.color ?? '#ffffff'), intensity = f(p.intensity ?? 1);
  for (let i = 0; i < SAMPLES; i++) {
    s[KS.size + i] = size[i];
    s[KS.alpha + i] = alpha[i];
    for (let k = 0; k < 3; k++) s[KS.color + i * 3 + k] = color[k][i] * intensity;
  }
  p.shader?.constants?.forEach((x, i) => { if (i < 8) s[KS.user + i] = x; });
  const plain = !p.texture && !flat && !p.shader && !p.flipbook;
  return { emitter, sprite, maxCount, texture: p.texture ?? (plain ? GLOW : null), sampler: p.texture ? p.sampler ?? 'wrap' : 'clamp', flat, shader: p.shader?.file ?? null };
}

export function lightNumbers(l: Light): Words {
  const out = new Words(KL.words), w = out.f32;
  out.u32[KL.version] = 2;
  w[KL.lifetime] = l.lifetime ?? 0;
  w[KL.fadeIn] = l.fadeIn ?? 0;
  w[KL.fadeOut] = l.fadeOut ?? 0;
  w[KL.radius] = l.radius ?? 6;
  w[KL.brightness] = l.brightness ?? 1;
  w.set(colour(l.color ?? '#ffffff'), KL.color);
  w[KL.flicker] = l.flicker ?? 0;
  out.u32[KL.flags] = Math.round(f(f(1 - f(l.fog ?? 1)) * 255)) << 8;
  w.set(l.offset ?? [0, 0, 0], KL.offset);
  return out;
}

/** Seconds after which Kiln ends an effect of these layers and this light by itself; null when it runs until it is stopped. */
export function stopAfter(layers: LayerNumbers[], light: Words | null): number | null {
  let stop = 0, loops = false;
  for (const { emitter, sprite } of layers) {
    const duration = emitter.f32[KE.duration];
    if (emitter.u32[KE.flags] & 1 || (duration <= 0 && emitter.f32[KE.rate] > 0)) loops = true;
    else {
      const spawning = f(Math.ceil(f((emitter.u32[KE.burst] * LIMIT.factor) / LIMIT.perTick)) / 60);
      stop = Math.max(stop, f(f(f(emitter.f32[KE.delay] + duration) + spawning) + sprite.f32[KS.lifeMax]));
    }
  }
  if (light) {
    if (light.f32[KL.lifetime] > 0) stop = Math.max(stop, light.f32[KL.lifetime]);
    else if (!layers.length) loops = true;
  }
  return loops ? null : stop;
}

export function effectNumbers(effect: Effect): EffectNumbers {
  const layers = (effect.particles ?? []).map(layerNumbers), light = effect.light ? lightNumbers(effect.light) : null;
  return { layers, light, stopAfter: stopAfter(layers, light) };
}
