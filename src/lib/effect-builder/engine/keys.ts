// A layer's keyframes on the stage: the keyframe module (shaders/motion-keys.hlsl of the library) written again by hand, reading the same table of
// numbers the module carries (model/keys.ts, keysTable). The same arithmetic in the same order, every step rounded to 32 bits:
// tools/effect-builder/parity/keys.test.mjs runs the built module and this side by side.
import { KEYS } from '../types.ts';
import type { Hooks, Move, Paint } from './sim.ts';

const f = Math.fround;
const TAU = f(6.28318531), GOLDEN = f(2.39996323), FAR = f(1.0e30), QUARTER = f(1.57079633), SHORTEST = f(0.001), SLOWEST = f(0.05);
const part = (x: number): number => f(x - Math.floor(x));
const unit = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);

// the table: curved, around, vary, then 16 keys of each track
const N = KEYS.layer, PLACE = 3, ROLL = PLACE + 5 * N, SIZE = ROLL + 3 * N, ALPHA = SIZE + 3 * N, COLOUR = ALPHA + 3 * N;
// places in a sprite's numbers, a look's and the context's (sim.ts)
const AGE = 3, VELOCITY = 4, LIFE = 7, ROLLED = 8, SPIN = 9, AUX = 10;
const C_DT = 0, C_ORIGIN = 1, C_ROTATION = 4, C_SCALE = 8, C_SIZE = 19, C_SPEED = 20, C_COUNT = 22, C_USER = 23;

/** The key the moment is at or after: the last one whose time has come. */
function at(T: Float32Array, track: number, wide: number, t: number): number {
  let i = 0;
  for (let k = 1; k < N; k++) if (t >= T[track + k * wide]) i = k;
  return i;
}
/** How far the next key's value has come. */
function come(T: Float32Array, track: number, wide: number, i: number, t: number): number {
  const from = T[track + i * wide], until = i + 1 < N ? T[track + (i + 1) * wide] : FAR, ease = T[track + i * wide + wide - 1];
  const u = unit(f(f(t - from) / f(until - from)));
  if (ease > 3.5) return 0;
  if (ease > 2.5) return f(1 - f(f(1 - u) * f(1 - u)));
  if (ease > 1.5) return f(u * u);
  if (ease > 0.5) return f(f(u * u) * f(3 - f(2 * u)));
  return u;
}
const mix = (a: number, b: number, e: number): number => f(a + f(f(b - a) * e));
/** A track of single numbers at t. */
function value(T: Float32Array, track: number, t: number): number {
  const i = at(T, track, 3, t);
  return mix(T[track + i * 3 + 1], T[track + Math.min(i + 1, N - 1) * 3 + 1], come(T, track, 3, i, t));
}

// own(): a sprite's six numbers out of one
const own = { far: 0, side: 0, lean: 0, turn: 0, size: 0, roll: 0 };
function split(u: number): void {
  const v = part(f(u * f(127.63))), w = part(f(u * f(2309.43))), x = part(f(f(u * f(41.17)) + f(v * f(3.1)))), y = part(f(f(v * f(53.71)) + f(w * f(11.3))));
  own.far = v;
  own.side = w;
  own.lean = x;
  own.turn = y;
  own.size = part(f(f(y * f(17.31)) + f(x * f(5.7))));
  own.roll = part(f(f(x * f(29.87)) + f(w * f(3.3))));
}

function spread(C: Float32Array, index: number): number {
  const n = Math.min(Math.floor(f(f(C[C_USER] * C[C_COUNT]) + 0.5)), 1048576);
  return n >= 1 ? f(f(TAU * f((index >>> 0) % (n >>> 0))) / n) : f(GOLDEN * f(index));
}

// where the keys have a sprite at t, from where it was born: written into O
function offset(T: Float32Array, t: number, aux: number, C: Float32Array, index: number, O: Float32Array): void {
  const i = at(T, PLACE, 5, t), e = come(T, PLACE, 5, i, t);
  const here = PLACE + i * 5, next = PLACE + Math.min(i + 1, N - 1) * 5, before = PLACE + Math.max(i - 1, 0) * 5, after = PLACE + Math.min(i + 2, N - 1) * 5;
  for (let c = 0; c < 3; c++) {
    const h = T[here + 1 + c], x = T[next + 1 + c];
    if (T[0] > 0.5) {
      const p = T[before + 1 + c], q = T[after + 1 + c];
      const a = f(2 * h), b = f(x - p), d = f(f(f(f(2 * p) - f(5 * h)) + f(4 * x)) - q), g = f(f(f(3 * f(h - x)) + q) - p);
      O[c] = f(0.5 * f(a + f(e * f(b + f(e * f(d + f(e * g)))))));
    } else O[c] = mix(h, x, e);
  }
  split(aux);
  const vary = T[2], longer = f(1 + f(vary * f(own.far - 0.5)));
  let X = f(O[0] * longer);
  const Y = f(O[1] * longer);
  let Z = f(O[2] * longer);
  const lean = f(f(f(0.3) * vary) * own.lean), b = f(TAU * own.side), up = f(Y * lean);
  X = f(X + f(up * f(Math.sin(b))));
  Z = f(Z + f(up * f(Math.cos(b))));
  let turn = f(f(QUARTER * vary) * f(own.turn - 0.5));
  if (T[1] > 0.5) turn = f(turn + spread(C, index));
  const sn = f(Math.sin(turn)), cs = f(Math.cos(turn));
  O[0] = f(f(X * cs) + f(Z * sn));
  O[1] = Y;
  O[2] = f(f(Z * cs) - f(X * sn));
}
const length = (x: number, y: number, z: number): number => f(Math.sqrt(x * x + y * y + z * z));
/** kiln_rotate: V turned by the effect's rotation, in place. */
function turned(C: Float32Array, V: Float32Array, sign = 1): void {
  const qx = sign * C[C_ROTATION], qy = sign * C[C_ROTATION + 1], qz = sign * C[C_ROTATION + 2], qw = C[C_ROTATION + 3], x = V[0], y = V[1], z = V[2];
  const tx = f(f(qy * z - qz * y) + f(qw * x)), ty = f(f(qz * x - qx * z) + f(qw * y)), tz = f(f(qx * y - qy * x) + f(qw * z));
  V[0] = f(x + f(2 * f(qy * tz - qz * ty)));
  V[1] = f(y + f(2 * f(qz * tx - qx * tz)));
  V[2] = f(z + f(2 * f(qx * ty - qy * tx)));
}

/** The module's three hooks for one table of keys. */
export function keysHooks(T: Float32Array, hold = false): Hooks {
  const A = new Float32Array(3), B = new Float32Array(3);
  const seed: Move = (S, o, R, i, C) => {
    // kiln_random
    const state = R[i], x = Math.imul((state >>> (((state >>> 28) + 4) & 31)) ^ state, 0x108ef2d9);
    R[i] = (Math.imul(state, 0x2c9277b5) + 0xac564b05) | 0;
    S[o + AUX] = f(f(((x >>> 22) ^ x) >>> 0) * f(2.32830644e-10));
    if (hold && C[C_USER + 2] > 0) {
      // motion-hold keeps the point on the shape in velocity, before scale and the first key.
      for (let c = 0; c < 3; c++) A[c] = S[o + c] - C[C_ORIGIN + c];
      turned(C, A, -1);
      for (let c = 0; c < 3; c++) S[o + VELOCITY + c] = A[c] / Math.max(C[C_SCALE], f(0.00001));
    }
    const size = f(C[C_SCALE] * C[C_SIZE]);
    offset(T, 0, S[o + AUX], C, i, A);
    turned(C, A);
    for (let c = 0; c < 3; c++) S[o + c] = f(S[o + c] + f(A[c] * size));
    return true;
  };
  const travel: Move = (S, o, R, i, C) => {
    const dt = C[C_DT], more = f(dt * f(Math.max(C[C_SPEED], SLOWEST) - 1)), before = f(S[o + AGE] - dt);
    S[o + AGE] = f(S[o + AGE] + more);
    S[o + ROLLED] = f(S[o + ROLLED] + f(S[o + SPIN] * more));
    const life = Math.max(S[o + LIFE], SHORTEST), size = f(C[C_SCALE] * C[C_SIZE]);
    offset(T, unit(f(S[o + AGE] / life)), S[o + AUX], C, i, A);
    offset(T, unit(f(before / life)), S[o + AUX], C, i, B);
    for (let c = 0; c < 3; c++) A[c] = f(A[c] - B[c]);
    turned(C, A);
    for (let c = 0; c < 3; c++) A[c] = f(A[c] * size);
    if (C[C_USER + 1] > 0.5 && dt > 0) {
      // its velocity is that of its way, and only says which way it lies
      const v = o + VELOCITY;
      for (let c = 0; c < 3; c++) {
        S[o + c] = f(S[o + c] - f(S[v + c] * dt));
        B[c] = f(A[c] / dt);
      }
      const fast = length(B[0], B[1], B[2]), was = length(S[v], S[v + 1], S[v + 2]), moves = fast > SHORTEST;
      const by = moves ? f(Math.min(fast, 100) / fast) : f(SHORTEST / Math.max(was, SHORTEST));
      for (let c = 0; c < 3; c++) S[v + c] = f((moves ? B[c] : S[v + c]) * by);
    }
    for (let c = 0; c < 3; c++) S[o + c] = f(S[o + c] + A[c]);
    return true;
  };
  const carry: Move = (S, o, R, i, C) => {
    const dt = C[C_DT], before = f(S[o + AGE] - dt), step = f(dt * Math.max(C[C_SPEED], SLOWEST));
    S[o + AGE] = before + step;
    S[o + ROLLED] += f(S[o + SPIN] * f(step - dt));
    const life = Math.max(S[o + LIFE], SHORTEST), stay = unit(C[C_USER + 2]);
    const rise = f(f(Math.max(-8, Math.min(8, C[C_USER + 3])) * C[C_SCALE]) * C[C_SIZE]);
    offset(T, unit(f(S[o + AGE] / life)), S[o + AUX], C, i, A);
    if (!stay) {
      offset(T, unit(f(before / life)), S[o + AUX], C, i, B);
      for (let c = 0; c < 3; c++) A[c] -= B[c];
      turned(C, A);
      const size = f(C[C_SCALE] * C[C_SIZE]);
      for (let c = 0; c < 3; c++) S[o + c] += f(f(A[c] * size) + (c === 1 ? f(rise * step) : 0));
      return true;
    }
    // Release over 30% of the sprite's life. Sample halfway through this tick, in the same order as the shader.
    const u = unit(f(f(f(f(before + f(0.5 * step)) / life) - stay) / f(0.3)));
    const free = f(f(u * u) * f(3 - f(2 * u)));
    const keep = free <= 0 ? 0 : f(Math.pow(Math.max(free, f(1e-20)), f(Math.max(dt, 0) * 60)));
    for (let c = 0; c < 3; c++) A[c] = S[o + VELOCITY + c] + f(A[c] * C[C_SIZE]);
    turned(C, A);
    for (let c = 0; c < 3; c++) {
      const up = c === 1 ? rise : 0;
      const loose = f(f(S[o + c] - f(S[o + VELOCITY + c] * dt)) + f(up * step));
      const held = f(f(C[C_ORIGIN + c] + f(A[c] * C[C_SCALE])) + f(up * S[o + AGE]));
      // The module uses FMix here. The key tracks above round each operation separately.
      S[o + c] = keep >= 1 ? loose : f(held * (1 - keep) + loose * keep);
    }
    return true;
  };
  const draw: Paint = (L, S, o) => {
    const t = unit(f(S[o + AGE] / Math.max(S[o + LIFE], SHORTEST))), vary = T[2];
    split(S[o + AUX]);
    const h = at(T, COLOUR, 5, t), e = come(T, COLOUR, 5, h, t), next = Math.min(h + 1, N - 1);
    const grow = f(value(T, SIZE, t) * f(1 + f(vary * f(own.size - 0.5))));
    for (let c = 0; c < 3; c++) L[c] = f(L[c] * grow);
    L[3] = f(L[3] * value(T, ALPHA, t));
    for (let c = 0; c < 3; c++) L[4 + c] = f(L[4 + c] * mix(T[COLOUR + h * 5 + 1 + c], T[COLOUR + next * 5 + 1 + c], e));
    L[7] = f(L[7] + f(value(T, ROLL, t) + f(f(vary * f(own.roll - 0.5)) * TAU)));
    return true;
  };
  return [seed, hold ? carry : travel, draw];
}
