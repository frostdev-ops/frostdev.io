// The library's own PNG again, from the lossless webp the site keeps of it (a quarter smaller over all): the same pixels, also the colour under what
// is transparent, which a canvas would lose. So the webp is read here and not by the browser. The format is RFC 9649, "WebP Lossless".

class Bits {
  private readonly data: Uint8Array;
  private at: number;
  private hold = 0;
  private held = 0;
  constructor(data: Uint8Array, at: number) {
    this.data = data;
    this.at = at;
  }
  private fill(): void {
    while (this.held <= 24) {
      this.hold |= (this.data[this.at++] ?? 0) << this.held;
      this.held += 8;
    }
  }
  read(n: number): number {
    if (n > 16) return this.read(16) | (this.read(n - 16) << 16);
    if (this.held < n) this.fill();
    const v = this.hold & ((1 << n) - 1);
    this.hold >>>= n;
    this.held -= n;
    return v;
  }
  /** The next 15 bits, and how many of them were used. */
  peek(): number {
    if (this.held < 15) this.fill();
    return this.hold & 0x7fff;
  }
  skip(n: number): void {
    this.hold >>>= n;
    this.held -= n;
  }
}

/** A prefix code as a table over 15 bits would be large, so: 8 bits at once, longer ones step by step. */
class Code {
  private readonly quick = new Int32Array(256).fill(-1);
  private readonly tree: number[] = [0, 0];
  private readonly single: number;
  constructor(lengths: ArrayLike<number>) {
    const used: number[] = [], counts = new Array<number>(16).fill(0), next = new Array<number>(16).fill(0);
    for (let i = 0; i < lengths.length; i++) if (lengths[i]) { used.push(i); counts[lengths[i]]++; }
    this.single = used.length === 1 ? used[0] : used.length ? -1 : 0;
    if (this.single >= 0) return;
    for (let l = 1, code = 0; l < 16; l++) next[l] = code = (code + (l > 1 ? counts[l - 1] : 0)) << 1;
    for (const s of used) {
      const l = lengths[s], code = next[l]++;
      let node = 0, reversed = 0;
      for (let b = l - 1; b >= 0; b--) {
        const bit = (code >> b) & 1, k = node * 2 + bit;
        reversed |= bit << (l - 1 - b);
        if (b === 0) this.tree[k] = ~s;
        else {
          if (!this.tree[k]) {
            this.tree[k] = this.tree.length / 2;
            this.tree.push(0, 0);
          }
          node = this.tree[k];
        }
      }
      if (l <= 8) for (let k = reversed; k < 256; k += 1 << l) this.quick[k] = (l << 16) | s;
    }
  }
  read(bits: Bits): number {
    if (this.single >= 0) return this.single;
    const p = bits.peek(), q = this.quick[p & 255];
    if (q >= 0) {
      bits.skip(q >> 16);
      return q & 0xffff;
    }
    for (let n = 1, node = 0, v = p; n <= 15; n++, v >>= 1) {
      const t = this.tree[node * 2 + (v & 1)];
      if (t < 0) {
        bits.skip(n);
        return ~t;
      }
      node = t;
    }
    throw new Error('webp: a code that does not exist');
  }
}
const LENGTHS_FIRST = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function readCode(bits: Bits, symbols: number): Code {
  const lengths = new Uint8Array(symbols);
  if (bits.read(1)) {
    const two = bits.read(1);
    lengths[bits.read(bits.read(1) ? 8 : 1)] = 1;
    if (two) lengths[bits.read(8)] = 1;
    return new Code(lengths);
  }
  const first = new Uint8Array(19), n = 4 + bits.read(4);
  for (let i = 0; i < n; i++) first[LENGTHS_FIRST[i]] = bits.read(3);
  const code = new Code(first);
  let left = bits.read(1) ? 2 + bits.read(2 + 2 * bits.read(3)) : symbols, before = 8;
  for (let i = 0; i < symbols && left-- > 0; ) {
    const s = code.read(bits);
    if (s < 16) {
      lengths[i++] = s;
      if (s) before = s;
      continue;
    }
    const times = s === 16 ? 3 + bits.read(2) : s === 17 ? 3 + bits.read(3) : 11 + bits.read(7);
    lengths.fill(s === 16 ? before : 0, i, i + times);
    i += times;
  }
  return new Code(lengths);
}

// how far back the 120 short distances go: up and to the left
const NEAR = [
  [0, 1], [1, 0], [1, 1], [-1, 1], [0, 2], [2, 0], [1, 2], [-1, 2], [2, 1], [-2, 1], [2, 2], [-2, 2], [0, 3], [3, 0], [1, 3], [-1, 3], [3, 1], [-3, 1], [2, 3], [-2, 3], [3, 2], [-3, 2], [0, 4], [4, 0],
  [1, 4], [-1, 4], [4, 1], [-4, 1], [3, 3], [-3, 3], [2, 4], [-2, 4], [4, 2], [-4, 2], [0, 5], [3, 4], [-3, 4], [4, 3], [-4, 3], [5, 0], [1, 5], [-1, 5], [5, 1], [-5, 1], [2, 5], [-2, 5], [5, 2], [-5, 2],
  [4, 4], [-4, 4], [3, 5], [-3, 5], [5, 3], [-5, 3], [0, 6], [6, 0], [1, 6], [-1, 6], [6, 1], [-6, 1], [2, 6], [-2, 6], [6, 2], [-6, 2], [4, 5], [-4, 5], [5, 4], [-5, 4], [3, 6], [-3, 6], [6, 3], [-6, 3],
  [0, 7], [7, 0], [1, 7], [-1, 7], [5, 5], [-5, 5], [7, 1], [-7, 1], [4, 6], [-4, 6], [6, 4], [-6, 4], [2, 7], [-2, 7], [7, 2], [-7, 2], [3, 7], [-3, 7], [7, 3], [-7, 3], [5, 6], [-5, 6], [6, 5], [-6, 5],
  [8, 0], [4, 7], [-4, 7], [7, 4], [-7, 4], [8, 1], [8, 2], [6, 6], [-6, 6], [8, 3], [5, 7], [-5, 7], [7, 5], [-7, 5], [8, 4], [6, 7], [-6, 7], [7, 6], [-7, 6], [8, 5], [7, 7], [-7, 7], [8, 6], [8, 7],
];
const far = (s: number, bits: Bits): number => {
  if (s < 4) return s + 1;
  const extra = (s - 2) >> 1;
  return ((2 + (s & 1)) << extra) + bits.read(extra) + 1;
};
const parts = (size: number, bits: number): number => (size + (1 << bits) - 1) >> bits;

/** One picture of the stream: points as 0xAARRGGBB. main: it may say which part uses which codes. */
function readPicture(bits: Bits, width: number, height: number, main: boolean): Int32Array {
  const cacheBits = bits.read(1) ? bits.read(4) : 0, cache = new Int32Array(cacheBits ? 1 << cacheBits : 0);
  let groupBits = 0, groupOf: Int32Array | null = null, groups = 1;
  if (main && bits.read(1)) {
    groupBits = bits.read(3) + 2;
    groupOf = readPicture(bits, parts(width, groupBits), parts(height, groupBits), false).map((p) => (p >> 8) & 0xffff);
    for (const g of groupOf) groups = Math.max(groups, g + 1);
  }
  const codes = Array.from({ length: groups }, () => [256 + 24 + cache.length, 256, 256, 256, 40].map((n) => readCode(bits, n)));
  const out = new Int32Array(width * height), wide = parts(width, groupBits);
  let cached = 0;
  const remember = (to: number): void => {
    if (cacheBits) for (; cached < to; cached++) cache[Math.imul(out[cached], 0x1e35a7bd) >>> (32 - cacheBits)] = out[cached];
  };
  for (let i = 0; i < out.length; ) {
    const [green, red, blue, alpha, distance] = codes[groupOf ? groupOf[(Math.floor(i / width) >> groupBits) * wide + (i % width >> groupBits)] : 0];
    const s = green.read(bits);
    if (s < 256) {
      const r = red.read(bits), b = blue.read(bits);
      out[i++] = (alpha.read(bits) << 24) | (r << 16) | (s << 8) | b;
    } else if (s < 280) {
      const n = far(s - 256, bits), d = far(distance.read(bits), bits), near = d <= 120 ? NEAR[d - 1] : null, back = near ? Math.max(near[0] + near[1] * width, 1) : d - 120;
      for (let k = 0; k < n && i < out.length; k++, i++) out[i] = out[i - back];
    } else {
      remember(i);
      out[i++] = cache[s - 280];
    }
  }
  return out;
}

const mean = (a: number, b: number): number => (((a ^ b) & 0xfefefefe) >>> 1) + (a & b);
const byte = (x: number): number => (x < 0 ? 0 : x > 255 ? 255 : x);
const each = (f: (k: number) => number): number => (f(24) << 24) | (f(16) << 16) | (f(8) << 8) | f(0);
const at = (p: number, k: number): number => (p >>> k) & 255;
function select(l: number, t: number, tl: number): number {
  let d = 0;
  for (let k = 0; k < 32; k += 8) d += Math.abs(at(t, k) - at(tl, k)) - Math.abs(at(l, k) - at(tl, k));
  return d < 0 ? l : t;
}
function guess(mode: number, l: number, t: number, tr: number, tl: number): number {
  switch (mode) {
    case 1: return l;
    case 2: return t;
    case 3: return tr;
    case 4: return tl;
    case 5: return mean(mean(l, tr), t);
    case 6: return mean(l, tl);
    case 7: return mean(l, t);
    case 8: return mean(tl, t);
    case 9: return mean(t, tr);
    case 10: return mean(mean(l, tl), mean(t, tr));
    case 11: return select(l, t, tl);
    case 12: return each((k) => byte(at(l, k) + at(t, k) - at(tl, k)));
    case 13: { const a = mean(l, t); return each((k) => byte(at(a, k) + Math.trunc((at(a, k) - at(tl, k)) / 2))); }
    default: return -16777216;
  }
}
const add = (a: number, b: number): number => ((((a >>> 8) & 0xff00ff) + ((b >>> 8) & 0xff00ff)) & 0xff00ff) << 8 | (((a & 0xff00ff) + (b & 0xff00ff)) & 0xff00ff);
const small = (x: number): number => (x << 24) >> 24;

/** A lossless webp as red, green, blue, alpha. */
export function readWebp(file: Uint8Array): { width: number; height: number; points: Uint8Array<ArrayBuffer> } {
  const words = new DataView(file.buffer, file.byteOffset, file.byteLength), name = (o: number): string => String.fromCharCode(...file.subarray(o, o + 4));
  if (name(0) !== 'RIFF' || name(8) !== 'WEBP') throw new Error('no webp');
  let start = 12;
  while (start < file.length && name(start) !== 'VP8L') start += 8 + words.getUint32(start + 4, true) + (words.getUint32(start + 4, true) & 1);
  if (file[start + 8] !== 0x2f) throw new Error('no lossless webp');
  const bits = new Bits(file, start + 9), width = bits.read(14) + 1, height = bits.read(14) + 1;
  bits.read(4);
  const undo: ((p: Int32Array) => Int32Array)[] = [];
  let wide = width;
  while (bits.read(1)) {
    const kind = bits.read(2), w = wide;
    if (kind === 2) undo.unshift((p) => {
      for (let i = 0; i < p.length; i++) { const g = at(p[i], 8); p[i] = add(p[i], (g << 16) | g); }
      return p;
    });
    else if (kind === 3) {
      const n = bits.read(8) + 1, table = readPicture(bits, n, 1, false), pack = n <= 2 ? 3 : n <= 4 ? 2 : n <= 16 ? 1 : 0, size = 8 >> pack;
      for (let i = 1; i < n; i++) table[i] = add(table[i], table[i - 1]);
      const narrow = (wide = parts(w, pack));
      undo.unshift((p) => {
        const out = new Int32Array(w * height);
        for (let y = 0; y < height; y++) for (let x = 0; x < w; x++) out[y * w + x] = table[(at(p[y * narrow + (x >> pack)], 8) >> ((x & ((1 << pack) - 1)) * size)) & ((1 << size) - 1)] ?? 0;
        return out;
      });
    } else {
      const size = bits.read(3) + 2, across = parts(w, size), said = readPicture(bits, across, parts(height, size), false);
      undo.unshift(kind === 0 ? (p) => {
        for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < w; x++, i++) {
          const from = !y && !x ? -16777216 : !y ? p[i - 1] : !x ? p[i - w] : guess(at(said[(y >> size) * across + (x >> size)], 8) & 15, p[i - 1], p[i - w], p[i - w + 1], p[i - w - 1]);
          p[i] = add(p[i], from);
        }
        return p;
      } : (p) => {
        for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < w; x++, i++) {
          const m = said[(y >> size) * across + (x >> size)], g = small(at(p[i], 8)), r = (at(p[i], 16) + ((small(m & 255) * g) >> 5)) & 255;
          const b = (at(p[i], 0) + ((small(at(m, 8)) * g) >> 5) + ((small(at(m, 16)) * small(r)) >> 5)) & 255;
          p[i] = (p[i] & 0xff00ff00) | (r << 16) | b;
        }
        return p;
      });
    }
  }
  let p = readPicture(bits, wide, height, true);
  for (const f of undo) p = f(p);
  const points = new Uint8Array(width * height * 4);
  for (let i = 0; i < p.length; i++) {
    points[i * 4] = at(p[i], 16);
    points[i * 4 + 1] = at(p[i], 8);
    points[i * 4 + 2] = at(p[i], 0);
    points[i * 4 + 3] = at(p[i], 24);
  }
  return { width, height, points };
}

const CRC = Int32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function chunk(name: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(data.length + 12), view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i);
  out.set(data, 8);
  let c = -1;
  for (let i = 4; i < data.length + 8; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
  view.setInt32(data.length + 8, ~c);
  return out;
}
/** Points as a PNG. Without alpha when none is needed. */
export async function writePng(width: number, height: number, points: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  let bytes = 3;
  for (let i = 3; i < points.length; i += 4) if (points[i] !== 255) { bytes = 4; break; }
  const row = width * bytes, raw = new Uint8Array((row + 1) * height);
  let before = new Uint8Array(row), line = new Uint8Array(row);
  const tries = [0, 1, 2, 3, 4].map(() => new Uint8Array(row));
  for (let y = 0; y < height; y++) {
    if (bytes === 4) line.set(points.subarray(y * row, y * row + row));
    else for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) line[x * 3 + k] = points[(y * width + x) * 4 + k];
    let best = 0, least = Infinity;
    for (let f = 0; f < 5; f++) {
      const t = tries[f];
      let sum = 0;
      for (let i = 0; i < row; i++) {
        const l = i < bytes ? 0 : line[i - bytes], u = before[i], c = i < bytes ? 0 : before[i - bytes], p = l + u - c, a = Math.abs(p - l), b = Math.abs(p - u), d = Math.abs(p - c);
        t[i] = line[i] - (f === 0 ? 0 : f === 1 ? l : f === 2 ? u : f === 3 ? (l + u) >> 1 : a <= b && a <= d ? l : b <= d ? u : c);
        sum += t[i] < 128 ? t[i] : 256 - t[i];
      }
      if (sum < least) [least, best] = [sum, f];
    }
    raw[y * (row + 1)] = best;
    raw.set(tries[best], y * (row + 1) + 1);
    [before, line] = [line, before];
  }
  const packed = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const head = new Uint8Array(13), view = new DataView(head.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  head.set([8, bytes === 4 ? 6 : 2], 8);
  const all = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), chunk('IDAT', packed), chunk('IEND', new Uint8Array(0))], out = new Uint8Array(all.reduce((n, a) => n + a.length, 0));
  let to = 0;
  for (const a of all) {
    out.set(a, to);
    to += a.length;
  }
  return out;
}
/** What lies at Library.files["vfx/..."].original, as the PNG of that name. */
export async function pngOf(webp: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const { width, height, points } = readWebp(webp);
  return writePng(width, height, points);
}
