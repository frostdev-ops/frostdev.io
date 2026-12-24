// Motions to start from. Each is a handful of ordinary keys, made as long as the effect they are put on, which anybody can then change.
import type { Ease, Key, LayerKeys, Spot, StepKeys } from '../types.ts';
import { keyTime } from '../model/keys.ts';
import { round } from '../model/values.ts';
import { listOf, TRACKS, type AnyKeys, type Kind } from './tracks.ts';

/** Times from 0 to 1, for an effect as for a sprite. */
interface Plan {
  place?: Key<Spot>[];
  curved?: boolean;
  /** goes round and round when what it is put on has no end */
  round?: boolean;
  /** degrees the picture turns; an effect has no roll */
  roll?: Key<number>[];
  size?: Key<number>[];
  /** the brightness of an effect, the opacity of a sprite */
  light?: Key<number>[];
}
export interface Preset {
  id: string;
  name: string;
  about: string;
  plan: Plan;
}
const spot = (at: number, side: number, up: number, ahead: number, ease?: Ease): Key<Spot> => ({ at, to: [round(side, 2), round(up, 2), round(ahead, 2)], ...(ease ? { ease } : {}) });
const key = (at: number, to: number, ease?: Ease): Key<number> => ({ at, to, ...(ease ? { ease } : {}) });
/** Places on a circle, or on a line that winds up or draws in. */
const circle = (rounds: number, each: number, radius: (t: number) => number, up: (t: number) => number): Key<Spot>[] =>
  Array.from({ length: rounds * each + 1 }, (_, i) => {
    const t = i / (rounds * each), turn = t * rounds * 2 * Math.PI;
    return spot(round(t, 3), Math.sin(turn) * radius(t), up(t), Math.cos(turn) * radius(t));
  });

export const PRESETS: readonly Preset[] = [
  { id: 'rise', name: 'Rise', about: 'Rises gently and fades away', plan: { place: [spot(0, 0, 0, 0, 'out'), spot(1, 0, 1.6, 0)], size: [key(0, 0.7, 'out'), key(1, 1.2)], light: [key(0, 1), key(0.55, 1, 'soft'), key(1, 0)] } },
  { id: 'swing', name: 'Swing', about: 'Swings from side to side', plan: { place: [spot(0, -1.1, 0.45, 0, 'soft'), spot(0.5, 1.1, 0.45, 0, 'soft'), spot(1, -1.1, 0.45, 0)], roll: [key(0, -35, 'soft'), key(0.5, 35, 'soft'), key(1, -35)], round: true } },
  { id: 'spiral', name: 'Spiral', about: 'Winds its way up', plan: { place: circle(2, 6, (t) => 1.1 - 0.75 * t, (t) => 2.2 * t), curved: true, light: [key(0, 1), key(0.75, 1, 'soft'), key(1, 0)] } },
  { id: 'slam', name: 'Slam', about: 'Falls from above and hits', plan: { place: [spot(0, 0, 3.2, 0, 'in'), spot(0.35, 0, 0, 0)], size: [key(0, 0.8), key(0.35, 1.7, 'out'), key(0.55, 1)], light: [key(0, 0.8), key(0.35, 1), key(0.7, 1, 'soft'), key(1, 0)] } },
  { id: 'orbit', name: 'Orbit', about: 'Goes round in a circle', plan: { place: circle(1, 8, () => 1.3, () => 0), curved: true, round: true } },
  { id: 'pulse', name: 'Pulse', about: 'Gets larger and smaller, like a heart', plan: { size: [key(0, 1, 'out'), key(0.12, 1.4, 'soft'), key(0.3, 1, 'out'), key(0.42, 1.25, 'soft'), key(0.65, 1), key(1, 1)], round: true } },
  { id: 'shake', name: 'Shake', about: 'Trembles and comes to rest', plan: { place: [[0, 0, 0], [0.08, 0.28, 0.06], [0.18, -0.24, -0.05], [0.28, 0.2, 0.05], [0.4, -0.15, 0.03], [0.52, 0.1, -0.03], [0.66, -0.06, 0], [0.8, 0, 0]].map(([at, side, up]) => spot(at, side, up, 0)) } },
  { id: 'throw', name: 'Throw', about: 'Flies ahead in an arc', plan: { place: [spot(0, 0, 0, 0), spot(0.25, 0, 1.05, 1.5), spot(0.5, 0, 1.4, 3), spot(0.75, 0, 1.05, 4.5), spot(1, 0, 0, 6)], curved: true, roll: [key(0, 0), key(1, 540)] } },
];

/** The keys of a preset. seconds: how long the effect lasts at speed 1, or one round of what has no end. */
export function presetKeys(preset: Preset, kind: 'step', seconds: number, endless: boolean): StepKeys;
export function presetKeys(preset: Preset, kind: 'layer'): LayerKeys;
export function presetKeys({ plan }: Preset, kind: Kind, seconds = 1, endless = false): AnyKeys {
  const long = kind === 'step' ? seconds * 1000 : 1;
  const at = <T>(list: Key<T>[] | undefined): Key<T>[] | undefined => list?.map((k) => ({ ...k, at: keyTime(kind, k.at * long) }));
  const all: Record<string, unknown> = { place: at(plan.place), size: at(plan.size), [kind === 'step' ? 'brightness' : 'alpha']: at(plan.light), ...(kind === 'layer' ? { roll: at(plan.roll) } : {}) };
  if (plan.curved) all.curved = true;
  if (kind === 'step' && endless && plan.round) all.loop = true;
  for (const name of Object.keys(all)) if (all[name] === undefined) delete all[name];
  return all as AnyKeys;
}
/** Puts a preset on what may have keys already: the tracks it needs are its own afterwards, the others stay. */
export function withPreset(kind: Kind, had: AnyKeys | null | undefined, keys: AnyKeys): AnyKeys {
  const { curved: _, loop: __, ...rest } = { ...had } as StepKeys;
  const old = had as StepKeys | null | undefined, way = listOf(keys, 'place').length > 0;
  const next = { ...rest, ...keys } as StepKeys;
  if (!way && old?.curved) next.curved = true;
  // what goes round again and again would take the tracks that stay with it
  if (kind === 'step' && next.loop && TRACKS.step.some((t) => listOf(old, t.id).length && !listOf(keys, t.id).length)) delete next.loop;
  return next;
}
