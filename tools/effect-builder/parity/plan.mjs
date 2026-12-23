// What reference.py is to play: every effect of the library at four moments, turned, shifted and scaled, and some with other words.
//
//   node plan.mjs <plan.json>
import { writeFileSync } from 'node:fs';
import { effectNumbers } from '../../../src/lib/effect-builder/engine/numbers.ts';
import { Play } from '../../../src/lib/effect-builder/engine/sim.ts';
import { hooksOf, library } from './compare.mjs';

const POSE = { position: [2, 1, -3], rotation: [0, 0.25881904510252074, 0, 0.9659258262890683], scale: 1.25, camera: [0.0868, 0.1961, 0.0174, 0.9766] };
const WORDS = [{ color: [255, 122, 46, 255], size: 1.5 }, { speed: 0.5 }, { speed: 2, count: 1.5 }, { color: [90, 160, 255, 128], brightness: 0.4, count: 0.5 }];
const runs = [];
for (const [i, e] of library.effects.entries()) {
  const numbers = effectNumbers(e.block), play = new Play(numbers, await hooksOf(numbers), numbers.layers.map((_, k) => k + 1)), counts = [];
  // four moments of what there is to see: soon after its start, twice while it is full, and toward its end. The interpreter takes 4 ms for a
  // sprite and tick, so nothing is played for longer than about a second.
  for (let t = 0; t < 70; t++) { play.tick(); counts.push(play.sprites); }
  const cost = (ticks) => counts.slice(0, ticks).reduce((a, b) => a + b, 0);
  let last = Math.min(66, Math.ceil((e.seconds || 9) * 54));
  while (last > 16 && cost(last) > 9000) last--;
  const ticks = [2, Math.round(last * 0.3), Math.round(last * 0.65), last];
  const run = { name: e.name, effect: e.name, seed: 11 + i, ...POSE, ticks };
  runs.push({ cost: cost(last), run });
  if (i % 6 === 0) {
    const few = Math.min(last, 24);
    runs.push({ cost: cost(few), run: { ...run, name: `${e.name}-words`, words: WORDS[(i / 6) % WORDS.length], ticks: [4, few], stop: i % 12 === 0 ? 14 : undefined } });
  }
}
runs.sort((a, b) => b.cost - a.cost);
writeFileSync(process.argv[2], JSON.stringify(runs.map((r) => r.run)));
console.log(`${runs.length} runs, about ${Math.round((runs.reduce((a, r) => a + r.cost, 0) * 0.004) / 60)} minutes of one core; the longest ${Math.round(runs[0].cost * 0.004)} s (${runs[0].run.name})`);
