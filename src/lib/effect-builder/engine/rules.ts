// What a step of a project is when the library plays it: where it stands, how it is turned, what Kiln is told, when it is stopped. The rules are
// the library's own, mod/src/Show.cs and Painter.cs there; the names in brackets below are theirs.
import type { Effect, LayerKeys, Library, LibraryEffect, Project, Step, Where } from '../types.ts';
import { aliveAtOnce, isSteady, lengthOf as natural, LIMITS } from '../model/block.ts';
import { keyedLayer, keysLength, keysTable, stepAt, templateOf } from '../model/keys.ts';
import { colour, effectNumbers, type EffectNumbers, KS, LIMIT, stopAfter } from './numbers.ts';
import { PLAIN, type Place, type PlayWords } from './sim.ts';
import { between, clamp, degrees, inverse, join, long, minus, plus, rolled, STILL, times, towards, turned, type Q, type V3 } from './turn.ts';

const SLOWEST = 0.05, LINE = 10, TINY = 1e-6, SMALLEST = 0.01;
/** The colour of what burns, until a tint is asked for. */
export const FIRE = '#ff7a2e';

/** Where hands, chests and feet are: of the caster, who looks ahead, and of who is meant, who looks back. */
export interface Spots {
  feet: V3;
  hand: V3;
  /** the chest, when the figure says where it is */
  body: V3 | null;
  far: V3;
  /** the point shots and lines go to */
  farChest: V3;
  farBody: V3 | null;
  farHand: V3 | null;
}
export const HAND: V3 = [0.29, 1.3, 0.56];
const CHEST = 1.2, BACK: Q = degrees(180, 0);
/** The usual places: the caster at the origin with the right arm held out, and the other one so many meters on. They stand a little behind the end of a line. */
export const BEHIND = 0.85;
export const spotsAt = (distance: number): Spots => ({ feet: [0, 0, 0], hand: HAND, body: null, far: [0, 0, distance + BEHIND], farChest: [0, CHEST, distance + 0.55], farBody: null, farHand: null });
/** What a flight is as long as in every play: from hand to chest over ten meters. */
export const PAGE = spotsAt(10);
/** What sits on somebody. The rest has its figure beside it. */
const ON_BODY = new Set<Where>(['aura', 'orb', 'hit', 'cast', 'beam', 'cone', 'bolt']);

export interface Part {
  id: string;
  /** all that changes how it plays, as text: the same text, the same play */
  key: string;
  step: Step;
  effect: string;
  where: Where;
  line: boolean;
  loops: boolean;
  /** as many as at speed 1, however fast it is */
  steady: boolean;
  fire: boolean;
  /** metres over the feet, null for the right hand */
  up: number | null;
  /** degrees it is lifted by itself */
  pitch: number;
  metres: number;
  box: [V3, V3] | null;
  numbers: EffectNumbers;
  /** the layers in the order of the block; those switched off are left out */
  layers: number[];
  /** the keyframes of each layer of the block */
  layerKeys: (LayerKeys | null)[];
  /** seconds from its own start: when Kiln is told to stop it, when all of it is gone at once, and when its fade is over */
  stop: number;
  cut: number;
  ends: number;
  flight: number | null;
  /** where the two are when it begins */
  spots: Spots;
  /** the same so many seconds after its start, for what goes along with somebody (crew.ts) */
  going: ((t: number) => Spots) | null;
  /** The moving frame of a worn item, in the same clock as going. */
  carrier?: (t: number) => Place;
  mirror?: boolean;
}

export interface Known {
  library: Library;
  names: Map<string, LibraryEffect>;
}
export const known = (library: Library): Known => ({ library, names: new Map(library.effects.map((e) => [e.name, e])) });

const said = new WeakMap<Effect, string>();
const textOf = (block: Effect): string => {
  let t = said.get(block);
  if (t === undefined) said.set(block, (t = JSON.stringify(block)));
  return t;
};
const kept = new Map<string, EffectNumbers>();
function numbersOf(block: Effect): EffectNumbers {
  const text = textOf(block);
  let n = kept.get(text);
  if (!n) {
    if (kept.size > 200) kept.clear();
    kept.set(text, (n = effectNumbers(block)));
  }
  return n;
}

/** One step as the library plays it, or null when there is no such effect. */
export function partOf(step: Step, project: Project, lib: Known): Part | null {
  const own = project.own[step.use], made = lib.names.get(own ? own.from ?? '' : step.use);
  if (!own && !made) return null;
  const block = own ? own.block : made!.block, where = own?.where ?? made!.where;
  // a layer with keys is moved by the keyframe module, with its keys in it
  const layerKeys = (block.particles ?? []).map((_, i) => own?.keys?.[i] ?? null), keyed = layerKeys.some(Boolean);
  const plain = numbersOf(keyed ? { ...block, particles: block.particles!.map((l, i) => (layerKeys[i] ? keyedLayer(l, templateOf(layerKeys[i]!), layerKeys[i]!) : l)) } : block);
  const numbers = keyed ? { ...plain, layers: plain.layers.map((l, i) => (layerKeys[i] ? { ...l, keys: keysTable(layerKeys[i]!) } : l)) } : plain;
  // of an effect of one's own, what is switched off counts for nothing: an export leaves it out
  const off = new Set(own?.off ?? []), layers = numbers.layers.map((_, i) => i).filter((i) => !off.has(i));
  const stops = own ? stopAfter(layers.map((i) => numbers.layers[i]), numbers.light) : numbers.stopAfter;
  const loops = own ? stops === null : made!.seconds === 0;
  const seconds = own ? (loops || (!layers.length && !block.light) ? 0 : natural({ ...block, particles: layers.map((i) => block.particles![i]) })) : made!.seconds;
  const speed = clamp(step.speed, SLOWEST, LIMIT.factor);
  const ends = step.for !== null ? step.for / 1000 : loops ? Infinity : seconds / speed;
  const flight = step.fly !== null ? long(minus(PAGE.farChest, PAGE.hand)) / Math.max(step.fly, 0.01) : null;
  // Kiln ends what plays once by itself, as long after its start as at speed 1; a slower one is told (Painter.Start)
  const itself = loops ? Infinity : speed < 1 ? (seconds + 0.5) / speed : stops ?? Infinity;
  const last = flight ?? ends;
  const up = made?.up ?? { aura: 1, orb: 1, hit: 1.05, bolt: 1.05, beam: 1.15, cone: 1.15 }[where as string] ?? 0;
  const { id, at, off: _, ...rest } = step;
  return {
    id, step, effect: step.use, where, numbers, loops, ends: last, flight, pitch: step.on ? 0 : made?.pitch ?? 0, metres: made?.metres ?? 2, box: made?.box ?? null,
    key: JSON.stringify([rest, own ? [textOf(block), own.where, own.fire, own.off, own.keys] : null]),
    line: !step.on && where === 'beam',
    steady: isSteady(made?.name ?? null, layers.map((i) => numbers.layers[i])),
    fire: own?.fire ?? made!.fire,
    up: step.on ? 0 : where === 'cast' && (!made || made.up === 1.3) ? null : up,
    layers,
    layerKeys,
    stop: Math.min(itself, flight !== null || step.for !== null ? last : Infinity),
    cut: step.out > 0 ? last : Infinity,
    spots: PAGE,
    going: null,
  };
}

/** The parts with no more layers than the page can show at once. What comes last is left out first; the page says so (advice.ts). */
export function within(parts: Part[], project: Project, lib: Known, most: number = LIMITS.stage): Part[] {
  let room = most;
  return parts.map((p) => {
    const block = project.own[p.step.use]?.block ?? lib.names.get(p.step.use)!.block;
    // where keys change the count, the most they ever ask for
    const peak = Math.max(0, ...(p.step.keys?.count?.map((k) => k.to) ?? [1])), count = clamp(wordsAt({ ...p, step: { ...p.step, keys: undefined } }, 0).count * peak, 0, LIMIT.factor);
    const layers = p.layers.filter((i) => (room -= aliveAtOnce(block.particles![i], count)) >= 0);
    return layers.length === p.layers.length ? p : { ...p, layers, key: `${p.key} ${layers}` };
  });
}

/** Where somebody stands and who else is there. */
export interface Cast {
  /** at the origin, or beside what is no matter of a body (an orb that floats lower than a head is none) */
  first: V3;
  second: boolean;
}
export function castOf(parts: Part[]): Cast {
  const reaches = parts.some((p) => p.line || p.flight !== null || (p.step.along ?? 0) > 0);
  const body = reaches || !parts.length || parts.some((p) => p.step.on || (ON_BODY.has(p.where) && !(p.where === 'orb' && p.up !== null && p.up < 1.5)));
  const wide = Math.max(0, ...parts.map((p) => p.metres * p.step.size));
  return { first: body ? [0, 0, 0] : [clamp(wide * 0.5 + 0.5, 1, 6), 0, 0.4], second: reaches };
}

const spotsOf = (p: Part, t: number): Spots => p.going?.(t) ?? p.spots;
/** It stands on the way between the two, or goes from one to the other. */
export const lined = (p: Part): boolean => { const along = p.step.along ?? 0; return p.line || p.flight !== null || (along > 0 && along < 1); };
/** It belongs in the right hand of whom it stands at, and goes where the hand goes. One that is given a height is not in the hand any more: its height is
    from the feet. Nor is what spins or has a keyed way: that is put down anew every moment. */
export const inHand = (p: Part): boolean => p.up === null && p.step.up === 0 && !lined(p) && p.step.spin === 0 && !p.step.keys?.place && !p.step.keys?.turn;
/** From the feet to the right hand of the caster or of the other one, as they look. Where nobody says how the other one holds theirs, as the caster does. */
const toHand = (s: Spots, far: boolean): V3 => (far && s.farHand ? turned(inverse(BACK), minus(s.farHand, s.far)) : minus(s.hand, s.feet));
const path = (p: Part, s: Spots, t: number): V3 => plus(between(s.hand, s.farChest, t), [0, p.step.arc * 4 * t * (1 - t), 0]);

/** A step's keys so many seconds after its start: they run at its speed. */
const keysAt = (p: Part, t: number): ReturnType<typeof stepAt> | null => (p.step.keys ? stepAt(p.step.keys, t * 1000 * clamp(p.step.speed, SLOWEST, LIMIT.factor)) : null);
/** The turn in which a step's side, up and ahead (and the place of its keys) are meant, t seconds after its start. */
export function frameOf(p: Part, t = 0): Q {
  if (p.carrier) return p.carrier(t).rotation;
  const { hand, farChest } = spotsOf(p, t);
  return lined(p) ? towards(minus(farChest, hand)) : (p.step.along ?? 0) >= 1 ? BACK : STILL;
}

/** Where it is and how it is turned, t seconds after its start (Show.Place). */
export function placeAt(p: Part, t: number): Place {
  const s = p.step, k = keysAt(p, t), at = spotsOf(p, t), shift: V3 = k ? plus([s.side, s.up, s.ahead], k.place) : [s.side, s.up, s.ahead], round = s.spin * t;
  if (s.on) {
    const frame = p.carrier?.(t), sign = p.mirror ? -1 : 1;
    shift[0] *= sign;
    const own = degrees(sign * (s.yaw + (k?.turn[0] ?? 0) + round), p.pitch + s.pitch + (k?.turn[1] ?? 0));
    return frame ? { position: plus(frame.position, turned(frame.rotation, shift)), rotation: join(frame.rotation, own), scale: 1 }
      : { position: shift, rotation: own, scale: 1 };
  }
  const way = minus(at.farChest, at.hand), ahead = towards(way);
  if (p.flight !== null) {
    const u = clamp(t / Math.max(p.flight, TINY), 0, 1), here = path(p, at, u), next = u < 0.995 ? minus(path(p, at, u + 0.005), here) : minus(here, path(p, at, u - 0.005));
    return { position: plus(here, turned(ahead, shift)), rotation: join(towards(next), rolled(round)), scale: 1 };
  }
  if (p.line) return { position: plus(at.hand, turned(ahead, shift)), rotation: join(ahead, rolled(round)), scale: Math.max(long(way), 0.05) / LINE };
  const own = degrees(s.yaw + (k?.turn[0] ?? 0) + round, p.pitch + s.pitch + (k?.turn[1] ?? 0)), along = s.along ?? 0;
  if (along > 0 && along < 1) return { position: plus(between(at.hand, at.farChest, along), turned(ahead, shift)), rotation: join(ahead, own), scale: 1 };
  const [feet, turn, chest]: [V3, Q, V3 | null] = along >= 1 ? [at.far, BACK, at.farBody] : [at.feet, STILL, at.body];
  // a height that was said is from the feet. The library's heights near 1 mean the chest: on a figure that says where its chest is, as far over or under it
  const on: V3 = s.up !== 0 ? [0, 0, 0] : p.up === null ? toHand(at, along >= 1) : chest && p.up >= 0.9 && p.up <= 1.3 ? turned(inverse(turn), plus(minus(chest, feet), [0, p.up - CHEST, 0])) : [0, p.up, 0];
  return { position: plus(feet, turned(turn, plus(on, shift))), rotation: join(turn, own), scale: 1 };
}
/** The words side, up and ahead that bring a step from where it is t seconds after its start to a place so many metres from there: along the ground, or upright. */
export function moved(p: Part, by: V3, upright: boolean, t = 0): { side: number; up: number; ahead: number } {
  const s = p.step, cm = (x: number): number => Math.round(x * 100) / 100 + 0, d = turned(inverse(frameOf(p, t)), by);
  if (p.carrier) {
    return { side: cm(s.side + d[0]), up: cm(s.up + d[1]), ahead: cm(s.ahead + d[2]) };
  }
  if (!upright) return { side: cm(s.side + d[0]), up: s.up, ahead: cm(s.ahead + d[2]) };
  if (lined(p)) return { side: s.side, up: cm(s.up + d[1]), ahead: s.ahead };
  // a height that is said is from the feet and takes what is cast out of the hand; none at all is no height of 0
  const cast = s.up === 0 && p.up === null, hand = toHand(spotsOf(p, t), (s.along ?? 0) >= 1), up = cm((s.up || (p.up ?? hand[1])) + by[1]) || 0.01;
  return { side: cast ? cm(s.side + hand[0]) : s.side, up, ahead: cast ? cm(s.ahead + hand[2]) : s.ahead };
}
export const moves = (p: Part): boolean => !!p.carrier || p.going !== null || p.flight !== null || p.step.spin !== 0 || !!(p.step.keys?.place || p.step.keys?.turn);
export const fades = (p: Part): boolean => p.step.in > 0 || p.step.out > 0 || !!(p.step.keys?.size || p.step.keys?.brightness || p.step.keys?.count || p.step.keys?.tint);

/** What Kiln is told, t seconds after its start (Show.Shade). */
export function wordsAt(p: Part, t: number): PlayWords {
  // size, brightness and count of the keys are factors on the step's own, their tint takes the place of its tint
  const s = p.step, k = keysAt(p, t), tint = k?.tint ?? s.tint ?? (p.fire ? FIRE : null), speed = clamp(s.speed, SLOWEST, LIMIT.factor), count = clamp(s.count * (k?.count ?? 1), 0, LIMIT.factor);
  let seen = 1;
  if (s.in > 0) seen = Math.min(seen, t / (s.in / 1000));
  if (s.out > 0) seen = Math.min(seen, (p.ends - t) / (s.out / 1000));
  // the tint's alpha fades sprites and not the light, the brightness both: half of the way each
  const half = Math.sqrt(clamp(seen, 0, 1));
  // what the keys make as small as nothing keeps a little size and fades instead: a sprite of size 0 is nowhere, and Kiln takes it away for good
  const size = Math.max(s.size, SMALLEST) * (k?.size ?? 1);
  return {
    tint: tint ? colour(tint) : PLAIN.tint,
    alpha: Math.fround(Math.round(half * clamp(size / SMALLEST, 0, 1) * 255) / 255),
    size: clamp(size, SMALLEST, LIMIT.factor),
    speed,
    brightness: clamp(s.brightness * (k?.brightness ?? 1), 0, LIMIT.factor) * half,
    count: clamp(p.loops && !p.steady ? count * speed : count, 0, LIMIT.factor),
  };
}

/** The longest any of its sprites lives by its numbers, seconds. */
export const lifeOf = (p: Part): number => Math.max(0, ...p.layers.map((i) => p.numbers.layers[i].sprite.f32[KS.lifeMax]));
// The body of a bolt lives longer than any flight, and its shader takes it away once it has stood still for a moment. All else lives out its life.
const BODY = 20, FADES = 1.2;
/** Seconds something of it is seen after nothing new comes. */
const tailOf = (p: Part): number => Math.max(0, ...p.layers.map((i) => p.numbers.layers[i].sprite.f32[KS.lifeMax]).map((life) => (life < BODY ? life : FADES)));
/** Seconds from its start until nothing of it is seen any more. Without end for a loop that is never stopped. */
export function lastsOf(p: Part): number {
  if (p.cut < Infinity) return p.cut;
  if (!p.loops && p.flight === null && p.step.for === null) return p.ends;
  return p.stop + Math.min(tailOf(p) / clamp(p.step.speed, SLOWEST, 1), 6);
}
/** Seconds until all of it is over; what has no end counts with a few seconds of itself. */
export function lengthOf(parts: Part[]): { seconds: number; endless: boolean; steady: boolean } {
  let seconds = 0.5, endless = false;
  for (const p of parts) {
    const lasts = lastsOf(p), at = p.step.at / 1000;
    if (lasts === Infinity) endless = true;
    // what runs until it is stopped is shown long enough for all of its keys
    const keyed = p.step.keys ? keysLength(p.step.keys) / 1000 / clamp(p.step.speed, SLOWEST, LIMIT.factor) : 0;
    seconds = Math.max(seconds, at + (lasts === Infinity ? Math.max(clamp(2 * lifeOf(p), 3, 8), keyed) : lasts));
  }
  // nothing but loops that all begin at once: the page lets them run on instead of beginning again
  return { seconds, endless, steady: endless && parts.every((p) => p.step.at === 0 && lastsOf(p) === Infinity && p.step.in === 0 && !p.step.keys) };
}

/** The corners of a box round what a step shows, with whoever takes it along: as the importer measured it, or from its size in the library and where such effects go. */
export function boxOf(p: Part): V3[] {
  const { box } = p, s = p.step.size, r = (p.metres / 2) * s, points: V3[] = [];
  const flat = new Set<Where>(['ground', 'wave', 'blast', 'cloud', 'column', 'sky', 'hole']).has(p.where);
  const [lo, hi]: [V3, V3] = box ?? (p.line ? [[-r, -r, 0], [r, r, LINE]] : flat ? [[-r, 0, -r], [r, { ground: 0.5, wave: 0.6, column: 5, sky: 9, blast: r * 0.8, cloud: 2 }[p.where as string] ?? r, r]] : p.where === 'cone' ? [[-r / 2, -r / 3, 0], [r / 2, r / 3, 2 * r]] : [[-r, -r, -r], [r, r, r]]);
  const grow: V3 = p.line ? [s, s, 1] : [s, s, s], ends = p.flight !== null ? [0, p.flight / 2, p.flight] : [0];
  // and where the keys take it, or its sprites
  const speed = clamp(p.step.speed, SLOWEST, LIMIT.factor);
  ends.push(...(p.step.keys?.place?.map((k) => k.at / 1000 / speed) ?? []));
  const first = placeAt(p, 0);
  for (const i of p.layers) for (const k of p.layerKeys[i]?.place ?? []) points.push(plus(first.position, turned(first.rotation, times(k.to, first.scale * s))));
  // somebody takes it along: a second apart is near enough to see how far
  if (p.going) for (let t = 1; t <= Math.min(p.ends, 12); t++) ends.push(t);
  for (const t of ends) {
    const { position, rotation, scale } = placeAt(p, t);
    // the box is of the effect as the library turns it by itself
    const turn = p.line || p.flight !== null ? rotation : join(rotation, degrees(0, -p.pitch));
    for (let k = 0; k < 8; k++) {
      const c: V3 = [(k & 1 ? hi : lo)[0] * (box ? grow[0] : 1), (k & 2 ? hi : lo)[1] * (box ? grow[1] : 1), (k & 4 ? hi : lo)[2] * (box ? grow[2] : 1)];
      points.push(plus(position, turned(turn, times(c, scale))));
    }
  }
  return points;
}
