// Reading a PNG to its points exactly, also the color under what is see-through, which a canvas loses. Written here rather than by
// the browser for that and so that it runs in node. Files come from anybody: the size is checked before anything is unpacked.
import { unzlibSync } from 'fflate';
import type { Raw } from './import-picture.ts';

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
const DEPTHS: Record<number, readonly number[]> = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] };
// Adam7: where each pass starts and how far it steps
const PASSES = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] as const;

const u32 = (b: Uint8Array, at: number): number => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;

/** Width and height from the header, without reading further. null: it is no PNG. */
export function pngSize(file: Uint8Array): { width: number; height: number } | null {
  if (file.length < 33 || SIGNATURE.some((v, i) => file[i] !== v) || u32(file, 8) !== 13 || u32(file, 12) !== 0x49484452) return null;
  const width = u32(file, 16), height = u32(file, 20);
  return width && height ? { width, height } : null;
}

/** The points of a PNG, straight alpha. Throws when it is damaged or has a side over `most`. */
export function readPng(file: Uint8Array, most = 4096): Raw {
  const size = pngSize(file);
  if (!size) throw new Error('png: no PNG');
  const { width, height } = size;
  if (width > most || height > most) throw new Error('png: too large');
  const depth = file[24], type = file[25], interlaced = file[28];
  if (!DEPTHS[type]?.includes(depth) || file[26] !== 0 || file[27] !== 0 || interlaced > 1) throw new Error('png: a kind that does not exist');

  const parts: Uint8Array[] = [];
  let palette: Uint8Array | null = null, clear: Uint8Array | null = null, packed = 0;
  for (let at = 8; at + 8 <= file.length; ) {
    const length = u32(file, at), name = u32(file, at + 4), from = at + 8;
    if (length > file.length - from) throw new Error('png: cut off');
    const data = file.subarray(from, from + length);
    if (name === 0x49444154) {
      parts.push(data);
      packed += length;
    } else if (name === 0x504c5445) palette = data;
    else if (name === 0x74524e53) clear = data;
    else if (name === 0x49454e44) break;
    at = from + length + 4;
  }
  if (!parts.length || (type === 3 && !palette)) throw new Error('png: a part is missing');

  const channels = CHANNELS[type], bits = channels * depth, bytes = Math.max(1, bits >> 3);
  const passes = interlaced ? PASSES : ([[0, 0, 1, 1]] as const);
  const sizes = passes.map(([x, y, dx, dy]) => [Math.ceil((width - x) / dx), Math.ceil((height - y) / dy)] as const);
  const expected = sizes.reduce((n, [w, h]) => n + (w > 0 && h > 0 ? (((w * bits + 7) >> 3) + 1) * h : 0), 0);
  const stream = new Uint8Array(packed);
  parts.reduce((at, part) => (stream.set(part, at), at + part.length), 0);
  // a fixed buffer, so that a stream that unpacks to more than the header says is cut off and costs nothing
  const raw = unzlibSync(stream, { out: new Uint8Array(expected) });
  if (raw.length < expected) throw new Error('png: cut off');

  const out = new Uint8ClampedArray(width * height * 4);
  // a sample as 8 bits
  const scale = depth === 16 ? 1 : 255 / ((1 << depth) - 1);
  const keyed = clear && type !== 3 && clear.length >= (type === 2 ? 6 : 2) ? Array.from({ length: type === 2 ? 3 : 1 }, (_, i) => (clear![i * 2] << 8) | clear![i * 2 + 1]) : null;
  let read = 0;
  for (let p = 0; p < passes.length; p++) {
    const [x0, y0, dx, dy] = passes[p], [w, h] = sizes[p];
    if (w <= 0 || h <= 0) continue;
    const row = (w * bits + 7) >> 3;
    let above = new Uint8Array(row), line = new Uint8Array(row);
    for (let y = 0; y < h; y++) {
      const filter = raw[read++];
      for (let i = 0; i < row; i++) {
        const left = i >= bytes ? line[i - bytes] : 0, up = above[i], corner = i >= bytes ? above[i - bytes] : 0;
        let from = 0;
        if (filter === 1) from = left;
        else if (filter === 2) from = up;
        else if (filter === 3) from = (left + up) >> 1;
        else if (filter === 4) {
          const guess = left + up - corner, a = Math.abs(guess - left), b = Math.abs(guess - up), c = Math.abs(guess - corner);
          from = a <= b && a <= c ? left : b <= c ? up : corner;
        } else if (filter !== 0) throw new Error('png: a filter that does not exist');
        line[i] = raw[read + i] + from;
      }
      read += row;
      const sample = (i: number): number =>
        depth === 8 ? line[i] : depth === 16 ? (line[i * 2] << 8) | line[i * 2 + 1] : (line[(i * depth) >> 3] >> (8 - depth - ((i * depth) & 7))) & ((1 << depth) - 1);
      const eight = (v: number): number => (depth === 16 ? Math.round(v / 257) : v * scale);
      for (let x = 0; x < w; x++) {
        const to = ((y0 + y * dy) * width + x0 + x * dx) * 4;
        if (type === 3) {
          const n = sample(x);
          out[to] = palette![n * 3] ?? 0;
          out[to + 1] = palette![n * 3 + 1] ?? 0;
          out[to + 2] = palette![n * 3 + 2] ?? 0;
          out[to + 3] = clear?.[n] ?? 255;
          continue;
        }
        const colors = type === 2 || type === 6 ? 3 : 1;
        const r = sample(x * channels), g = colors === 3 ? sample(x * channels + 1) : r, b = colors === 3 ? sample(x * channels + 2) : r;
        out[to] = eight(r);
        out[to + 1] = eight(g);
        out[to + 2] = eight(b);
        out[to + 3] =
          type === 4 || type === 6 ? eight(sample(x * channels + channels - 1)) : keyed && r === keyed[0] && (colors === 1 || (g === keyed[1] && b === keyed[2])) ? 0 : 255;
      }
      [above, line] = [line, above];
    }
  }
  return { width, height, data: out };
}
