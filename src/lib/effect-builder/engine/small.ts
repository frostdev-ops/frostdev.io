// Small pictures of the library's effects for a shelf. They were taken beforehand, all in one file and all white (tools/effect-builder/parity/small.mjs):
// drawing them here would load nearly every picture of the library before anybody has picked an effect.
import type { Library, StageOptions, Thumbnail } from '../types.ts';
import { toLinear } from './numbers.ts';
import { FIRE } from './rules.ts';

/** What the stage's tone curve makes of light, and the light that made a point of the screen (FINAL_FS in glsl.ts). */
const curve = (x: number): number => Math.min(Math.max((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0), 1);
const light = (y: number): number => { const a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y; return (Math.sqrt(b * b + 0.56 * a * y) - b) / (2 * a); };
const toScreen = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const dyes = new Map<string, Uint8ClampedArray[]>();
/** What becomes of each brightness of red, green and blue under a tint. */
export function dye(tint: string): Uint8ClampedArray[] {
  let d = dyes.get(tint);
  if (!d) {
    if (dyes.size > 60) dyes.clear();
    d = [1, 3, 5].map((i) => {
      const k = toLinear(parseInt(tint.slice(i, i + 2), 16));
      return Uint8ClampedArray.from({ length: 256 }, (_, v) => Math.round(255 * toScreen(curve(k * light(toLinear(v))))));
    });
    dyes.set(tint, d);
  }
  return d;
}

export function thumbnails(library: Library, options: Pick<StageOptions, 'assets'>): Thumbnail {
  const { small } = library, names = new Map(small?.names.map((n, i) => [n, i])), fire = new Set(library.effects.filter((e) => e.fire).map((e) => e.name));
  let sheet: Promise<HTMLImageElement> | null = null;
  const load = (): Promise<HTMLImageElement> => (sheet ??= (async () => {
    const image = new Image();
    image.decoding = 'async';
    image.src = `${options.assets.replace(/\/$/, '')}/${small!.file}`;
    await image.decode();
    return image;
  })().catch((e: unknown) => { sheet = null; throw e; }));
  return async (effect, { size = 160, tint = null } = {}) => {
    const at = names.get(effect);
    if (!small || at === undefined) throw new Error(`no small picture of ${effect}`);
    const image = await load(), paper = document.createElement('canvas'), pen = paper.getContext('2d', { willReadFrequently: true })!;
    paper.width = paper.height = size;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(image, (at % small.across) * small.side, Math.floor(at / small.across) * small.side, small.side, small.side, 0, 0, size, size);
    const wanted = tint ?? (fire.has(effect) ? FIRE : null);
    if (wanted && wanted.toLowerCase() !== '#ffffff') {
      const points = pen.getImageData(0, 0, size, size), d = points.data, [r, g, b] = dye(wanted);
      for (let i = 0; i < d.length; i += 4) [d[i], d[i + 1], d[i + 2]] = [r[d[i]], g[d[i + 1]], b[d[i + 2]]];
      pen.putImageData(points, 0, 0);
    }
    const blob = await new Promise<Blob | null>((done) => paper.toBlob(done, 'image/png'));
    if (!blob) throw new Error('no picture');
    return URL.createObjectURL(blob);
  };
}
