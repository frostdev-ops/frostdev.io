// Several movements of one figure: what each covers on the time line, and how they are put there. A port of Glimmer for desktop's (glimmer-play,
// moves.rs), held against it by tests. How the figure stands then is engine/rig.ts.
//
// Below everything is the stance, round and round from 0 of the time line. Over it are the rows body, upper (from the hips up) and over. On a row a
// movement that lies over another one, or begins where it ends, takes over from it; one that ends with nothing after it goes back to what is below.
import type { Actor, BodyRow, Move } from '../types.ts';
import type { ClipEntry, MoveSet } from './figures.ts';
import { BODY_ROWS } from './staging.ts';
import { clamp } from './values.ts';

/** ms to go from one movement into the next when nothing else is said. */
export const FADE = 100;
/** ms: two movements nearer than this meet. */
export const TOUCH = 1;
/** ms a movement that is not there takes on the time line, so that one can still take it away. */
const LOST = 1000;

/** A movement as the list of its figure has it. undefined: it has no such movement. */
export type List = (id: string) => ClipEntry | undefined;

export const longOf = (e: ClipEntry): number => Math.max(Math.round(e.seconds * 100_000) / 100, 1);
const around = (v: number, by: number): number => ((v % by) + by) % by;
const speedOf = (m: Move): number => (m.speed > 0 && Number.isFinite(m.speed) ? m.speed : 1);
/** ms of the movement that are left out at its start. */
export const cutOf = (m: Move, e: ClipEntry): number => (e.loops ? around(m.skip, longOf(e)) : clamp(m.skip, 0, longOf(e)));
/** ms a movement stays on the time line: what it says, else once through. */
export const lengthOf = (m: Move, e: ClipEntry | undefined): number => Math.max(e ? m.for ?? (longOf(e) - cutOf(m, e)) / speedOf(m) : m.for ?? LOST, 0);
/** Seconds of the movement itself at "ms" of the time line: round and round, or held at its ends. */
export function clipSeconds(m: Move, e: ClipEntry, ms: number): number {
  const at = cutOf(m, e) + (ms - m.at) * speedOf(m), t = e.loops ? around(at, longOf(e)) : clamp(at, 0, longOf(e));
  return Number.isFinite(t) ? t / 1000 : 0;
}

// ---- what lies where -------------------------------------------------------------------------------------------------------------
/** What a movement covers on the time line. All times in ms of the time line. */
export interface Span {
  move: Move;
  row: BodyRow;
  /** its bar */
  from: number;
  to: number;
  /** ms it takes to come in, from "from" */
  fadeIn: number;
  /** ms it takes to go out, after "to". 0 when the next one takes over */
  fadeOut: number;
  /** from here on nothing of it shows */
  until: number;
  /** ms of one round, when it repeats */
  round: number | null;
  /** from here to the end of its bar it stays at its last pose */
  heldFrom: number | null;
  /** the movement of its row that takes over from it */
  next: Move | null;
  /** it is not there (it comes from the game, or another body has it): it shows nothing */
  lost: boolean;
}
/** One pulled down to nothing is as good as not there: it neither shows nor takes over. */
export const shows = (s: Span): boolean => !s.lost && s.to > s.from;

/** Every movement of a figure: the lower rows first, on a row by start. */
export function spansOf(moves: readonly Move[], list: List): Span[] {
  const all = moves.map((move, index): Span & { index: number } => {
    const e = list(move.clip), from = move.at, to = from + lengthOf(move, e);
    const last = e && !e.loops ? from + (longOf(e) - cutOf(move, e)) / speedOf(move) : Infinity;
    // the movement's own time says how fast it comes in, from whatever was there. Nobody meant the way back by it
    const own = e?.fade ?? FADE, fadeIn = e ? move.in ?? own : 0, fadeOut = e ? move.out ?? Math.max(own, FADE) : 0;
    return { index, move, row: move.row ?? e?.row ?? 'body', from, to, fadeIn: Math.max(fadeIn, 0), fadeOut: Math.max(fadeOut, 0), until: to + Math.max(fadeOut, 0), round: e?.loops ? longOf(e) / speedOf(move) : null, heldFrom: last < to - TOUCH ? last : null, next: null, lost: !e };
  });
  all.sort((a, b) => BODY_ROWS.indexOf(a.row) - BODY_ROWS.indexOf(b.row) || a.from - b.from || a.to - b.to || a.index - b.index);
  // b comes in over a, or right where it ends, and goes on at least as long: it takes over
  const takesOver = (a: Span, b: Span): boolean => shows(a) && shows(b) && a.row === b.row && b.from <= a.to + TOUCH && b.to >= a.to - TOUCH;
  const heirs = all.map((a, k) => all.findIndex((b, i) => i > k && takesOver(a, b)));
  all.forEach((s, k) => {
    // pulled over the one before: they go over into one another for as long as they lie over each other
    const overlaps = all.slice(0, k).filter((a) => takesOver(a, s)).map((a) => a.to - s.from), overlap = Math.max(...overlaps);
    if (overlap > TOUCH) s.fadeIn = overlap;
    // the last of them has come in before it goes. One in between may still be coming in while the next one does, so that a very short one is no jump
    if (overlaps.length && heirs[k] < 0) s.fadeIn = Math.min(s.fadeIn, s.to - s.from);
  });
  // the last ones first: a movement is covered once its heir is in, or once the heir is covered itself. Else it would come back behind very short ones
  for (let k = all.length - 1; k >= 0; k--) {
    const heir = all[heirs[k]];
    if (heir) Object.assign(all[k], { next: heir.move, fadeOut: 0, until: Math.min(heir.from + heir.fadeIn, heir.until) });
  }
  return all;
}
/** How much of a movement is there at a moment, before what lies over it. */
function envelope(s: Span, ms: number): number {
  if (!shows(s) || ms < s.from || ms >= s.until) return 0;
  return (s.fadeIn > 0 ? Math.min((ms - s.from) / s.fadeIn, 1) : 1) * (ms > s.to && s.fadeOut > 0 ? Math.max(1 - (ms - s.to) / s.fadeOut, 0) : 1);
}
/** What of a row shows at a moment, and how much of each: from the last to the first, each leaves to the earlier ones what it does not cover. */
export function weightsAt(all: readonly Span[], row: BodyRow, ms: number): { span: Span; weight: number }[] {
  const out: { span: Span; weight: number }[] = [];
  let left = 1;
  for (let k = all.length - 1; k >= 0; k--) {
    if (all[k].row !== row) continue;
    const own = envelope(all[k], ms), weight = own * left;
    left *= 1 - own;
    if (weight > 0) out.push({ span: all[k], weight });
  }
  return out;
}
/** ms at which the last movement of a figure has gone: how long the time line has to be for it. */
export const endOf = (actor: Actor | null, list: List): number => (actor?.moves ? spansOf(actor.moves, list).reduce((end, s) => Math.max(end, s.until), 0) : 0);

/** Where nothing plays on a row between 0 and "end". On the row body the figure stands there in its stance. */
export function gapsOf(all: readonly Span[], row: BodyRow, end: number): [number, number][] {
  const out: [number, number][] = [];
  let free = 0;
  for (const s of all.filter((x) => x.row === row && !x.lost).sort((a, b) => a.from - b.from)) {
    if (s.from > free + TOUCH && free < end) out.push([free, Math.min(s.from, end)]);
    free = Math.max(free, s.until);
  }
  if (free < end - TOUCH) out.push([free, end]);
  return out;
}
/** Where a movement of "long" ms goes when it is let go at "at": so that it begins where one of its row ends, or ends where one begins; else onto a start
    or an end of another row, or one of "more"; else null. Nothing further than "reach" ms. Leave the moved one out of "all". */
export function snapTo(all: readonly Span[], row: BodyRow, at: number, long: number, reach: number, more: readonly number[] = [0]): number | null {
  const near = (places: number[]): number | null => places.reduce((best: number | null, p) => (Math.abs(p - at) <= reach && (best === null || Math.abs(p - at) < Math.abs(best - at)) ? p : best), null);
  return near(all.filter((s) => s.row === row).flatMap((s) => [s.to, s.from - long])) ?? near([...all.filter((s) => s.row !== row).flatMap((s) => [s.from, s.to, s.from - long, s.to - long]), ...more]);
}
/** Where the moments of a movement fall on the time line, with their names; in each round of one that goes round. */
export function marksOf(m: Move, e: ClipEntry): { at: number; name: string }[] {
  const end = m.at + lengthOf(m, e), round = longOf(e) / speedOf(m);
  return e.marks.flatMap((mark) => {
    const first = m.at + (Math.round(mark.at * 100_000) / 100 - cutOf(m, e)) / speedOf(m), more = e.loops ? Math.floor(clamp((end - first) / round, 0, 200)) : 0;
    return Array.from({ length: more + 1 }, (_, k) => ({ at: first + k * round, name: mark.name })).filter((x) => x.at >= m.at - TOUCH && x.at <= end + TOUCH);
  });
}

// ---- putting movements there: each gives another figure ----------------------------------------------------------------------------
/** A word for a movement ("m") or a sequence ("s") that has not been given before. */
export const newWord = (kind: 'm' | 's'): string => kind + (crypto.getRandomValues(new Uint32Array(1))[0]).toString(16).padStart(8, '0');
/** A movement put down at "at", as long as it is. */
export const movement = (clip: string, at: number): Move => ({ id: newWord('m'), clip, at, for: null, skip: 0, speed: 1, in: null, out: null, row: null, set: null });
const withMoves = (actor: Actor, moves: Move[]): Actor => {
  const { moves: _, holds, scale, ...rest } = actor;
  return { ...rest, ...(moves.length ? { moves } : {}), holds, scale };
};
const isAfter = (a: number, b: number): boolean => a > b;
/** ms at which the last movement ends, whichever row it is on: where the next one goes, so that what is put in one after another also plays one after
    another. null: there is none. */
export const behind = (actor: Actor, list: List): number | null => actor.moves?.reduce((end: number | null, m) => Math.max(end ?? -Infinity, Math.round(m.at + lengthOf(m, list(m.clip)))), null) ?? null;
/** Where the next one goes: behind the one with this id, else behind all others, else at 0. */
export function placeAfter(actor: Actor, after: string | null, list: List): number {
  const m = after === null ? undefined : actor.moves?.find((x) => x.id === after);
  return Math.max(m ? Math.round(m.at + lengthOf(m, list(m.clip))) : behind(actor, list) ?? 0, 0);
}
export function putMove(actor: Actor, clip: string, at: number): { actor: Actor; id: string } {
  const move = movement(clip, at);
  return { actor: withMoves(actor, [...(actor.moves ?? []), move]), id: move.id };
}
/** Puts a sequence at "at": its parts one after another, tied by one word, and its stance if the figure has none. The one that holds stays a second at
    least. Gives the id of its first part. */
export function putSet(actor: Actor, set: MoveSet, at: number): { actor: Actor; id: string } {
  const word = newWord('s'), moves: Move[] = [];
  let next = at;
  for (const { clip, holds } of set.parts) {
    const once = longOf(clip), lasts = holds ? Math.max(Math.round(once), 1000) : null;
    moves.push({ ...movement(clip.id, Math.round(next)), for: lasts, set: word });
    next += lasts ?? once;
  }
  const { stance } = actor, more = withMoves(actor, [...(actor.moves ?? []), ...moves]);
  return { actor: stance === undefined && set.stance ? { ...more, stance: set.stance } : more, id: moves[0].id };
}
/** The ids of what moves along when the end of a movement does: the later parts of its sequence, whatever takes over from it, what takes over from
    that, and so on. So the third of three stays the third when the second is pulled longer. */
export function followersOf(moves: readonly Move[], id: string, list: List): Set<string> {
  const first = moves.findIndex((m) => m.id === id), along = new Set<string>();
  if (first < 0) return along;
  const next = new Map(spansOf(moves, list).map((s) => [s.move.id, s.next])), open = [moves[first]];
  const later = (m: Move): boolean => m.id !== id && (isAfter(m.at, moves[first].at) || (m.at === moves[first].at && moves.indexOf(m) > first));
  for (let m = open.pop(); m; m = open.pop()) {
    const { set } = m, heir = next.get(m.id);
    for (const o of [...(set === null ? [] : moves.filter((x) => x.set === set)), ...(heir ? [heir] : [])]) if (later(o) && !along.has(o.id)) (along.add(o.id), open.push(o));
  }
  return along;
}
/** Changes a movement (its length, its speed, which one it is) and keeps together what was: its followers move by as much as its end does. */
export function editMove(actor: Actor, id: string, list: List, change: Partial<Move>): Actor {
  const { moves = [] } = actor, was = moves.find((m) => m.id === id);
  if (!was) return actor;
  const along = followersOf(moves, id, list), now: Move = { ...was, ...change }, end = (m: Move): number => m.at + lengthOf(m, list(m.clip));
  if (change.travel === undefined && 'travel' in change) delete now.travel;
  let by = end(now) - end(was);
  // one that lay far over it does not come to begin before it
  if (by < 0) by = Math.min(moves.filter((m) => along.has(m.id)).reduce((most, m) => Math.max(most, now.at - m.at), by), 0);
  return withMoves(actor, moves.map((m) => (m === was ? now : along.has(m.id) && Math.abs(by) > 1e-6 ? { ...m, at: Math.round(m.at + by) } : m)));
}
/** Moves a movement by "by" ms; a sequence moves as one, and only so far to the left that its first part begins at 0. */
export function shiftMove(actor: Actor, id: string, by: number): Actor {
  const { moves = [] } = actor, one = moves.find((m) => m.id === id);
  if (!one) return actor;
  const goes = (m: Move): boolean => m === one || (one.set !== null && m.set === one.set), first = Math.max(Math.min(...moves.filter(goes).map((m) => m.at)), 0), go = Math.max(by, -first);
  return go ? withMoves(actor, moves.map((m) => (goes(m) ? { ...m, at: m.at + go } : m))) : actor;
}
/** Takes a movement away. In a sequence the later parts close the gap. */
export function takeMove(actor: Actor, id: string, list: List): Actor {
  const { moves = [] } = actor, gone = moves.find((m) => m.id === id), rest = moves.filter((m) => m !== gone);
  if (!gone || gone.set === null) return withMoves(actor, rest);
  const mates = rest.filter((m) => m.set === gone.set), later = mates.filter((m) => m.at > gone.at), next = Math.min(...later.map((m) => m.at));
  if (!later.length) return withMoves(actor, rest);
  const before = mates.filter((m) => m.at <= gone.at).reduce((a: Move | null, b) => (a && a.at > b.at ? a : b), null), to = before ? before.at + lengthOf(before, list(before.clip)) : gone.at;
  return withMoves(actor, rest.map((m) => (m.set === gone.set && m.at >= next ? { ...m, at: m.at + to - next } : m)));
}
/** Takes a whole sequence away. */
export const takeSet = (actor: Actor, set: string): Actor => withMoves(actor, (actor.moves ?? []).filter((m) => m.set !== set));
/** Its parts go their own ways from now on. */
export const loosen = (actor: Actor, set: string): Actor => withMoves(actor, (actor.moves ?? []).map((m) => (m.set === set ? { ...m, set: null } : m)));
/** Puts copies of movements down, the first of them at "at". */
export function putCopies(actor: Actor, copies: readonly Move[], at: number): { actor: Actor; id: string } {
  const first = Math.min(...copies.map((m) => m.at)), words = new Map<string, string>();
  const word = (set: string): string => { if (!words.has(set)) words.set(set, newWord('s')); return words.get(set)!; };
  const moves = copies.map((m): Move => ({ ...m, id: newWord('m'), at: Math.max(0, m.at - first + at), set: m.set === null ? null : word(m.set) }));
  return { actor: withMoves(actor, [...(actor.moves ?? []), ...moves]), id: moves[0].id };
}
/** Another figure takes along what it can do. lost: how many of the movements it has none of. */
export function withModel(actor: Actor, model: string, fits: (clip: string) => boolean): { actor: Actor; lost: number } {
  const { stance, moves = [], holds, scale } = actor, kept = moves.filter((m) => fits(m.clip)), stands = stance !== undefined && fits(stance);
  return { actor: withMoves({ model, ...(stands ? { stance } : {}), holds, scale }, kept), lost: moves.length - kept.length + (stance !== undefined && !stands ? 1 : 0) };
}
/** Meters a movement carries somebody in one go. */
export const reachesFar = (e: ClipEntry): number => e.ahead ?? 0;
