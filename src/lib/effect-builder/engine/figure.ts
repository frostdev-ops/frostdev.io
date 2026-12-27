// The page's own figures: their joints, and how they move. The same person and animal as in Glimmer for desktop (glimmer-render, plain.rs), number by
// number: a project looks the same in both. Their skins are in engine/skin.ts.
import type { Actor, Socket } from '../types.ts';
import { clipsOf, idleOf, listOf, figureNamed } from '../model/figures.ts';
import { ANIMAL, PERSON, type End } from '../model/staging.ts';
import { blank, inside, part, placed, poseAt, takes, turnOf, whole, wayOf, type Book, type Clip, type Frame, type Joint, type Skeleton } from './rig.ts';
import { spansOf } from '../model/moves.ts';
import { between, clamp, cross, dot, inverse, join, long, minus, plus, STILL, times, turned, type Q, type V3 } from './turn.ts';

/** The right palm of somebody who holds a hand out. */
export const PALM_OUT: V3 = [0.29, 1.3, 0.56];

// ---- the person -------------------------------------------------------------------------------------------------------------------
// each joint's parent, and where it is at rest: the middle, then the right side. The left one is mirrored
const BODY: [number, V3][] = [
  [-1, [0, 0, 0]], [0, [0, 0.97, 0]], [1, [0, 1.1, -0.01]], [2, [0, 1.27, -0.01]], [3, [0, 1.5, -0.015]], [4, [0, 1.59, 0.005]],
  [3, [0.04, 1.455, -0.005]], [6, [0.18, 1.435, -0.012]], [7, [0.363, 1.217, -0.012]], [8, [0.527, 1.022, -0.012]],
  [1, [0.092, 0.92, 0]], [10, [0.1, 0.495, 0.012]], [11, [0.104, 0.085, -0.022]], [12, [0.114, 0.022, 0.105]],
];
export const HIPS = 1, SPINE = 2, CHEST = 3, NECK = 4, HEAD = 5, SHOULDER = 6, ARM = 7, FOREARM = 8, WRIST = 9, LEG = 10, SHIN = 11, FOOT = 12, TOE = 13;
/** The left one's place in the list of joints. */
export const left = (k: number): number => k + 8;
export interface Body extends Skeleton { sockets: Partial<Record<Socket, readonly [joint: number, at: V3]>> }
const skeleton = (parent: number[], rest: V3[], sockets: Body['sockets']): Body => {
  const upper: boolean[] = [];
  // the legs are on joint 1; all the rest hangs on joint 2
  parent.forEach((p, k) => upper.push(k === 2 || !!upper[p]));
  return { parent, rest, upper, sockets };
};
export const person: Body = (() => {
  const parent = BODY.map((b) => b[0]), rest = BODY.map((b) => b[1]);
  for (let k = SHOULDER; k <= TOE; k++) {
    const [p, [x, y, z]] = BODY[k];
    parent.push(p >= SHOULDER ? left(p) : p);
    rest.push([-x, y, z]);
  }
  return skeleton(parent, rest, {});
})();
const rest = person.rest;
/** The palm, from the wrist: along the fingers and out of the palm. */
const PALM = [0.075, 0.03] as const;
const straight = (v: V3): V3 => times(v, 1 / Math.max(long(v), 1e-9));
/** Along the arm at rest, and out of its palm. */
export function armAxes(side: number): [V3, V3] {
  const d = minus(rest[WRIST], rest[ARM]), a = straight([d[0] * side, d[1], 0]);
  return [a, [a[1] * side, -Math.abs(a[0]), 0]];
}
const palmOf = (side: number): V3 => { const [d, p] = armAxes(side); return plus(times(d, PALM[0]), times(p, PALM[1])); };
person.sockets = {
  feet: [0, [0, 0, 0]], chest: [CHEST, minus([0, 1.27, 0.02], rest[CHEST])], head: [HEAD, minus([0, 1.69, 0.015], rest[HEAD])], mouth: [HEAD, minus([0, 1.632, 0.115], rest[HEAD])],
  right_hand: [WRIST, palmOf(1)], left_hand: [left(WRIST), palmOf(-1)], back: [CHEST, minus([0, 1.3, -0.15], rest[CHEST])],
  hips: [HIPS, [0, 0, 0]], left_arm: [left(WRIST), palmOf(-1)],
  right_knee: [SHIN, [0, 0, 0]], left_knee: [left(SHIN), [0, 0, 0]], right_foot: [FOOT, [0, 0, 0]], left_foot: [left(FOOT), [0, 0, 0]],
};

/** In the plain skeleton all the body axes already agree at rest. Held models have their own axes, as in plain.rs. */
export function mount(which: Socket, held: boolean): { joint: number; at: V3; turn: Q } {
  // Only the canopy is raised. Its effect follows the usual place on the back.
  if (which === 'glider') return { joint: CHEST, at: plus(person.sockets.back![1], [0, 0.73, 0]), turn: STILL };
  const [joint, at] = person.sockets[which === 'back' ? 'chest' : which]!;
  if (which === 'back') return { joint, at: plus(at, [0, 0, -0.18]), turn: STILL };
  if (!held) return { joint, at, turn: STILL };
  const [ahead] = armAxes(which === 'right_hand' ? 1 : -1), up: V3 = [0, 0, 1];
  return { joint, at, turn: turnOf(cross(up, ahead), up, ahead) };
}

// ---- the animal ------------------------------------------------------------------------------------------------------------------
export const FRONT: V3[] = [[0.085, 0.72, 0.3], [0.092, 0.5, 0.24], [0.092, 0.27, 0.29], [0.092, 0.05, 0.29]];
export const HIND: V3[] = [[0.085, 0.76, -0.4], [0.1, 0.54, -0.3], [0.1, 0.31, -0.5], [0.1, 0.05, -0.45]];
export const animal: Body = (() => {
  const parent = [-1, 0, 1, 2, 3, 4, 1], places: V3[] = [[0, 0, 0], [0, 0.8, -0.38], [0, 0.84, -0.1], [0, 0.84, 0.22], [0, 0.92, 0.42], [0, 1.17, 0.64], [0, 0.88, -0.52]];
  for (const [leg, on] of [[FRONT, 3], [HIND, 1]] as const) for (const side of [1, -1]) for (let k = 0; k < 3; k++) {
    parent.push(k ? parent.length - 1 : on);
    places.push([leg[k][0] * side, leg[k][1], leg[k][2]]);
  }
  const at = (joint: number, p: V3): [number, V3] => [joint, minus(p, places[joint])];
  return skeleton(parent, places, { feet: [0, [0, 0, 0]], chest: at(3, [0, 0.8, 0.27]), head: at(5, [0, 1.2, 0.7]), mouth: at(5, [0, 1.12, 0.93]), back: at(2, [0, 0.98, 0]) });
})();

// ---- how the person moves --------------------------------------------------------------------------------------------------------
type Two = [V3, V3];
/** A pose in words one can think in: where hips, hands and feet are, how chest and head turn. The right side first. */
interface Puppet { hips: V3; lean: [Q, Q, Q]; palms: Two; fingers: Two; out: Two; elbows: Two; feet: Two; toes: [number, number] }
const RAD = Math.PI / 180, about = (axis: 0 | 1 | 2, radians: number): Q => { const q: Q = [0, 0, 0, Math.cos(radians / 2)]; q[axis] = Math.sin(radians / 2); return q; };
/** pitch forward, turn to the right, tilt; degrees */
const turn = (pitch: number, yaw: number, roll: number): Q => join(join(about(1, yaw * RAD), about(0, pitch * RAD)), about(2, roll * RAD));
/** At ease, the weight a little on the left leg. */
const STAND: Puppet = {
  hips: [-0.006, -0.014, 0], lean: [STILL, STILL, STILL], palms: [[0.285, 0.835, 0.055], [-0.285, 0.835, 0.055]], fingers: [[-0.02, -1, 0.22], [0.02, -1, 0.22]],
  out: [[-1, 0, -0.1], [1, 0, -0.1]], elbows: [[0.55, 0, -1], [-0.55, 0, -1]], feet: [[0.135, 0.085, -0.055], [-0.115, 0.085, 0.02]], toes: [22, -12],
};
/** The right hand out, palm up: where an effect sits. */
const HOLD: Puppet = {
  ...STAND, palms: [PALM_OUT, [-0.29, 0.86, 0.085]], fingers: [[-0.1, 0.22, 1], [0.05, -1, 0.35]], out: [[-0.12, 1, -0.2], [1, 0, -0.1]],
  elbows: [[0.6, -1, -0.15], [-0.55, 0, -1]], lean: [turn(0, -2, 0), turn(1, -5, 0), turn(3, 6, 0)],
};
/** Leaning back from a blow. */
const STRUCK: Puppet = {
  ...STAND, hips: [0, -0.06, -0.11], lean: [turn(-6, 4, 0), turn(-16, 12, 0), turn(-14, 6, 0)], palms: [[0.4, 1.12, 0.26], [-0.4, 1.16, 0.24]],
  fingers: [[0.3, 0.4, 0.9], [-0.3, 0.4, 0.9]], out: [[-0.3, -0.8, 0.4], [0.3, -0.8, 0.4]], elbows: [[1, -0.6, -0.6], [-1, -0.6, -0.6]],
};
function mix(a: Puppet, b: Puppet, t: number): Puppet {
  const two = (k: 'palms' | 'fingers' | 'out' | 'elbows' | 'feet'): Two => [between(a[k][0], b[k][0], t), between(a[k][1], b[k][1], t)];
  return {
    hips: between(a.hips, b.hips, t), lean: a.lean.map((q, k) => part(q, b.lean[k], t)) as Puppet['lean'], palms: two('palms'), fingers: two('fingers'), out: two('out'), elbows: two('elbows'), feet: two('feet'),
    toes: [a.toes[0] + (b.toes[0] - a.toes[0]) * t, a.toes[1] + (b.toes[1] - a.toes[1]) * t],
  };
}
const across = (v: V3, d: V3): V3 => { const s = minus(v, times(d, dot(v, d))); return long(s) > 1e-9 ? straight(s) : [1, 0, 0]; };
/** Two bones that reach for a place; the middle joint goes towards "pole". */
function limb([a, b, c]: [number, number, number], goal: V3, pole: V3, restPole: V3, at: V3[], q: Q[]): void {
  const one = minus(rest[b], rest[a]), two = minus(rest[c], rest[b]), la = long(one), lb = long(two), way = minus(goal, at[a]);
  const reach = clamp(long(way), Math.abs(la - lb) + 1e-3, (la + lb) * 0.9995), d: V3 = long(way) > 1e-9 ? straight(way) : [0, -1, 0], up = across(pole, d);
  const along = (la * la + reach * reach - lb * lb) / (2 * reach);
  at[b] = plus(plus(at[a], times(d, along)), times(up, Math.sqrt(Math.max(la * la - along * along, 0))));
  at[c] = plus(at[a], times(d, reach));
  // both bones turn round the same hinge
  const hinge = cross(d, up), first = straight(one), second = straight(two), still = straight(cross(first, across(restPole, first)));
  q[a] = takes([first, still], [straight(minus(at[b], at[a])), hinge]);
  q[b] = takes([second, across(still, second)], [straight(minus(at[c], at[b])), hinge]);
}
function pose(p: Puppet, to: Joint[]): void {
  const at = rest.map((r): V3 => r), q = rest.map((): Q => STILL), { parent } = person;
  at[HIPS] = plus(rest[HIPS], p.hips);
  q[HIPS] = p.lean[0];
  const follow = (k: number, own: Q = STILL): void => { const on = parent[k]; at[k] = plus(at[on], turned(q[on], minus(rest[k], rest[on]))); q[k] = join(q[on], own); };
  const half = part(STILL, p.lean[1], 0.5);
  follow(SPINE, half); follow(CHEST, half); follow(NECK, part(STILL, p.lean[2], 0.4)); follow(HEAD, part(STILL, p.lean[2], 0.6));
  for (const s of [0, 1] as const) {
    const l = (k: number): number => (s ? left(k) : k);
    follow(l(SHOULDER)); follow(l(ARM));
    const fingers = straight(p.fingers[s]), out = across(p.out[s], fingers), wrist = minus(minus(p.palms[s], times(fingers, PALM[0])), times(out, PALM[1]));
    limb([l(ARM), l(FOREARM), l(WRIST)], wrist, p.elbows[s], [0, 0, -1], at, q);
    q[l(WRIST)] = takes(armAxes(s ? -1 : 1), [fingers, out]);
    follow(l(LEG));
    limb([l(LEG), l(SHIN), l(FOOT)], p.feet[s], [Math.sin(p.toes[s] * RAD), 0, 1], [0, 0, 1], at, q);
    q[l(FOOT)] = turn(0, p.toes[s], 0);
    follow(l(TOE));
  }
  for (let k = 1; k < rest.length; k++) { const back = inverse(q[parent[k]]); to[k] = { turn: whole(join(back, q[k])), place: turned(back, minus(at[k], at[parent[k]])), scale: [1, 1, 1] }; }
}
/** After mixing, the free hand can be palm up or down. Keep the shield in front of the arm as the chest turns. */
function guard(pose: Joint[]): void {
  const a = left(ARM), b = left(FOREARM), c = left(WRIST);
  const reach = turned(pose[a].turn, plus(pose[b].place, turned(pose[b].turn, pose[c].place)));
  const lift = clamp((reach[1] + 0.33) * 3, 0, 1), ahead = clamp(reach[2] * 2, 0, 1);
  const wrist: V3 = [-0.12 + 0.15 * lift, -0.3 + 0.26 * lift, 0.26 + 0.15 * ahead];
  const at: V3[] = [], q: Q[] = [];
  at[a] = [0, 0, 0];
  limb([a, b, c], wrist, [-0.5, -1, -0.6], [0, 0, -1], at, q);
  const hand = join(turn(0, -40 + 24 * lift, 0), takes(armAxes(-1), [[1, 0, 0], [0, 0, -1]]));
  pose[a].turn = q[a];
  pose[b].turn = join(inverse(q[a]), q[b]);
  pose[c].turn = join(inverse(q[b]), hand);
}
let standing: Joint[] | null = null;
/** The difference to standing still, as a movement that is added holds it. */
function overStanding(p: Puppet, to: Joint[]): void {
  if (!standing) pose(STAND, (standing = blank(person)));
  const now = blank(person);
  pose(p, now);
  now.forEach((n, k) => { to[k] = { turn: whole(join(n.turn, inverse(standing![k].turn))), place: minus(n.place, standing![k].place), scale: [1, 1, 1] }; });
}

/** Pictures of a movement and when each stands, smooth between them. */
type Keys = [number, Puppet][];
function keyed(keys: Keys, seconds: number): Puppet {
  const k = Math.max(keys.findLastIndex(([at]) => at <= seconds), 0), [from, a] = keys[k], [to, b] = keys[Math.min(k + 1, keys.length - 1)], t = clamp((seconds - from) / Math.max(to - from, 1e-3), 0, 1);
  return mix(a, b, t * t * (3 - 2 * t));
}
const CAST: Keys = (() => {
  const back: Puppet = { hips: [0.02, -0.05, -0.05], lean: [turn(0, 14, 0), turn(-3, 26, 0), turn(4, -34, 0)], palms: [[0.34, 1.33, -0.1], [-0.16, 1.18, 0.34]], fingers: [[0.1, 1, -0.2], [0.3, 0.3, 1]], out: [[-0.3, 0.2, 1], [0.4, -1, 0.1]], elbows: [[1, -0.6, -0.8], [-1, -0.6, -0.2]], feet: [[0.15, 0.085, -0.2], [-0.12, 0.085, 0.14]], toes: [38, -4] };
  const cast: Puppet = { ...back, hips: [-0.02, -0.07, 0.1], lean: [turn(4, -10, 0), turn(10, -26, 0), turn(-6, 26, 0)], palms: [[0.1, 1.36, 0.72], [-0.36, 1.02, -0.06]], fingers: [[-0.05, 1, 0.45], [-0.2, -0.8, -0.2]], out: [[0, -0.4, 1], [0.8, 0, -0.4]], elbows: [[0.8, -0.8, 0], [-0.7, 0, -1]] };
  return [[0, HOLD], [0.34, back], [0.4, back], [0.56, cast], [0.86, cast], [1.4, HOLD]];
})();
const SWING: Keys = (() => {
  const up: Puppet = { hips: [0.02, -0.04, -0.04], lean: [turn(0, 16, 0), turn(-6, 32, 4), turn(4, -40, 0)], palms: [[0.36, 1.66, -0.16], [-0.12, 1.16, 0.36]], fingers: [[0.3, 0.9, -0.5], [0.3, 0.2, 1]], out: [[-0.8, 0.3, 0.6], [0.6, -0.8, 0.1]], elbows: [[1, 0.1, -0.5], [-1, -0.6, -0.2]], feet: [[0.15, 0.085, -0.22], [-0.12, 0.085, 0.16]], toes: [40, -4] };
  const down: Puppet = { ...up, hips: [-0.02, -0.1, 0.1], lean: [turn(6, -14, 0), turn(20, -38, 0), turn(-10, 34, 0)], palms: [[-0.26, 0.98, 0.5], [-0.4, 1.02, -0.04]], fingers: [[-0.8, -0.4, 0.5], [-0.2, -0.8, -0.2]], out: [[-0.4, 0.2, -0.8], [0.8, 0, -0.4]], elbows: [[0.7, -0.5, 0.5], [-0.7, 0, -1]] };
  const middle: Puppet = { ...mix(up, down, 0.55), palms: [[0.24, 1.4, 0.62], [-0.34, 1.08, 0.16]], fingers: [[0.1, 0.5, 1], [0, -0.4, 0.8]], elbows: [[1, -0.4, 0], [-0.9, -0.3, -0.6]] };
  return [[0, STAND], [0.34, up], [0.42, up], [0.51, middle], [0.6, down], [0.76, down], [1.2, STAND]];
})();
const AFTER: Puppet = { ...STAND, hips: [0, -0.07, -0.05], lean: [turn(6, 0, 0), turn(12, 4, 0), turn(10, 0, 0)] };
const HIT: Keys = [[0, STAND], [0.09, STRUCK], [0.16, STRUCK], [0.42, AFTER], [0.8, STAND]];
const READY: Puppet = {
  ...STAND, palms: [[0.42, 1.13, 0.3], [-0.4, 1.12, 0.29]], fingers: [[0.15, -0.5, 1], [-0.15, -0.5, 1]],
  out: [[-1, 0, 0], [1, 0, 0]], elbows: [[0.6, -1, -0.5], [-0.6, -1, -0.5]],
};
const BLOCK: Keys = (() => {
  const guard: Puppet = { ...READY, hips: [-0.03, -0.09, 0.04], lean: [turn(2, 9, 0), turn(6, 21, 0), turn(-8, -30, 0)],
    palms: [[0.41, 1.04, -0.13], [-0.11, 1.34, 0.48]], fingers: [[0.1, -0.5, 1], [0.95, -0.1, 0.24]], out: [[-1, 0, 0], [0, 0, -1]], feet: [[0.18, 0.085, -0.18], [-0.16, 0.085, 0.16]] };
  return [[0, READY], [0.3, guard], [0.85, guard], [1.3, READY]];
})();
const DRAW: Keys = (() => {
  const aim: Puppet = { ...READY, lean: [turn(0, 17, 0), turn(0, 32, 0), turn(0, -48, 0)], palms: [[0.02, 1.45, 0.41], [-0.02, 1.45, 0.62]],
    fingers: [[-0.4, 0, 1], [0, 0, 1]], elbows: [[1, -0.15, 0], [-1, -0.3, 0]] };
  const pull: Puppet = { ...aim, palms: [[0.13, 1.49, 0.07], [-0.05, 1.49, 0.7]], elbows: [[0.8, 0.3, -0.7], [-1, -0.2, 0]] };
  const shot: Puppet = { ...pull, palms: [[0.24, 1.49, -0.09], [-0.08, 1.5, 0.68]] };
  return [[0, READY], [0.34, aim], [0.75, pull], [0.89, pull], [0.98, shot], [1.6, READY]];
})();
const CHOP: Keys = (() => {
  const raise: Puppet = { ...READY, hips: [0, -0.03, -0.04], palms: [[-0.1, 1.73, 0.05], [-0.17, 1.9, -0.1]],
    fingers: [[-0.1, 0.7, 0.8], [-0.15, 0.7, 0.8]], elbows: [[1, 0, 0.2], [-1, 0, 0.2]] };
  const hit: Puppet = { ...READY, hips: [0, -0.12, 0.13], lean: [turn(7, 0, 0), turn(15, 0, 0), turn(-13, 0, 0)],
    palms: [[0.01, 1.04, 0.46], [-0.03, 0.99, 0.68]], fingers: [[0.1, -1, -0.25], [-0.15, -1, -0.25]], feet: [[0.14, 0.085, -0.2], [-0.14, 0.085, 0.18]] };
  const over: Puppet = { ...mix(raise, hit, 0.5), palms: [[-0.03, 1.51, 0.46], [-0.08, 1.67, 0.6]], fingers: [[0, -0.8, 1], [0, -0.8, 1]] };
  return [[0, READY], [0.5, raise], [0.57, raise], [0.68, over], [0.8, hit], [0.99, hit], [1.55, READY]];
})();
// curled up low, and once over about the hips
const TUCK: Puppet = { ...STAND, hips: [0, -0.36, 0], lean: [turn(20, 0, 0), turn(46, 0, 0), turn(38, 0, 0)], palms: [[0.17, 0.5, 0.34], [-0.17, 0.5, 0.34]], feet: [[0.12, 0.14, 0.06], [-0.12, 0.14, 0.06]] };
const ROLL: Keys = [[0, STAND], [0.18, TUCK], [0.8, TUCK], [1, STAND]];
// hips and legs stay as they stand: put on a walk, the walk goes on
const GATHER: Puppet = { ...STAND, lean: [STILL, turn(-3, 24, 0), turn(3, -22, 0)], palms: [[0.24, 1.2, 0.24], [-0.1, 1.16, 0.32]], fingers: [[-0.1, 0.5, 1], [0.4, 0.4, 0.8]], out: [[-0.7, 0.6, -0.2], [0.7, 0.6, -0.2]], elbows: [[1, -0.7, -0.5], [-1, -0.7, -0.4]] };
const AHEAD: Puppet = { ...GATHER, lean: [STILL, turn(8, -10, 0), turn(-4, 8, 0)], palms: [[0.13, 1.36, 0.53], [-0.13, 1.31, 0.49]], fingers: [[-0.1, 1, 0.35], [0.1, 1, 0.35]], out: [[0, -0.25, 1], [0, -0.25, 1]], elbows: [[0.9, -0.9, -0.1], [-0.9, -0.9, -0.1]] };
const PUSH: Puppet = { ...AHEAD, lean: [STILL, turn(14, -20, 0), turn(-6, 14, 0)], palms: [[0.12, 1.4, 0.68], [-0.14, 1.32, 0.6]], fingers: [[-0.05, 0.6, 1], [0.05, 0.6, 1]], out: [[0, -0.6, 1], [0, -0.6, 1]] };
const RAISE: Keys = [[0, STAND], [0.2, GATHER], [0.4, AHEAD]], RELEASE: Keys = [[0, AHEAD], [0.11, mix(AHEAD, GATHER, 0.35)], [0.2, PUSH], [0.3, PUSH], [0.6, STAND]];
const FLINCH: Puppet = { ...STAND, lean: [STILL, STRUCK.lean[1], STRUCK.lean[2]] };

/** So many times round in one round of the movement, from "shift" of a round on. */
type Wave = (rounds: number, shift: number) => number;
/** Breath and weight; whole times in a round, so that the end meets the start. */
const alive = (p: Puppet, wave: Wave): Puppet => ({
  ...p, hips: plus(p.hips, [0.006 * wave(1, 0.1), 0.0025 * wave(1, 0), 0.003 * wave(1, 0.4)]),
  lean: [p.lean[0], join(p.lean[1], turn(-1.3 * wave(1, 0), 0.8 * wave(1, 0.3), 0)), join(p.lean[2], turn(0.9 * wave(1, 0.1), 1.6 * wave(1, 0.55), 0))],
  palms: p.palms.map((at, k) => plus(at, [0.003 * wave(1, 0.2 * k), 0.005 * wave(1, 0.15), 0.003 * wave(1, 0.6)])) as Two,
});
const CROUCH: Puppet = { ...STAND, hips: [0, -0.15, 0], lean: [turn(9, 0, 0), turn(12, 0, 0), turn(-14, 0, 0)] };
function lift(p: Puppet, y: number): Puppet {
  const up = (v: V3) => plus(v, [0, y, 0]);
  return { ...p, hips: up(p.hips), palms: p.palms.map(up) as Two, feet: p.feet.map(up) as Two };
}
type Sample = (seconds: number, to: Joint[], wave: Wave) => void;
const SAMPLES: Record<string, Sample> = {
  'plain:ready': (_, to, wave) => pose(alive(READY, wave), to),
  'plain:hold': (_, to, wave) => pose(alive(HOLD, wave), to),
  'plain:stand': (_, to, wave) => pose(alive(STAND, wave), to),
  'plain:cast': (t, to) => pose(keyed(CAST, t), to),
  'plain:swing': (t, to) => pose(keyed(SWING, t), to),
  'plain:block': (t, to) => pose(keyed(BLOCK, t), to),
  'plain:chop': (t, to) => pose(keyed(CHOP, t), to),
  'plain:draw': (t, to) => pose(keyed(DRAW, t), to),
  'plain:hit': (t, to) => pose(keyed(HIT, t), to),
  'plain:glide': (_, to, wave) => pose(lift({
    ...READY, lean: [turn(15, 0, 3 * wave(1, 0)), turn(-9, 0, 0), turn(-8, 0, 0)],
    palms: [[0.44, 1.78, 0.24], [-0.44, 1.78, 0.24]], fingers: [[0, 1, 0], [0, 1, 0]],
    feet: [[0.15, 0.31, -0.49], [-0.14, 0.29, -0.42]],
  }, 0.34 + 0.03 * wave(2, 0)), to),
  'plain:land': (t, to) => pose(keyed([[0, STAND], [0.09, CROUCH], [0.36, STAND]], t), to),
  'plain:jump': (t, to) => {
    const air = clamp(t - 0.09, 0, 0.5);
    pose(lift(keyed([[0, CROUCH], [0.13, READY], [0.57, READY], [0.66, CROUCH], [0.84, STAND]], t), 4.905 * air * (0.5 - air)), to);
  },
  'plain:roll': (t, to) => {
    pose(keyed(ROLL, t), to);
    const over = clamp((t - 0.14) / 0.68, 0, 1);
    to[HIPS].turn = join(about(0, 2 * Math.PI * over * over * (3 - 2 * over)), to[HIPS].turn);
  },
  'plain:walk': (_, to, wave) => {
    const s = wave(1, 0), c = wave(1, 0.25);
    pose({
      ...STAND, hips: plus(STAND.hips, [0.012 * s, -0.035 + 0.012 * (c * c - s * s), 0]), lean: [turn(0, 5 * s, 0), turn(4, -3 * s, 0), turn(2, -6 * s, 0)],
      // the foot that goes forward is off the ground
      feet: [[0.105, 0.085 + 0.09 * Math.max(c, 0), 0.2 * s], [-0.105, 0.085 + 0.09 * Math.max(-c, 0), -0.2 * s]], toes: [6, -6], palms: [[0.27, 0.86, 0.06 - 0.17 * s], [-0.27, 0.86, 0.06 + 0.17 * s]],
    }, to);
  },
  'plain:raise': (t, to) => overStanding(keyed(RAISE, t), to),
  'plain:release': (t, to) => overStanding(keyed(RELEASE, t), to),
  // nothing at either end of a round, so that it meets the raise, the release and itself
  'plain:channel': (_, to, wave) => overStanding({
    ...AHEAD, palms: AHEAD.palms.map((p, k) => plus(p, [0.004 * (k ? -1 : 1) * wave(5, 0), 0.018 * wave(1, 0), 0.012 * wave(2, 0)])) as Two,
    lean: [AHEAD.lean[0], join(AHEAD.lean[1], turn(-1.5 * wave(1, 0), 0, 0)), AHEAD.lean[2]],
  }, to),
  'plain:flinch': (t, to) => {
    const up = clamp(Math.min(t / 0.08, (0.45 - t) / 0.31), 0, 1);
    overStanding(mix(STAND, FLINCH, up), to);
    // the arms only twitch: turned all the way up they would tear another movement's raised arms apart
    for (const [side, k] of [[1, 0], [-1, 8]]) {
      for (let j = SHOULDER + k; j <= WRIST + k; j++) to[j] = { turn: STILL, place: [0, 0, 0], scale: [1, 1, 1] };
      to[ARM + k].turn = join(about(2, side * 0.18 * up), about(0, -0.22 * up));
    }
  },
  'plain:animal-idle': (_, to, wave) => {
    to[3].scale = [1 + 0.014 * wave(3, 0), 1, 1];
    to[4].turn = turn(2.5 * wave(1, 0), 5 * wave(1, 0.2), 0);
    to[5].turn = turn(3 * wave(2, 0.3), 9 * wave(1, 0.25), 2 * wave(1, 0.6));
    to[6].turn = turn(3 * wave(2, 0), 13 * wave(3, 0.1), 0);
  },
};
const CLIPS = new Map([PERSON, ANIMAL].flatMap(clipsOf).filter((e) => SAMPLES[e.id]).map((e): [string, Clip] => [e.id, {
  added: e.row === 'over',
  sample: (t, to) => SAMPLES[e.id](t, to, (rounds, shift) => Math.sin(((t / e.seconds) * rounds + shift) * 2 * Math.PI)),
  ahead: (t) => { const u = clamp((t / e.seconds - 0.1) / 0.75, 0, 1); return (e.ahead ?? 0) * u * u * (3 - 2 * u); },
}]));

// ---- somebody on the stage -------------------------------------------------------------------------------------------------------
/** Somebody, ready to be asked where they are at any moment. A plain person stands in for a model that only Glimmer for desktop has, without its movements. */
export class Somebody {
  readonly model: string;
  readonly body: Body;
  private readonly actor: Actor;
  private readonly idle: string;
  private readonly book: Book;
  private readonly spans;
  /** meters ahead of where they stood at the start. null: they never leave */
  private readonly way: ((ms: number) => number) | null;
  private readonly z: number;
  private readonly face: 1 | -1;
  readonly scale: number;

  /** z: where they stand on the way ahead. The target looks back. */
  constructor(actor: Actor, end: End, z: number) {
    const there = figureNamed(actor.model) !== undefined;
    this.model = there ? actor.model : PERSON;
    this.actor = there ? actor : { model: PERSON, holds: [], scale: actor.scale };
    this.body = this.model === ANIMAL ? animal : person;
    this.idle = idleOf(this.model, end);
    const list = listOf(this.actor);
    this.book = { list, clip: (id) => (list(id) ? CLIPS.get(id) : undefined) };
    this.spans = spansOf(this.actor.moves ?? [], this.book.list);
    this.way = wayOf(this.actor, this.book, this.spans);
    [this.z, this.face, this.scale] = [z, end === 'caster' ? 1 : -1, clamp(actor.scale, 0.01, 100)];
  }
  get goes(): boolean { return this.way !== null; }
  /** Meters along z they have gone by then. */
  gone(ms: number): number { return this.way ? this.face * this.scale * this.way(ms) : 0; }
  private place(ms: number): Frame {
    const s = this.scale, f = this.face * s;
    return [[f, 0, 0], [0, s, 0], [0, 0, f], [0, 0, this.z + this.gone(ms)]];
  }
  joints(ms: number): Frame[] {
    const pose = poseAt(this.body, this.actor, this.idle, this.book, ms, this.spans);
    if (this.model === PERSON && this.actor.holds.some(([where]) => where === 'left_arm')) guard(pose);
    return placed(this.body, pose, this.place(ms));
  }
  /** Where a place of the body is. null: it has none such, as an animal has no hand. */
  socket(which: Socket, joints: readonly Frame[]): V3 | null { const s = this.body.sockets[which]; return s ? inside(joints[s[0]], s[1]) : null; }
}
