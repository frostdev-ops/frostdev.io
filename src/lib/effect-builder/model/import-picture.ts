// Somebody's own pictures, made into what Kiln takes: a PNG with sides that are powers of two, a sheet with a grid that divides it
// evenly, never stretched. Everything here works on raw points, so it runs in node as well; reading files is in read-picture.ts.
import type { OwnPicture } from '../types.ts';
import type { Problem } from './block.ts';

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
  /** pad: points stay as they are and see-through room is added. scale: scaled evenly to the nearest power of two, then padded */
  fit: 'pad' | 'scale';
  /** pictures a second; null: once over each sprite's life */
  fps: number | null;
}
export interface Made {
  picture: Raw;
  frames?: { columns: number; rows: number; fps?: number };
  blend: 'alpha' | 'additive';
  /** how many frames of the source are in it */
  used: number;
  /** 1: every point as it came */
  scale: number;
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

const later = (): never => {
  throw new Error('not written yet');
};

/** Whether a still picture looks like a sheet of frames, and its grid. null: it does not. */
export function guessSheet(picture: Raw): Grid | null {
  return null && picture;
}
/** What the dialog starts with. */
export function defaultChoices(source: Source): Choices {
  return later() && source;
}
/** Cuts, cleans, trims and fits the frames into one picture. Cheap enough to call again when a choice changes. */
export function makePicture(source: Source, choices: Choices): Made {
  return later() && source && choices;
}
/** The made picture as the project keeps it. */
export function encodePicture(made: Made): Promise<OwnPicture> {
  return later() && made;
}
/** The points of a picture of the project, to draw it. Do not change them: they are kept for the next time. */
export function decodePicture(picture: OwnPicture): Raw {
  return later() && picture;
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
