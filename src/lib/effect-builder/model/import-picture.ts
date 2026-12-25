// Somebody's own pictures, made into what Kiln takes: a PNG with sides that are powers of two, a sheet with a grid that divides it
// evenly, never stretched: Kiln draws every sprite as a square, so the cells are squares too, with room beside what is wide or high.
// Everything here works on raw points, so it runs in node as well; reading files is in read-picture.ts.
import type { OwnPicture } from '../types.ts';
import { writePng } from '../engine/original.ts';
import type { Problem } from './block.ts';
import { readPng } from './png.ts';

/** Straight alpha, 4 bytes a point (red, green, blue, alpha), row by row from the upper left: new ImageData(data, width, height) shows it. */
export interface Raw {
  width: number;
  height: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}
export interface Grid {
  columns: number;
  rows: number;
}
/** What was read from the files, before anything is chosen. */
export interface Source {
  /** of the first file, without its ending */
  name: string;
  /** one for a still picture or a sheet, more for an animated GIF or several files */
  frames: Raw[];
  /** pictures a second, as a GIF says */
  fps?: number;
  /** what could not be taken along, in plain sentences; the made picture's notes have them */
  notes?: string[];
}
/** black: light on black, the black goes see-through (for glows). white: dark on white, the white goes see-through. */
export type Background = 'keep' | 'black' | 'white';
export interface Choices {
  /** the one picture is a sheet of so many cells; null: it is one picture, or the frames are already apart */
  grid: Grid | null;
  background: Background;
  /** cut the empty edge off, the same for every frame, and center what is left */
  trim: boolean;
  /** make it white, with its light and dark kept, so that a layer's color (or a tint) colors it */
  white: boolean;
  blend: 'alpha' | 'additive';
  /** the longest side the finished picture may have: 64 to 2048 */
  size: number;
  /** pad: points stay as they are and see-through room is added. scale: scaled evenly to the nearest power of two. auto: whichever suits how
      large the picture is once it is cut and trimmed */
  fit: 'pad' | 'scale' | 'auto';
  /** pictures a second; null: once over each sprite's life */
  fps: number | null;
}
export interface MadePicture {
  picture: Raw;
  frames?: { columns: number; rows: number; fps?: number };
  blend: 'alpha' | 'additive';
  /** how many frames of the source are in it */
  used: number;
  /** 1: every point as it came */
  scale: number;
  /** what "auto" came to */
  fit: 'pad' | 'scale';
  /** what was changed on the way, in plain sentences */
  notes: Problem[];
}

export const PICTURE_LIMITS = {
  /** a side of a picture that is read */
  read: 4096,
  /** a side of a picture in the project */
  side: 2048,
  frames: 256,
  pictures: 32,
  /** bytes of PNG in one project */
  bytes: 24 << 20,
} as const;

// ---- points -------------------------------------------------------------------------------------------------------------
export const blank = (width: number, height: number): Raw => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });

/** The part of a picture from (x, y) on; what lies outside of it stays see-through. */
function part(from: Raw, x: number, y: number, width: number, height: number): Raw {
  const out = blank(width, height);
  for (let row = Math.max(0, -y); row < Math.min(height, from.height - y); row++) {
    const left = Math.max(0, -x), right = Math.min(width, from.width - x);
    if (right > left) out.data.set(from.data.subarray(((y + row) * from.width + x + left) * 4, ((y + row) * from.width + x + right) * 4), (row * width + left) * 4);
  }
  return out;
}
/** The cells of a sheet, row by row. What is left over at the right and the bottom is not part of any. */
export function cutSheet(sheet: Raw, grid: Grid): Raw[] {
  const columns = Math.min(Math.max(1, Math.floor(grid.columns)), sheet.width), rows = Math.min(Math.max(1, Math.floor(grid.rows)), sheet.height);
  const width = Math.floor(sheet.width / columns), height = Math.floor(sheet.height / rows), out: Raw[] = [];
  for (let y = 0; y < rows && out.length < MOST_CUT; y++) for (let x = 0; x < columns && out.length < MOST_CUT; x++) out.push(part(sheet, x * width, y * height, width, height));
  return out;
}
const MOST_CUT = 1024;

/** The smallest rectangle that holds everything that can be seen in any of the frames: [left, top, width, height]. null: nothing can. */
export function seenIn(frames: readonly Raw[]): [number, number, number, number] | null {
  let left = Infinity, top = Infinity, right = -1, bottom = -1;
  for (const f of frames) {
    for (let y = 0, i = 3; y < f.height; y++) {
      for (let x = 0; x < f.width; x++, i += 4) {
        if (f.data[i] <= FAINT) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return right < 0 ? null : [left, top, right - left + 1, bottom - top + 1];
}
/** an alpha this small is not seen, and is often the noise of a JPG or a scan */
const FAINT = 3;

/** Takes a plain background away. Light on black becomes exactly the same light when it is added; dark on white the same picture
    when it is laid over white. */
export function removeBackground(frame: Raw, background: Background): Raw {
  if (background === 'keep') return frame;
  const out = blank(frame.width, frame.height), from = frame.data, to = out.data, white = background === 'white';
  for (let i = 0; i < from.length; i += 4) {
    const r = from[i], g = from[i + 1], b = from[i + 2];
    const edge = white ? Math.min(r, g, b) : Math.max(r, g, b);
    const share = white ? 255 - edge : edge;
    // the last few steps next to the background are the noise of a JPG
    const alpha = share <= 6 ? 0 : ((share - 6) * 255) / 249;
    if (alpha > 0) {
      for (let k = 0; k < 3; k++) to[i + k] = white ? ((from[i + k] - edge) * 255) / share : (from[i + k] * 255) / share;
    }
    to[i + 3] = (alpha * from[i + 3]) / 255;
  }
  return out;
}

/** White, with its light and dark kept: the brightest point that can be seen becomes white. */
export function whitened(frames: readonly Raw[]): Raw[] {
  const light = (d: Uint8ClampedArray, i: number): number => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  let most = 0;
  for (const f of frames) for (let i = 0; i < f.data.length; i += 4) if (f.data[i + 3] > 32) most = Math.max(most, light(f.data, i));
  return frames.map((f) => {
    const out = blank(f.width, f.height);
    for (let i = 0; i < f.data.length; i += 4) {
      const v = most > 0 ? (light(f.data, i) * 255) / most : 255;
      out.data[i] = out.data[i + 1] = out.data[i + 2] = v;
      out.data[i + 3] = f.data[i + 3];
    }
    return out;
  });
}

/** For each point of the new size, the points of the old one that make it and how much of each. */
function weights(from: number, to: number, scale: number): [first: number, shares: number[]][] {
  return Array.from({ length: to }, (_, x) => {
    if (scale < 1) {
      const a = x / scale, b = Math.min(from, (x + 1) / scale), first = Math.min(from - 1, Math.floor(a)), shares: number[] = [];
      for (let i = first; i < b; i++) shares.push(Math.max(0, Math.min(b, i + 1) - Math.max(a, i)));
      return [first, shares];
    }
    const at = Math.min(from - 1, Math.max(0, (x + 0.5) / scale - 0.5)), first = Math.floor(at), share = at - first;
    return [first, share > 0 && first + 1 < from ? [1 - share, share] : [1]];
  });
}
/** An even scale. Colors are weighed by their alpha, so that what is see-through does not color its neighbours. */
export function scaled(frame: Raw, width: number, height: number, scale: number): Raw {
  if (scale === 1 && width === frame.width && height === frame.height) return frame;
  const across = weights(frame.width, width, scale), down = weights(frame.height, height, scale), d = frame.data;
  const rows = new Float32Array(width * frame.height * 4);
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < width; x++) {
      const [first, shares] = across[x], to = (y * width + x) * 4;
      let r = 0, g = 0, b = 0, a = 0, sum = 0;
      for (let k = 0; k < shares.length; k++) {
        const i = (y * frame.width + first + k) * 4, seen = d[i + 3] * shares[k];
        r += d[i] * seen;
        g += d[i + 1] * seen;
        b += d[i + 2] * seen;
        a += seen;
        sum += shares[k];
      }
      rows[to] = r / sum;
      rows[to + 1] = g / sum;
      rows[to + 2] = b / sum;
      rows[to + 3] = a / sum;
    }
  }
  const out = blank(width, height);
  for (let y = 0; y < height; y++) {
    const [first, shares] = down[y];
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0, sum = 0;
      for (let k = 0; k < shares.length; k++) {
        const i = ((first + k) * width + x) * 4, share = shares[k];
        r += rows[i] * share;
        g += rows[i + 1] * share;
        b += rows[i + 2] * share;
        a += rows[i + 3] * share;
        sum += share;
      }
      if (a <= 0) continue;
      const to = (y * width + x) * 4;
      out.data[to] = r / a;
      out.data[to + 1] = g / a;
      out.data[to + 2] = b / a;
      out.data[to + 3] = a / sum;
    }
  }
  return out;
}

/** Whether all that is fully see-through has one color: then nobody chose it, and the edge's color may take its place. */
export function blankUnder(frames: readonly Raw[]): boolean {
  let first = -1;
  for (const f of frames) {
    for (let i = 0; i < f.data.length; i += 4) {
      if (f.data[i + 3] !== 0) continue;
      const color = (f.data[i] << 16) | (f.data[i + 1] << 8) | f.data[i + 2];
      if (first < 0) first = color;
      else if (color !== first) return false;
    }
  }
  return true;
}

/** Grows the color of the edge into what is fully see-through, so that nothing gets a dark rim where the game mixes neighbours: a
    few points step by step, the rest the mean color. fill: which points may be changed. */
export function growEdges(picture: Raw, fill: (index: number) => boolean = () => true, steps = 16): Raw {
  const { width, height } = picture, data = picture.data.slice(), open = new Uint8Array(width * height);
  let ring: number[] = [], r = 0, g = 0, b = 0, sum = 0;
  for (let i = 0; i < open.length; i++) {
    const a = data[i * 4 + 3];
    if (a === 0 && fill(i)) open[i] = 1;
    else if (a > 0) {
      r += data[i * 4] * a;
      g += data[i * 4 + 1] * a;
      b += data[i * 4 + 2] * a;
      sum += a;
    }
  }
  if (!sum) return picture;
  const near = (i: number): number[] => [i % width ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width < open.length ? i + width : -1];
  for (let i = 0; i < open.length; i++) if (open[i] && near(i).some((j) => j >= 0 && !open[j])) ring.push(i);
  for (let step = 0; step < steps && ring.length; step++) {
    const colors = ring.map((i) => {
      let cr = 0, cg = 0, cb = 0, n = 0;
      for (const j of near(i)) {
        if (j < 0 || open[j]) continue;
        cr += data[j * 4];
        cg += data[j * 4 + 1];
        cb += data[j * 4 + 2];
        n++;
      }
      return [cr / n, cg / n, cb / n];
    });
    ring.forEach((i, at) => {
      data.set(colors[at], i * 4);
      open[i] = 0;
    });
    const next: number[] = [];
    for (const i of ring) {
      for (const j of near(i)) {
        if (j >= 0 && open[j] === 1) {
          open[j] = 2;
          next.push(j);
        }
      }
    }
    ring = next;
  }
  const mean = [r / sum, g / sum, b / sum];
  for (let i = 0; i < open.length; i++) if (open[i]) data.set(mean, i * 4);
  return { width, height, data };
}

// ---- what to start with -------------------------------------------------------------------------------------------------
const hasAlpha = (frame: Raw): boolean => {
  for (let i = 3; i < frame.data.length; i += 4) if (frame.data[i] < 250) return true;
  return false;
};
const corners = (f: Raw): number[][] => [0, f.width - 1, (f.height - 1) * f.width, f.height * f.width - 1].map((i) => [f.data[i * 4], f.data[i * 4 + 1], f.data[i * 4 + 2]]);
const plainBackground = (frame: Raw): Background => {
  if (hasAlpha(frame)) return 'keep';
  const all = corners(frame);
  return all.every((c) => Math.max(...c) <= 24) ? 'black' : all.every((c) => Math.min(...c) >= 232) ? 'white' : 'keep';
};

/** Whether a still picture looks like a sheet of frames, and its grid. null: it does not. It is a guess, so the page shows it and
    lets it be changed. */
export function guessSheet(picture: Raw): Grid | null {
  const { width, height, data } = picture;
  // how much there is at each point: its alpha, or how far it is from the color of the corners
  const see = hasAlpha(picture);
  const ground = corners(picture)[0];
  const columns = new Float64Array(width), rows = new Float64Array(height), widest = new Float64Array(width), tallest = new Float64Array(height);
  let total = 0;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const here = see ? data[i + 3] : Math.max(Math.abs(data[i] - ground[0]), Math.abs(data[i + 1] - ground[1]), Math.abs(data[i + 2] - ground[2]));
      const much = here <= 8 ? 0 : here;
      columns[x] += much;
      rows[y] += much;
      if (much > widest[x]) widest[x] = much;
      if (much > tallest[y]) tallest[y] = much;
      total += much;
    }
  }
  if (!total) return null;
  /** The most cells along one side whose borders are (nearly) empty and that all have something in them. */
  const cells = (sum: Float64Array, max: Float64Array): number => {
    const length = sum.length, mean = total / length;
    for (let n = Math.min(16, Math.floor(length / 8)); n > 1; n--) {
      if (length % n) continue;
      const size = length / n;
      let fits = true;
      for (let k = 1; k < n && fits; k++) {
        const at = k * size;
        fits = Math.min(max[at - 1], max[at]) <= 16 || (sum[at - 1] + sum[at]) / 2 < mean * 0.12;
      }
      for (let k = 0; k < n && fits; k++) {
        let have = 0;
        for (let i = k * size; i < (k + 1) * size; i++) have += sum[i];
        fits = have > (total / n) * 0.15;
      }
      if (fits) return n;
    }
    return 1;
  };
  const grid = { columns: cells(columns, widest), rows: cells(rows, tallest) };
  // a strip of square frames that touch each other
  if (grid.columns === 1 && grid.rows === 1) {
    const [long, short] = width > height ? [width, height] : [height, width];
    if (long % short === 0 && long / short >= 3) return width > height ? { columns: long / short, rows: 1 } : { columns: 1, rows: long / short };
    return null;
  }
  const shape = width / grid.columns / (height / grid.rows);
  return shape >= 0.25 && shape <= 4 ? grid : null;
}

/** What a file says about itself: "flames_4x4" has 4 columns and 4 rows. Not when the picture does not divide that way, or its cells would
    be tiny: then it says how large something is. */
function namedGrid({ name, frames }: Source): Grid | null {
  const said = /(?:^|\D)(\d{1,2})x(\d{1,2})(?!\d)/i.exec(name), columns = Number(said?.[1]), rows = Number(said?.[2]), [first] = frames;
  if (!said || frames.length > 1 || columns * rows < 2 || Math.max(columns, rows) > 12 || first.width % columns || first.height % rows) return null;
  return Math.min(first.width / columns, first.height / rows) >= 8 ? { columns, rows } : null;
}
/** The grid a sheet most likely has, by its name or by how it looks. */
export const gridOf = (source: Source): Grid | null => (source.frames.length > 1 ? null : (namedGrid(source) ?? guessSheet(source.frames[0])));
/** What to call it: the grid is no part of the name. */
export const calledOf = (source: Source): string => (namedGrid(source) ? source.name.replace(/[\s_-]*\d{1,2}x\d{1,2}(?=\D*$)/i, '').trim() : '') || source.name;

const nextPower = (n: number): number => 2 ** Math.ceil(Math.log2(Math.max(1, n) - 1e-9));
const lowerPower = (n: number): number => 2 ** Math.floor(Math.log2(n));
const nearestPower = (n: number): number => 2 ** Math.round(Math.log2(n));

/** Points stay as they came when hardly any room is left beside them, and in small pictures, where each one was set by hand. Everything else fills
    its square: a sprite is as large as its square, so with an empty edge the picture would be smaller in the game than the size that is set. */
const fitOf = (side: number): 'pad' | 'scale' => (side <= 64 || side >= nextPower(side) * 0.9 ? 'pad' : 'scale');

/** What the dialog starts with. */
export function defaultChoices(source: Source): Choices {
  const first = source.frames[0];
  const grid = gridOf(source);
  const background = plainBackground(first);
  const many = source.frames.length > 1 || grid !== null;
  const trim = background !== 'keep' || hasAlpha(first);
  return { grid, background, trim, white: false, blend: background === 'black' ? 'additive' : 'alpha', size: many ? 1024 : 512, fit: 'auto', fps: source.fps ?? null };
}

// ---- the finished picture -----------------------------------------------------------------------------------------------
interface Layout {
  columns: number;
  rows: number;
  cell: number;
  scale: number;
}
/** The grid and the square cell for so many frames with this longest side: both sides of the sheet and its grid are powers of two, none
    over `most`. The largest scale wins, then the smallest sheet, then the squarest one. */
function layout(count: number, side: number, most: number, fit: MadePicture['fit']): Layout {
  const wanted = fit === 'scale' ? nearestPower(side) / side : 1;
  let best: (Layout & { area: number; long: number }) | null = null;
  for (let columns = 1; columns <= most / 4; columns *= 2) {
    const rows = nextPower(Math.ceil(count / columns));
    if (rows > most / 4) continue;
    // a picture alone is 4 points a side at least, as Kiln has it
    const largest = lowerPower(most / Math.max(columns, rows)), scale = Math.min(wanted, largest / side), cell = Math.max(4, nextPower(side * scale));
    if (cell > largest) continue;
    const next = { columns, rows, cell, scale, area: columns * rows * cell * cell, long: Math.max(columns, rows) * cell };
    if (!best || next.scale > best.scale * 1.001 || (next.scale > best.scale * 0.999 && (next.area < best.area || (next.area === best.area && next.long < best.long)))) best = next;
  }
  return best ?? { columns: 1, rows: 1, cell: 4, scale: 4 / side };
}

/** Cuts, cleans, trims and fits the frames into one picture. Cheap enough to call again when a choice changes. */
export function makePicture(source: Source, choices: Choices): MadePicture {
  const notes: Problem[] = [];
  const note = (message: string, level: Problem['level'] = 'note') => void notes.push({ level, message });
  for (const message of source.notes ?? []) note(message, 'warn');
  let frames = source.frames;
  if (choices.grid && frames.length === 1 && (choices.grid.columns > 1 || choices.grid.rows > 1)) {
    const { width, height } = frames[0];
    frames = cutSheet(frames[0], choices.grid);
    if (width % choices.grid.columns || height % choices.grid.rows) note(`The picture does not divide evenly into ${choices.grid.columns} by ${choices.grid.rows}, so a few points at its edge are left out.`, 'warn');
  }
  // several files need not have one size: each in the middle of the largest
  const wide = Math.max(...frames.map((f) => f.width)), high = Math.max(...frames.map((f) => f.height));
  frames = frames.map((f) => (f.width === wide && f.height === high ? f : part(f, -((wide - f.width) >> 1), -((high - f.height) >> 1), wide, high)));
  frames = frames.map((f) => removeBackground(f, choices.background));
  // a sheet often has empty cells at its end; they are not part of the animation
  let count = frames.length;
  while (count > 1 && !seenIn([frames[count - 1]])) count--;
  frames = frames.slice(0, count);
  if (!seenIn(frames)) note('Nothing in this picture can be seen. Look at the choice for the background.', 'warn');
  if (choices.trim) {
    const seen = seenIn(frames);
    if (seen) frames = frames.map((f) => part(f, seen[0], seen[1], seen[2], seen[3]));
  }
  if (choices.white) frames = whitened(frames);
  let fps = choices.fps !== null && choices.fps > 0 ? choices.fps : null;
  if (count > PICTURE_LIMITS.frames) {
    note(`A picture holds ${PICTURE_LIMITS.frames} frames at most, so ${PICTURE_LIMITS.frames} of the ${count} are taken, evenly spread.`, 'warn');
    frames = Array.from({ length: PICTURE_LIMITS.frames }, (_, i) => frames[Math.floor((i * count) / PICTURE_LIMITS.frames)]);
    if (fps !== null) fps *= PICTURE_LIMITS.frames / count;
    count = PICTURE_LIMITS.frames;
  }

  const most = lowerPower(Math.min(PICTURE_LIMITS.side, Math.max(64, choices.size)));
  const { width, height } = frames[0];
  const long = Math.max(width, height), fit = choices.fit === 'auto' ? fitOf(long) : choices.fit, plan = layout(count, long, most, fit);
  const cells = plan.columns * plan.rows, side = plan.cell;
  const w = Math.min(side, Math.max(1, Math.round(width * plan.scale))), h = Math.min(side, Math.max(1, Math.round(height * plan.scale)));
  const left = (side - w) >> 1, top = (side - h) >> 1;
  const free = blankUnder(frames);
  const ready = frames.map((f) => {
    const small = scaled(f, w, h, plan.scale);
    const cell = w === side && h === side ? small : part(small, -left, -top, side, side);
    if (!hasAlpha(cell)) return cell;
    // what was added round the frame is always filled; what the author left see-through only when it has no color of its own
    return growEdges(cell, (i) => {
      const x = (i % side) - left, y = Math.floor(i / side) - top;
      return free || small !== f || x < 0 || y < 0 || x >= w || y >= h;
    });
  });
  const picture = blank(plan.columns * side, plan.rows * side);
  // Kiln plays every cell, so the frames are spread over all of them and none stays empty
  for (let i = 0; i < cells; i++) {
    const cell = ready[Math.floor((i * count) / cells)];
    const x = (i % plan.columns) * side, y = Math.floor(i / plan.columns) * side;
    for (let row = 0; row < side; row++) picture.data.set(cell.data.subarray(row * side * 4, (row + 1) * side * 4), ((y + row) * picture.width + x) * 4);
  }
  const fills = fit === 'scale' && plan.scale > (nearestPower(long) / long) * 0.999, percent = `${Math.round(plan.scale * 100)}%`;
  if (plan.scale < 0.999) note(fills ? `Made smaller, to ${percent}, so that it fills its square.` : `Made smaller, to ${percent}, to fit ${most} points a side.`);
  else if (plan.scale > 1.001) note(`Made larger, to ${percent}, so that it fills its square.`);
  if (count > 1 && cells !== count) note(`${count} frames in a grid of ${cells}: some are shown twice, because Kiln plays every cell.`);
  const made: MadePicture = { picture, blend: choices.blend, used: count, scale: plan.scale, fit, notes };
  if (cells > 1 && count > 1) made.frames = { columns: plan.columns, rows: plan.rows, ...(fps === null ? {} : { fps: Math.round(((fps * cells) / count) * 100) / 100 }) };
  return made;
}

// ---- to the project and back --------------------------------------------------------------------------------------------
export function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  // not Uint8Array.from with a function, which takes ten times as long: a picture has millions of these
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** The made picture as the project keeps it. */
export async function encodePicture(made: MadePicture): Promise<OwnPicture> {
  const { width, height, data } = made.picture;
  const png = toBase64(await writePng(width, height, new Uint8Array(data.buffer, data.byteOffset, data.length)));
  return { width, height, ...(made.frames ? { frames: { ...made.frames } } : {}), blend: made.blend, png };
}

const decoded = new Map<string, Raw>();
/** bytes of points that are kept: four of the largest pictures */
const KEPT = 64 << 20;
/** The points of a picture of the project, to draw it. Do not change them: they are kept for the next time. */
export function decodePicture(picture: OwnPicture): Raw {
  let raw = decoded.get(picture.png);
  // the one that was asked for last goes last
  if (raw) decoded.delete(picture.png);
  else raw = readPng(fromBase64(picture.png), PICTURE_LIMITS.side);
  decoded.set(picture.png, raw);
  let bytes = [...decoded.values()].reduce((n, r) => n + r.data.length, 0);
  for (const [png, old] of decoded) {
    if (bytes <= KEPT || old === raw) break;
    bytes -= old.data.length;
    decoded.delete(png);
  }
  return raw;
}

/** The bytes a picture of this size takes in the game's memory for effect textures: BC7 with all its mip levels, in whole 64 KiB pages
    (Kiln's docs/kiln/modding/vfx.md, "Effect textures"). */
export function memoryOf(picture: { width: number; height: number }): number {
  let bytes = 0;
  for (let w = picture.width, h = picture.height; ; w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)) {
    bytes += Math.ceil(w / 4) * Math.ceil(h / 4) * 16;
    if (w === 1 && h === 1) break;
  }
  return Math.ceil(bytes / 65536) * 65536;
}
