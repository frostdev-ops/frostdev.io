// A second, rigid skin for what the plain person holds and wears. Build it once, in the same frame as the effect.
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, OctahedronGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { Actor, Socket } from '../types.ts';
import { plainItem, WEAPONS, type Item } from '../model/gear.ts';
import { mount, person } from './figure.ts';
import type { Skin } from './skin.ts';
import { plus, turned, type V3 } from './turn.ts';

const steel = [161, 190, 209], rim = [230, 199, 130], dark = [70, 91, 115], leather = [112, 69, 47], trim = [109, 156, 172];
type Paint = (g: BufferGeometry, color: number[], x?: number, y?: number, z?: number) => void;

/** Glimmer's 3.2 m canopy. The cloth sags between the ribs, with a stripe across both wings. */
function glider(paint: Paint): void {
  const cloth: number[][] = [[], [], []];
  const rod = (a: V3, b: V3, radius: number) => {
    const dir = new Vector3(...b).sub(new Vector3(...a));
    const g = new CylinderGeometry(radius, radius, dir.length(), 8);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
    paint(g, leather, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  for (const side of [-1, 1]) {
    const point = (u: number, t: number): V3 => {
      const fold = Math.abs(Math.sin(u * 6 * Math.PI));
      return [side * 1.6 * u, 0.07 - 0.21 * u * u - 0.055 * fold * t + 0.06 * Math.sin(t * Math.PI),
        0.61 - 0.92 * u - (1.35 - 1.06 * u - 0.08 * fold) * t];
    };
    for (let k = 0; k < 24; k++) {
      const u = k / 24, v = (k + 1) / 24;
      for (const [lo, hi, color] of [[0, 0.045, 2], [0.045, 0.64, 0], [0.64, 0.72, 1], [0.72, 0.92, 0], [0.92, 1, 2]]) {
        const a = point(u, lo), b = point(v, lo), c = point(v, hi), d = point(u, hi);
        const faces = cloth[color === 0 && k % 12 < 4 ? 1 : color];
        faces.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
      }
    }
    const hand: V3 = [0.44 * side, -0.26, 0.32];
    rod(point(0.58, 0.18), hand, 0.013);
    rod(point(0.35, 0.89), hand, 0.011);
    rod(hand, [0, -0.26, 0.32], 0.018);
    rod(point(0.37, 0.7), [0.1 * side, -0.73, 0], 0.009);
  }
  cloth.forEach((vertices, i) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    paint(g, [[70, 135, 149], [227, 207, 159], [206, 135, 67]][i]);
  });
}

function model(item: Exclude<Item, 'daggers'>, socket: Socket, paint: Paint): void {
  const half = Math.PI / 2, side = socket.startsWith('left') ? -1 : 1;
  const rod = (r: number, length: number) => new CylinderGeometry(r, r, length, 12);
  const egg = (x: number, y: number, z: number) => new SphereGeometry(1, 24, 14).scale(x, y, z);
  const ring = (r: number, wide = 0.009) => new TorusGeometry(r, wide, 8, 36);
  if (item === 'glider') glider(paint);
  else if (item === 'shield') {
    // The face is on the outside of the left arm, toward -X.
    paint(rod(0.315, 0.045).rotateZ(half), dark, -0.068);
    for (const r of [0.31, 0.26, 0.1]) paint(ring(r).rotateY(half), rim, -0.093);
    paint(egg(0.05, 0.09, 0.09), steel, -0.097);
    for (let i = 0; i < 8; i++) paint(new OctahedronGeometry().scale(0.014, 0.076, 0.026).translate(-0.095, 0.18, 0).rotateX(i * Math.PI / 4), trim);
  } else if (item === 'helmet') {
    paint(new SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, 1.54).scale(0.117, 0.137, 0.137), dark, 0, 0.007, -0.012);
    paint(ring(0.116).rotateX(half).scale(1, 1, 1.17), rim, 0, 0.013, -0.012);
    for (const s of [-1, 1]) paint(egg(0.024, 0.082, 0.066), steel, s * 0.089, -0.032, -0.006);
    paint(new OctahedronGeometry().scale(0.018, 0.063, 0.014), rim, 0, 0.018, 0.124);
  } else if (item === 'chest') {
    paint(egg(0.211, 0.23, 0.158), dark, 0, 0, -0.022);
    for (const s of [-1, 1]) {
      paint(egg(0.095, 0.07, 0.111), steel, s * 0.184, 0.143, -0.037);
      paint(new BoxGeometry(0.022, 0.21, 0.025).rotateZ(s * -0.7), rim, s * 0.075, 0.011, 0.105);
    }
    paint(ring(0.145, 0.015).rotateX(half).scale(1.13, 1, 0.83), rim, 0, -0.136, -0.018);
  } else if (item === 'gloves') {
    paint(egg(0.069, 0.092, 0.067).rotateZ(side * 0.7), dark, side * 0.01, 0.013);
    paint(rod(0.061, 0.037).rotateZ(side * 0.7), rim, -side * 0.026, 0.07);
  } else if (item === 'legs') {
    paint(egg(0.088, 0.11, 0.09), dark);
    paint(new OctahedronGeometry().scale(0.07, 0.093, 0.039), rim, 0, 0, 0.066);
  } else if (item === 'boots') {
    paint(egg(0.077, 0.066, 0.149), dark, 0, -0.017, 0.065);
    paint(rod(0.073, 0.128), leather, 0, 0.041);
    paint(rod(0.078, 0.026), rim, 0, 0.102);
    paint(egg(0.072, 0.052, 0.078), steel, 0, -0.026, 0.145);
  } else if (item === 'bow') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const f = (i + 0.5) / 12, dz = 0.42 * f / 12;
        paint(rod(0.017 - 0.007 * f, Math.hypot(0.0625, dz) + 0.008).rotateX(-s * Math.atan2(dz, 0.0625)), i === 11 ? rim : leather, 0, s * 0.75 * f, -0.21 * f * f);
      }
    }
    paint(rod(0.0025, 1.5), steel, 0, 0, -0.21);
    paint(rod(0.027, 0.17), dark);
  } else if (item === 'staff') {
    paint(rod(0.022, 1.76), leather, 0, 0.14);
    for (const y of [-0.725, 0.12, 0.89, 0.99]) paint(rod(0.03, 0.03), rim, 0, y);
    paint(ring(0.1, 0.017), rim, 0, 1.08);
    paint(new OctahedronGeometry().scale(0.043, 0.086, 0.043), trim, 0, 1.08);
  } else if (item === 'axe' || item === 'heavy') {
    const { tip } = WEAPONS[item], base = item === 'heavy' ? -0.46 : -0.19, y = tip - 0.13;
    paint(rod(0.024, tip - base), leather, 0, (tip + base) / 2);
    paint(new BoxGeometry(0.27, 0.126, 0.055), dark, 0.022, y);
    for (const s of [-1, 1]) paint(new CylinderGeometry(0.15, 0.063, 0.118, 6).scale(1, 1, 0.18).rotateZ(-s * half), steel, s * 0.121, y - 0.01);
    paint(rod(0.042, 0.195), rim, 0, y);
  } else {
    const { width, depth, start, tip } = WEAPONS[item];
    const length = tip - start, hilt = Math.max(0.11, start);
    paint(rod(0.019, hilt + start), leather, 0, (start - hilt) / 2);
    paint(new OctahedronGeometry(0.034), rim, 0, -hilt);
    paint(new BoxGeometry(width * 3.3, 0.024, 0.042), rim, 0, start);
    paint(new OctahedronGeometry(0.043), dark, 0, start);
    // Four facets, a ridge and a point. The edge ends precisely where the slider does.
    const blade = (top: number, bottom: number, l: number) => new CylinderGeometry(top, bottom, l, 4).scale(width / 2, 1, depth / 2);
    paint(blade(0.72, 1, length * 0.84), steel, 0, start + length * 0.42);
    paint(blade(0, 0.72, length * 0.16), steel, 0, tip - length * 0.08);
  }
}

export function itemSkin(holds: Actor['holds']): Skin {
  const position: number[] = [], normal: number[] = [], color: number[] = [], joints: number[] = [], weights: number[] = [], index: number[] = [];
  for (const [socket, id] of holds) {
    const item = plainItem(id);
    if (!item) continue;
    const { joint, at, turn } = mount(socket, item === 'shield' || Object.hasOwn(WEAPONS, item));
    const origin = plus(person.rest[joint], at);
    model(item, socket, (g, tone, x = 0, y = 0, z = 0) => {
      const first = position.length / 3;
      g.translate(x, y, z);
      const v = (name: string, i: number): V3 => {
        const a = g.getAttribute(name);
        return turned(turn, [a.getX(i), a.getY(i), a.getZ(i)]);
      };
      for (let i = 0; i < g.getAttribute('position').count; i++) {
        position.push(...plus(origin, v('position', i)));
        normal.push(...v('normal', i));
        color.push(...tone);
        joints.push(joint, 0, 0, 0);
        weights.push(255, 0, 0, 0);
      }
      if (g.index) for (const n of g.index.array) index.push(first + n);
      else for (let n = first; n < position.length / 3; n++) index.push(n);
      g.dispose();
    });
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal), color: new Uint8Array(color), joints: new Uint8Array(joints), weights: new Uint8Array(weights), index: new Uint32Array(index) };
}
