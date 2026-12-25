// Places and turns. x is right, y up and z ahead, as in the game. A turn is a quaternion x, y, z, w.
export type V3 = [number, number, number];
export type Q = [number, number, number, number];
export const STILL: Q = [0, 0, 0, 1];

export const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const between = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x: number, lo: number, hi: number): number => Math.min(Math.max(x, lo), hi);

/** First b, then a. */
export const join = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const inverse = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
export function turned(q: Q, v: V3): V3 {
  const u: V3 = [q[0], q[1], q[2]], t = times(cross(u, v), 2);
  return plus(plus(v, times(t, q[3])), cross(u, t));
}
/** Degrees as the library counts them: yaw turns ahead to the right, pitch lifts it. */
export function degrees(yaw: number, pitch: number): Q {
  const y = (yaw * Math.PI) / 360, p = (-pitch * Math.PI) / 360;
  return [Math.cos(y) * Math.sin(p), Math.sin(y) * Math.cos(p), -Math.sin(y) * Math.sin(p), Math.cos(y) * Math.cos(p)];
}
export function towards(way: V3): Q {
  const l = long(way);
  return l > 1e-5 ? degrees((Math.atan2(way[0], way[2]) * 180) / Math.PI, (Math.asin(clamp(way[1] / l, -1, 1)) * 180) / Math.PI) : STILL;
}
/** Round the way ahead, degrees. */
export const rolled = (angle: number): Q => [0, 0, Math.sin((-angle * Math.PI) / 360), Math.cos((-angle * Math.PI) / 360)];
/** Right, up and ahead of a turn. */
export function axes(q: Q): [V3, V3, V3] {
  const [x, y, z, w] = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
    [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
    [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
  ];
}
