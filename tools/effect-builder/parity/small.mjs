// SPDX-License-Identifier: MIT
// The small pictures of the shelf: every effect at its best moment, white, on black, all in one file.
//
//   node small.mjs list <file> [1/3]      what shoot.mjs has to photograph, or a part of it
//   node small.mjs pack <folder>          cuts each photograph to what is to be seen in it and writes small.webp and where each one is
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const assets = resolve(import.meta.dirname, '../../../public/projects/kiln/effect-builder'), file = join(assets, 'library.json');
const library = JSON.parse(readFileSync(file, 'utf8')), [what, where, share] = process.argv.slice(2);
const SIDE = 192, ACROSS = 12, SHOT = 576;
/** Seconds where another moment tells more than the one the importer found. */
const MOMENTS = { 'aura-spark': 2.2, 'blast-dusk': 0.8, 'blast-thunder': 0.16, 'cast-thunder': 0.12, 'ground-bloom': 1.8, 'ground-pool': 0.9, 'ground-tether': 2, 'hit-water': 0.35 };

if (what === 'list') {
  const [part, parts] = (share ?? '1/1').split('/').map(Number);
  const list = library.effects.map((e) => {
    const shot = { name: e.name, steps: [[e.name, { tint: '#ffffff' }]], at: MOMENTS[e.name] ?? e.best, look: { sky: 'black', figure: 'none', ground: false }, width: SHOT, height: SHOT, viewport: [SHOT, SHOT] };
    if (e.where === 'bolt') {
      const d = 2.2 * e.metres + 1.4;
      Object.assign(shot, { steps: [[e.name, { tint: '#ffffff', fly: 8 }]], at: 1, film: { eye: [-0.95 * d, 0.4 * d, 0.35 * d], target: [0, 0, -0.55 * e.metres - 0.3], fov: 40, at: [0, 0, 0], yaw: 0 } });
    }
    if (e.line) shot.film = { eye: [-3.4, 1.6, -0.9], target: [0.2, -0.1, 3.6], fov: 40, at: [0, 0, 0], yaw: 0 };
    return shot;
  });
  writeFileSync(where, JSON.stringify(list.filter((_, i) => i % parts === part - 1)));
} else if (what === 'pack') {
  const { default: sharp } = await import('sharp');
  sharp.concurrency(1);
  const cells = [], names = library.effects.map((e) => e.name);
  for (const [i, name] of names.entries()) {
    const path = join(where, `${name}.png`);
    if (!existsSync(path)) throw new Error(`no photograph of ${name}`);
    const { data, info } = await sharp(path).greyscale().raw().toBuffer({ resolveWithObject: true }), w = info.width, h = info.height;
    // the edges of what is to be seen, without the last hundredth of it
    const across = new Float64Array(w), down = new Float64Array(h);
    let all = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.max(data[(y * w + x) * info.channels] - 10, 0); across[x] += v; down[y] += v; all += v; }
    if (!all) throw new Error(`nothing to be seen of ${name}`);
    const edges = (sums) => { let a = 0, b = sums.length - 1, s = 0; while ((s += sums[a]) < 0.008 * all) a++; s = 0; while ((s += sums[b]) < 0.008 * all) b--; return [a, b + 1]; };
    const [[x0, x1], [y0, y1]] = [edges(across), edges(down)], side = Math.min(Math.round(Math.max(x1 - x0, y1 - y0, 90) * 1.14), w, h);
    const left = Math.min(Math.max(Math.round((x0 + x1 - side) / 2), 0), w - side), top = Math.min(Math.max(Math.round((y0 + y1 - side) / 2), 0), h - side);
    cells.push({ input: await sharp(path).removeAlpha().extract({ left, top, width: side, height: side }).resize(SIDE, SIDE, { kernel: 'lanczos3' }).png().toBuffer(), left: (i % ACROSS) * SIDE, top: Math.floor(i / ACROSS) * SIDE });
  }
  const picture = await sharp({ create: { width: ACROSS * SIDE, height: Math.ceil(names.length / ACROSS) * SIDE, channels: 3, background: '#000' } }).composite(cells).webp({ quality: 78, effort: 6, smartSubsample: true }).toBuffer();
  writeFileSync(join(assets, 'small.webp'), picture);
  library.small = { file: 'small.webp', side: SIDE, across: ACROSS, names };
  writeFileSync(file, JSON.stringify(library).replace(/(\{"name":)/g, '\n$1') + '\n');
  console.log(`${names.length} pictures, ${Math.round(picture.length / 1024)} KB`);
}
