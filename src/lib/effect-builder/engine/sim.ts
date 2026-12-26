// One play of one effect, tick by tick: Kiln's emitter, sprite and light modules (native/services/vfx/shaders, Kiln 0.2.0-dev.33.27 with the
// emitter after it), line by line and with the same random numbers in the same order. Every step is rounded to 32 bits as on a graphics chip.
// tools/effect-builder/parity compares it with the compiled modules themselves.
//
// What differs on purpose: a tick and a picture are two calls here (tick, draw), so that a still effect can be looked at from all sides. Nothing is
// culled. Exposure is 1, wind and sun are 0, as in the library's films.
import { FLAG, KE, KL, KS, LIMIT, SHAPE, SPREAD, type EffectNumbers, type LayerNumbers, type Words } from './numbers.ts';

const f = Math.fround;
const { abs, atan2, cos, exp, floor, imul, max, min, pow, sin, sqrt } = Math;
const TURN = f(6.28318548), UNIT = f(2.32830644e-10), FAR = f(3.4028234e38), THIRD = f(0.33333334), SHORTEST = f(0.001);
export const TICK = f(1 / 60);

/** A hook module's functions for one motion (shaders/*.js, written by tools/effect-builder/shaders/translate.mjs). S and o: the sprites and where one
    begins. R and i: their random numbers and whose. C: the context. t: how far through its life it is. */
export type Move = (S: Float32Array, o: number, R: Int32Array, i: number, C: Float32Array, t: number) => boolean;
export type Paint = (L: Float32Array, S: Float32Array, o: number, C: Float32Array, t: number) => boolean;
export type Hooks = [Move, Move, Paint];

/** What a play may change while it runs (kPlay). tint is linear. */
export interface PlayWords {
  tint: [number, number, number];
  alpha: number;
  size: number;
  speed: number;
  brightness: number;
  count: number;
}
export const PLAIN: PlayWords = { tint: [1, 1, 1], alpha: 1, size: 1, speed: 1, brightness: 1, count: 1 };
export interface Place {
  position: [number, number, number];
  rotation: [number, number, number, number];
  scale: number;
}

// a sprite's numbers in S: position 0-2, age 3, velocity 4-6, life 7, roll 8, spin 9, aux 10 (translate.mjs, SPRITE)
const STRIDE = 11;
// the context in C (translate.mjs, CONTEXT)
const C_ORIGIN = 1, C_ROTATION = 4, C_SCALE = 8, C_TINT = 15, C_ALPHA = 18, C_SIZE = 19, C_SPEED = 20, C_BRIGHT = 21, C_COUNT = 22, C_USER = 23, C_INDEX = 31, C_WORDS = 32;

/** Sprites to draw, one after the other: position 0-2, rotation 3-6, width and height 7-8 (what lies flat has its depth for a height), colour 9-11, alpha 12, time in the flipbook 13,
    and 14 the third of its three sizes, which is not drawn: how large a sprite is in the picture goes by the longest of the three. */
export const DRAWN = 15;
export class Sprites {
  data = new Float32Array(DRAWN * 512);
  /** which layer of the stage each belongs to */
  layer = new Uint16Array(512);
  count = 0;
  /** room for so many more */
  room(n: number): void {
    const need = this.count + n;
    if (need <= this.layer.length) return;
    let size = this.layer.length;
    while (size < need) size *= 2;
    const data = new Float32Array(DRAWN * size), layer = new Uint16Array(size);
    data.set(this.data.subarray(0, this.count * DRAWN));
    layer.set(this.layer.subarray(0, this.count));
    this.data = data;
    this.layer = layer;
  }
}
export interface LightNow {
  position: [number, number, number];
  radius: number;
  color: [number, number, number];
}

// ---- the generator, and vectors in three module variables: nothing is allocated in a tick ------------------------------------
let g = 0;
const advance = (s: number): number => (imul(s, 0x2c9277b5) + 0xac564b05) | 0;
const output = (s: number): number => {
  const x = imul((s >>> (((s >>> 28) + 4) & 31)) ^ s, 0x108ef2d9);
  return (x >>> 22) ^ x;
};
const random = (): number => {
  const r = f(f(output(g) >>> 0) * UNIT);
  g = advance(g);
  return r;
};
const between = (a: number, b: number): number => f(a + f(random() * f(b - a)));
const unit = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);
let X = 0, Y = 0, Z = 0;
function rotate(qx: number, qy: number, qz: number, qw: number, x: number, y: number, z: number): void {
  const tx = f(f(qy * z - qz * y) + f(qw * x)), ty = f(f(qz * x - qx * z) + f(qw * y)), tz = f(f(qx * y - qy * x) + f(qw * z));
  X = f(x + f(2 * f(qy * tz - qz * ty)));
  Y = f(y + f(2 * f(qz * tx - qx * tz)));
  Z = f(z + f(2 * f(qx * ty - qy * tx)));
}
const finite = (x: number): boolean => abs(x) <= FAR;
const curve = (p: Float32Array, base: number, step: number, t: number): number => {
  const x = f(t * 7), i = min(floor(x), 6), u = f(x - i), a = base + i * step;
  return f(p[a] * (1 - u) + p[a + step] * u);
};

interface SavedLayer {
  emitting: boolean;
  first: boolean;
  rng: number;
  age: number;
  accum: number;
  pending: number;
  low: number;
  S: Float32Array;
  R: Int32Array;
  fresh: Uint8Array;
  now: Uint16Array;
  free: Uint16Array;
}
/** A play as it stood after a tick. */
export interface Saved {
  layers: SavedLayer[];
  light: number[] | null;
  active: boolean;
  ticks: number;
}

/** One particle entry of a block with the emitter that feeds it. */
class LayerPlay {
  readonly numbers: LayerNumbers;
  readonly C = new Float32Array(C_WORDS);
  live = 0;
  private readonly hooks: Hooks | null;
  // the emitter's state
  private emitting = true;
  private first = true;
  private rng: number;
  private age = 0;
  private accum = 0;
  private pending = 0;
  // the sprites'. There is room for as many as have been alive at once, and it grows: a layer may have 4096 and mostly has a few
  private room = 0;
  private S = new Float32Array(0);
  private R = new Int32Array(0);
  private fresh = new Uint8Array(0);
  /** the numbers that are free, the next one last. It is kept from its end: at 0 is the one that was handed out first, and where nothing was handed out yet it is as it was made, 0, 1, 2 */
  private free = new Uint16Array(0);
  private freeCount: number;
  /** the fewest that were ever free */
  private low: number;
  private now = new Uint16Array(0);
  private next = new Uint16Array(0);
  private readonly L = new Float32Array(8);

  constructor(numbers: LayerNumbers, hooks: Hooks | null, seed: number) {
    const n = numbers.maxCount;
    this.numbers = numbers;
    this.hooks = hooks;
    this.rng = seed | 0;
    this.freeCount = this.low = n;
    this.grow(Math.min(n, 64));
    this.C.set(numbers.sprite.f32.subarray(KS.user, KS.user + 8), C_USER);
  }
  get over(): boolean {
    return !this.emitting && this.live === 0;
  }

  private grow(need: number): void {
    if (need <= this.room) return;
    const had = this.room, n = (this.room = Math.min(Math.max(need, had * 2), this.numbers.maxCount));
    const more = <T extends Float32Array | Int32Array | Uint8Array | Uint16Array>(old: T, size: number): T => {
      const out = new (old.constructor as new (n: number) => T)(size);
      out.set(old);
      return out;
    };
    this.S = more(this.S, n * STRIDE);
    this.R = more(this.R, n);
    this.fresh = more(this.fresh, n);
    this.free = more(this.free, n);
    for (let i = had; i < n; i++) this.free[i] = i;
    this.now = more(this.now, n);
    this.next = more(this.next, n);
  }

  /** All there is to know about it now, and back to it. */
  save(): SavedLayer {
    const { low, live, freeCount } = this, most = this.numbers.maxCount, used = most - low;
    return {
      emitting: this.emitting, first: this.first, rng: this.rng, age: this.age, accum: this.accum, pending: this.pending, low,
      S: this.S.slice(0, used * STRIDE), R: this.R.slice(0, used), fresh: this.fresh.slice(0, used), now: this.now.slice(0, live), free: this.free.slice(most - freeCount, used),
    };
  }
  load(s: SavedLayer): void {
    ({ emitting: this.emitting, first: this.first, rng: this.rng, age: this.age, accum: this.accum, pending: this.pending } = s);
    const most = this.numbers.maxCount, had = most - this.low, used = most - s.low;
    this.grow(used);
    this.S.set(s.S);
    this.R.set(s.R);
    this.fresh.set(s.fresh);
    this.now.set(s.now);
    for (let i = used; i < had; i++) this.free[i] = i;
    this.free.set(s.free, used - s.free.length);
    this.low = s.low;
    this.live = s.now.length;
    this.freeCount = s.low + s.free.length;
  }

  private burst(count: number, waiting: number): number {
    const block = this.numbers.emitter.u32[KE.burst];
    if (block === 0 || count <= 0) return 0;
    const burst = max(floor(min(f(f(block * count) + 0.5), 1048576)), 1);
    if (burst <= block) return burst;
    const room = this.freeCount - min(waiting, this.freeCount);
    return min(burst, max(block, room));
  }

  tick(dt: number, active: boolean): void {
    if (this.emitting) this.emit(dt, active);
    if (this.live) this.move(dt);
  }

  private emit(dt: number, active: boolean): void {
    const e = this.numbers.emitter.f32, flags = this.numbers.emitter.u32[KE.flags], count = this.C[C_COUNT];
    const duration = e[KE.duration], rate = f(e[KE.rate] * count);
    if (this.first) this.pending = this.burst(count, 0);
    this.first = false;
    const room = min(this.freeCount, this.numbers.maxCount - this.live);
    let { age, accum, pending } = this, alive = active;
    if (active) {
      age = f(age + dt);
      const running = f(age - e[KE.delay]);
      if (running >= 0) {
        let emitting = duration <= 0 || running < duration;
        if (!emitting && flags & 1 && duration > 0) {
          age = f(age - duration);
          pending = min(pending + this.burst(count, pending), LIMIT.owed);
          emitting = true;
        }
        if (emitting) accum = min(f(accum + f(max(rate, 0) * dt)), LIMIT.owed);
        else if (pending === 0) alive = false;
        const spawns = min(pending + floor(accum), LIMIT.perTick, room), most = this.numbers.maxCount;
        this.grow(most - this.freeCount + spawns);
        let rng = this.rng;
        for (let k = 0; k < spawns; k++) {
          const id = this.free[most - this.freeCount--];
          this.now[this.live++] = id;
          rng = advance(rng);
          this.R[id] = output(rng);
          this.fresh[id] = 1;
        }
        this.rng = rng;
        this.low = min(this.low, this.freeCount);
        const fromPending = min(spawns, pending);
        pending -= fromPending;
        accum = f(accum - (spawns - fromPending));
      }
    }
    this.age = age;
    this.accum = accum;
    this.pending = pending;
    this.emitting = alive;
  }

  /** A start on the block's spawn shape in X, Y, Z, and the way out of it there. */
  private start(p: Words, out: Float32Array): void {
    const w = p.f32, shape = p.u32[KS.shape], a = abs(w[KS.shapeA]), b = abs(w[KS.shapeB]), c = abs(w[KS.shapeC]);
    X = Y = Z = 0;
    out[0] = 0;
    out[1] = 1;
    out[2] = 0;
    if (shape === SHAPE.sphere || shape === SHAPE.hemisphere) {
      const z = between(shape === SHAPE.hemisphere ? 0 : -1, 1), t = between(0, TURN), s = f(sqrt(unit(f(1 - f(z * z)))));
      const nx = f(s * f(cos(t))), nz = f(s * f(sin(t)));
      const inner = a > 0 ? min(f(b / a), 1) : 0, low = f(f(inner * inner) * inner), u = random();
      const r = f(a * f(pow(f(low * (1 - u) + u), THIRD)));
      X = f(nx * r);
      Y = f(z * r);
      Z = f(nz * r);
      if (r > 0) out.set([nx, z, nz]);
    } else if (shape === SHAPE.box) {
      X = between(-a, a);
      Y = between(-b, b);
      Z = between(-c, c);
      const d = X * X + Y * Y + Z * Z;
      if (f(d) > f(1.0e-12)) { const n = sqrt(d); out.set([X / n, Y / n, Z / n]); }
    } else if (shape === SHAPE.disc) {
      const t = between(0, TURN), inner = min(b, a), u = random(), r = f(sqrt(f(f(inner * inner) * (1 - u) + f(a * a) * u)));
      const nx = f(cos(t)), nz = f(sin(t));
      X = f(nx * r);
      Z = f(nz * r);
      if (r > 0) out.set([nx, 0, nz]);
    } else if (shape === SHAPE.line) {
      X = f(between(-0.5, 0.5) * a);
      const t = between(0, TURN);
      if (X !== 0) out.set([0, cos(t), sin(t)]);
    }
  }

  private born(o: number): void {
    const { S, C } = this, p = this.numbers.sprite, w = p.f32, qx = C[C_ROTATION], qy = C[C_ROTATION + 1], qz = C[C_ROTATION + 2], qw = C[C_ROTATION + 3], scale = C[C_SCALE];
    S[o + 7] = max(between(w[KS.lifeMin], w[KS.lifeMax]), SHORTEST);
    const speed = f(between(w[KS.speedMin], w[KS.speedMax]) * C[C_SPEED]);
    this.start(p, OUT);
    const ox = f(X * scale), oy = f(Y * scale), oz = f(Z * scale), kind = p.u32[KS.spreadKind];
    let dx = OUT[0], dy = OUT[1], dz = OUT[2];
    if (kind !== SPREAD.outward) {
      const most = kind === SPREAD.sphere ? -1 : kind === SPREAD.cone ? f(cos(w[KS.spreadAngle])) : 1;
      const cosT = between(most, 1), sinT = f(sqrt(unit(f(1 - f(cosT * cosT))))), phi = between(0, TURN);
      dx = f(sinT * f(cos(phi)));
      dy = cosT;
      dz = f(sinT * f(sin(phi)));
    }
    rotate(qx, qy, qz, qw, ox, oy, oz);
    S[o] = C[C_ORIGIN] + X;
    S[o + 1] = C[C_ORIGIN + 1] + Y;
    S[o + 2] = C[C_ORIGIN + 2] + Z;
    rotate(qx, qy, qz, qw, dx, dy, dz);
    S[o + 4] = f(X * speed) * scale;
    S[o + 5] = f(Y * speed) * scale;
    S[o + 6] = f(Z * speed) * scale;
    S[o + 8] = between(w[KS.rollMin], w[KS.rollMax]);
    S[o + 9] = between(w[KS.spinMin], w[KS.spinMax]);
    S[o + 3] = 0;
    S[o + 10] = 0;
  }

  private move(dt: number): void {
    const { S, R, C, hooks, fresh, now, next, free } = this, w = this.numbers.sprite.f32, n = this.live, most = this.numbers.maxCount;
    const ax = f(w[KS.accel] * dt), ay = f(w[KS.accel + 1] * dt), az = f(w[KS.accel + 2] * dt), slow = f(exp(f(-max(w[KS.drag], 0) * dt)));
    const spawn = hooks && hooks[0], update = hooks && hooks[1];
    C[0] = dt;
    let kept = 0;
    for (let k = 0; k < n; k++) {
      const id = now[k], o = id * STRIDE;
      let alive = true;
      g = (R[id] + k) | 0;
      C[C_INDEX] = id;
      if (fresh[id]) {
        fresh[id] = 0;
        this.born(o);
        if (spawn) {
          R[id] = g;
          alive = spawn(S, o, R, id, C, 0);
          if (!clean(S, o)) alive = false;
          g = R[id];
        }
      }
      S[o + 3] += dt;
      const vx = f(f(S[o + 4] + ax) * slow), vy = f(f(S[o + 5] + ay) * slow), vz = f(f(S[o + 6] + az) * slow);
      S[o + 4] = vx;
      S[o + 5] = vy;
      S[o + 6] = vz;
      S[o] += f(vx * dt);
      S[o + 1] += f(vy * dt);
      S[o + 2] += f(vz * dt);
      S[o + 8] += f(S[o + 9] * dt);
      if (!(S[o + 7] > SHORTEST)) S[o + 7] = SHORTEST;
      R[id] = g;
      if (update) {
        if (!update(S, o, R, id, C, unit(f(S[o + 3] / S[o + 7])))) alive = false;
        if (!clean(S, o)) alive = false;
        if (!(S[o + 7] > SHORTEST)) S[o + 7] = SHORTEST;
      }
      if (alive && S[o + 3] < S[o + 7] && abs(S[o]) < LIMIT.world && abs(S[o + 1]) < LIMIT.world && abs(S[o + 2]) < LIMIT.world && finite(S[o + 4]) && finite(S[o + 5]) && finite(S[o + 6]))
        next[kept++] = id;
      else free[most - ++this.freeCount] = id;
    }
    this.now = next;
    this.next = now;
    this.live = kept;
  }

  /** Writes down what the game would be told to draw. camera: its turn as a quaternion. */
  draw(out: Sprites, layer: number, camera: ArrayLike<number>): void {
    const n = this.live;
    if (!n) return;
    out.room(n);
    const { S, C, L, now, hooks } = this, flat = this.numbers.flat, p = this.numbers.sprite, w = p.f32, flags = p.u32[KS.flags], D = out.data;
    const paint = hooks && hooks[2], face = (flags & FLAG.faceCamera) !== 0, along = face && (flags & FLAG.alignVelocity) !== 0, stretch = max(w[KS.stretch], 0);
    const cx = camera[0], cy = camera[1], cz = camera[2], cw = camera[3];
    const bx = face ? cx : C[C_ROTATION], by = face ? cy : C[C_ROTATION + 1], bz = face ? cz : C[C_ROTATION + 2], bw = face ? cw : C[C_ROTATION + 3];
    const scale = C[C_SCALE], big = C[C_SIZE], bright = C[C_BRIGHT], r = C[C_TINT], gr = C[C_TINT + 1], b = C[C_TINT + 2], seen = C[C_ALPHA];
    const flip = p.u32[KS.flipbook], fps = w[KS.fps], frames = max((flip & 0xffff) * (flip >>> 16), 1);
    for (let k = 0; k < n; k++) {
      const o = now[k] * STRIDE, age = S[o + 3], t = unit(f(age / S[o + 7])), size = f(f(curve(w, KS.size, 1, t) * scale) * big);
      L[0] = L[1] = L[2] = size;
      L[3] = curve(w, KS.alpha, 1, t) * seen;
      L[4] = f(curve(w, KS.color, 3, t) * r) * bright;
      L[5] = f(curve(w, KS.color + 1, 3, t) * gr) * bright;
      L[6] = f(curve(w, KS.color + 2, 3, t) * b) * bright;
      L[7] = S[o + 8];
      if (along) {
        const vx = S[o + 4], vy = S[o + 5], vz = S[o + 6];
        rotate(-cx, -cy, -cz, cw, vx, vy, vz);
        if (f(f(X * X) + f(Y * Y)) > f(1.0e-8)) L[7] = atan2(-X, Y);
        L[1] = size + f(stretch * f(sqrt(vx * vx + vy * vy + vz * vz)));
      }
      if (paint && !paint(L, S, o, C, t)) continue;
      const sx = min(max(L[0], 0), LIMIT.scale), sy = min(max(L[1], 0), LIMIT.scale), sz = min(max(L[2], 0), LIMIT.scale), alpha = unit(L[3]), roll = L[7];
      const time = fps > 0 ? f(f(age * fps) / frames) : f(t * f(0.999));
      if (!(alpha > 0) || !(max(sx, sy, sz) > 0) || !finite(L[0] + L[1] + L[2]) || !finite(L[4]) || !finite(L[5]) || !finite(L[6]) || !finite(roll) || !finite(time)) continue;
      const half = f(roll * 0.5), s = f(sin(half)), c = f(cos(half)), at = out.count * DRAWN;
      D[at] = S[o];
      D[at + 1] = S[o + 1];
      D[at + 2] = S[o + 2];
      D[at + 3] = f(c * bx) + f(by * s);
      D[at + 4] = f(c * by) - f(bx * s);
      D[at + 5] = f(bw * s) + f(c * bz);
      D[at + 6] = f(bw * c) - f(bz * s);
      D[at + 7] = sx;
      D[at + 8] = flat ? sz : sy;
      D[at + 9] = min(max(L[4], 0), 65504);
      D[at + 10] = min(max(L[5], 0), 65504);
      D[at + 11] = min(max(L[6], 0), 65504);
      D[at + 12] = alpha;
      D[at + 13] = time;
      D[at + 14] = flat ? sy : sz;
      out.layer[out.count++] = layer;
    }
  }
}
const OUT = new Float32Array(3);

/** kSanitizeSprite: false when the sprite's place or clock is no number any more. */
function clean(S: Float32Array, o: number): boolean {
  if (!finite(S[o + 8])) S[o + 8] = 0;
  if (!finite(S[o + 10])) S[o + 10] = 0;
  const spin = S[o + 9];
  if (!(abs(spin) <= 1e6)) S[o + 9] = finite(spin) ? (spin < 0 ? -1e6 : 1e6) : 0;
  let ok = true;
  for (let k = 0; k < 8; k++) if (!finite(S[o + k])) ok = false;
  if (!ok) {
    S.fill(0, o, o + 8);
    S[o + 7] = SHORTEST;
    return false;
  }
  for (let k = 4; k < 7; k++) if (abs(S[o + k]) > 1e6) S[o + k] = S[o + k] < 0 ? -1e6 : 1e6;
  return true;
}

class LightPlay {
  over = false;
  private readonly w: Float32Array;
  private readonly C: Float32Array;
  private age = 0;
  private stopAge = -1;
  private fade = 1;
  constructor(words: Words, C: Float32Array) {
    this.w = words.f32;
    this.C = C;
  }
  tick(dt: number, active: boolean): void {
    if (this.over) return;
    const w = this.w, lifetime = w[KL.lifetime], fadeIn = w[KL.fadeIn], fadeOut = w[KL.fadeOut], age = (this.age = f(this.age + dt));
    if (!active && this.stopAge < 0) this.stopAge = age;
    let fade = fadeIn > 0 ? unit(f(age / fadeIn)) : 1, alive = true;
    if (lifetime > 0) {
      if (fadeOut > 0) fade = f(fade * unit(f(f(lifetime - age) / fadeOut)));
      alive = age < lifetime;
    }
    if (this.stopAge >= 0) {
      if (fadeOut > 0) fade = f(fade * unit(f(1 - f(f(age - this.stopAge) / fadeOut))));
      alive = alive && fadeOut > 0 && f(age - this.stopAge) < fadeOut;
    }
    this.fade = fade;
    this.over = !alive;
  }
  save(): number[] {
    return [+this.over, this.age, this.stopAge, this.fade];
  }
  load([over, age, stopAge, fade]: number[]): void {
    [this.over, this.age, this.stopAge, this.fade] = [over === 1, age, stopAge, fade];
  }
  now(): LightNow | null {
    if (this.over || this.age === 0) return null;
    const { w, C, age } = this, scale = C[C_SCALE];
    rotate(C[C_ROTATION], C[C_ROTATION + 1], C[C_ROTATION + 2], C[C_ROTATION + 3], f(w[KL.offset] * scale), f(w[KL.offset + 1] * scale), f(w[KL.offset + 2] * scale));
    const radius = min(f(w[KL.radius] * scale), LIMIT.scale);
    const wobble = f(sin(f(f(age * 10) + f(cos(f(f(age * 13) + f(sin(f(age * 17)))))))));
    const bright = f(f(f(w[KL.brightness] * this.fade) * f(1 + f(f(w[KL.flicker] * wobble) * f(0.05)))) * C[C_BRIGHT]);
    const color = [0, 1, 2].map((k) => min(max(f(f(w[KL.color + k] * C[C_TINT + k]) * bright), 0), 65504)) as [number, number, number];
    if (!(radius > 0) || !color.some((c) => c > 0) || !color.every(finite)) return null;
    return { position: [f(C[C_ORIGIN] + X), f(C[C_ORIGIN + 1] + Y), f(C[C_ORIGIN + 2] + Z)], radius, color };
  }
}

/** A factor of a play as kPlay reads it. */
const factor = (x: number): number => (Number.isFinite(x) ? f(min(max(x, 0), LIMIT.factor)) : 1);

export class Play {
  readonly layers: LayerPlay[];
  private readonly light: LightPlay | null;
  private readonly contexts: Float32Array[];
  active = true;
  ticks = 0;

  /** seeds: one for every layer and one more for the light, as Kiln gives each root its own. */
  constructor(numbers: EffectNumbers, hooks: (Hooks | null)[], seeds: number[]) {
    this.layers = numbers.layers.map((l, i) => new LayerPlay(l, hooks[i], seeds[i]));
    this.contexts = this.layers.map((l) => l.C);
    this.light = null;
    if (numbers.light) {
      const C = new Float32Array(C_WORDS);
      this.contexts.push(C);
      this.light = new LightPlay(numbers.light, C);
    }
    this.place({ position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: 1 });
    this.words(PLAIN);
  }
  place(p: Place): void {
    for (const C of this.contexts) {
      C.set(p.position, C_ORIGIN);
      C.set(p.rotation, C_ROTATION);
      C[C_SCALE] = p.scale;
    }
  }
  words(q: PlayWords): void {
    for (const C of this.contexts) {
      C.set(q.tint, C_TINT);
      C[C_ALPHA] = q.alpha;
      C[C_SIZE] = factor(q.size);
      C[C_SPEED] = factor(q.speed);
      C[C_BRIGHT] = factor(q.brightness);
      C[C_COUNT] = factor(q.count);
    }
  }
  /** What is there lives on, nothing new comes. */
  stop(): void {
    this.active = false;
  }
  tick(dt: number = TICK): void {
    for (const l of this.layers) l.tick(dt, this.active);
    this.light?.tick(dt, this.active);
    this.ticks++;
  }
  save(): Saved {
    return { layers: this.layers.map((l) => l.save()), light: this.light?.save() ?? null, active: this.active, ticks: this.ticks };
  }
  /** Back (or on) to a moment of this same play. */
  load(s: Saved): void {
    this.layers.forEach((l, i) => l.load(s.layers[i]));
    if (s.light) this.light?.load(s.light);
    this.active = s.active;
    this.ticks = s.ticks;
  }
  /** first: the stage's number of this effect's first layer. only: one layer, or all of them. */
  draw(out: Sprites, camera: ArrayLike<number>, first = 0, only: number | null = null): void {
    this.layers.forEach((l, i) => { if (only === null || only === i) l.draw(out, first + i, camera); });
  }
  lit(): LightNow | null {
    return this.light?.now() ?? null;
  }
  get sprites(): number {
    return this.layers.reduce((n, l) => n + l.live, 0);
  }
  get over(): boolean {
    return this.ticks > 0 && this.layers.every((l) => l.over) && (this.light?.over ?? true);
  }
}
