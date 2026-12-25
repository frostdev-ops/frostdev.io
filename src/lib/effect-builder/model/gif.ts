// An animated GIF as its frames, each one whole, the way a browser shows them. Every browser reads GIFs, but not every one hands
// out the frames, so they are read here. Files come from anybody: the size and the number of frames are limited before anything is
// made, and a damaged stream stops where it is.
import type { Raw } from './import-picture.ts';

export interface Gif {
  width: number;
  height: number;
  frames: Raw[];
  /** how long each frame is shown, in hundredths of a second */
  delays: number[];
  /** true: it has more frames than were read */
  cut: boolean;
}

/** All frames of a GIF together take this many points at most, so that a small file cannot fill the memory or take minutes. A frame counts as
    large as it says it is, also when most of it lies outside of the picture. */
const MOST_POINTS = 1 << 26;

export function readGif(file: Uint8Array, most = 4096, mostFrames = 1024): Gif {
  if (file.length < 13 || String.fromCharCode(...file.subarray(0, 4)) !== 'GIF8') throw new Error('gif: no GIF');
  let at = 6;
  const byte = (): number => {
    if (at >= file.length) throw new Error('gif: cut off');
    return file[at++];
  };
  const short = (): number => byte() | (byte() << 8);
  const width = short(), height = short();
  if (!width || !height || width > most || height > most) throw new Error('gif: too large');
  const flags = byte();
  at += 2;
  const table = (size: number): Uint8Array => {
    const colors = file.subarray(at, at + size * 3);
    at += size * 3;
    return colors;
  };
  const global = flags & 0x80 ? table(2 << (flags & 7)) : null;
  /** The blocks of data behind each other, each with its length before it. */
  const blocks = (): Uint8Array => {
    const parts: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const n = at < file.length ? file[at++] : 0;
      if (!n) break;
      const part = file.subarray(at, at + n);
      at += n;
      parts.push(part);
      length += part.length;
    }
    const all = new Uint8Array(length);
    parts.reduce((to, p) => (all.set(p, to), to + p.length), 0);
    return all;
  };

  const screen = new Uint8ClampedArray(width * height * 4);
  const frames: Raw[] = [], delays: number[] = [];
  let spent = 0, delay = 0, disposal = 0, see = -1, cut = false;
  try {
    for (;;) {
      const kind = byte();
      if (kind === 0x3b) break;
      if (kind === 0x21) {
        const label = byte();
        const data = blocks();
        if (label === 0xf9 && data.length >= 4) {
          disposal = (data[0] >> 2) & 7;
          see = data[0] & 1 ? data[3] : -1;
          delay = data[1] | (data[2] << 8);
        }
        continue;
      }
      if (kind !== 0x2c) throw new Error('gif: damaged');
      const left = short(), top = short(), w = short(), h = short(), how = byte();
      const colors = how & 0x80 ? table(2 << (how & 7)) : global;
      const least = byte();
      const data = blocks();
      if (!colors || least < 2 || least > 11 || !w || !h || w > most || h > most) throw new Error('gif: damaged');
      spent += Math.max(w * h, width * height);
      if (frames.length && (frames.length >= mostFrames || spent > MOST_POINTS)) {
        cut = true;
        break;
      }
      const before = disposal === 3 ? screen.slice() : null;
      const points = unpack(data, least, w * h);
      // interlaced pictures come in four passes of rows
      const rows: number[] = [];
      if (how & 0x40) {
        for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = start; y < h; y += step) rows.push(y);
      }
      for (let i = 0; i < points.length; i++) {
        const x = left + (i % w), y = top + (how & 0x40 ? rows[Math.floor(i / w)] : Math.floor(i / w)), n = points[i];
        if (x >= width || y >= height || n === see) continue;
        const to = (y * width + x) * 4;
        screen[to] = colors[n * 3] ?? 0;
        screen[to + 1] = colors[n * 3 + 1] ?? 0;
        screen[to + 2] = colors[n * 3 + 2] ?? 0;
        screen[to + 3] = 255;
      }
      frames.push({ width, height, data: screen.slice() });
      // a delay of 0 or 1 is shown as a tenth of a second by every browser
      delays.push(delay < 2 ? 10 : delay);
      if (disposal === 2) {
        for (let y = top; y < Math.min(height, top + h); y++) screen.fill(0, (y * width + left) * 4, (y * width + Math.min(width, left + w)) * 4);
      } else if (before) screen.set(before);
      delay = 0;
      disposal = 0;
      see = -1;
    }
  } catch (e) {
    // a file that was cut off keeps the frames that are whole
    if (!frames.length) throw e;
  }
  if (!frames.length) throw new Error('gif: no picture in it');
  return { width, height, frames, delays, cut };
}

/** LZW as GIF has it: codes of 3 to 12 bits, lowest bit first. */
function unpack(data: Uint8Array, least: number, length: number): Uint8Array {
  const out = new Uint8Array(length), clear = 1 << least, end = clear + 1;
  const before = new Int32Array(4096), last = new Uint8Array(4096), first = new Uint8Array(4096), long = new Int32Array(4096);
  for (let i = 0; i < clear; i++) {
    before[i] = -1;
    last[i] = first[i] = i;
    long[i] = 1;
  }
  let size = least + 1, next = end + 1, prior = -1, hold = 0, held = 0, read = 0, to = 0;
  while (to < length) {
    while (held < size && read < data.length) {
      hold |= data[read++] << held;
      held += 8;
    }
    if (held < size) break;
    const code = hold & ((1 << size) - 1);
    hold >>>= size;
    held -= size;
    if (code === clear) {
      size = least + 1;
      next = end + 1;
      prior = -1;
      continue;
    }
    if (code === end || code > next || (code === next && prior < 0)) break;
    if (prior >= 0 && next < 4096) {
      before[next] = prior;
      first[next] = first[prior];
      last[next] = first[code === next ? prior : code];
      long[next] = long[prior] + 1;
      next++;
      if (next === 1 << size && size < 12) size++;
    }
    for (let c = code, i = to + long[code] - 1; c >= 0; c = before[c], i--) if (i < length) out[i] = last[c];
    to += long[code];
    prior = code;
  }
  return out;
}
