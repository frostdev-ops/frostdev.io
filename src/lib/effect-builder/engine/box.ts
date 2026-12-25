// Which part of the picture somebody takes up, so that no more than that is drawn again when they move.
import type { Body } from './figure.ts';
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
