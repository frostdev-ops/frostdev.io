// How somebody stands who does several movements at once: the mixing of Glimmer for desktop (glimmer-play, moves.rs) for the figures this page has.
// They never turn on their way over the ground, and what is added to a pose is meant under the parent joint, so that much is left out here.
import type { Actor, BodyRow, Move } from '../types.ts';
import { clipSeconds, cutOf, longOf, spansOf, weightsAt, type List, type Span } from '../model/moves.ts';
import { between, cross, inverse, join, plus, STILL, times, turned, type Q, type V3 } from './turn.ts';

/** A joint under its parent. */
export interface Joint { turn: Q; place: V3; scale: V3 }
export interface Clip {
  /** holds differences, to be put on what plays below */
  added: boolean;
  /** Writes down the pose at a second of the movement. What it does not say stays as it was. */
  sample(seconds: number, to: Joint[]): void;
  /** meters gone ahead by then */
  ahead(seconds: number): number;
}
export interface Skeleton {
  /** joint 0 has none; a parent comes before its children */
  parent: readonly number[];
  /** where each joint is at rest, from the feet */
  rest: readonly V3[];
  /** the joints from the hips up: what the row "upper" takes of a whole body's movement */
  upper: readonly boolean[];
}

const NONE: V3 = [0, 0, 0], ONE: V3 = [1, 1, 1];
const REST = (): Joint => ({ turn: STILL, place: NONE, scale: ONE });
export const restOf = (s: Skeleton): Joint[] => s.rest.map((at, k) => { const p = s.rest[s.parent[k]] ?? NONE; return { turn: STILL, place: [at[0] - p[0], at[1] - p[1], at[2] - p[2]], scale: ONE }; });
export const blank = (s: Skeleton): Joint[] => s.rest.map(REST);

// ---- turns ------------------------------------------------------------------------------------------------------------------------
export const dot4 = (a: Q, b: Q): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
export function whole(q: Q): Q {
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return l > 1e-9 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : STILL;
}
/** Evenly from one turn to another: the short way round, or the long one when a fade began on that side. */
export function part(a: Q, b: Q, t: number, long = false): Q {
  let d = dot4(a, b), sign = 1;
  if (long && Math.abs(d) < 0.98) sign = d > 0 ? -1 : 1;
  else sign = d < 0 ? -1 : 1;
  d *= sign;
  const angle = Math.acos(Math.min(Math.max(d, -1), 1)), sin = Math.sin(angle);
  const [x, y] = sin < 1e-4 ? [1 - t, t] : [Math.sin((1 - t) * angle) / sin, Math.sin(t * angle) / sin];
  return whole([0, 1, 2, 3].map((k) => a[k] * x + b[k] * sign * y) as Q);
}
/** Two turns go the short way round into one another where a fade begins, and stay on that way: while both move on, the other way can become the shorter
    one, and to change over would be a jump of up to half a turn. */
const theLongWay = (a: Q, b: Q, aWas: Q, bWas: Q): boolean => [dot4(a, b), dot4(aWas, bWas), dot4(aWas, a), dot4(bWas, b)].filter((d) => d < 0).length % 2 === 1;
const mix = (a: Joint, b: Joint, t: number, long: boolean): Joint => {
  const k = Math.min(t, 1);
  return { turn: part(a.turn, b.turn, k, long), place: between(a.place, b.place, k), scale: between(a.scale, b.scale, k) };
};

// ---- the mixing -------------------------------------------------------------------------------------------------------------------
/** What a figure can do, by its id: the line of the list and the movement itself. */
export interface Book { list: List; clip(id: string): Clip | undefined }
interface Showing {
  weight: number;
  added: boolean;
  /** only from the hips up */
  upper: boolean;
  /** its turns are the body's, not the parent joint's: over other hips the chest stays upright */
  ofBody: boolean;
  joints: Joint[];
  /** the same where the fade under way began: which way round its turns go stays as it was there */
  began: Joint[] | null;
}
function show(s: Skeleton, clip: Clip, row: BodyRow, seconds: number, weight: number): Showing {
  const joints = clip.added ? blank(s) : restOf(s), upper = row === 'upper', ofBody = upper && !clip.added;
  clip.sample(seconds, joints);
  if (ofBody) for (let j = 1; j < joints.length; j++) joints[j].turn = join(joints[s.parent[j]].turn, joints[j].turn);
  return { weight, added: clip.added, upper, ofBody, joints, began: null };
}
/** Lays the movements of one row over what is below: each joint goes to their weighted mean as far as they cover it together. before: what was below
    where the fade under way began. */
function blend(s: Skeleton, pose: Joint[], row: readonly Showing[], before: Joint[] | null): void {
  const inBody = row.some((x) => x.ofBody), was = before && row.every((x) => !x.ofBody && !x.added && x.began) ? before : null;
  // the body's turns below this row and with it
  const below: Q[] = [], now: Q[] = [];
  for (let j = 0; j < pose.length; j++) {
    const base = pose[j], p = inBody && j > 0 ? s.parent[j] : -1, above = p < 0 ? STILL : now[p], under = inBody && p >= 0 ? join(below[p], base.turn) : base.turn;
    let sum = 0, mean = base, body = false, meanWas = base.turn;
    for (const x of row) {
      const w = x.upper && !s.upper[j] ? 0 : x.weight;
      if (w <= 0) continue;
      const own = x.joints[j];
      // a difference goes in front of the turn below
      const to: Joint = x.added ? { turn: join(own.turn, base.turn), place: plus(base.place, own.place), scale: [0, 1, 2].map((k) => base.scale[k] * own.scale[k]) as V3 } : x.ofBody ? { ...own, turn: join(inverse(above), own.turn) } : own;
      sum += w;
      const toWas = was ? x.began![j].turn : null;
      mean = mix(mean, to, w / sum, toWas !== null && sum > w && theLongWay(mean.turn, to.turn, meanWas, toWas));
      if (toWas) meanWas = part(meanWas, toWas, Math.min(w / sum, 1));
      body ||= x.ofBody;
    }
    const long = was !== null && theLongWay(base.turn, mean.turn, was[j].turn, meanWas);
    // part of the way there: from the turn below, which for turns of the body's is the one it had, not the one under the turned parent
    if (sum > 0) pose[j] = mix(body ? { ...base, turn: join(inverse(above), under) } : base, mean, sum, long);
    if (inBody) (below[j] = under), (now[j] = join(above, pose[j].turn));
  }
}

/** How somebody stands at "ms" of the time line: every joint under its parent. idle: what they do when nobody chose a stance. */
export function poseAt(s: Skeleton, actor: Actor, idle: string, book: Book, ms: number, all: readonly Span[] = spansOf(actor.moves ?? [], book.list)): Joint[] {
  const pose = restOf(s);
  // where the last fade under way on the row "body" began. A pose from a long time ago says nothing about the way round
  let began = -Infinity;
  for (const x of all) if (x.row === 'body' && !x.lost && x.to > x.from) for (const [from, long] of [[x.from, x.fadeIn], [x.to, x.fadeOut]]) if (from < ms && ms < from + long && ms - from < 400 && from > began) began = from;
  const before = began > -Infinity ? restOf(s) : null;
  const stance = actor.stance !== undefined && book.clip(actor.stance) ? actor.stance : idle, stands = book.clip(stance), entry = book.list(stance);
  if (stands && entry) {
    const at = (to: Joint[], t: number): void => { const long = longOf(entry); blend(s, to, [show(s, stands, 'body', (((t % long) + long) % long) / 1000, 1)], null); };
    at(pose, ms);
    if (before) at(before, began);
  }
  for (const row of ['body', 'upper', 'over'] as const) {
    const showing: Showing[] = [];
    for (const { span, weight } of weightsAt(all, row, ms)) {
      const { move } = span, clip = book.clip(move.clip), e = book.list(move.clip);
      if (!clip || !e) continue;
      const one = show(s, clip, row, clipSeconds(move, e, ms), weight);
      if (before && row === 'body') one.began = show(s, clip, row, clipSeconds(move, e, Math.max(began, span.from)), weight).joints;
      showing.push(one);
    }
    if (showing.length) blend(s, pose, showing, row === 'body' ? before : null);
  }
  return pose;
}

/** Where the movements have carried somebody: meters ahead of where they stood, at any moment. Only the row "body" carries anybody: a movement that says
    so, or that plays once. One goes on from where the one before left them. null: they stay where they are.
    Ways are not mixed as poses are: one movement carries, and all the way that it has. So the game does it. */
export function wayOf(actor: Actor, book: Book, all: readonly Span[] = spansOf(actor.moves ?? [], book.list)): ((ms: number) => number) | null {
  const body = all.filter((x) => x.row === 'body' && !x.lost && x.to > x.from);
  const carries = (m: Move): boolean => m.travel ?? !book.list(m.clip)?.loops;
  if (!body.some((x) => carries(x.move) && book.list(x.move.clip)?.ahead)) return null;
  const ends = [...new Set(body.flatMap((x) => [x.from, x.from + x.fadeIn / 2, x.to]))].filter((e) => e > 0).sort((a, b) => a - b);
  // who carries between two of these: the one that shows most, the later one of two that show as much
  const legs = [0, ...ends].map((from, k) => {
    const to = ends[k] ?? Infinity, middle = (from + to) / 2;
    let most: { span: Span; weight: number } | null = null;
    for (const w of weightsAt(all, 'body', middle)) if (middle < w.span.to && (!most || w.weight > most.weight)) most = w;
    const move = most && carries(most.span.move) ? most.span.move : null, clip = move && book.clip(move.clip), e = move && book.list(move.clip);
    const there = clip && e ? (ms: number): number => clip.ahead((cutOf(move, e) + (ms - most!.span.from) * (move.speed > 0 ? move.speed : 1)) / 1000) : null;
    return { from, to, there, gone: 0 };
  });
  for (let k = 1; k < legs.length; k++) { const l = legs[k - 1]; legs[k].gone = l.gone + (l.there ? l.there(l.to) - l.there(l.from) : 0); }
  return (ms) => {
    const t = Number.isFinite(ms) ? Math.min(Math.max(ms, 0), 1e9) : 0, l = legs[Math.max(legs.findIndex((x) => t < x.to), 0)];
    return l.gone + (l.there ? l.there(t) - l.there(l.from) : 0);
  };
}

// ---- where the joints are ---------------------------------------------------------------------------------------------------------
/** Right, up and ahead of something, as long as it is large, and where it is. */
export type Frame = readonly [V3, V3, V3, V3];
export const inside = (f: Frame, p: V3): V3 => plus(plus(times(f[0], p[0]), times(f[1], p[1])), plus(times(f[2], p[2]), f[3]));
/** Every joint in the world. place: where the feet are. */
export function placed(s: Skeleton, pose: readonly Joint[], place: Frame): Frame[] {
  const out: Frame[] = [];
  pose.forEach((j, k) => {
    const on = k ? out[s.parent[k]] : place, q = whole(j.turn), way = (v: V3): V3 => { const t = turned(q, v); return plus(plus(times(on[0], t[0]), times(on[1], t[1])), times(on[2], t[2])); };
    out.push([way([j.scale[0], 0, 0]), way([0, j.scale[1], 0]), way([0, 0, j.scale[2]]), inside(on, j.place)]);
  });
  return out;
}
/** The turn whose right, up and ahead these are. */
export function turnOf(x: V3, y: V3, z: V3): Q {
  const [a, b, c] = [x[0], y[1], z[2]], t = a + b + c;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return whole([(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]); }
  if (a >= b && a >= c) { const s = Math.sqrt(1 + a - b - c) * 2; return whole([s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]); }
  if (b >= c) { const s = Math.sqrt(1 + b - a - c) * 2; return whole([(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]); }
  const s = Math.sqrt(1 + c - a - b) * 2;
  return whole([(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]);
}
/** The turn that takes two directions at right angles into two others. */
export function takes(from: [V3, V3], to: [V3, V3]): Q {
  const f = [...from, cross(...from)], g = [...to, cross(...to)];
  // what becomes of right, up and ahead
  const col = (k: 0 | 1 | 2): V3 => plus(plus(times(g[0], f[0][k]), times(g[1], f[1][k])), times(g[2], f[2][k]));
  return turnOf(col(0), col(1), col(2));
}
