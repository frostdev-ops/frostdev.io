// SPDX-License-Identifier: MIT
// How much room an effect takes and when it shows best, from playing it once without a picture. For the importer.
import { DRAWN, Sprites } from '../../../src/lib/effect-builder/engine/sim.ts';
import { KS, DRAW } from '../../../src/lib/effect-builder/engine/numbers.ts';
import { known, lifeOf, partOf } from '../../../src/lib/effect-builder/engine/rules.ts';
import { degrees, turned } from '../../../src/lib/effect-builder/engine/turn.ts';
import { learn, playOf } from '../../../src/lib/effect-builder/engine/score.ts';

const RATE = 60, CELL = 0.05, REACH = 60, CELLS = (2 * REACH) / CELL, LEFT_OUT = 0.012;
const STEP = { id: 'measure', tint: null, size: 1, speed: 1, brightness: 1, count: 1, at: 0, for: null, in: 0, out: 0, up: 0, ahead: 0, side: 0, yaw: 0, pitch: 0, spin: 0, along: null, fly: null, arc: 0 };

/** box: metres round its own place, y up, z ahead, without the last bit of what flies far. best: seconds after its start.
    What flies has no box: its room is its way. */
export async function measure(effect) {
  const part = partOf({ ...STEP, use: effect.name }, { own: {} }, known({ effects: [effect] }));
  await learn(part.layers.map((i) => part.numbers.layers[i]));
  const play = playOf(part), sprites = new Sprites(), last = Math.ceil((part.loops ? Math.min(2 * lifeOf(part) + 1, 6) : effect.seconds) * RATE);
  const flags = part.layers.map((i) => part.numbers.layers[i].sprite.u32[KS.drawFlags]);
  const moving = effect.where === 'bolt', sums = [0, 1, 2].map(() => new Float64Array(CELLS)), strength = [];
  const turn = degrees(0, part.pitch), camera = [0, 0, 0, 1];
  let all = 0;
  for (let t = 0; t < last; t++) {
    const at = moving ? [0, 0, (10 * t) / RATE] : [0, 0, 0];
    if (t === 0 || moving) play.place({ position: at, rotation: turn, scale: 1 });
    play.tick(1 / RATE);
    sprites.count = 0;
    play.draw(sprites, camera);
    let now = 0;
    for (let i = 0; i < sprites.count; i++) {
      const k = i * DRAWN, D = sprites.data, wide = Math.max(D[k + 7], D[k + 8]), light = Math.max(D[k + 9], D[k + 10], D[k + 11]);
      // seen: how much of what lies behind it covers, or how much light it adds
      const seen = Math.min(D[k + 12] * (flags[sprites.layer[i]] & DRAW.additive ? Math.min(light, 1.5) : 1), 1.5), w = seen * Math.min(D[k + 7] * D[k + 8], 9);
      if (!(w > 0)) continue;
      now += w;
      if (moving) continue;
      all += w;
      const q = D.subarray(k + 3, k + 7), x = turned(q, [D[k + 7], 0, 0]), y = turned(q, part.numbers.layers[part.layers[sprites.layer[i]]].flat ? [0, 0, D[k + 8]] : [0, D[k + 8], 0]);
      const half = [0, 1, 2].map((a) => 0.42 * Math.max(Math.abs(x[a]), Math.abs(y[a])));
      // what faces the camera is as deep as it is wide
      if (half[2] < 0.05 * wide) half[2] = 0.42 * Math.min(D[k + 7], D[k + 8]);
      for (let a = 0; a < 3; a++) for (const s of [-half[a], half[a]]) sums[a][Math.min(Math.max(Math.floor((D[k + a] + s + REACH) / CELL), 0), CELLS - 1)] += w / 2;
    }
    strength.push(now);
  }
  if (!strength.some((x) => x > 0)) return {};
  // over a tenth of a second: a single flash is no picture of an effect
  const smooth = strength.map((_, i) => { let s = 0; for (let d = -3; d <= 3; d++) s += strength[Math.min(Math.max(i + d, 0), strength.length - 1)]; return s; });
  const from = part.loops ? Math.floor(strength.length / 2) : 0, top = Math.max(...smooth.slice(from));
  const best = Number(((smooth.findIndex((x, i) => i >= from && x >= 0.97 * top) + 1) / RATE).toFixed(2));
  if (moving) return { best };
  const edge = (cells, up) => {
    let s = 0;
    for (let n = 0; n < CELLS; n++) { const i = up ? CELLS - 1 - n : n; s += cells[i]; if (s > LEFT_OUT * all) return ((up ? i + 1 : i) * CELL) - REACH; }
    return 0;
  };
  const round = (x) => Number(x.toFixed(2));
  return { box: [sums.map((c) => round(edge(c, false))), sums.map((c) => round(edge(c, true)))], best };
}
