// Which part of the picture somebody takes up, so that no more than that is drawn again when they move, what of the ground lies in such a part, and how
// much of the picture a sprite fills.
import type { Body } from './figure.ts';
import type { Tile } from './land.ts';
import type { Frame } from './rig.ts';
import type { Skin } from './skin.ts';
import { axes, dot, long, minus, type Q, type V3 } from './turn.ts';

/** left, bottom, right, top in points of the picture */
export type Box = [number, number, number, number];
/** A place, and how wide it is round it. */
export type Ball = readonly [x: number, y: number, z: number, r: number];
/** How far from each joint of a body the skin lies that goes with it. */
export function reaches(body: Body, { position, joints, weights }: Skin): Float32Array {
  const far = new Float32Array(body.rest.length);
  for (let i = 0; i < joints.length; i++) {
    if (!weights[i]) continue;
    const v = (i >> 2) * 3, [x, y, z] = body.rest[joints[i]];
    far[joints[i]] = Math.max(far[joints[i]], Math.hypot(position[v] - x, position[v + 1] - y, position[v + 2] - z));
  }
  return far;
}
/** How much of the picture, from 0 to 1, a ball takes up along one direction: c its middle beside the line of sight that way, z ahead, and it lies all in front.
    lens: how far the picture reaches that way (cot of half the angle it takes in). */
function span(c: number, z: number, r: number, lens: number): number {
  const t = Math.sqrt(c * c + z * z - r * r), on = (side: number): number => Math.min(Math.max(side * lens * 0.5 + 0.5, 0), 1);
  return on((t * c + r * z) / (t * z - r * c)) - on((t * c - r * z) / (t * z + r * c));
}
/** Whether a sprite counts as large, as the game tells them apart: a ball round it, as wide as its longest side, fills a quarter of the picture or more
    both ways. So a long thin one can be large too. x, y, z: its middle as seen from the eye (right, up, ahead), meters. */
export function large(x: number, y: number, z: number, longest: number, lensX: number, lensY: number): boolean {
  const r = Math.SQRT1_2 * longest;
  // at the eye it could fill anything
  return z < r + 0.1 || (span(x, z, r, lensX) >= 0.25 && span(y, z, r, lensY) >= 0.25);
}
/** Balls round the joints as they stand. Each point of the skin lies between those of its joints. far: there is no skin yet */
export const held = (joints: readonly Frame[], far?: Float32Array): Ball[] => joints.map(([x, y, z, at], k) => [...at, (far?.[k] ?? 0) * Math.max(long(x), long(y), long(z))]);
/** The part of the picture that holds all these balls, and what lies between them. */
export function around(balls: readonly Ball[], { eye, turn, fov }: { eye: V3; turn: Q; fov: number }, near: number, width: number, height: number): Box {
  const [right, up, ahead] = axes(turn), lens = 1 / Math.tan((fov * Math.PI) / 360), box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [bx, by, bz, r] of balls) {
    const d = minus([bx, by, bz], eye), deep = dot(d, ahead);
    // beside the eye or behind it: that could be anywhere
    if (deep - r < near) return [0, 0, width, height];
    [dot(d, right) * lens * (height / width), dot(d, up) * lens].forEach((m, k) => {
      const wide = r * lens * (k ? 1 : height / width), a = m - wide, b = m + wide, size = k ? height : width;
      box[k] = Math.min(box[k], (a / (a < 0 ? deep - r : deep + r) + 1) * 0.5 * size);
      box[k + 2] = Math.max(box[k + 2], (b / (b > 0 ? deep - r : deep + r) + 1) * 0.5 * size);
    });
  }
  const within = (x: number, most: number): number => Math.min(Math.max(x, 0), most);
  return [within(Math.floor(box[0]) - 2, width), within(Math.floor(box[1]) - 2, height), within(Math.ceil(box[2]) + 2, width), within(Math.ceil(box[3]) + 2, height)];
}
/** Two parts as one where that is not more to draw: whatever lies in both would be drawn twice. */
export function joined(all: Box[]): Box[] {
  const much = ([a, b, c, d]: Box): number => (c - a) * (d - b);
  for (let i = 0; i < all.length; i++)
    for (let k = i + 1; k < all.length; k++) {
      const [a, b] = [all[i], all[k]], one: Box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
      if (much(one) <= much(a) + much(b)) return joined([one, ...all.filter((x) => x !== a && x !== b)]);
    }
  return all;
}
/** The pieces of the index that may be seen in a part of the picture, those beside each other as one. A tile is left out only when all of it lies
    beyond one side of that part, or behind the eye. */
export function seenIn([left, bottom, right, top]: Box, tiles: readonly Tile[], { eye, turn, fov }: { eye: V3; turn: Q; fov: number }, near: number, width: number, height: number): { from: number; count: number }[] {
  const [aside, up, ahead] = axes(turn), lens = 1 / Math.tan((fov * Math.PI) / 360), wide = (lens * height) / width;
  // a point more on every side, for what is rounded
  const side = (axis: V3, k: number, to: number, sign: number): V3 => axis.map((x, i) => sign * (x * k - ahead[i] * to)) as V3, l = ((left - 1) / width) * 2 - 1, r = ((right + 1) / width) * 2 - 1, b = ((bottom - 1) / height) * 2 - 1, t = ((top + 1) / height) * 2 - 1;
  const sides = [side(aside, wide, l, 1), side(aside, wide, r, -1), side(up, lens, b, 1), side(up, lens, t, -1)], out: { from: number; count: number }[] = [];
  for (const { from, count, middle, half } of tiles) {
    const to = minus(middle, eye), most = (n: V3): number => dot(to, n) + Math.abs(n[0]) * half[0] + Math.abs(n[1]) * half[1] + Math.abs(n[2]) * half[2];
    if (most(ahead) < near || sides.some((n) => most(n) < 0)) continue;
    const last = out.at(-1);
    if (last && last.from + last.count === from) last.count += count;
    else out.push({ from, count });
  }
  return out;
}
