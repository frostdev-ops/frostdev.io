// What can be keyframed, for the two things that have keyframes: an effect on the time line (its times are milliseconds after its start) and a
// layer (how far through its life a sprite is, 0 to 1). The time line, the stage and the panel read and change both through this file.
import type { Ease, Key, LayerKeys, StepKeys } from '../types.ts';
import { KEYS } from '../types.ts';
import { EASES as EVERY, keyTime, valueAt, type KeyKind } from '../model/keys.ts';
import { clamp, round } from '../model/values.ts';

export type TrackId = 'place' | 'turn' | 'roll' | 'size' | 'brightness' | 'alpha' | 'count' | 'tint' | 'color';
export type Value = number | string | readonly number[];
export type AnyKeys = StepKeys | LayerKeys;
export type Kind = KeyKind;
/** One number of a value, as the page shows it. */
export interface Field {
  label: string;
  tip: string;
  unit: string;
  step: number;
  min: number;
  max: number;
  /** what the page shows for a 1 of the project */
  by?: number;
}
export interface Track {
  id: TrackId;
  name: string;
  about: string;
  /** none: it is a color */
  fields: readonly Field[];
  /** what it is without a key */
  usual: Value;
}
export interface Picked {
  track: TrackId;
  at: number;
}

const factor = (label: string, tip: string): Field => ({ label, tip, unit: '×', step: 0.05, min: 0, max: 16 });
const meters = (label: string, tip: string): Field => ({ label, tip, unit: 'm', step: 0.1, min: -64, max: 64 });
const degrees = (label: string, tip: string): Field => ({ label, tip, unit: '°', step: 5, min: -3600, max: 3600 });
const WAY = [meters('Side', 'Meters to the right'), meters('Up', 'Meters up'), meters('Ahead', 'Meters ahead')];
export const TRACKS: Record<Kind, readonly Track[]> = {
  step: [
    { id: 'place', name: 'Way', about: 'Where the effect goes', fields: WAY, usual: [0, 0, 0] },
    { id: 'turn', name: 'Turn', about: 'Which way it looks', fields: [degrees('Turned', 'Degrees to the right'), degrees('Tilted', 'Degrees up')], usual: [0, 0] },
    { id: 'size', name: 'Size', about: 'Larger and smaller', fields: [factor('Size', '1 is the size it has without keys')], usual: 1 },
    { id: 'brightness', name: 'Brightness', about: 'Brighter and darker', fields: [factor('Brightness', '0 is gone, 1 is as it is without keys')], usual: 1 },
    { id: 'tint', name: 'Color', about: 'From one color to the next', fields: [], usual: '#ffffff' },
    { id: 'count', name: 'Amount', about: 'More and fewer sprites', fields: [factor('Amount', '1 is as many as without keys')], usual: 1 },
  ],
  layer: [
    { id: 'place', name: 'Way', about: 'Where each sprite goes, from where it was born', fields: WAY, usual: [0, 0, 0] },
    { id: 'roll', name: 'Roll', about: 'How the picture turns', fields: [degrees('Roll', 'Degrees the picture is turned')], usual: 0 },
    { id: 'size', name: 'Size', about: 'Larger and smaller', fields: [factor('Size', 'Times the size of the layer')], usual: 1 },
    { id: 'alpha', name: 'Opacity', about: 'How solid it is', fields: [{ label: 'Opacity', tip: '0 is not there, 100 is as solid as the layer', unit: '%', step: 5, min: 0, max: 1, by: 100 }], usual: 1 },
    { id: 'color', name: 'Color', about: 'From one color to the next, times the color of the layer', fields: [], usual: '#ffffff' },
  ],
};
export const trackOf = (kind: Kind, id: TrackId): Track => TRACKS[kind].find((t) => t.id === id)!;
export const EASES: readonly { id: (typeof EVERY)[number]; name: string; about: string }[] = [
  { id: 'line', name: 'even', about: 'Even: the same pace all the way to the next key' },
  { id: 'soft', name: 'soft', about: 'Soft: starts and ends gently' },
  { id: 'in', name: 'speeds up', about: 'Speeds up: starts gently, arrives fast' },
  { id: 'out', name: 'slows down', about: 'Slows down: starts fast, arrives gently' },
  { id: 'hold', name: 'jumps', about: 'Jumps: stays as it is, then jumps to the next key' },
];
/** The last moment a key can have. */
export const LAST: Record<Kind, number> = { step: 600_000, layer: 1 };

type Loose = Record<string, Key<Value>[] | undefined>;
const none: readonly Key<Value>[] = [];
export const listOf = (keys: AnyKeys | null | undefined, id: TrackId): readonly Key<Value>[] => (keys as Loose | null | undefined)?.[id] ?? none;
export const hasKeys = (kind: Kind, keys: AnyKeys | null | undefined): boolean => TRACKS[kind].some((t) => listOf(keys, t.id).length > 0);
/** An even way on is the usual one and is not written down. */
const written = ({ ease, ...key }: Key<Value>): Key<Value> => (ease && ease !== 'line' ? { ...key, ease } : key);
export const countKeys = (kind: Kind, keys: AnyKeys | null | undefined): number => TRACKS[kind].reduce((n, t) => n + listOf(keys, t.id).length, 0);
export const allKeys = (kind: Kind, keys: AnyKeys | null | undefined): Picked[] => TRACKS[kind].flatMap((t) => listOf(keys, t.id).map((k) => ({ track: t.id, at: k.at })));
const near = (kind: Kind): number => (kind === 'step' ? 8 : 0.004);
/** The key at this moment, or none. */
export const keyAt = (kind: Kind, keys: AnyKeys | null | undefined, id: TrackId, at: number): Key<Value> | undefined => listOf(keys, id).find((k) => Math.abs(k.at - at) <= near(kind));

/** Another list for one track. When no key is left anywhere, what is said beside the keys (curved, again) goes too. */
export function withList(kind: Kind, keys: AnyKeys | null | undefined, id: TrackId, list: readonly Key<Value>[]): AnyKeys | undefined {
  const next: Loose = { ...(keys as Loose | null | undefined) };
  if (list.length) next[id] = list.map(written).sort((a, b) => a.at - b.at);
  else delete next[id];
  return hasKeys(kind, next as AnyKeys) || (next as LayerKeys).vary ? (next as AnyKeys) : undefined;
}
export function valueOn(kind: Kind, keys: AnyKeys | null | undefined, id: TrackId, at: number): Value {
  const list = listOf(keys, id);
  return list.length ? (valueAt(list as Key<number>[], at, id === 'place' && keys?.curved) as Value) : trackOf(kind, id).usual;
}

/** Sets a value at a moment: the key that is there gets it, or a new one is made, which goes on like the one before it. A full track stays as it is. */
export function withKey(kind: Kind, keys: AnyKeys | null | undefined, id: TrackId, at: number, to: Value): AnyKeys | undefined {
  const list = listOf(keys, id), there = keyAt(kind, keys, id, at), value = tidyValue(kind, id, to);
  if (there) return withList(kind, keys, id, list.map((k) => (k === there ? { ...k, to: value } : k)));
  if (list.length >= KEYS[kind]) return keys ?? undefined;
  const before = list.findLast((k) => k.at < at) ?? list[0];
  return withList(kind, keys, id, [...list, { at: keyTime(kind, at), to: value, ease: before?.ease ?? (before ? 'line' : 'soft') }]);
}
export function tidyValue(kind: Kind, id: TrackId, value: Value): Value {
  const { fields } = trackOf(kind, id);
  if (typeof value === 'string') return value.toLowerCase();
  const hold = (v: number, i: number) => clamp(round(v, 4), fields[i].min, fields[i].max);
  return typeof value === 'number' ? hold(value, 0) : value.map(hold);
}
const isPicked = (picks: readonly Picked[], id: TrackId, k: Key<Value>): boolean => picks.some((p) => p.track === id && p.at === k.at);
function each(kind: Kind, keys: AnyKeys, picks: readonly Picked[], change: (list: readonly Key<Value>[], id: TrackId) => readonly Key<Value>[]): AnyKeys | undefined {
  let next: AnyKeys | undefined = keys;
  for (const id of new Set(picks.map((p) => p.track))) next = withList(kind, next, id, change(listOf(keys, id), id));
  return next;
}
export const withoutKeys = (kind: Kind, keys: AnyKeys, picks: readonly Picked[]): AnyKeys | undefined => each(kind, keys, picks, (list, id) => list.filter((k) => !isPicked(picks, id, k)));
export const withEase = (kind: Kind, keys: AnyKeys, picks: readonly Picked[], ease: Ease): AnyKeys | undefined => each(kind, keys, picks, (list, id) => list.map((k) => (isPicked(picks, id, k) ? { ...k, ease } : k)));
/** Moves keys together, all by the same, none over the beginning or the end. A key that stays gives way to one that lands on it. */
export function withMoved(kind: Kind, keys: AnyKeys, picks: readonly Picked[], by: number): { keys: AnyKeys | undefined; picks: Picked[] } {
  if (!picks.length) return { keys, picks: [] };
  const times = picks.map((p) => p.at), shift = clamp(by, -Math.min(...times), LAST[kind] - Math.max(...times));
  const next = each(kind, keys, picks, (list, id) => {
    const go = list.filter((k) => isPicked(picks, id, k)).map((k) => ({ ...k, at: keyTime(kind, k.at + shift) })), taken = new Set(go.map((k) => k.at));
    return [...list.filter((k) => !isPicked(picks, id, k) && !taken.has(k.at)), ...go];
  });
  return { keys: next, picks: picks.map((p) => ({ track: p.track, at: keyTime(kind, p.at + shift) })) };
}
/** Keys taken along, the first of them at 0. */
export interface Clip {
  kind: Kind;
  keys: (Key<Value> & { track: TrackId })[];
}
export function clipOf(kind: Kind, keys: AnyKeys, picks: readonly Picked[]): Clip {
  const found = TRACKS[kind].flatMap((t) => listOf(keys, t.id).filter((k) => isPicked(picks, t.id, k)).map((k) => ({ ...k, track: t.id }))), first = Math.min(...found.map((k) => k.at));
  return { kind, keys: found.map((k) => ({ ...k, at: k.at - first })) };
}
/** Puts them down again, the first at this moment. late: how many would come after the end (of a life) and are left out. full: for how many their
    track had no room. */
export function withClip(kind: Kind, keys: AnyKeys | null | undefined, clip: Clip, at: number): { keys: AnyKeys | undefined; picks: Picked[]; late: number; full: number } {
  let next = keys ?? undefined, late = 0, full = 0;
  const picks: Picked[] = [];
  for (const id of new Set(clip.keys.map((k) => k.track))) {
    if (!TRACKS[kind].some((t) => t.id === id)) continue;
    const all = clip.keys.filter((k) => k.track === id), come = all.filter((k) => k.at + at <= LAST[kind] + 1e-6).map(({ track: _, ...k }) => ({ ...k, at: keyTime(kind, k.at + at) })), taken = new Set(come.map((k) => k.at));
    const stay = listOf(next, id).filter((k) => !taken.has(k.at)), fit = come.slice(0, Math.max(0, KEYS[kind] - stay.length));
    late += all.length - come.length;
    full += come.length - fit.length;
    next = withList(kind, next, id, [...stay, ...fit]);
    picks.push(...fit.map((k) => ({ track: id, at: k.at })));
  }
  return { keys: next, picks, late, full };
}

// ---- in words ---------------------------------------------------------------------------------------------------------------------
export const numbersOf = (value: Value): readonly number[] => (typeof value === 'number' ? [value] : typeof value === 'string' ? [] : value);
export const momentText = (kind: Kind, at: number): string => (kind === 'step' ? `${round(at / 1000, 2).toFixed(2)} s` : `${round(at * 100, 1)} %`);
const momentWords = (kind: Kind, at: number): string => (kind === 'step' ? `${round(at / 1000, 2)} seconds` : `${round(at * 100, 1)} percent of its life`);
/** Short, for the place beside a track's name. */
export function valueText(kind: Kind, id: TrackId, value: Value): string {
  const { fields } = trackOf(kind, id);
  if (typeof value === 'string') return value;
  return numbersOf(value).map((v, i) => `${round(v * (fields[i].by ?? 1), 2)}`).join(', ') + ({ m: ' m', '×': '×', '%': '%', '°': '°' }[fields[0].unit] ?? '');
}
function valueWords(kind: Kind, id: TrackId, value: Value): string {
  const { fields } = trackOf(kind, id);
  if (typeof value === 'string') return value;
  const unit: Record<string, string> = { m: ' meters', '×': ' times', '%': ' percent', '°': ' degrees' };
  return numbersOf(value).map((v, i) => `${numbersOf(value).length > 1 ? `${fields[i].label.toLowerCase()} ` : ''}${round(v * (fields[i].by ?? 1), 2)}${unit[fields[i].unit] ?? ''}`).join(', ');
}
/** What a key says of itself to somebody who does not see it. */
export function keyWords(kind: Kind, id: TrackId, key: Key<Value>, index: number, of: number): string {
  const ease = index < of - 1 ? `, ${EASES.find((e) => e.id === (key.ease ?? 'line'))!.name}` : '';
  return `${trackOf(kind, id).name}, key ${index + 1} of ${of}, at ${momentWords(kind, key.at)}: ${valueWords(kind, id, key.to)}${ease}`;
}
