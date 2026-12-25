// Somebody's own picture on the page: the points of a sheet drawn frame by frame, over a ground one chooses, and its PNG as an address.
import type { OwnPicture } from '../types.ts';
import { fromBase64, type Raw } from '../model/import-picture.ts';
import { segments } from './controls/small.ts';
import { h, relabel, fill, icon, signButton, vars } from './dom.ts';

const addresses = new Map<string, string>();
// more than any project holds, with what undo brings back
const MOST = 96, MOST_TEXT = 64 << 20;
let text = 0;
/** An address for its PNG, made once. The ones that were not asked for the longest go when there are many, or when they are large. */
export function addressOf(picture: OwnPicture): string {
  const { png } = picture;
  let address = addresses.get(png);
  if (address) addresses.delete(png);
  else {
    address = URL.createObjectURL(new Blob([fromBase64(png)], { type: 'image/png' }));
    text += png.length;
  }
  addresses.set(png, address);
  for (const [old, its] of addresses) {
    if (old === png || (addresses.size <= MOST && text <= MOST_TEXT)) break;
    URL.revokeObjectURL(its);
    addresses.delete(old);
    text -= old.length;
  }
  return address;
}

/** Puts points on a canvas of their size. */
export function paint(canvas: HTMLCanvasElement, raw: Raw): HTMLCanvasElement {
  canvas.width = raw.width;
  canvas.height = raw.height;
  canvas.getContext('2d')!.putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
  return canvas;
}

export type Ground = 'dark' | 'checker' | 'day';
export const GROUNDS = [
  { value: 'dark', label: 'On dark', icon: 'moon' },
  { value: 'day', label: 'In daylight', icon: 'sun' },
  { value: 'checker', label: 'What is see-through', icon: 'all' },
] as const;
export const groundChoice = (change: (ground: Ground) => void) => segments<Ground>({ label: 'What is behind it', choices: GROUNDS, change });

export interface FilmOf {
  picture: Raw;
  frames?: { columns: number; rows: number; fps?: number };
  blend: 'alpha' | 'additive';
}
/** Seconds one round takes: at its own speed, or as long as a new effect shows it (model/project.ts, effectFromPicture). */
export const roundOf = (cells: number, fps?: number): number => (fps ? cells / fps : Math.min(8, Math.max(0.4, cells / 16)));

export interface Film {
  node: HTMLElement;
  show(of: FilmOf | null): void;
  ground(ground: Ground): void;
  /** runs only while somebody can see it */
  run(on: boolean): void;
  /** called with the frame that is seen */
  onframe: (frame: number, of: number) => void;
}
export function film(label: string): Film {
  const sheet = h('canvas'), canvas = h('canvas', { role: 'img', 'aria-label': label });
  const button = signButton('pause', 'Pause', () => ((plays = !plays), sign()), { class: 'eb-film-play' });
  const node = h('div', { class: 'eb-reel', 'data-ground': 'dark' }, canvas, button);
  let of: FilmOf | null = null, plays = !matchMedia('(prefers-reduced-motion: reduce)').matches, asked = 0, clock = 0, last = 0, seen = -1;
  const sign = () => {
    fill(button, icon(plays ? 'pause' : 'play'));
    relabel(button, plays ? 'Pause' : 'Play');
  };
  const cells = () => (of?.frames ? of.frames.columns * of.frames.rows : 1);
  const draw = (frame: number) => {
    if (!of || frame === seen) return;
    seen = frame;
    const { columns, rows } = of.frames ?? { columns: 1, rows: 1 }, width = of.picture.width / columns, height = of.picture.height / rows;
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, width, height);
    g.drawImage(sheet, (frame % columns) * width, Math.floor(frame / columns) * height, width, height, 0, 0, width, height);
    it.onframe(frame, cells());
  };
  const step = (now: number) => {
    asked = requestAnimationFrame(step);
    if (plays && last) clock += Math.min(now - last, 100) / 1000;
    last = now;
    const n = cells();
    draw(n > 1 ? Math.floor((clock / roundOf(n, of?.frames?.fps)) * n) % n : 0);
  };
  const it: Film = {
    node,
    onframe: () => {},
    show(next) {
      of = next;
      seen = -1;
      button.hidden = cells() < 2;
      canvas.hidden = !next;
      if (!next) return;
      paint(sheet, next.picture);
      canvas.width = next.picture.width / (next.frames?.columns ?? 1);
      canvas.height = next.picture.height / (next.frames?.rows ?? 1);
      vars(node, { '--wide': String(canvas.width / canvas.height) });
      canvas.classList.toggle('eb-adds', next.blend === 'additive');
      // still, it shows a frame in which there is something
      if (!plays && !clock) clock = roundOf(cells(), next.frames?.fps) / 3;
    },
    ground: (ground) => void (node.dataset.ground = ground),
    run(on) {
      cancelAnimationFrame(asked);
      last = 0;
      if (on) asked = requestAnimationFrame(step);
    },
  };
  sign();
  return it;
}
