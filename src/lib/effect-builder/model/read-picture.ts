// The browser's part of bringing a picture: files that were dropped, pasted or chosen become raw points (import-picture.ts).
// PNG and GIF are read here, so that their points come out exactly; JPG and WebP by the browser, without it mixing the colors with
// the alpha. Files come from anybody: the size is read from the header and checked before anything is decoded.
import { readGif } from './gif.ts';
import { PICTURE_LIMITS, type Raw, type Source } from './import-picture.ts';
import { pngSize, readPng } from './png.ts';

/** What the file chooser offers. */
export const PICTURE_FILES = 'image/png,image/jpeg,image/webp,image/gif';

const MOST_BYTES = 48 << 20;
/** points of all pictures of one go together */
const MOST_POINTS = 1 << 26;

export type Kind = 'png' | 'jpg' | 'webp' | 'gif';
export interface Head {
  kind: Kind;
  width: number;
  height: number;
  /** it moves, and only its first picture is read (an animated PNG or WebP) */
  moving: boolean;
}

/** An animated PNG says so in a part of its own, somewhere before its points. */
function movingPng(file: Uint8Array): boolean {
  const view = new DataView(file.buffer, file.byteOffset, file.length);
  for (let at = 8; at + 12 <= file.length; at += 12 + view.getUint32(at)) {
    const part = view.getUint32(at + 4);
    if (part === 0x6163544c) return true; // acTL
    if (part === 0x49444154) return false; // IDAT
  }
  return false;
}
/** What a file is and how large, from its bytes alone, never its name. null: it is no picture this page reads. */
export function pictureHead(file: Uint8Array): Head | null {
  const text = (at: number, n: number): string => String.fromCharCode(...file.subarray(at, at + n));
  const png = pngSize(file);
  if (png) return { kind: 'png', ...png, moving: movingPng(file) };
  if (text(0, 4) === 'GIF8' && file.length > 10) return { kind: 'gif', width: file[6] | (file[7] << 8), height: file[8] | (file[9] << 8), moving: false };
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP' && file.length > 30) {
    const chunk = text(12, 4), three = (at: number): number => file[at] | (file[at + 1] << 8) | (file[at + 2] << 16);
    if (chunk === 'VP8X') return { kind: 'webp', width: three(24) + 1, height: three(27) + 1, moving: (file[20] & 2) !== 0 };
    if (chunk === 'VP8L' && file[20] === 0x2f) {
      const bits = three(21) + file[24] * 0x1000000;
      return { kind: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, moving: false };
    }
    if (chunk === 'VP8 ') return { kind: 'webp', width: (file[26] | (file[27] << 8)) & 0x3fff, height: (file[28] | (file[29] << 8)) & 0x3fff, moving: false };
    return null;
  }
  if (file[0] === 0xff && file[1] === 0xd8) {
    // a JPG says its size in the frame header, somewhere behind other parts
    for (let at = 2; at + 9 < file.length; ) {
      if (file[at] !== 0xff) return null;
      const mark = file[at + 1];
      if (mark === 0xff) {
        at++;
        continue;
      }
      if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) return { kind: 'jpg', width: (file[at + 7] << 8) | file[at + 8], height: (file[at + 5] << 8) | file[at + 6], moving: false };
      at += mark === 0x01 || (mark >= 0xd0 && mark <= 0xd9) ? 2 : 2 + ((file[at + 2] << 8) | file[at + 3]);
    }
  }
  return null;
}

/** What went wrong, in words that can be shown. */
export class PictureError extends Error {}

/** The points of what the browser decodes. A 2d canvas would mix colors with their alpha and back, which loses them; a texture does not. One
    reader for all files: a browser has only so many WebGL contexts, and takes away the oldest when there are more, which would be the stage's. */
function bitmaps() {
  let gl: WebGL2RenderingContext | null | undefined;
  return {
    async read(blob: Blob): Promise<Raw> {
      const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const { width, height } = bitmap;
      try {
        // the header was read before; this is what the browser made of the file
        if (width > PICTURE_LIMITS.read || height > PICTURE_LIMITS.read) throw new Error('too large');
        const data = new Uint8ClampedArray(width * height * 4);
        gl ??= document.createElement('canvas').getContext('webgl2');
        if (gl) {
          const texture = gl.createTexture(), frame = gl.createFramebuffer();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
          gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
          const whole = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
          if (whole) gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(data.buffer));
          gl.deleteFramebuffer(frame);
          gl.deleteTexture(texture);
          if (gl.getError() === gl.NO_ERROR && whole) return { width, height, data };
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const flat = canvas.getContext('2d', { willReadFrequently: true });
        if (!flat) throw new Error('no canvas');
        flat.drawImage(bitmap, 0, 0);
        data.set(flat.getImageData(0, 0, width, height).data);
        return { width, height, data };
      } finally {
        bitmap.close();
      }
    },
    done: () => void gl?.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** One picture, one animated GIF, or several pictures as frames (in the order of their names). What is wrong with them is a PictureError. */
export async function readPictureFiles(files: readonly File[]): Promise<Source> {
  const browser = bitmaps();
  try {
    return await readAll(files, browser.read);
  } finally {
    browser.done();
  }
}

async function readAll(files: readonly File[], decoded: (blob: Blob) => Promise<Raw>): Promise<Source> {
  if (!files.length) throw new PictureError('There is no picture here. Use PNG, JPG, WebP or GIF files.');
  if (files.length > PICTURE_LIMITS.frames) throw new PictureError(`That is more than ${PICTURE_LIMITS.frames} files, the most a picture can have as frames. Choose fewer.`);
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  const frames: Raw[] = [], notes: string[] = [];
  let fps: number | undefined, points = 0;
  for (const file of sorted) {
    const called = `"${file.name.slice(0, 80)}"`;
    if (file.size > MOST_BYTES) throw new PictureError(`${called} is larger than ${MOST_BYTES >> 20} MB. Make it smaller first.`);
    const bytes = await file.arrayBuffer().then((all) => new Uint8Array(all), () => { throw new PictureError(`The browser could not open ${called}. Choose it again.`); });
    const head = pictureHead(bytes);
    if (!head) throw new PictureError(`${called} is not a picture this page reads. Use PNG, JPG, WebP or GIF.`);
    if (head.width > PICTURE_LIMITS.read || head.height > PICTURE_LIMITS.read) {
      throw new PictureError(`${called} is ${head.width} × ${head.height} points. The most is ${PICTURE_LIMITS.read} on a side: make it smaller first.`);
    }
    points += head.width * head.height;
    if (points > MOST_POINTS) throw new PictureError('These pictures are too large together. Make them smaller, or bring fewer.');
    if (head.moving && !notes.length) notes.push(`${called} moves, but only its first picture is read. Save the animation as a GIF or as single pictures.`);
    try {
      if (head.kind === 'gif') {
        // one GIF alone is its animation; among other files it is its first picture
        const alone = sorted.length === 1, gif = readGif(bytes, PICTURE_LIMITS.read, alone ? undefined : 1);
        if (alone) {
          points += head.width * head.height * (gif.frames.length - 1);
          frames.push(...gif.frames);
          if (gif.frames.length > 1) fps = Math.round((10000 * gif.frames.length) / gif.delays.reduce((a, b) => a + b, 0)) / 100;
          if (gif.cut) notes.push(`${called} is very long, so only its first ${gif.frames.length} frames are read.`);
        } else frames.push(gif.frames[0]);
      } else if (head.kind === 'png') {
        let raw: Raw;
        try {
          raw = readPng(bytes, PICTURE_LIMITS.read);
        } catch {
          raw = await decoded(file);
        }
        frames.push(raw);
      } else frames.push(await decoded(file));
    } catch {
      throw new PictureError(`${called} is damaged and cannot be read.`);
    }
  }
  const name = sorted[0].name.replace(/\.[A-Za-z0-9]{1,5}$/, '');
  return { name, frames, ...(fps === undefined ? {} : { fps }), ...(notes.length ? { notes } : {}) };
}
