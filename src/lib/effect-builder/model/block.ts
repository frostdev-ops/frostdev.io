// An effect as Kiln reads it in blocks/*.json. Whatever comes from a file or a link goes through here: every field and range as
// Kiln's own reader has them (native/services/vfx/cook/define.cpp, Kiln 0.2.0-dev.33.27). What comes out, Kiln accepts, except
// for what is said as an error.
import type { Effect, Layer, Light } from '../types.ts';
import { clamp, isObject, parseHex, round } from './values.ts';

/** error: Kiln would refuse it. warn: something was changed or will not look as written. note: good to know. */
export interface Problem {
  level: 'error' | 'warn' | 'note';
  message: string;
  step?: string;
  layer?: number;
}

export const LIMITS = {
  /** layers in one effect: two entries each and one for the light, 55 at most */
  layers: 27,
  /** effects in one play of the library */
  plays: 64,
  /** sprites one layer can start in one of the game's ticks, 60 a second */
  perTick: 64,
  /** sprites of one layer alive at once */
  sprites: 4096,
  /** sprites the page shows at once: forty times what the largest ready sequence has */
  stage: 40000,
} as const;

const HUGE = 1e6;
const LIST = 64;

/** A path inside a mod: names with "/" between them, none of them starting with a dot. Letters of any language and spaces are fine, as in Kiln. */
export function safePath(value: unknown, ending: string): string | null {
  if (typeof value !== 'string' || value.length > 128 || !value.endsWith(ending)) return null;
  return value.split('/').every((part) => /^[\p{L}\p{N}_()+-][\p{L}\p{M}\p{N}_.()+' -]*$/u.test(part)) ? value : null;
}

const shown = (v: unknown): string => {
  // an object is not written out: it can be of any size and depth
  const text = typeof v === 'string' ? v : Array.isArray(v) ? 'a list' : isObject(v) ? 'an object' : String(v);
  return !text ? '""' : text.length > 40 ? text.slice(0, 40) + '...' : text;
};

class Check {
  problems: Problem[] = [];
  layer: number | undefined;

  say(level: Problem['level'], message: string): undefined {
    const at = this.layer === undefined ? '' : `Layer ${this.layer + 1}: `;
    if (this.problems.length < 200) this.problems.push({ level, message: at + message, ...(this.layer === undefined ? {} : { layer: this.layer }) });
  }
  wrong(key: string, value: unknown, wants: string): undefined {
    return this.say('warn', `${key} has to be ${wants}, not ${shown(value)}, so it is left out.`);
  }
  number(value: unknown, key: string, low: number, high: number): number | undefined {
    if (typeof value !== 'number' || !Number.isFinite(value)) return this.wrong(key, value, 'a number');
    if (value >= low && value <= high) return value;
    const held = clamp(value, low, high);
    this.say('warn', `${key} has to be ${low} to ${high}, so ${shown(value)} is now ${held}.`);
    return held;
  }
  whole(value: unknown, key: string, low: number, high: number): number | undefined {
    const n = this.number(value, key, low, high);
    if (n === undefined || Number.isInteger(n)) return n;
    this.say('warn', `${key} has to be a whole number, so ${n} is now ${Math.round(n)}.`);
    return Math.round(n);
  }
  bool(value: unknown, key: string): boolean | undefined {
    return typeof value === 'boolean' ? value : this.wrong(key, value, 'true or false');
  }
  choice(value: unknown, key: string, list: readonly string[]): string | undefined {
    return typeof value === 'string' && list.includes(value) ? value : this.wrong(key, value, list.map((v) => `"${v}"`).join(' or '));
  }
  numbers(value: unknown[], key: string, low: number, high: number): number[] | undefined {
    const out = value.map((v, i) => this.number(v, `${key}[${i}]`, low, high));
    return out.every((n) => n !== undefined) ? (out as number[]) : undefined;
  }
  range(value: unknown, key: string, low: number, high: number): number | [number, number] | undefined {
    if (typeof value === 'number') return this.number(value, key, low, high);
    if (!Array.isArray(value) || value.length !== 2) return this.wrong(key, value, 'a number or [from, to]');
    const pair = this.numbers(value, key, low, high) as [number, number] | undefined;
    if (!pair || pair[0] <= pair[1]) return pair;
    this.say('warn', `${key} goes from the lower number to the higher one, so it is turned round.`);
    return [pair[1], pair[0]];
  }
  vec3(value: unknown, key: string, low: number, high: number): [number, number, number] | undefined {
    if (!Array.isArray(value) || value.length !== 3) return this.wrong(key, value, '[x, y, z]');
    return this.numbers(value, key, low, high) as [number, number, number] | undefined;
  }
  /** The pairs of {"keys": [[t, value], ...]}: t grows from one to the next. */
  keys<T>(value: unknown, key: string, one: (v: unknown, key: string) => T | undefined): [number, T][] | undefined {
    if (!Array.isArray(value) || value.length === 0) return this.wrong(key, value, '[[t, value], ...]');
    if (value.length > LIST) this.say('warn', `${key} has more than ${LIST} points, so the rest is left out.`);
    const out: [number, T][] = [];
    for (const [i, pair] of value.slice(0, LIST).entries()) {
      if (!Array.isArray(pair) || pair.length !== 2) return this.wrong(`${key}[${i}]`, pair, '[t, value]');
      const t = this.number(pair[0], `${key}[${i}][0]`, 0, 1);
      const v = one(pair[1], `${key}[${i}][1]`);
      if (t === undefined || v === undefined) return undefined;
      // Kiln compares them as 32 bit numbers
      if (out.length && Math.fround(t) <= Math.fround(out[out.length - 1][0])) return this.say('warn', `${key}: t has to grow from point to point, so it is left out.`);
      out.push([t, v]);
    }
    return out;
  }
  list(value: unknown[], key: string): unknown[] {
    if (value.length > LIST) this.say('warn', `${key} has more than ${LIST} entries, so the rest is left out.`);
    return value.slice(0, LIST);
  }
  curve(value: unknown, key: string, low: number, high: number): unknown {
    if (typeof value === 'number') return this.number(value, key, low, high);
    if (Array.isArray(value)) return value.length ? this.numbers(this.list(value, key), key, low, high) : this.wrong(key, value, 'a number or a list of numbers');
    if (isObject(value) && Object.keys(value).length === 1 && Array.isArray(value.linear) && value.linear.length === 2) {
      const pair = this.numbers(value.linear, key, low, high);
      return pair && { linear: pair };
    }
    if (isObject(value) && Object.keys(value).length === 1 && value.keys !== undefined) {
      const keys = this.keys(value.keys, key, (v, k) => this.number(v, k, low, high));
      return keys && { keys };
    }
    return this.wrong(key, value, 'a number, a list, {"linear": [a, b]} or {"keys": [[t, value]]}');
  }
  color(value: unknown, key: string): string | undefined {
    if (typeof value !== 'string' || !parseHex(value)) return this.wrong(key, value, 'a color like "#7fd4ff"');
    return value;
  }
  gradient(value: unknown, key: string): unknown {
    if (typeof value === 'string') return this.color(value, key);
    if (Array.isArray(value)) {
      if (!value.length) return this.wrong(key, value, 'a list of colors');
      const out = this.list(value, key).map((v, i) => this.color(v, `${key}[${i}]`));
      return out.every((c) => c !== undefined) ? out : undefined;
    }
    if (isObject(value) && Object.keys(value).length === 1 && value.keys !== undefined) {
      const keys = this.keys(value.keys, key, (v, k) => this.color(v, k));
      return keys && { keys };
    }
    return this.wrong(key, value, 'a color, a list of colors or {"keys": [[t, "#color"]]}');
  }
  shape(value: unknown): unknown {
    if (value === 'point') return value;
    if (!isObject(value)) return this.wrong('shape', value, '"point" or one like {"sphere": 1}');
    const kinds = Object.keys(value).filter((k) => k !== 'inner' && k !== 'comment');
    const [kind] = kinds;
    if (kinds.length !== 1 || !['sphere', 'shell', 'hemisphere', 'box', 'disc', 'ring', 'line'].includes(kind)) return this.wrong('shape', value, 'one of sphere, shell, hemisphere, box, disc, ring or line');
    if (kind === 'box') {
      const size = this.vec3(value.box, 'shape.box', 0, HUGE);
      return size && { box: size };
    }
    const r = this.number(value[kind], `shape.${kind}`, 0, HUGE);
    if (r === undefined) return undefined;
    const out: Record<string, number> = { [kind]: r };
    if (value.inner !== undefined) {
      if (kind !== 'sphere' && kind !== 'hemisphere' && kind !== 'disc') this.say('warn', `only a sphere, hemisphere or disc has an inner radius, so it is left out.`);
      else {
        const inner = this.number(value.inner, 'shape.inner', 0, r);
        if (inner !== undefined) out.inner = inner;
      }
    }
    return out;
  }
  spread(value: unknown): unknown {
    if (value === 'up' || value === 'sphere' || value === 'outward') return value;
    if (isObject(value) && Object.keys(value).length === 1 && value.cone !== undefined) {
      const cone = this.number(value.cone, 'spread.cone', 0, 180);
      return cone === undefined ? undefined : { cone };
    }
    return this.wrong('spread', value, '"up", "sphere", "outward" or {"cone": degrees}');
  }
  flipbook(value: unknown): unknown {
    if (!isObject(value)) return this.wrong('flipbook', value, '{"columns": n, "rows": m}');
    const columns = value.columns === undefined ? 1 : this.whole(value.columns, 'flipbook.columns', 1, 1024);
    const rows = value.rows === undefined ? 1 : this.whole(value.rows, 'flipbook.rows', 1, 1024);
    const out: Record<string, number> = { columns: columns ?? 1, rows: rows ?? 1 };
    const fps = value.fps === undefined ? undefined : this.number(value.fps, 'flipbook.fps', 0, HUGE);
    if (fps !== undefined) out.fps = fps;
    return out;
  }
  texture(value: unknown): string | undefined {
    let file = value;
    if (isObject(value)) {
      file = value.file;
      if (value.linear) this.say('note', '"linear" of the picture is left out.');
    }
    return safePath(file, '.png') ?? this.wrong('texture', file, 'a path to a PNG inside the mod, like "vfx/glow.png"');
  }
  shader(value: unknown): unknown {
    const file = safePath(isObject(value) ? value.file : value, '.spv');
    if (!file) return this.wrong('shader', isObject(value) ? value.file : value, 'a path to a .spv file inside the mod');
    let constants: number[] = [];
    if (isObject(value) && value.constants !== undefined) {
      if (!Array.isArray(value.constants) || value.constants.length > 8) this.say('warn', 'a shader takes up to 8 numbers.');
      if (Array.isArray(value.constants)) constants = value.constants.slice(0, 8).map((v, i) => this.number(v, `shader.constants[${i}]`, -HUGE, HUGE) ?? 0);
    }
    return { file, constants };
  }
}

type Read = (c: Check, v: unknown, k: string) => unknown;
const number = (low: number, high: number): Read => (c, v, k) => c.number(v, k, low, high);
const range = (low: number, high: number): Read => (c, v, k) => c.range(v, k, low, high);
const choice = (...list: string[]): Read => (c, v, k) => c.choice(v, k, list);
const bool: Read = (c, v, k) => c.bool(v, k);

const LAYER = new Map<string, Read>(Object.entries({
  burst: (c, v, k) => c.whole(v, k, 0, 65535),
  rate: number(0, HUGE),
  maxCount: (c, v, k) => c.whole(v, k, 1, LIMITS.sprites),
  delay: number(0, 86400),
  duration: number(0, 86400),
  loop: bool,
  lifetime: range(0.001, 3600),
  speed: range(-HUGE, HUGE),
  spread: (c, v) => c.spread(v),
  shape: (c, v) => c.shape(v),
  spawnRadius: number(0, HUGE),
  gravity: number(-HUGE, HUGE),
  drag: number(0, HUGE),
  acceleration: (c, v, k) => c.vec3(v, k, -HUGE, HUGE),
  size: (c, v, k) => c.curve(v, k, 0, HUGE),
  alpha: (c, v, k) => c.curve(v, k, 0, 1),
  color: (c, v, k) => c.gradient(v, k),
  intensity: number(0, HUGE),
  emissive: number(0, 1),
  lit: bool,
  blend: choice('alpha', 'additive'),
  texture: (c, v) => c.texture(v),
  sampler: choice('wrap', 'mirror', 'clamp', 'clampToZero'),
  flipbook: (c, v) => c.flipbook(v),
  mesh: choice('quad', 'quad-xz'),
  faceCamera: bool,
  align: choice('camera', 'velocity'),
  stretch: number(0, 100),
  roll: range(-HUGE, HUGE),
  spin: range(-HUGE, HUGE),
  depthFade: number(0, HUGE),
  shader: (c, v) => c.shader(v),
} satisfies Record<keyof Layer, Read>));

const LIGHT = new Map<string, Read>(Object.entries({
  color: (c, v, k) => c.color(v, k),
  radius: number(0.01, HUGE),
  brightness: number(0, HUGE),
  lifetime: number(0, 86400),
  fadeIn: number(0, 86400),
  fadeOut: number(0, 86400),
  fog: number(0, 1),
  flicker: number(0, 1),
  offset: (c, v, k) => c.vec3(v, k, -HUGE, HUGE),
} satisfies Record<keyof Light, Read>));

/** Kiln knows these; this page cannot show them. */
const NOT_HERE = ['material', 'model', 'fallbackTexture', 'spinAxis', 'orbit', 'sound', 'was', 'gameSpriteModule'];

function fields(c: Check, value: Record<string, unknown>, known: Map<string, Read>, prefix: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    const read = known.get(key);
    if (read) {
      const clean = read(c, v, prefix + key);
      if (clean !== undefined) out[key] = clean;
    } else if (key !== 'comment') {
      c.say('warn', NOT_HERE.includes(key) ? `"${prefix}${key}" is left out: this page cannot show it.` : `Kiln has no "${shown(prefix + key)}", so it is left out.`);
    }
  }
  return out;
}

export const spawns = (layer: Layer): boolean => (layer.burst ?? 0) > 0 || (layer.rate ?? 0) > 0;

/** About how many sprites a layer wants alive at once, whether it has room for them or not. */
export function wantedAtOnce(layer: Layer, count = 1): number {
  const life = Array.isArray(layer.lifetime) ? layer.lifetime[1] : (layer.lifetime ?? 1);
  // rounds of a loop whose sprites are alive at once; a short overlap at the turn does not count
  const rounds = layer.loop && layer.duration ? Math.max(1, Math.floor(life / layer.duration)) : 1;
  const emitting = layer.loop || !layer.duration ? life : Math.min(life, layer.duration);
  return Math.floor((layer.burst ?? 0) * count + 0.5) * rounds + Math.ceil((layer.rate ?? 0) * count * emitting);
}
/** About how many there are. */
export const aliveAtOnce = (layer: Layer, count = 1): number => Math.min(wantedAtOnce(layer, count), layer.maxCount ?? LIMITS.sprites, LIMITS.sprites);

/** Seconds an effect lasts at speed 1, by its numbers: Infinity when something in it never ends (Kiln's build.cpp). */
export function lengthOf(block: Effect): number {
  const layers = block.particles ?? [];
  if (!layers.length) return block.light?.lifetime || Infinity;
  return Math.max(
    block.light?.lifetime ?? 0,
    ...layers.map((l) => {
      if (l.loop || (l.rate && !l.duration)) return Infinity;
      const life = Array.isArray(l.lifetime) ? l.lifetime[1] : (l.lifetime ?? 1);
      return (l.delay ?? 0) + (l.duration ?? 0) + Math.floor((l.burst ?? 0) / LIMITS.perTick) / 60 + life;
    }),
  );
}

function layer(c: Check, value: Record<string, unknown>): Layer {
  const out = fields(c, value, LAYER, '') as Layer;
  if (out.loop && !(out.duration! > 0)) {
    c.say('warn', 'a loop needs a duration above 0, so the loop is left out.');
    delete out.loop;
  }
  if (out.shape !== undefined && out.spawnRadius !== undefined) {
    c.say('warn', 'say either shape or spawnRadius, not both. spawnRadius is left out.');
    delete out.spawnRadius;
  }
  const quad = (out.faceCamera ?? (out.mesh ?? 'quad') === 'quad') === true;
  if (out.align === 'velocity' && !quad) {
    c.say('warn', 'align "velocity" needs a picture that faces the camera, so it is left out.');
    delete out.align;
  }
  if (out.stretch !== undefined && out.align !== 'velocity') {
    c.say('warn', 'stretch needs align "velocity", so it is left out.');
    delete out.stretch;
  }
  if (!spawns(out)) c.say('error', 'it starts no sprites. Give it a burst or a rate.');
  return out;
}

export interface Checked {
  effect: Effect;
  problems: Problem[];
  /** for each layer of the effect, which layer of the input it was */
  from: number[];
  /** the layers of the effect that carried a model, which this page cannot show */
  models: number[];
}

export function checkEffect(value: unknown): Checked {
  const c = new Check();
  const effect: Effect = {};
  const from: number[] = [];
  const models: number[] = [];
  if (!isObject(value)) {
    c.say('error', `An effect has to be an object, not ${shown(value)}.`);
    return { effect, problems: c.problems, from, models };
  }
  for (const [key, v] of Object.entries(value)) {
    if (key === 'particles') {
      if (!Array.isArray(v)) {
        c.wrong(key, v, 'a list of layers');
        continue;
      }
      effect.particles = [];
      for (const [i, one] of v.entries()) {
        if (effect.particles.length >= LIMITS.layers) {
          c.say('warn', `An effect has ${LIMITS.layers} layers at most, so ${v.length - i} are left out.`);
          break;
        }
        if (!isObject(one)) {
          c.say('warn', `Layer ${i + 1} is not an object, so it is left out.`);
          continue;
        }
        c.layer = effect.particles.length;
        if (one.model !== undefined) models.push(c.layer);
        effect.particles.push(layer(c, one));
        from.push(i);
        c.layer = undefined;
      }
    } else if (key === 'light') {
      if (v === null) continue;
      if (!isObject(v)) c.wrong(key, v, 'an object');
      else effect.light = fields(c, v, LIGHT, 'light.') as Light;
    } else if (key === 'cullDistance') {
      const cull = typeof v === 'number' ? c.number(v, key, 0.01, HUGE) : c.range(v, key, 0, HUGE);
      if (cull !== undefined && (typeof cull === 'number' || cull[1] > 0)) effect.cullDistance = cull;
    } else if (key !== 'comment') {
      c.say('warn', NOT_HERE.includes(key) ? `"${key}" is left out: this page cannot show it.` : `Kiln has no "${shown(key)}", so it is left out.`);
    }
  }
  if (!effect.particles?.length && !effect.light) c.say('error', 'There is nothing to draw. Add a layer or a light.');
  return { effect, problems: c.problems, from, models };
}

/** Rounds what arithmetic made of the numbers, so that a file stays readable. Six places: a shader's switches go down to 1/32. */
export function tidyNumbers<T>(value: T): T {
  if (typeof value === 'number') return round(value, 6) as T;
  if (Array.isArray(value)) return value.map(tidyNumbers) as T;
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tidyNumbers(v)])) as T;
  return value;
}

/** Loops of the library whose sprites stay, however fast they are (Steady there). */
const STEADY = new Set(['aura-chain', 'aura-guardians', 'aura-swords', 'bolt-shard', 'ground-silk', 'orb-blade']);
/** A loop that asks for as many sprites at any speed. from: the library's effect it is or was made of. Only a module makes a sprite live longer when
    it is slower, so without one there is nothing to make up for. */
export const isSteady = (from: string | null, layers: readonly { shader?: unknown }[]): boolean => (from === null ? !layers.some((l) => l.shader) : STEADY.has(from));
