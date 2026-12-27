// Keyframes: what a sound key is, how keys are edited, what a track holds at a moment, and how a layer's keys get into the keyframe module.
// The formulas are the ones of the module (shaders/motion-keys.hlsl of GlimmerFX), of the library and of the exports.
import { KEYS, type Ease, type Key, type Layer, type LayerKeys, type Spot, type StepKeys } from '../types.ts';
import { clamp, hexFromLinear, isObject, linear, parseHex, round, toHex, type Rgb } from './values.ts';

/** A track of a step (its times are milliseconds at speed 1) or of a layer (0 to 1 of a sprite's life). */
export type KeyKind = keyof typeof KEYS;
export type Turn = [yaw: number, pitch: number];

/** In the order of their numbers in the module. */
export const EASES: readonly Ease[] = ['line', 'soft', 'in', 'out', 'hold'];
export const STEP_TRACKS = ['place', 'turn', 'size', 'brightness', 'count', 'tint'] as const;
export const LAYER_TRACKS = ['place', 'roll', 'size', 'alpha', 'color'] as const;
/** The least and the most of a time and of every value. place: metres each way; turn and roll: degrees; the rest are factors, vary a share. */
export const KEY_RANGE = {
  at: { step: [0, 600000], layer: [0, 1] }, place: [-64, 64], turn: [-3600, 3600], roll: [-3600, 3600],
  size: [0, 16], alpha: [0, 16], brightness: [0, 16], count: [0, 16], vary: [0, 1], stay: [0, 1], rise: [-8, 8],
} as const;

/** A time as it is kept: whole milliseconds in a step, ten thousandths of a life in a layer. No two keys of a track share one. */
export function keyTime(kind: KeyKind, at: number): number {
  const [low, high] = KEY_RANGE.at[kind], t = clamp(Number.isFinite(at) ? at : 0, low, high);
  return (kind === 'step' ? Math.round(t) : Math.round(t * 1e4) / 1e4) + 0;
}

// ---- checking: anything comes in, what is sound comes out ---------------------------------------------------------------
type Read<T> = (value: unknown) => T | null;
const number = ([low, high]: readonly [number, number]): Read<number> => (v) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, low, high) + 0 : null);
const list = <T extends number[]>(n: number, range: readonly [number, number]): Read<T> => (v) => {
  if (!Array.isArray(v) || v.length !== n) return null;
  const out = v.map(number(range));
  return out.every((x) => x !== null) ? (out as T) : null;
};
const color: Read<string> = (v) => { const rgb = parseHex(v); return rgb ? toHex(rgb) : null; };

/** Sorted, one key at a time (the last one said), no more than a track holds. Nothing left: no track. */
function track<T>(raw: unknown, kind: KeyKind, read: Read<T>): Key<T>[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const found = new Map<number, Key<T>>();
  for (const k of raw.slice(0, KEYS[kind] * 4)) {
    if (!isObject(k) || typeof k.at !== 'number' || !Number.isFinite(k.at)) continue;
    const to = read(k.to), at = keyTime(kind, k.at), ease = EASES.find((e) => e === k.ease);
    if (to === null) continue;
    found.set(at, ease && ease !== 'line' ? { at, to, ease } : { at, to });
  }
  const out = [...found.values()].sort((a, b) => a.at - b.at).slice(0, KEYS[kind]);
  return out.length ? out : undefined;
}
const only = <T extends object>(value: T): T => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

/** undefined: there is nothing in it that would move anything. */
export function checkStepKeys(value: unknown): StepKeys | undefined {
  if (!isObject(value)) return undefined;
  const out = only<StepKeys>({
    place: track(value.place, 'step', list<Spot>(3, KEY_RANGE.place)),
    turn: track(value.turn, 'step', list<Turn>(2, KEY_RANGE.turn)),
    size: track(value.size, 'step', number(KEY_RANGE.size)),
    brightness: track(value.brightness, 'step', number(KEY_RANGE.brightness)),
    count: track(value.count, 'step', number(KEY_RANGE.count)),
    tint: track(value.tint, 'step', color),
  });
  if (!Object.keys(out).length) return undefined;
  if (value.curved === true) out.curved = true;
  if (value.loop === true) out.loop = true;
  return out;
}
/** undefined: there is nothing in it that would move anything. "curved" and "around" are kept only beside a track or "vary". */
export function checkLayerKeys(value: unknown): LayerKeys | undefined {
  if (!isObject(value)) return undefined;
  const out = only<LayerKeys>({
    place: track(value.place, 'layer', list<Spot>(3, KEY_RANGE.place)),
    roll: track(value.roll, 'layer', number(KEY_RANGE.roll)),
    size: track(value.size, 'layer', number(KEY_RANGE.size)),
    alpha: track(value.alpha, 'layer', number(KEY_RANGE.alpha)),
    color: track(value.color, 'layer', color),
  });
  const vary = number(KEY_RANGE.vary)(value.vary);
  if (vary) out.vary = vary;
  const stay = number(KEY_RANGE.stay)(value.stay), rise = number(KEY_RANGE.rise)(value.rise);
  if (stay) out.stay = stay;
  if (rise) out.rise = rise;
  if (!Object.keys(out).length) return undefined;
  if (value.curved === true) out.curved = true;
  if (value.around === true) out.around = true;
  return out;
}

// ---- editing: each gives a new track and leaves the old one as it was ---------------------------------------------------
/** A key at its time. One that is there already gets the new value (and keeps its easing when none is said). A full track stays as it is. */
export function setKey<T>(keys: readonly Key<T>[] | undefined, key: Key<T>, kind: KeyKind): Key<T>[] {
  const all = [...(keys ?? [])], at = keyTime(kind, key.at), have = all.findIndex((k) => k.at === at);
  const ease = key.ease ?? all[have]?.ease, next: Key<T> = ease && ease !== 'line' ? { at, to: key.to, ease } : { at, to: key.to };
  if (have >= 0) all[have] = next;
  else if (all.length < KEYS[kind]) all.splice(all.filter((k) => k.at < at).length, 0, next);
  return all;
}
/** undefined: that was the last one. */
export function removeKey<T>(keys: readonly Key<T>[] | undefined, index: number): Key<T>[] | undefined {
  const out = (keys ?? []).filter((_, i) => i !== index);
  return out.length ? out : undefined;
}
/** The key at another time, and where it is in the track now. It does not land on another key: it stays just short of it, so nothing is lost by dragging. */
export function moveKey<T>(keys: readonly Key<T>[], index: number, at: number, kind: KeyKind): { track: Key<T>[]; index: number } {
  const key = keys[index];
  if (!key) return { track: [...keys], index };
  const rest = keys.filter((_, i) => i !== index), one = kind === 'step' ? 1 : 1e-4;
  let t = keyTime(kind, at);
  const back = t > key.at ? -one : one;
  while (rest.some((k) => k.at === t)) t = keyTime(kind, t + back);
  const to = rest.filter((k) => k.at < t).length;
  return { track: rest.toSpliced(to, 0, { ...key, at: t }), index: to };
}

// ---- a track at a moment ------------------------------------------------------------------------------------------------
/** How far the next key's value has come at u (0 to 1) of the way to it. */
export function eased(ease: Ease | undefined, u: number): number {
  return ease === 'soft' ? u * u * (3 - 2 * u) : ease === 'in' ? u * u : ease === 'out' ? 1 - (1 - u) * (1 - u) : ease === 'hold' ? 0 : u;
}
/** The key the moment is at or after, and the share of the way to the next one, eased. */
function find<T>(keys: readonly Key<T>[], at: number): { i: number; u: number } {
  let i = 0;
  while (i + 1 < keys.length && at >= keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1];
  return { i, u: b ? eased(a.ease, clamp((at - a.at) / (b.at - a.at), 0, 1)) : 0 };
}
/** A colour track at a moment, in linear light. */
export function colorAt(keys: readonly Key<string>[] | undefined, at: number): Rgb | undefined {
  if (!keys?.length) return undefined;
  const { i, u } = find(keys, at), a = linear(keys[i].to), b = linear(keys[Math.min(i + 1, keys.length - 1)].to);
  return a.map((x, c) => x + (b[c] - x) * u) as Rgb;
}
/** What a track holds at a moment (undefined: there is no track). Before the first key it has its value, after the last one the last. Colours
    are mixed in linear light. curved: the way goes through its keys in a curve (Catmull-Rom, the ends doubled). */
export function valueAt<T extends number | number[] | string>(keys: readonly Key<T>[] | undefined, at: number, curved = false): T | undefined {
  if (!keys?.length) return undefined;
  const { i, u } = find(keys, at), last = keys.length - 1, a = keys[i].to, b = keys[Math.min(i + 1, last)].to;
  if (typeof a === 'string') return (u === 0 ? a : hexFromLinear(colorAt(keys as unknown as readonly Key<string>[], at)!)) as T;
  if (typeof a === 'number') return (a + ((b as number) - a) * u) as T;
  const p1 = a as number[], p2 = b as number[];
  if (!curved) return p1.map((x, c) => x + (p2[c] - x) * u) as T;
  const p0 = keys[Math.max(i - 1, 0)].to as number[], p3 = keys[Math.min(i + 2, last)].to as number[];
  return p1.map((x, c) => 0.5 * (2 * x + u * (p2[c] - p0[c] + u * (2 * p0[c] - 5 * x + 4 * p2[c] - p3[c] + u * (3 * (x - p2[c]) + p3[c] - p0[c]))))) as T;
}

/** The last time any track of a step's keys has: when a loop begins again. */
export function keysLength(keys: StepKeys): number {
  return Math.max(0, ...STEP_TRACKS.map((name) => keys[name]?.at(-1)?.at ?? 0));
}
export interface StepNow {
  place: Spot;
  turn: Turn;
  size: number;
  brightness: number;
  count: number;
  /** null: the step's own */
  tint: string | null;
}
/** What a step's keys hold so many milliseconds (at speed 1) after it began. */
export function stepAt(keys: StepKeys, ms: number): StepNow {
  const long = keysLength(keys), t = keys.loop && long > 0 ? ms % long : ms;
  return {
    place: valueAt(keys.place, t, keys.curved) ?? [0, 0, 0],
    turn: valueAt(keys.turn, t) ?? [0, 0],
    size: valueAt(keys.size, t) ?? 1,
    brightness: valueAt(keys.brightness, t) ?? 1,
    count: valueAt(keys.count, t) ?? 1,
    tint: valueAt(keys.tint, t) ?? null,
  };
}

// ---- the module ---------------------------------------------------------------------------------------------------------
/** The template among the library's files. A mod gets a copy of it for every keyed layer, with the keys written into it. */
export const KEYS_TEMPLATE = 'shaders/build/motion-keys.spv';
export const HOLD_TEMPLATE = 'shaders/build/motion-hold.spv';
export const templateOf = (keys: LayerKeys) => keys.stay || keys.rise ? HOLD_TEMPLATE : KEYS_TEMPLATE;
const mean = (n: number | [number, number]) => typeof n === 'number' ? n : (n[0] + n[1]) / 2;
/** The average upward speed over one life, before drag. */
export function riseOf(layer: Layer): number {
  const speed = mean(layer.speed ?? 0), spread = layer.spread ?? 'up';
  const up = typeof spread === 'object' ? speed * (1 + Math.cos(spread.cone * Math.PI / 180)) / 2 : spread === 'up' ? speed : 0;
  return round(clamp(up + ((layer.acceleration?.[1] ?? 0) - (layer.gravity ?? 0)) * mean(layer.lifetime ?? 1) / 2, -8, 8));
}
/** A layer meant to fly off, or one with its own shader, keeps doing what it does. */
export function stayOn(layer: Layer, keys?: LayerKeys | null): LayerKeys | undefined {
  if (keys?.stay || layer.shader || layer.align === 'velocity' || mean(layer.speed ?? 0) > 1) return keys ?? undefined;
  const rise = keys?.rise ?? riseOf(layer);
  return { ...keys, stay: 0.6, ...(rise ? { rise } : {}) };
}
/** Applied only to the built layer. The project keeps the author's numbers for when they let go. */
export function keyedLayer(layer: Layer, file: string, keys: LayerKeys): Layer {
  if (!keys.stay && !keys.rise) return { ...layer, shader: keysShader(file, layer) };
  const shader = { file, constants: [layer.burst ?? 0, 0, keys.stay ?? 0, keys.rise ?? 0] };
  if (!keys.stay) return { ...layer, shader };
  const { spread, gravity, acceleration, drag, align, stretch, ...rest } = layer;
  return { ...rest, speed: 0, shader };
}
/** What the layer says in the block to use such a copy. The first number is the burst's count, which "around" shares the circle by. The second makes
    its sprites look along their keyframed way (looksAlong). */
export function keysShader(file: string, layer: Layer): NonNullable<Layer['shader']> {
  const burst = layer.burst ?? 0;
  return { file, constants: looksAlong(layer) ? [burst, 1] : [burst] };
}
/** Its sprites turn to where their keys take them: they are to face their way, and nothing but the keys moves them. */
export function looksAlong(layer: Layer): boolean {
  const still = [layer.speed ?? 1].flat().every((v) => v === 0) && !layer.gravity && !layer.acceleration?.some((v) => v !== 0);
  return layer.align === 'velocity' && still;
}

// The module's numbers, in this order: curved, around, vary; then 16 keys of each track: place (time, x, y, z, ease), roll (time, radians,
// ease), size and alpha (time, factor, ease), colour (time, r, g, b, ease). In the template each is a float of its own, FIRST and on.
const FIRST = 7300000, FAR = 1e30;
const WIDE = [5, 3, 3, 3, 5];
export const KEYS_WORDS = 3 + KEYS.layer * WIDE.reduce((a, b) => a + b);
const f = Math.fround;
const RADIANS = f(f(3.14159265358979) / 180);

/** The numbers of a layer's keys, as the module has them. Slots past the last key hold its value at a time nobody reaches. */
export function keysTable(keys: LayerKeys): Float32Array {
  const clean = checkLayerKeys(keys) ?? {};
  const out = new Float32Array(KEYS_WORDS);
  out.set([clean.curved ? 1 : 0, clean.around ? 1 : 0, clean.vary ?? 0]);
  let at = 3;
  const put = <T>(have: Key<T>[] | undefined, none: T, numbers: (to: T) => number[]): void => {
    const all: Key<T>[] = have ?? [{ at: 0, to: none }];
    for (let i = 0; i < KEYS.layer; i++) {
      const key = all[Math.min(i, all.length - 1)], row = [i < all.length ? key.at : FAR, ...numbers(key.to), EASES.indexOf(key.ease ?? 'line')];
      out.set(row, at);
      at += row.length;
    }
  };
  put<Spot>(clean.place, [0, 0, 0], (p) => p);
  put<number>(clean.roll, 0, (deg) => [f(f(deg) * RADIANS)]);
  put<number>(clean.size, 1, (x) => [x]);
  put<number>(clean.alpha, 1, (x) => [x]);
  put<string>(clean.color, '#ffffff', (hex) => linear(hex));
  return out;
}

/** Where the template has its placeholder numbers, in bytes. */
function placesOf(template: Uint8Array): number[] {
  const bad = (why: string): never => { throw new Error(`not the keyframe module: ${why}`); };
  if (template.length < 20 || template.length > 262144 || template.length % 4) bad('its size');
  const view = new DataView(template.buffer, template.byteOffset, template.length), word = (i: number): number => view.getUint32(i * 4, true);
  if (word(0) !== 0x07230203) bad('no SPIR-V');
  const places = new Array<number>(KEYS_WORDS).fill(0), floats = new Set<number>();
  for (let i = 5, n = template.length / 4; i < n; ) {
    const op = word(i) & 0xffff, size = word(i) >>> 16;
    if (!size || i + size > n) bad('a broken instruction');
    if (op === 22 && word(i + 2) === 32) floats.add(word(i + 1)); // OpTypeFloat
    if (op === 43 && size === 4 && floats.has(word(i + 1))) { // OpConstant
      const slot = view.getFloat32((i + 3) * 4, true) - FIRST;
      if (Number.isInteger(slot) && slot >= 0 && slot < KEYS_WORDS) {
        if (places[slot]) bad(`number ${slot} is there twice`);
        places[slot] = (i + 3) * 4;
      }
    }
    i += size;
  }
  places.forEach((byte, slot) => { if (!byte) bad(`number ${slot} is missing`); });
  return places;
}
/** The keyframe module with these keys in it: the template with each of its placeholder numbers replaced. */
export function keysModule(template: Uint8Array, keys: LayerKeys): Uint8Array {
  // a copy of its own: slice() of a node Buffer is the same memory
  const places = placesOf(template), table = keysTable(keys), out = new Uint8Array(template), view = new DataView(out.buffer);
  places.forEach((byte, slot) => view.setFloat32(byte, table[slot], true));
  return out;
}
/** The keys that are in such a copy. undefined: it is another module. */
export function readModule(template: Uint8Array, module: Uint8Array, hold?: number[]): LayerKeys | undefined {
  if (module.length !== template.length) return undefined;
  const places = placesOf(template), rest = new Uint8Array(module), view = new DataView(rest.buffer);
  const table = places.map((byte) => { const v = view.getFloat32(byte, true); rest.set(template.subarray(byte, byte + 4), byte); return v; });
  if (rest.some((v, i) => v !== template[i])) return undefined;
  // six places are what the page keeps of a number, and more than a 32 bit one holds
  const n = (v: number): number => round(v, 6);
  let at = 3;
  const track = (none: number[], to: (v: number[]) => unknown): unknown[] | undefined => {
    const wide = none.length + 2, keys: number[][] = [];
    for (let i = 0; i < KEYS.layer && table[at + i * wide] < FAR / 10; i++) keys.push(table.slice(at + i * wide, at + (i + 1) * wide));
    at += KEYS.layer * wide;
    if (!keys.length || (keys.length === 1 && [0, ...none, 0].every((v, i) => keys[0][i] === v))) return undefined;
    return keys.map((k) => {
      const ease = EASES[Math.max(Math.trunc(k[wide - 1]) || 0, 0)] ?? 'line';
      return { at: n(k[0]), to: to(k.slice(1, -1)), ...(ease === 'line' ? {} : { ease }) };
    });
  };
  const tracks = {
    place: track([0, 0, 0], (p) => p.map(n)),
    roll: track([0], ([r]) => round(f(r / RADIANS), 3)),
    size: track([1], ([x]) => n(x)),
    alpha: track([1], ([x]) => n(x)),
    color: track([1, 1, 1], (c) => hexFromLinear(c as Rgb)),
  };
  return checkLayerKeys({ ...tracks, curved: table[0] !== 0, around: table[1] !== 0, vary: n(table[2]), stay: hold?.[2], rise: hold?.[3] });
}
