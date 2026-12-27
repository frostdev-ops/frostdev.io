// The skins of the page's figures: smooth bodies out of balls and rounded sticks that flow into each other, and the triangles round them (surface
// nets). The shapes are those of Glimmer for desktop (glimmer-render, plain.rs and shape.rs) with larger triangles; what is finer than those is left out.
import { armAxes, animal, ARM, CHEST, FOOT, FOREARM, FRONT, HEAD, HIND, HIPS, left, LEG, NECK, person, SHIN, SHOULDER, SPINE, TOE, WRIST, type Body } from './figure.ts';
import { between, dot, long, minus, plus, times, type V3 } from './turn.ts';

/** The distance to a surface, below 0 inside. */
type Shape = (x: number, y: number, z: number) => number;
const { abs, cos, exp, hypot, max, min, sin, sqrt } = Math, unit = (x: number): number => min(max(x, 0), 1);
const egg = ([cx, cy, cz]: V3, [sx, sy, sz]: V3): Shape => (x, y, z) => {
  const a = (x - cx) / sx, b = (y - cy) / sy, c = (z - cz) / sz, u = a / sx, v = b / sy, w = c / sz, l = sqrt(a * a + b * b + c * c), m = sqrt(u * u + v * v + w * w);
  return m < 1e-6 ? -min(sx, sy, sz) : (l * (l - 1)) / m;
};
/** A stick with round ends, thicker at one of them. */
function stick(a: V3, b: V3, ra: number, rb: number): Shape {
  const [ax, ay, az] = a, [dx, dy, dz] = minus(b, a), ll = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az, h = unit((px * dx + py * dy + pz * dz) / ll), u = px - dx * h, v = py - dy * h, w = pz - dz * h;
    return sqrt(u * u + v * v + w * w) - (ra + (rb - ra) * h);
  };
}
/** A box with round edges, turned by three axes. */
const brick = (at: V3, axes: [V3, V3, V3], half: V3, round: number): Shape => (x, y, z) => {
  const p: V3 = [x - at[0], y - at[1], z - at[2]], q = axes.map((a, k) => abs(dot(p, a)) - half[k]);
  return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - round;
};
/** One flows into the other over about k meters. */
const join = (k: number, ...parts: Shape[]): Shape => (x, y, z) => {
  let a = parts[0](x, y, z);
  for (let i = 1; i < parts.length; i++) { const b = parts[i](x, y, z), h = max(k - abs(a - b), 0) / k; a = min(a, b) - h * h * k * 0.25; }
  return a;
};
/** What lies in both, its edge round over k. */
const within = (k: number, a: number, b: number): number => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
const without = (k: number, a: Shape, b: Shape): Shape => (x, y, z) => within(k, a(x, y, z), -b(x, y, z));
/** Only what lies on this side of a plane. */
const above = (k: number, s: Shape, on: V3, up: V3): Shape => { const u = times(up, 1 / long(up)), d = dot(on, u); return (x, y, z) => within(k, s(x, y, z), d - (x * u[0] + y * u[1] + z * u[2])); };
/** The same on both sides. */
const both = (s: Shape): Shape => (x, y, z) => s(abs(x), y, z);

/** A color in linear light. */
type Paint = (x: number, y: number, z: number) => V3;
interface Piece { shape: Shape; color: Paint; lo: V3; hi: V3; cell: number; bones: readonly number[]; mirrored?: true | 'left' }

export interface Skin {
  position: Float32Array<ArrayBuffer>;
  normal: Float32Array<ArrayBuffer>;
  color: Uint8Array<ArrayBuffer>;
  joints: Uint8Array<ArrayBuffer>;
  weights: Uint8Array<ArrayBuffer>;
  index: Uint32Array<ArrayBuffer>;
}
interface Growing { position: number[]; normal: number[]; color: number[]; joints: number[]; weights: number[]; index: number[] }

const BLOCK = 6;
/** The triangles round one piece, added to what is there. It stops now and then, so that the page goes on in between. */
function* grow(piece: Piece, body: Body, out: Growing): Generator<void> {
  const { shape, lo, hi, cell } = piece, size = lo.map((a, k) => Math.ceil((hi[k] - a) / cell) + 1), [nx, ny, nz] = size, value = new Float32Array(nx * ny * nz).fill(1), corner = new Int32Array(nx * ny * nz).fill(-1);
  const index = (x: number, y: number, z: number): number => (z * ny + y) * nx + x, blocks: V3[] = [];
  // whole blocks far from the surface are asked once
  for (let z = 0; z < nz; z += BLOCK) {
    for (let y = 0; y < ny; y += BLOCK) {
      for (let x = 0; x < nx; x += BLOCK) {
        const half = (BLOCK - 1) / 2, middle = shape(lo[0] + (x + half) * cell, lo[1] + (y + half) * cell, lo[2] + (z + half) * cell), near = abs(middle) < cell * BLOCK * 1.48;
        if (near) blocks.push([x, y, z]);
        for (let k = z; k < min(z + BLOCK, nz); k++) for (let j = y; j < min(y + BLOCK, ny); j++) for (let i = x; i < min(x + BLOCK, nx); i++) value[index(i, j, k)] = near ? shape(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell) : middle;
      }
      yield;
    }
  }
  const first = out.position.length / 3, at: V3[] = [], cells: V3[] = [], v = new Float64Array(8);
  // cells that touch a block from before it belong to it as well
  for (const [x, y, z] of blocks) for (let k = max(z - 1, 0); k < min(z + BLOCK, nz - 1); k++) for (let j = max(y - 1, 0); j < min(y + BLOCK, ny - 1); j++) for (let i = max(x - 1, 0); i < min(x + BLOCK, nx - 1); i++) {
    const here = index(i, j, k);
    if (corner[here] >= 0) continue;
    let inside = 0;
    for (let c = 0; c < 8; c++) if ((v[c] = value[index(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]) < 0) inside++;
    if (inside === 0 || inside === 8) continue;
    const sum = [0, 0, 0];
    let many = 0;
    for (let a = 0; a < 8; a++) for (let axis = 0; axis < 3; axis++) {
      const b = a | (1 << axis);
      if (b === a || v[a] < 0 === v[b] < 0) continue;
      for (let c = 0; c < 3; c++) sum[c] += c === axis ? v[a] / (v[a] - v[b]) : (a >> c) & 1;
      many++;
    }
    corner[here] = at.length;
    cells.push([i, j, k]);
    at.push([lo[0] + (i + sum[0] / many) * cell, lo[1] + (j + sum[1] / many) * cell, lo[2] + (k + sum[2] / many) * cell]);
  }
  yield;
  const e = cell * 0.4, slope = ([x, y, z]: V3): V3 => {
    const a = shape(x + e, y - e, z - e), b = shape(x - e, y - e, z + e), c = shape(x - e, y + e, z - e), d = shape(x + e, y + e, z + e), n: V3 = [a - b - c + d, c - a - b + d, b - a - c + d], l = long(n);
    return l > 1e-9 ? times(n, 1 / l) : [0, 1, 0];
  };
  const bones = piece.bones.map((k): [number, V3, V3] => {
    const next = body.parent.findIndex((p, c) => p === k && !(body === person && (c === SHOULDER || c === LEG))), from = body.rest[k];
    return [k, from, next >= 0 ? body.rest[next] : plus(from, ENDS_AT.get(body)?.[k] ?? minus(from, body.rest[body.parent[k]]))];
  });
  const sides = piece.mirrored === 'left' ? [-1] : piece.mirrored ? [1, -1] : [1];
  for (let n = 0; n < at.length; n++) {
    const s = shape(...at[n]);
    if (abs(s) < cell) at[n] = minus(at[n], times(slope(at[n]), s));
    const p = at[n], normal = slope(p), color = piece.color(...p).map((c) => Math.round(sqrt(unit(c)) * 255));
    // on the bones that are near, soft over a few centimeters where two meet
    const near = bones.map(([k, a, b]): [number, number] => { const d = minus(b, a); return [long(minus(p, plus(a, times(d, unit(dot(minus(p, a), d) / max(dot(d, d), 1e-9)))))), k]; }).sort((a, b) => a[0] - b[0]).slice(0, 4);
    const strong = near.map((x) => exp((near[0][0] - x[0]) / 0.018)), all = strong.reduce((a, b) => a + b, 0), weights = [0, 1, 2, 3].map((k) => Math.floor(((strong[k] ?? 0) / all) * 255));
    weights[0] += 255 - weights.reduce((a, b) => a + b, 0);
    for (const side of sides) {
      const o = first + n + (side < 0 && piece.mirrored === true ? at.length : 0);
      for (let c = 0; c < 3; c++) {
        out.position[o * 3 + c] = c ? p[c] : p[0] * side;
        out.normal[o * 3 + c] = c ? normal[c] : normal[0] * side;
        out.color[o * 3 + c] = color[c];
      }
      for (let c = 0; c < 4; c++) { const k = near[c]?.[1] ?? 0; out.joints[o * 4 + c] = side < 0 && k >= SHOULDER ? left(k) : k; out.weights[o * 4 + c] = weights[c]; }
    }
    if (n % 150 === 149) yield;
  }
  // the three edges that leave a cell's first corner; round each lie four cells
  const step = (axis: number, by: number): V3 => [axis === 0 ? by : 0, axis === 1 ? by : 0, axis === 2 ? by : 0];
  let done = 0;
  for (const c of cells) {
    if (++done % 2000 === 0) yield;
    for (let axis = 0; axis < 3; axis++) {
      const here = value[index(...c)], there = value[index(...plus(c, step(axis, 1)))];
      if (here < 0 === there < 0) continue;
      const find = (u: number, w: number): number => { const t = plus(plus(c, step((axis + 1) % 3, -u)), step((axis + 2) % 3, -w)); return min(...t) < 0 ? -1 : corner[index(...t)]; };
      const q = [find(0, 0), find(1, 0), find(1, 1), find(0, 1)];
      if (min(...q) < 0) continue;
      const [a, b, d, f] = here < 0 ? q : [q[0], q[3], q[2], q[1]];
      if (piece.mirrored !== 'left') out.index.push(first + a, first + b, first + d, first + a, first + d, first + f);
      if (piece.mirrored) { const o = piece.mirrored === true ? first + at.length : first; out.index.push(o + a, o + d, o + b, o + a, o + f, o + d); }
    }
  }
  yield;
}
/** Where the last bones end, from their beginning. */
const ENDS_AT = new Map<Body, Record<number, V3>>([[person, { [HEAD]: [0, 0.12, 0], [TOE]: [0, 0, 0.06], [left(TOE)]: [0, 0, 0.06] }], [animal, { 5: [0, -0.04, 0.26], 6: [0, -0.3, -0.14] }]]);

const ONE: V3 = [1, 1, 1], mixed = (a: V3, b: V3, t: number): V3 => between(a, b, unit(t)), by = (a: V3, b: V3): V3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
/** 1 inside of a shape, 0 outside, soft over k meters. */
const inside = (k: number, s: Shape, x: number, y: number, z: number): number => unit(0.5 - s(x, y, z) / k);
const plain = (color: V3): Paint => () => color;

function* personPieces(grip: number): Generator<Piece> {
  const r = person.rest, arm = r[ARM], elbow = r[FOREARM], wrist = r[WRIST], hip = r[LEG], knee = r[SHIN], foot = r[FOOT], toe = r[TOE], [d, palm] = armAxes(1), down = (p: V3, z: number): V3 => [p[0], p[1], p[2] - z];
  const skin: V3 = [0.48, 0.335, 0.245], hair: V3 = [0.066, 0.045, 0.032], cloth: V3 = [0.19, 0.208, 0.232], leather: V3 = [0.105, 0.072, 0.048];
  const skull = join(0.045, egg([0, 1.7, 0.006], [0.074, 0.098, 0.094]), egg([0, 1.64, 0.038], [0.053, 0.06, 0.058]), egg([0, 1.602, 0.078], [0.021, 0.015, 0.018]), both(egg([0.045, 1.668, 0.056], [0.02, 0.016, 0.024])));
  const brow = join(0.022, skull, both(stick([0.013, 1.713, 0.092], [0.046, 1.713, 0.074], 0.0085, 0.0065))), sockets = without(0.018, brow, both(egg([0.031, 1.695, 0.106], [0.02, 0.0105, 0.021])));
  const nose = join(0.01, stick([0, 1.7, 0.091], [0, 1.662, 0.111], 0.0068, 0.0092), both(egg([0.0085, 1.657, 0.103], [0.007, 0.0062, 0.0085])));
  const head = join(0.03, join(0.005, join(0.012, sockets, nose), both(egg([0.077, 1.672, 0], [0.0095, 0.029, 0.018]))), stick([0, 1.46, -0.018], [0, 1.615, -0.004], 0.056, 0.05));
  // brows, the line of the closed lids, lips, a little blood in cheeks and ears
  const marks: [Shape, V3, number][] = [
    [both(stick([0.014, 1.7165, 0.096], [0.046, 1.7195, 0.078], 0.0036, 0.0026)), [0.24, 0.19, 0.16], 0.008], [both(stick([0.018, 1.687, 0.092], [0.045, 1.688, 0.087], 0.0018, 0.0014)), [0.3, 0.24, 0.22], 0.007],
    [egg([0, 1.6275, 0.095], [0.0235, 0.0105, 0.012]), [0.74, 0.5, 0.48], 0.007], [both(egg([0.046, 1.662, 0.07], [0.022, 0.016, 0.03])), [0.97, 0.84, 0.8], 0.03], [both(egg([0.082, 1.672, 0], [0.012, 0.034, 0.024])), [0.98, 0.84, 0.78], 0.012],
  ];
  yield { shape: head, lo: [-0.1, 1.45, -0.12], hi: [0.1, 1.82, 0.14], cell: 0.0062, bones: [NECK, HEAD], color: (x, y, z) => marks.reduce((c, [m, to, k]) => by(c, mixed(ONE, to, inside(k, m, x, y, z))), skin) };
  const full = join(0.03, egg([0, 1.717, -0.006], [0.0805, 0.096, 0.1]), egg([0, 1.665, -0.05], [0.066, 0.083, 0.054]));
  // an oval for the face, and an edge from the temples down to the neck
  yield { shape: above(0.008, without(0.01, full, egg([0, 1.65, 0.092], [0.074, 0.089, 0.082])), [0, 1.655, 0], [0, 0.75, -0.66]), lo: [-0.11, 1.55, -0.14], hi: [0.11, 1.84, 0.12], cell: 0.0072, bones: [HEAD],
    // combed back from the forehead
    color: (x, y, z) => times(hair, 1 + 0.35 * sin(x * 330 + 5 * sin(z * 24 + y * 9))) };
  const torso = join(0.075,
    egg([0, 1.315, -0.004], [0.158, 0.19, 0.112]), stick([-0.125, 1.425, -0.014], [0.125, 1.425, -0.014], 0.062, 0.062), egg([0, 1.1, 0], [0.128, 0.17, 0.094]), egg([0, 0.975, -0.006], [0.152, 0.115, 0.108]),
    both(egg([0.066, 1.355, 0.062], [0.078, 0.062, 0.044])), both(egg([0.08, 1.4, -0.07], [0.085, 0.1, 0.045])), stick([0, 1.475, -0.018], [0, 1.515, -0.012], 0.078, 0.069));
  const upper = between(arm, elbow, 0.45), lower = between(elbow, wrist, 0.35), calf = down(between(knee, foot, 0.32), 0.012), thigh = between(hip, knee, 0.5);
  const sleeve = join(0.045, egg(plus(arm, [0.006, -0.004, 0]), [0.062, 0.066, 0.062]), stick(arm, upper, 0.055, 0.053), stick(upper, elbow, 0.053, 0.042), stick(elbow, lower, 0.043, 0.046), stick(lower, between(elbow, wrist, 0.93), 0.046, 0.034));
  const leg = join(0.05, stick(hip, thigh, 0.088, 0.074), stick(thigh, knee, 0.074, 0.056), stick(knee, calf, 0.056, 0.06), stick(calf, foot, 0.06, 0.042));
  // the tunic hangs from the belt
  const skirt: Shape = (x, y, z) => {
    const t = unit((0.985 - y) / 0.3), a = Math.atan2(x, z), wide = 0.16 + 0.052 * t + 0.0045 * t * sin(a * 9);
    return within(0.022, max((hypot(x, z * 1.28) - wide) * 0.8, y - 1), 0.69 + 0.012 * cos(a * 2) - y);
  };
  const suit = join(0.012, join(0.03, join(0.06, torso, both(sleeve)), both(leg)), both(stick(between(elbow, wrist, 0.86), between(elbow, wrist, 0.97), 0.0385, 0.0395)), skirt), fore = minus(wrist, elbow);
  // dark cloth for the legs, a hem, cuffs and a collar
  const clothes: Paint = (px, y, z) => {
    const x = abs(px), round = hypot(x, z * 1.28), along = dot(minus([x, y, z], elbow), fore) / dot(fore, fore), trim = max(y - 1.503, x > 0.35 ? (along - 0.855) * 0.25 : 0, min(0.722 - y, round - 0.186)), legs = max(min(0.7 - y, 0.186 - round), 0.45 - y);
    return by(cloth, mixed(mixed(ONE, [0.5, 0.47, 0.46], legs / 0.014), [0.42, 0.4, 0.44], trim / 0.014 + 0.5));
  };
  const sides = (list: number[]): number[] => list.flatMap((k) => (k < SHOULDER ? [k] : [k, left(k)]));
  yield { shape: suit, color: clothes, lo: [-0.6, 0.1, -0.24], hi: [0.6, 1.62, 0.24], cell: 0.0165, bones: sides([HIPS, SPINE, CHEST, NECK, SHOULDER, ARM, FOREARM, LEG, SHIN]) };
  const belt = join(0.004, (x, y, z) => within(0.012, (hypot(x, (z + 0.002) * 1.3) - 0.168) * 0.8, abs(y - 1.005) - 0.024), brick([0, 1.005, 0.129], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0.02, 0.018, 0.003], 0.004));
  yield { shape: belt, color: (x, _, z) => times(leather, abs(x) < 0.026 && z > 0.12 ? 1 : 0.62), lo: [-0.2, 0.96, -0.16], hi: [0.2, 1.05, 0.16], cell: 0.0105, bones: [HIPS, SPINE] };
  // to the thumb, along the fingers, out of the palm
  const at = (x: number, y: number, z: number): V3 => plus(plus(plus(wrist, [0, 0, x]), times(d, y)), times(palm, z));
  const fingers = [0.066, 0.075, 0.07, 0.054].map((l, k) => { const x = 0.0285 - 0.0187 * k, b = at(x * 1.1, 0.086 + l * 0.52, 0.008); return join(0.004, stick(at(x, 0.086, 0.001), b, 0.0092, 0.0082), stick(b, at(x * 1.12, 0.086 + l * 0.93, 0.024), 0.0082, 0.0068)); });
  const thumb = join(0.008, stick(at(0.022, 0.018, 0.004), at(0.05, 0.05, 0.014), 0.014, 0.0105), stick(at(0.05, 0.05, 0.014), at(0.06, 0.082, 0.022), 0.0102, 0.008));
  // The handle runs through y 0.075, z 0.03 in these axes. Curl the four fingers past it and bring the thumb round the other side.
  const curled = fingers.map((_, k) => {
    const x = 0.0285 - 0.0187 * k, a = at(x, 0.076, 0.001), b = at(x, 0.103, 0.018), c = at(x, 0.098, 0.047), e = at(x, 0.072, 0.058);
    return join(0.003, stick(a, b, 0.011, 0.01), stick(b, c, 0.01, 0.009), stick(c, e, 0.009, 0.008));
  });
  const bent = join(0.007, stick(at(0.026, 0.019, 0.004), at(0.043, 0.048, 0.044), 0.016, 0.012), stick(at(0.043, 0.048, 0.044), at(0.016, 0.076, 0.067), 0.012, 0.009));
  function hand(closed: boolean, mirrored?: Piece['mirrored']): Piece {
    const base = brick(at(0, closed ? 0.043 : 0.05, 0), [[0, 0, 1], d, palm], [0.026, closed ? 0.032 : 0.034, 0.003], 0.0125);
    const shape = join(closed ? 0.007 : 0.009, base, stick(at(0, -0.055, 0), at(0, 0.022, 0), 0.025, 0.024), ...(closed ? curled : fingers), closed ? bent : thumb);
    return { shape, color: plain(skin), lo: [0.45, 0.8, -0.09], hi: [0.72, 1.08, 0.09], cell: closed ? 0.0036 : 0.0064, bones: [FOREARM, WRIST], mirrored };
  }
  if (!grip || grip === 3) yield hand(!!grip, true);
  else {
    yield hand(grip === 1);
    yield hand(grip === 2, 'left');
  }
  const shaft = join(0.02, stick(down(between(knee, foot, 0.4), 0.012), plus(foot, [0, 0.02, 0]), 0.07, 0.05), stick(down(between(knee, foot, 0.36), 0.012), down(between(knee, foot, 0.42), 0.012), 0.074, 0.074));
  const shoe = join(0.045, shaft, egg(plus(foot, [0, -0.045, -0.022]), [0.042, 0.05, 0.052]), stick(plus(foot, [0.002, -0.032, 0.03]), plus(toe, [0.002, 0.024, 0.03]), 0.046, 0.037), egg(plus(toe, [0.002, 0.012, 0.045]), [0.045, 0.036, 0.062]));
  yield { shape: above(0.01, shoe, [0, 0, 0], [0, 1, 0]), color: (_, y) => times(leather, y < 0.016 ? 0.45 : 1), lo: [0, -0.02, -0.14], hi: [0.22, 0.42, 0.24], cell: 0.013, bones: [SHIN, FOOT, TOE], mirrored: true };
}
function* animalPieces(): Generator<Piece> {
  const fur: V3 = [0.345, 0.255, 0.18], limb = (p: V3[], r: number[]): Shape => join(0.03, stick(p[0], p[1], r[0], r[1]), stick(p[1], p[2], r[1] * 0.85, r[2]), stick(p[2], p[3], r[2], r[3]));
  const trunk = join(0.1, egg([0, 0.79, 0.27], [0.145, 0.195, 0.235]), egg([0, 0.82, -0.06], [0.128, 0.15, 0.32]), egg([0, 0.8, -0.38], [0.13, 0.165, 0.18]), both(egg([0.07, 0.74, 0.3], [0.07, 0.15, 0.11])), both(egg([0.075, 0.72, -0.38], [0.07, 0.165, 0.13])));
  const neck = join(0.06, stick([0, 0.88, 0.38], [0, 1.17, 0.62], 0.118, 0.07), stick([0, 0.8, 0.42], [0, 1.08, 0.6], 0.085, 0.052));
  const head = join(0.03, egg([0, 1.195, 0.69], [0.066, 0.072, 0.098]), stick([0, 1.175, 0.75], [0, 1.128, 0.9], 0.046, 0.03), stick([0, 1.145, 0.74], [0, 1.11, 0.86], 0.032, 0.02));
  const ears = both(join(0.012, stick([0.04, 1.25, 0.655], [0.066, 1.325, 0.64], 0.02, 0.019), stick([0.066, 1.325, 0.64], [0.078, 1.385, 0.64], 0.019, 0.006)));
  const tail = join(0.03, stick([0, 0.88, -0.5], [0, 0.72, -0.62], 0.036, 0.042), stick([0, 0.72, -0.62], [0, 0.56, -0.655], 0.042, 0.012));
  const shape = join(0.05, join(0.09, trunk, neck), join(0.015, without(0.014, head, both(egg([0.062, 1.208, 0.745], [0.014, 0.011, 0.016]))), ears), tail, both(limb(FRONT, [0.066, 0.046, 0.03, 0.027])), both(limb(HIND, [0.08, 0.056, 0.031, 0.027])));
  // darker above, light below; eyes, muzzle, the inside of the ears
  const marks: [Shape, V3, number][] = [[both(egg([0.0605, 1.208, 0.742], [0.011, 0.0125, 0.0155])), [0.05, 0.04, 0.04], 0.01], [egg([0, 1.128, 0.925], [0.045, 0.032, 0.036]), [0.22, 0.2, 0.2], 0.03], [both(egg([0.066, 1.33, 0.662], [0.013, 0.048, 0.016])), [0.55, 0.45, 0.42], 0.012]];
  const coat: Paint = (x, y, z) => {
    const over = unit((y - 0.7 - 0.55 * min(max(z - 0.3, 0), 0.45)) / 0.14), legs = mixed(mixed(ONE, [0.64, 0.58, 0.54], over * over * (3 - 2 * over)), [0.52, 0.47, 0.45], (0.52 - y) / 0.25);
    return by(fur, marks.reduce((c, [m, to, k]) => mixed(c, to, inside(k, m, x, y, z)), legs));
  };
  yield { shape, color: coat, lo: [-0.22, 0.03, -0.72], hi: [0.22, 1.42, 0.98], cell: 0.0155, bones: animal.rest.map((_, k) => k).slice(1) };
  const hoof = (at: V3): Shape => above(0.008, join(0.012, stick(plus(at, [0, 0.012, 0]), plus(at, [0, -0.01, 0.012]), 0.03, 0.036), egg(plus(at, [0, -0.028, 0.03]), [0.03, 0.028, 0.045])), [0, 0, 0], [0, 1, 0]);
  yield { shape: both(join(0.001, hoof(FRONT[3]), hoof(HIND[3]))), color: plain([0.05, 0.042, 0.038]), lo: [-0.15, -0.02, -0.52], hi: [0.15, 0.11, 0.4], cell: 0.011, bones: [9, 12, 15, 18] };
}

/** The skin of a figure. It takes a moment, so it is made in slices: go on until it is done. */
export function* skinOf(body: Body, grip = 0): Generator<void, Skin> {
  const out: Growing = { position: [], normal: [], color: [], joints: [], weights: [], index: [] };
  for (const piece of body === person ? personPieces(grip) : animalPieces()) yield* grow(piece, body, out);
  return { position: new Float32Array(out.position), normal: new Float32Array(out.normal), color: new Uint8Array(out.color), joints: new Uint8Array(out.joints), weights: new Uint8Array(out.weights), index: new Uint32Array(out.index) };
}
