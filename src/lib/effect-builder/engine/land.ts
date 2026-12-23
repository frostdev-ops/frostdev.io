// The landscape round the stage, as in the films of the library: grass and dirt, hills far off, a hut or two, trees, and the figures. All of it is
// numbers in arrays; picture.ts draws them.
import { HAND } from './rules.ts';

const f = Math.fround, fract = (x: number): number => f(x - Math.floor(x));
/** The films' noise, rounded as their shader does it, so that the hills are the same ones. */
function hash(x: number, y: number): number {
  const qx = fract(f(x * f(123.34))), qy = fract(f(y * f(456.21))), d = f(f(qx * f(qx + f(45.32))) + f(qy * f(qy + f(45.32))));
  return fract(f(f(qx + d) * f(qy + d)));
}
const SIDE = 512;
/** hash of -256..255 squared as bytes: what the shaders read their noise from. */
export function noisePicture(): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) out[y * SIDE + x] = Math.round(hash(x < 256 ? x : x - SIDE, y < 256 ? y : y - SIDE) * 255);
  return out;
}
export const NOISE_SIDE = SIDE;
const ease = (t: number): number => t * t * (3 - 2 * t);
function vnoise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
function fbm(x: number, y: number): number {
  let a = 0.5, s = 0;
  for (let i = 0; i < 5; i++) {
    s += a * vnoise(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
/** Flat for 30 m round the stage, then hills. */
export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= 30) return 0;
  const flat = ease(Math.min((r - 30) / 230, 1));
  return (fbm(x * 0.0065 + 3.7, z * 0.0065 + 3.7) - 0.42) * 95 * flat * flat;
}

/** The ground as a net that is finer near the middle: place 3, normal 3. */
export function groundNet(n = 220): { points: Float32Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer> } {
  const points = new Float32Array(n * n * 6), index = new Uint32Array((n - 1) * (n - 1) * 6);
  const at = Float64Array.from({ length: n }, (_, i) => { const g = (i / (n - 1)) * 2 - 1; return Math.sign(g) * Math.abs(g) ** 2.4 * 1400; });
  const heights = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = heightAt(at[i], at[j]);
  for (let j = 0, p = 0; j < n; j++)
    for (let i = 0; i < n; i++, p += 6) {
      const w = Math.max(i - 1, 0), e = Math.min(i + 1, n - 1), s = Math.max(j - 1, 0), t = Math.min(j + 1, n - 1);
      const nx = -(heights[j * n + e] - heights[j * n + w]) / (at[e] - at[w]), nz = -(heights[t * n + i] - heights[s * n + i]) / (at[t] - at[s]), l = Math.hypot(nx, 1, nz);
      points.set([at[i], heights[j * n + i], at[j], nx / l, 1 / l, nz / l], p);
    }
  for (let j = 0, k = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++, k += 6) {
      const a = j * n + i;
      index.set([a, a + n, a + n + 1, a + n + 1, a + 1, a], k);
    }
  return { points, index };
}

/** A box and a cone of size 1 that stand on the ground: place 3, normal 3 for each corner. */
export function solids(): { points: Float32Array<ArrayBuffer>; box: number; cone: number } {
  const out: number[] = [];
  const face = (...c: number[][]): void => {
    const [a, b, d] = c, u = b.map((x, i) => x - a[i]), v = d.map((x, i) => x - a[i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) + 1e-9, mid = [0, 1, 2].map((i) => (a[i] + b[i] + d[i]) / 3 - (i === 1 ? 0.5 : 0));
    const side = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] >= 0 ? 1 / l : -1 / l;
    n = n.map((x) => x * side);
    for (const p of [a, b, d]) out.push(...p, ...n);
  };
  const corner = (k: number): number[] => [k & 4 ? 0.5 : -0.5, k & 2 ? 1 : 0, k & 1 ? 0.5 : -0.5];
  for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) {
    face(corner(a), corner(b), corner(c));
    face(corner(c), corner(d), corner(a));
  }
  const box = out.length / 6;
  for (let i = 0; i < 8; i++) {
    const at = (k: number): number[] => [0.5 * Math.cos((k * Math.PI) / 4), 0, 0.5 * Math.sin((k * Math.PI) / 4)];
    face(at(i), at(i + 1), [0, 1, 0]);
  }
  return { points: new Float32Array(out), box, cone: out.length / 6 - box };
}

// a thing: x, z, its turn, the height of its foot; its width, height and depth, and what it is made of (0 leaves, 1 wood and hair, 2 cloth, 3 skin)
type Thing = [number, number, number, number, number, number, number, number];
const beside = (x: number, z: number, face: number) => (lx: number, lz: number, y: number, sx: number, sy: number, sz: number, material: number): Thing => {
  const c = Math.cos(face), s = Math.sin(face);
  return [x + lx * c + lz * s, z - lx * s + lz * c, face, y, sx, sy, sz, material];
};
/** Somebody of 1.8 m. armed: the right arm held out. */
export function person(x: number, z: number, face: number, armed: boolean): Thing[] {
  const box = beside(x, z, face), arm = HAND[1] - 0.06;
  return [
    box(-0.11, 0, 0, 0.17, 0.82, 0.19, 1), box(0.11, 0, 0, 0.17, 0.82, 0.19, 1), box(0, 0, 0.82, 0.46, 0.68, 0.26, 2), box(0, 0, 1.53, 0.26, 0.28, 0.26, 3), box(-0.3, 0, 0.8, 0.11, 0.66, 0.13, 2),
    ...(armed ? [box(HAND[0], 0.22, arm, 0.11, 0.11, 0.48, 2), box(HAND[0], 0.5, arm - 0.01, 0.12, 0.13, 0.12, 3)] : [box(0.3, 0, 0.8, 0.11, 0.66, 0.13, 2)]),
  ];
}
/** An animal on four legs, as large as a horse. */
export function animal(x: number, z: number, face: number): Thing[] {
  const box = beside(x, z, face);
  return [
    box(0, 0, 1.25, 0.72, 0.85, 2.3, 2), box(0, 1.15, 1.75, 0.3, 0.55, 0.45, 2), box(0, 1.35, 2.1, 0.26, 0.55, 0.38, 2), box(0, 1.75, 2.28, 0.24, 0.34, 0.7, 3), box(0, -1.28, 0.8, 0.12, 1.1, 0.14, 1),
    ...[-0.26, 0.26].flatMap((lx) => [-0.88, 0.8].map((lz) => box(lx, lz, 0, 0.17, 1.3, 0.2, 1))),
  ];
}
/** Huts and trees. The same ones every time. */
export function country(): { boxes: Thing[]; cones: Thing[] } {
  let seed = 5;
  const random = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const boxes: Thing[] = [[0.6, 48], [2.4, 58], [4.1, 95]].map(([a, r]) => [r * Math.cos(a), r * Math.sin(a), a, -0.5, 7, 4.5, 9, 3]), cones: Thing[] = [];
  for (let n = 0; n < 900; ) {
    const r = 380 * Math.sqrt(random()), a = random() * 2 * Math.PI, x = r * Math.cos(a), z = r * Math.sin(a);
    if (r < 27 || Math.sin(x * 0.043) + Math.cos(z * 0.051 + x * 0.02) < 0.35) {
      n += 0.2;
      continue;
    }
    const t = 6 + 8 * random();
    boxes.push([x, z, 0, 0, 0.4, t * 0.4, 0.4, 1]);
    cones.push([x, z, random() * 6, t * 0.16, t * 0.45, t * 0.9, t * 0.45, 0]);
    n++;
  }
  // on the hills
  for (const t of [...boxes, ...cones]) t[3] += heightAt(t[0], t[1]);
  return { boxes, cones };
}
